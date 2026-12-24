import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * StickyActionBar on a page that scrolls with the window, on a phone.
 *
 * No keyboard can be raised here: `window.visualViewport` is made to report
 * what iOS Safari reports with one up. The layout viewport keeps its height,
 * `height` shrinks to what is above the keyboard, and `offsetTop` grows as
 * the browser pans that part down the layout viewport to show the caret.
 * Everything else (the page's height, where a scroll is clamped) is real.
 */
const LAB = "/chaos-lab/sticky-form";
const PHONE = { width: 375, height: 740 };
const ABOVE_KEYBOARD = 420;
const KEYBOARD = PHONE.height - ABOVE_KEYBOARD;

test.use({ hasTouch: true, isMobile: true, viewport: PHONE });

const bar = (page: Page) => page.getByRole("group", { name: "Form" });

/** The visual viewport as a phone has it with a keyboard: how tall, and how far down it is panned. */
async function visualViewport(page: Page, height: number, offsetTop: number) {
    await page.evaluate(
        async ([tall, down]) => {
            const viewport = window.visualViewport!;
            const resized = viewport.height !== tall;
            Object.defineProperty(viewport, "height", { configurable: true, get: () => tall });
            Object.defineProperty(viewport, "offsetTop", { configurable: true, get: () => down });
            viewport.dispatchEvent(new Event(resized ? "resize" : "scroll"));
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        },
        [height, offsetTop],
    );
}

const pageState = (page: Page) =>
    page.evaluate(() => ({ height: document.documentElement.scrollHeight, scrollY: Math.round(window.scrollY) }));

const bottomOf = (page: Page) => bar(page).evaluate((el) => Math.round(el.getBoundingClientRect().bottom));

test.describe("StickyActionBar while the keyboard is up", () => {
    test("panning to show the caret never changes the page's height, nor scrolls it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await visualViewport(page, ABOVE_KEYBOARD, 0);
        await expect(bar(page)).toHaveAttribute("data-keyboard-open", "true");
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const before = await pageState(page);
        for (const offsetTop of [24, 100, 250, KEYBOARD, 60, 0]) {
            await visualViewport(page, ABOVE_KEYBOARD, offsetTop);
            expect(await pageState(page), `panned ${offsetTop}px`).toEqual(before);
            // The keyboard is still up, also where the pan has reached the end of it.
            await expect(bar(page)).toHaveAttribute("data-keyboard-open", "true");
        }
        // Back up the page, the bar follows the pan: always on the keyboard's edge.
        await page.evaluate(() => window.scrollTo(0, 0));
        for (const offsetTop of [0, 100, KEYBOARD]) {
            await visualViewport(page, ABOVE_KEYBOARD, offsetTop);
            await expect.poll(() => bottomOf(page), `panned ${offsetTop}px`).toBe(ABOVE_KEYBOARD + offsetTop);
        }
    });

    test("typing at the end of the page: the browser shows the caret once, not again for every character", async ({
        page,
    }) => {
        await gotoHydrated(page, LAB);
        await visualViewport(page, ABOVE_KEYBOARD, 0);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const field = page.getByLabel("Field 14");
        const seenAt = () => field.evaluate((el) => el.getBoundingClientRect().bottom - window.visualViewport!.offsetTop);
        // The browser wants the caret 24px further up than the end of the page puts it.
        const wanted = (await seenAt()) - 24;
        let pans = 0;
        for (let character = 0; character < 6; character += 1) {
            const short = (await seenAt()) - wanted;
            if (short < 1) continue;
            pans += 1;
            const panned = await page.evaluate(() => window.visualViewport!.offsetTop);
            await visualViewport(page, ABOVE_KEYBOARD, panned + short);
        }
        expect(pans).toBe(1);
    });

    test("the last field can be brought above the keyboard and the bar, and the room goes with the keyboard", async ({
        page,
    }) => {
        await gotoHydrated(page, LAB);
        const rest = await pageState(page);
        await visualViewport(page, ABOVE_KEYBOARD, 0);
        await expect.poll(async () => (await pageState(page)).height).toBeGreaterThan(rest.height);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const field = await page.getByLabel("Field 14").evaluate((el) => el.getBoundingClientRect().bottom);
        const top = await bar(page).evaluate((el) => el.getBoundingClientRect().top);
        expect(await bottomOf(page)).toBe(ABOVE_KEYBOARD);
        expect(field).toBeLessThanOrEqual(top);
        await visualViewport(page, PHONE.height, 0);
        await expect.poll(async () => (await pageState(page)).height).toBe(rest.height);
    });

    test("in a box of its own: scrolling the page takes no room from the box", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?box`);
        await visualViewport(page, ABOVE_KEYBOARD, 0);
        const box = page.getByTestId("box");
        const inner = () => box.evaluate((el) => ({ height: el.scrollHeight, top: Math.round(el.scrollTop) }));
        await expect(bar(page)).toHaveAttribute("data-keyboard-open", "true");
        await box.evaluate((el) => (el.scrollTop = el.scrollHeight));
        const before = await inner();
        for (const y of [30, 60]) {
            await page.evaluate(async (top) => {
                window.scrollTo(0, top);
                await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            }, y);
            expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(y);
            expect(await inner()).toEqual(before);
        }
    });
});

test.describe("StickyActionBar above a tab bar that is fixed without an AppShell", () => {
    const tabs = (page: Page) => page.getByRole("navigation", { name: "Main", exact: true });
    /** Read in one go, so that a bar on its way is compared with itself. */
    const gap = (page: Page) =>
        page.evaluate(() => {
            const nav = document.querySelector("nav[data-position='fixed']");
            const box = nav?.getBoundingClientRect();
            const top = box && box.height > 0 ? Math.min(box.top, innerHeight) : innerHeight;
            const own = document.querySelector("[role='group'][aria-label='Form']")!.getBoundingClientRect();
            return Math.round((top - own.bottom) * 10) / 10;
        });
    const settled = (page: Page) => expect.poll(() => gap(page)).toBe(0);
    const safeArea = async (page: Page, bottom: number) => {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom } });
    };
    const paddingBottom = (page: Page) => bar(page).evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom));

    test("stays under it unless asked: nothing changes without aboveTabBar", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?tabs&off`);
        expect(await bottomOf(page)).toBe(PHONE.height);
        expect(await bar(page).getAttribute("style")).not.toContain("bottom");
    });

    test("sticks to the tab bar's top edge from the server's markup on, and a focused field clears both", async ({
        page,
    }) => {
        const response = await page.request.get(`${LAB}?tabs`);
        expect(await response.text()).toContain("--actionbar-overlay: calc(64px + env(safe-area-inset-bottom, 0px))");
        await gotoHydrated(page, `${LAB}?tabs`);
        await settled(page);
        expect(await bottomOf(page)).toBe(PHONE.height - 64);
        for (const y of [100, 100_000]) {
            await page.evaluate((top) => window.scrollTo(0, top), y);
            await settled(page);
        }
        const last = await page.getByLabel("Field 14").evaluate((el) => el.getBoundingClientRect().bottom);
        expect(last).toBeLessThanOrEqual(await bar(page).evaluate((el) => el.getBoundingClientRect().top));

        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByLabel("Field 9", { exact: true }).focus();
        const field = await page.getByLabel("Field 9", { exact: true }).evaluate((el) => el.getBoundingClientRect().bottom);
        expect(field).toBeLessThanOrEqual(await bar(page).evaluate((el) => el.getBoundingClientRect().top));
    });

    test("is clear of the home indicator with the tab bar there, and once it has gone", async ({ page }) => {
        await safeArea(page, 34);
        await gotoHydrated(page, `${LAB}?tabs`);
        await settled(page);
        expect(await bottomOf(page)).toBe(PHONE.height - 98);
        expect(await paddingBottom(page)).toBe(12);
        await page.getByRole("button", { name: "Hide or show the tabs" }).click();
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height);
        await expect.poll(() => paddingBottom(page)).toBe(34);
    });

    test("follows a tab bar that slides away and back, on every frame", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?tabs`);
        await settled(page);
        for (const end of [PHONE.height, PHONE.height - 64]) {
            const seen = await page.evaluate(async () => {
                const own = document.querySelector("[role='group'][aria-label='Form']")!;
                const nav = document.querySelector("nav[data-position='fixed']")!;
                const button = [...document.querySelectorAll("button")].find((el) => el.textContent?.includes("Hide or show"))!;
                button.click();
                const frames: { at: number; gap: number }[] = [];
                const start = performance.now();
                while (performance.now() - start < 500) {
                    await new Promise((done) => requestAnimationFrame(done));
                    const at = own.getBoundingClientRect().bottom;
                    frames.push({ at, gap: Math.abs(Math.min(nav.getBoundingClientRect().top, innerHeight) - at) });
                }
                return frames;
            });
            expect(new Set(seen.map(({ at }) => Math.round(at))).size, "It moved in steps").toBeGreaterThan(3);
            // At most one frame behind the tab bar: 64px in 300ms is under 12px in a slow frame.
            expect(Math.max(...seen.slice(2).map((frame) => frame.gap))).toBeLessThan(24);
            expect(Math.round(seen.at(-1)!.at)).toBe(end);
        }
    });

    test("without motion, and at a width where the tab bar is not rendered", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await gotoHydrated(page, `${LAB}?tabs=phone`);
        await settled(page);
        await page.getByRole("button", { name: "Hide or show the tabs" }).click();
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height);
        await page.getByRole("button", { name: "Hide or show the tabs" }).click();
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height - 64);

        await page.setViewportSize({ width: 800, height: PHONE.height });
        await expect(tabs(page)).toBeHidden();
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height);
        await page.setViewportSize(PHONE);
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height - 64);
    });

    test("one that appears later, and goes again", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?tabs=late`);
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height);
        const toggle = page.getByRole("button", { name: "Add or remove the tabs" });
        await toggle.click();
        await expect(tabs(page)).toBeVisible();
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height - 64);
        await toggle.click();
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height);
    });

    test("a floating one: on top of the capsule", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?tabs=floating`);
        await settled(page);
        expect(await bottomOf(page)).toBe(PHONE.height - 84);
    });

    test("the keyboard: on its edge, with the room it takes past the tab bar, and back", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?tabs`);
        await settled(page);
        const rest = await pageState(page);
        await visualViewport(page, ABOVE_KEYBOARD, 0);
        await expect.poll(() => bottomOf(page)).toBe(ABOVE_KEYBOARD);
        expect((await pageState(page)).height).toBe(rest.height + KEYBOARD - 64);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const last = await page.getByLabel("Field 14").evaluate((el) => el.getBoundingClientRect().bottom);
        expect(last).toBeLessThanOrEqual(await bar(page).evaluate((el) => el.getBoundingClientRect().top));
        const before = await pageState(page);
        for (const offsetTop of [100, KEYBOARD - 20, 0]) {
            await visualViewport(page, ABOVE_KEYBOARD, offsetTop);
            expect(await pageState(page), `panned ${offsetTop}px`).toEqual(before);
        }
        await visualViewport(page, PHONE.height, 0);
        await expect.poll(() => bottomOf(page)).toBe(PHONE.height - 64);
    });

    test("in a sheet over the tab bar it does nothing", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?tabs`);
        await page.getByRole("button", { name: "Open the sheet" }).click();
        const inSheet = page.getByRole("group", { name: "Sheet form" });
        await expect(inSheet).toBeVisible();
        await expect.poll(() => inSheet.evaluate((el) => el.style.getPropertyValue("--actionbar-overlay"))).toBe("0px");
        const sheet = page.getByRole("dialog", { name: "A sheet over the tabs" });
        await expect
            .poll(() =>
                inSheet.evaluate(
                    (el) =>
                        Math.round(
                            el.closest("[data-bottom-sheet-content]")!.getBoundingClientRect().bottom -
                                el.getBoundingClientRect().bottom,
                        ),
                ),
            )
            .toBe(16);
        await expect(sheet).toBeVisible();
    });
});
