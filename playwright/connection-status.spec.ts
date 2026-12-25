import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * ConnectionStatus (G51) in a browser: what the server sends, where the line
 * is, that the page does not move for it, and what is in the live region of
 * an open dialog. When it says what is in tests/connection-status.test.ts.
 * What a screen reader says is not tested here.
 */

const LAB = "/chaos-lab/connection-status";

const line = (page: Page) => page.getByTestId("line");
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const box = async (page: Page, testid: string) => (await page.getByTestId(testid).boundingBox())!;
/** Every box of the page but the line's own and the live regions'. */
const boxes = (page: Page) =>
    page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("body *")]
            .filter((element) => !element.closest("[data-zabi-announce], [data-testid=line], script, style, vite-error-overlay"))
            .map((element) => {
                const { x, y, width, height } = element.getBoundingClientRect();
                return [element.tagName, x, y, width, height].join(" ");
            }),
    );
/** Counts what is put in a live region from now on. */
const listen = (page: Page) =>
    page.evaluate(() => {
        const heard: string[] = [];
        (window as unknown as { heard: string[] }).heard = heard;
        new MutationObserver((records) => {
            for (const record of records) {
                const target = record.target as Element;
                if (!target.closest?.("[aria-live], [role=status], [role=alert]")) continue;
                for (const node of record.addedNodes) heard.push(`${target.closest('[role="dialog"]') ? "dialog" : "page"}: ${node.textContent}`);
            }
        }).observe(document.body, { childList: true, subtree: true });
    });
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);

test("the server sends no line, and hydration finds nothing to change", async ({ page, request }) => {
    const html = await (await request.get(LAB)).text();
    expect(html).toContain('data-testid="bar"');
    expect(html).not.toContain('data-testid="line"');
    expect(html).not.toContain("No connection");
    const warnings: string[] = [];
    page.on("console", (message) => /hydrat/i.test(message.text()) && warnings.push(message.text()));
    await gotoHydrated(page, LAB);
    await expect(line(page)).toHaveCount(0);
    expect(warnings).toEqual([]);
});

test("the browser goes offline and comes back: told, told once more, gone", async ({ page, context }) => {
    await gotoHydrated(page, LAB);
    await listen(page);
    await context.setOffline(true);
    await expect(line(page)).toHaveText("No connection");
    await context.setOffline(false);
    await expect(line(page)).toHaveText("Connected again");
    await expect(line(page)).toHaveCount(0);
    expect(await heard(page)).toEqual(["page: No connection", "page: Connected again"]);
});

test("under a sticky bar: nothing moves, scrolled or not, and a press goes through", async ({ page }) => {
    await gotoHydrated(page, LAB);
    // Past the docs site's own header, so that the lab's bar is the one at the top.
    await page.evaluate(() => window.scrollTo(0, 64));
    await expect.poll(async () => (await box(page, "bar")).y).toBe(0);
    const before = await boxes(page);
    await press(page, "Drop");
    await expect(line(page)).toBeVisible();
    expect(await boxes(page)).toEqual(before);
    const bar = await box(page, "bar");
    const at = await box(page, "line");
    expect(at.y).toBe(bar.y + bar.height + 8);

    // The line lies over the button; the press is the button's.
    const under = await box(page, "under");
    expect(at.y).toBeLessThan(under.y + under.height);
    await page.mouse.click(at.x + at.width / 2, Math.min(at.y + at.height, under.y + under.height) - 4);
    await expect(page.getByTestId("presses")).toHaveText("1");

    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(async () => (await box(page, "bar")).y).toBe(0);
    expect((await box(page, "line")).y).toBe(at.y);
});

test("with a dialog open: heard once, inside it, and the line is under it", async ({ page }) => {
    await gotoHydrated(page, LAB);
    await press(page, "Open dialog");
    const dialog = page.getByRole("dialog", { name: "A dialog" });
    await expect(dialog).toBeVisible();
    await listen(page);
    await dialog.getByRole("button", { name: "Drop in the dialog" }).click();
    await expect(line(page)).toHaveText("No connection");
    await expect(dialog.getByRole("log").getByText("No connection")).toHaveCount(1);
    await dialog.getByRole("button", { name: "Join in the dialog" }).click();
    await expect(dialog.getByRole("log").getByText("Connected again")).toHaveCount(1);
    await expect(line(page)).toHaveCount(0);
    expect(await heard(page)).toEqual(["dialog: No connection", "dialog: Connected again"]);
});

