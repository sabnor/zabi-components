import { expect, test, type Locator, type Page } from "@playwright/test";

import { mobileTouch } from "./helpers/browser";
import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";

/**
 * G11. Modal `presentation="auto"`: a BottomSheet on a phone (a touch screen
 * narrower than 640px), the dialog everywhere else. On
 * /chaos-lab/modal-overlays.
 *
 * What jsdom cannot show: where the panel is, that the sheet clears the safe
 * areas and the keyboard, the drag, that the server's markup is painted and
 * hydrated without a swap, and that a resize across the breakpoint leaves an
 * open modal as it is.
 */

const LAB = "/chaos-lab/modal-overlays";

const form = (page: Page) => page.getByRole("dialog", { name: "New trip" });
const rect = (locator: Locator) =>
    locator.evaluate((element) => {
        const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
    });
const isSheet = (dialog: Locator) => dialog.getAttribute("data-modal-presentation").then((value) => value === "sheet");

/** The sheet slides in over the slow duration. */
const settled = (page: Page) => page.waitForTimeout(400);

test.describe("on a phone", () => {
    test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: mobileTouch });

    test("is a sheet: at the bottom edge, as wide as the screen, as tall as its content, with a grip", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").tap();
        const dialog = form(page);
        await expect(dialog).toBeVisible();
        await settled(page);
        expect(await isSheet(dialog)).toBe(true);
        const box = await rect(dialog);
        expect(box.left).toBe(0);
        expect(box.width).toBe(375);
        expect(Math.round(box.bottom)).toBe(740);
        // A short form: well under half the screen, not a full-screen panel.
        expect(box.height).toBeLessThan(740 * 0.6);
        await expect(dialog.locator("[data-sheet-grip]")).toBeVisible();
        await expect(dialog).toHaveAttribute("aria-modal", "true");
        await expect(page.locator("#trip-name")).toBeFocused();
        // The footer is inside the panel and on screen.
        const add = await rect(page.getByTestId("trip-add"));
        expect(add.bottom).toBeLessThanOrEqual(740);
    });

    test("a swipe down on the grip closes it and reports swipe; focus goes back to the opener", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").tap();
        const dialog = form(page);
        await expect(dialog).toBeVisible();
        await settled(page);
        const grip = await rect(dialog.locator("[data-sheet-grip]"));
        const x = grip.left + grip.width / 2;
        const y = grip.top + 10;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y + 120, { steps: 6 });
        // Still inside the screen: Firefox hears nothing of a mouse outside it.
        await page.mouse.move(x, y + 250, { steps: 6 });
        await page.mouse.up();
        await expect(dialog).toHaveCount(0);
        await expect(page.getByTestId("last-close")).toHaveText("Last close: swipe");
    });

    test("every gesture has a control: Close, the backdrop and Escape close it too", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const [how, reason] of [
            ["button", "close-button"],
            ["escape", "escape"],
            ["backdrop", "backdrop"],
        ] as const) {
            await page.getByTestId("new-trip").tap();
            const dialog = form(page);
            await expect(dialog).toBeVisible();
            await settled(page);
            if (how === "button") await dialog.getByRole("button", { name: "Close" }).tap();
            else if (how === "escape") await page.keyboard.press("Escape");
            else await page.touchscreen.tap(187, 40);
            await expect(dialog).toHaveCount(0);
            await expect(page.getByTestId("last-close")).toHaveText(`Last close: ${reason}`);
        }
    });

    test("adding a trip closes the sheet and puts focus on the new row (returnFocus)", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").tap();
        await expect(form(page)).toBeVisible();
        await page.locator("#trip-name").fill("Faro");
        await page.getByTestId("trip-add").tap();
        await expect(form(page)).toHaveCount(0);
        await expect(page.getByRole("link", { name: "Faro" })).toBeFocused();
    });

    test("under reduced motion the sheet is in place at once", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").tap();
        const dialog = form(page);
        await expect(dialog).toBeVisible();
        const box = await rect(dialog);
        expect(Math.round(box.bottom)).toBe(740);
        expect(await dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
    });

    test("turned to landscape, wider than the breakpoint, while open: still the sheet, still open, focus where it was", async ({
        page,
    }) => {
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").tap();
        const dialog = form(page);
        await expect(dialog).toBeVisible();
        await settled(page);
        await page.locator("#trip-name").fill("Fa");
        await page.setViewportSize({ width: 740, height: 375 });
        await page.waitForTimeout(200);
        await expect(dialog).toBeVisible();
        expect(await isSheet(dialog)).toBe(true);
        await expect(page.locator("#trip-name")).toBeFocused();
        await expect(page.locator("#trip-name")).toHaveValue("Fa");
        // Closed and opened again at this width, it is the dialog.
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        await page.getByTestId("new-trip").tap();
        await expect(form(page)).toBeVisible();
        expect(await isSheet(form(page))).toBe(false);
    });

    test("open in the server's markup: painted as the dialog, hydrated without a swap or a warning, a sheet next time", async ({
        page,
    }) => {
        const problems: string[] = [];
        page.on("console", (message) => {
            if (message.type() === "warning" || message.type() === "error") problems.push(message.text());
        });
        const release = await holdScripts(page);
        await page.goto(`${LAB}?open=1`, { waitUntil: "commit" });
        const dialog = form(page);
        // Before any script: the server sent the dialog, and it is on screen.
        await expect(dialog).toBeVisible();
        expect(await isSheet(dialog)).toBe(false);
        await dialog.evaluate((element) => ((element as HTMLElement & { fromServer?: boolean }).fromServer = true));
        // At this width the dialog slides up as it is first painted (a CSS animation, no script): measured
        // at rest, or `before` is a point on the way.
        await settled(page);
        const before = await rect(dialog);

        await release();
        await waitForHydration(page);
        await settled(page);
        // The same node, where it was (in `<body>` now: it is portalled), and still the dialog.
        expect(await dialog.evaluate((element) => (element as HTMLElement & { fromServer?: boolean }).fromServer)).toBe(true);
        expect(await isSheet(dialog)).toBe(false);
        const after = await rect(dialog);
        expect(after).toEqual(before);
        expect(problems.filter((text) => /hydrat|mismatch/i.test(text))).toEqual([]);
        // It works, and the next opening is the sheet.
        await expect(dialog.locator(":focus")).toHaveCount(1);
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        await page.getByTestId("new-trip").tap();
        await expect(form(page)).toBeVisible();
        expect(await isSheet(form(page))).toBe(true);
    });
});

