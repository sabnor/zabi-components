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
