import { expect, test, type CDPSession, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * G47. On a phone the dialog's confirm button can land where the button that
 * opened it was: the second half of a double tap must not confirm.
 */

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

const LAB = "/chaos-lab/double-press";
const dialog = (page: Page) => page.getByRole("alertdialog");
const confirmButton = (page: Page) => dialog(page).getByRole("button", { name: "Delete" });
const cancelButton = (page: Page) => dialog(page).getByRole("button", { name: "Cancel" });
const confirmed = (page: Page) => page.getByTestId("confirmed");

/** Where the confirm button comes to rest. The dialog is opened with the keyboard, and closed again. */
async function start(page: Page, query = "", button = confirmButton) {
    await gotoHydrated(page, `${LAB}${query}`);
    await page.getByTestId("elsewhere").focus();
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
    await dialog(page).evaluate((panel) => Promise.all(panel.getAnimations().map((animation) => animation.finished)));
    const box = (await button(page).boundingBox())!;
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    const spot = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    expect(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('[data-testid="same-spot"]'), spot)).toBe(true);
    await page.evaluate(() => {
        const taps: number[] = ((window as unknown as { taps: number[] }).taps = []);
        window.addEventListener("click", (event) => taps.push(event.timeStamp), true);
    });
    return spot;
}

/** Two taps, the second one sent at its time whether or not the page is done with the first, and held for `hold`. */
async function tapTwice(cdp: CDPSession, { x, y }: { x: number; y: number }, gap: number, hold = 0) {
    const tap = async (held = 0) => {
        const down = cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        if (held) await new Promise((resolve) => setTimeout(resolve, held));
        const up = cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await Promise.all([down, up]);
    };
    const first = tap();
    await new Promise((resolve) => setTimeout(resolve, gap));
    await Promise.all([first, tap(hold)]);
}
const clicks = (page: Page) => page.evaluate(() => (window as unknown as { taps: number[] }).taps);

async function expectStillAsking(page: Page) {
    await expect.poll(async () => (await clicks(page)).length).toBe(2);
    await page.waitForTimeout(300);
    await expect(confirmed(page)).toHaveText("0");
    // The one is the Escape of start(): the tap has not closed it by the backdrop either, which it can hit while the sheet slides up.
    await expect(page.getByTestId("cancelled")).toHaveText("1");
    await expect(dialog(page)).toBeVisible();
    await expect(cancelButton(page)).toBeFocused();
}

for (const [gap, query] of [
    [170, ""],
    [300, ""],
    [480, ""],
    [170, "?if"],
    [300, "?if&variant=warning"],
    [480, "?if"],
    [300, "?variant=info"],
    [300, "?variant=warning"],
] as const) {
    test(`two taps ${gap}ms apart at one spot do not confirm; a third does (${query || "danger"})`, async ({ page }) => {
        const spot = await start(page, query);
        await tapTwice(await page.context().newCDPSession(page), spot, gap);
        await expectStillAsking(page);
        await page.waitForTimeout(400);
        await page.touchscreen.tap(spot.x, spot.y);
        await expect(confirmed(page)).toHaveText("1");
        await expect(dialog(page)).toHaveCount(0);
    });
}

for (const gap of [60, 170, 300, 480]) {
    test(`a slow phone: two taps ${gap}ms apart do not confirm`, async ({ page }) => {
        const spot = await start(page);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
        await tapTwice(cdp, spot, gap);
        await expectStillAsking(page);
    });
}

test("a dialog that is painted late counts from the paint", async ({ page }) => {
    const spot = await start(page);
    // The page is busy for 700ms once the dialog is in it, and shows it after that.
    await page.evaluate(() => {
        new MutationObserver((_, observer) => {
            if (!document.querySelector('[role="alertdialog"]')) return;
            observer.disconnect();
            const until = performance.now() + 700;
            while (performance.now() < until);
        }).observe(document.body, { childList: true, subtree: true });
    });
    await tapTwice(await page.context().newCDPSession(page), spot, 900);
    const [first, second] = await expect.poll(() => clicks(page)).toHaveLength(2).then(() => clicks(page));
    expect(second - first).toBeGreaterThan(600);
    await expectStillAsking(page);
});

test("opened from elsewhere, a tap on confirm counts at once", async ({ page }) => {
    const spot = await start(page);
    await page.getByTestId("elsewhere").tap();
    await expect(dialog(page)).toBeAttached();
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
    await page.touchscreen.tap(spot.x, spot.y);
    await expect(confirmed(page)).toHaveText("1");
    const [first, second] = await clicks(page);
    expect(second - first).toBeLessThan(500);
});

test("Enter, and a click without a pointer, confirm at once after a tap at the same spot", async ({ page }) => {
    const spot = await start(page);
    await page.touchscreen.tap(spot.x, spot.y);
    await confirmButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(confirmed(page)).toHaveText("1");
    await expect(dialog(page)).toHaveCount(0);
    await page.touchscreen.tap(spot.x, spot.y);
    await confirmButton(page).evaluate((button: HTMLElement) => button.click());
    await expect(confirmed(page)).toHaveText("2");
    const times = await clicks(page);
    expect(times[1] - times[0]).toBeLessThan(500);
    expect(times[3] - times[2]).toBeLessThan(500);
});

for (const [name, width, reducedMotion] of [
    ["a tablet", 820, "no-preference"],
    ["a phone", 390, "no-preference"],
    ["a phone with reduced motion", 390, "reduce"],
] as const) {
    test.describe(`an opener that waits 150ms, on ${name}`, () => {
        test.use({ viewport: { width, height: 812 }, contextOptions: { reducedMotion } });

        test("the second tap began before the dialog opened: it does not confirm", async ({ page }) => {
            const spot = await start(page, "?wait=150");
            await tapTwice(await page.context().newCDPSession(page), spot, 120, 105);
            await expectStillAsking(page);
            await page.waitForTimeout(400);
            await page.touchscreen.tap(spot.x, spot.y);
            await expect(confirmed(page)).toHaveText("1");
        });

        test("the second tap began just after it opened", async ({ page }) => {
            const spot = await start(page, "?wait=150");
            await tapTwice(await page.context().newCDPSession(page), spot, 230, 60);
            await expectStillAsking(page);
        });
    });
}

test("after an ignored tap Enter does not confirm: focus has stayed on Cancel", async ({ page }) => {
    const spot = await start(page);
    await tapTwice(await page.context().newCDPSession(page), spot, 300);
    await expectStillAsking(page);
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toHaveCount(0);
    await expect(confirmed(page)).toHaveText("0");
});

for (const gap of [170, 400]) {
    test(`two taps ${gap}ms apart where Cancel lands leave the question open; a third cancels`, async ({ page }) => {
        const spot = await start(page, "", cancelButton);
        await tapTwice(await page.context().newCDPSession(page), spot, gap);
        await expectStillAsking(page);
        await page.waitForTimeout(400);
        await page.touchscreen.tap(spot.x, spot.y);
        await expect(dialog(page)).toHaveCount(0);
        await expect(page.getByTestId("cancelled")).toHaveText("2");
    });
}