test.describe("on a phone", () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test("a long text at 200% text wraps inside the screen", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?long`);
        await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
        await press(page, "Drop");
        await expect(line(page)).toContainText("until it is back");
        const at = await box(page, "line");
        expect(at.x).toBeGreaterThanOrEqual(16);
        expect(at.x + at.width).toBeLessThanOrEqual(304);
        expect(await line(page).evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });

    test("keeps clear of the notch, at the top and held sideways", async ({ page, browserName }) => {
        test.skip(browserName !== "chromium", "the insets are set over Chromium's own protocol");
        await gotoHydrated(page, `${LAB}?long`);
        const session = await page.context().newCDPSession(page);
        await session.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 47, left: 44, right: 20 } } as never);
        await press(page, "Drop");
        await expect(line(page)).toBeVisible();
        const at = await box(page, "line");
        expect(at.y).toBe(47 + 56 + 8);
        expect(at.x).toBeGreaterThanOrEqual(44 + 16);
        expect(at.x + at.width).toBeLessThanOrEqual(320 - 20 - 16);
    });
});

test("fades in, and with reduced motion is there at once", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const fades = () => line(page).evaluate((element) => getComputedStyle(element).transitionProperty);
    await press(page, "Drop");
    await expect(line(page)).toBeVisible();
    expect(await fades()).toBe("opacity");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await fades()).toBe("none");
});

test("a page that stood still gets the rest of the delay when it goes on", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const shown = await page.evaluate(async () => {
        const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
        const named = (name: string) => [...document.querySelectorAll("button")].find((button) => button.textContent === name)!;
        named("Drop").click();
        await later(50);
        const until = performance.now() + 1500;
        while (performance.now() < until);
        await later(50);
        const found = !!document.querySelector("[data-testid=line]");
        named("Join").click();
        return found;
    });
    expect(shown).toBe(false);
});

test.describe("a control under the line that has focus", () => {
    for (const [name, viewport, text] of [
        ["at 1280px", { width: 1280, height: 720 }, "100%"],
        ["at 320px and 200% text", { width: 320, height: 568 }, "200%"],
    ] as const) {
        test(`is not covered, and the line is all there, ${name}`, async ({ page }) => {
            await page.setViewportSize(viewport);
            await gotoHydrated(page, `${LAB}?long`);
            await page.evaluate((size) => (document.documentElement.style.fontSize = size), text);
            await listen(page);
            await press(page, "Drop");
            await expect(line(page)).toBeVisible();
            const rest = await box(page, "line");
            // A 24px button in the middle of where the line is, as a page of any kind may have.
            await page.evaluate((at) => {
                const button = document.createElement("button");
                button.dataset.testid = "small";
                button.style.cssText = `position:fixed;left:${at.x + at.width / 2 - 12}px;top:${at.y + 4}px;width:24px;height:24px`;
                document.querySelector("main")!.prepend(button);
                button.focus();
            }, rest);
            const small = await box(page, "small");
            await expect.poll(async () => (await box(page, "line")).y).toBeGreaterThanOrEqual(small.y + small.height + 4);
            const moved = await box(page, "line");
            expect(moved.y + moved.height).toBeLessThanOrEqual(viewport.height);
            await expect(line(page)).toHaveCSS("opacity", "1");

            // Back when the focus is elsewhere, and never read again.
            await page.getByRole("button", { name: "Open dialog" }).focus();
            await expect.poll(async () => (await box(page, "line")).y).toBe(rest.y);
            expect(await heard(page)).toHaveLength(1);
        });
    }

    test("that scrolls in under it is not covered either", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await press(page, "Drop");
        await expect(line(page)).toBeVisible();
        const rest = await box(page, "line");
        const button = page.getByRole("button", { name: "Browser" });
        await button.evaluate((element) => {
            element.style.marginInline = "auto";
            element.focus();
        });
        const from = (await button.boundingBox())!;
        await page.evaluate((by) => window.scrollBy(0, by), from.y - rest.y - 4);
        await expect
            .poll(async () => (await box(page, "line")).y - (await button.boundingBox())!.y - (await button.boundingBox())!.height)
            .toBeGreaterThanOrEqual(4);
    });

    test("does not move the line when it is too tall to be hidden", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await press(page, "Drop");
        await expect(line(page)).toBeVisible();
        const rest = await box(page, "line");
        await page.evaluate((at) => {
            const field = document.createElement("textarea");
            field.style.cssText = `position:fixed;left:${at.x}px;top:${at.y + 4}px;width:${at.width}px;height:300px`;
            document.querySelector("main")!.prepend(field);
            field.focus();
        }, rest);
        // Two frames: the line is placed in the one after the focus.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        expect((await box(page, "line")).y).toBe(rest.y);
    });
});

test("at 200% text the line is below a bar set in rem", async ({ page }) => {
    await gotoHydrated(page, "/components/ConnectionStatus");
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await press(page, "Drop the channel");
    const shown = page.locator('main [data-status="lost"]');
    await expect(shown).toBeVisible();
    const bar = (await page.getByText("Game 4", { exact: true }).boundingBox())!;
    expect((await shown.boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height);
});
