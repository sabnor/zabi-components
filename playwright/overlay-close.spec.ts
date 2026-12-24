import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";
import { touchDrag } from "./helpers/touch";

/**
 * What may close an overlay, on /chaos-lab/overlay-close: `onbeforeclose`
 * (G26) under a finger and with the browser's own focus.
 */

const LAB = "/chaos-lab/overlay-close";
const PHONE = { width: 375, height: 740 };

const sheet = (page: Page) => page.getByTestId("note-sheet");
const grip = (page: Page) => sheet(page).locator("[data-sheet-grip]");
const question = (page: Page) => page.getByRole("alertdialog", { name: "Leave without saving?" });
const state = (page: Page) => page.getByTestId("note-state");

async function centre(page: Page) {
    const box = (await grip(page).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
const top = async (page: Page) => Math.round((await sheet(page).boundingBox())!.y);
async function settled(page: Page) {
    await expect.poll(() => sheet(page).evaluate((element) => element.getAnimations().length)).toBe(0);
}

async function open(page: Page) {
    await gotoHydrated(page, LAB);
    await page.getByTestId("open-note").click();
    await expect(sheet(page)).toBeVisible();
    await settled(page);
}

test.describe("on a phone", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: PHONE });

    test("a refused swipe springs back to where the sheet was, and the text is still there", async ({ page }) => {
        await open(page);
        await sheet(page).locator("textarea").fill("Milk");
        const before = await top(page);
        const from = await centre(page);
        await touchDrag(page, from, { x: from.x, y: from.y + 300 });
        await expect(question(page)).toBeVisible();
        await settled(page);
        expect(await top(page)).toBe(before);

        await question(page).getByRole("button", { name: "Keep writing" }).click();
        await expect(question(page)).toHaveCount(0);
        await expect(sheet(page)).toBeVisible();
        await expect(sheet(page).locator("textarea")).toHaveValue("Milk");
        expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    });

    test("with nothing typed the swipe closes it at once", async ({ page }) => {
        await open(page);
        const from = await centre(page);
        await touchDrag(page, from, { x: from.x, y: from.y + 300 });
        await expect(sheet(page)).toHaveCount(0);
        await expect(state(page)).toHaveText("Last close: swipe. Asked: 0.");
    });
});

test("a press on the backdrop asks; Leave closes both and focus is back on the opener", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page);
    await sheet(page).locator("textarea").fill("Milk");
    await page.mouse.click(20, 60);
    await expect(question(page)).toBeVisible();
    await question(page).getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(question(page)).toHaveCount(0);
    await expect(state(page)).toHaveText("Last close: backdrop. Asked: 1.");
    await expect(page.getByTestId("open-note")).toBeFocused();
});

test("Escape in the question goes back to the sheet, with focus in it", async ({ page }) => {
    await open(page);
    await sheet(page).locator("textarea").fill("Milk");
    await page.keyboard.press("Escape");
    await expect(question(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(question(page)).toHaveCount(0);
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page).locator("textarea")).toBeFocused();
});