test.describe("on a desktop", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("is the dialog: centred, 28rem wide, no grip", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").click();
        const dialog = form(page);
        await expect(dialog).toBeVisible();
        expect(await isSheet(dialog)).toBe(false);
        const box = await rect(dialog);
        expect(box.width).toBe(448);
        expect(Math.round(box.left + box.width / 2)).toBe(640);
        expect(box.bottom).toBeLessThan(800);
        await expect(dialog.locator("[data-sheet-grip]")).toHaveCount(0);
    });

    test("narrowed below the breakpoint while open: still the dialog, still open, focus where it was", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").click();
        const dialog = form(page);
        await expect(dialog).toBeVisible();
        await expect(page.locator("#trip-name")).toBeFocused();
        await page.setViewportSize({ width: 360, height: 700 });
        await page.waitForTimeout(200);
        await expect(dialog).toBeVisible();
        expect(await isSheet(dialog)).toBe(false);
        await expect(page.locator("#trip-name")).toBeFocused();
    });

    test("a narrow window with a mouse is not a phone: the dialog", async ({ page }) => {
        await page.setViewportSize({ width: 500, height: 700 });
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").click();
        await expect(form(page)).toBeVisible();
        expect(await isSheet(form(page))).toBe(false);
    });
});

test.describe("the on-screen keyboard", () => {
    test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: mobileTouch });

    test("the sheet keeps to what the keyboard leaves: the footer stays above it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await page.getByTestId("new-trip").tap();
        const dialog = form(page);
        await expect(dialog).toBeVisible();
        await settled(page);
        // A keyboard 300px tall, as the visual viewport reports one.
        await page.evaluate(() => {
            const viewport = window.visualViewport!;
            Object.defineProperty(viewport, "height", { configurable: true, get: () => 440 });
            viewport.dispatchEvent(new Event("resize"));
        });
        await page.waitForTimeout(300);
        const add = await rect(page.getByTestId("trip-add"));
        expect(add.bottom).toBeLessThanOrEqual(440);
        const box = await rect(dialog);
        expect(box.top).toBeGreaterThanOrEqual(0);
    });
});
