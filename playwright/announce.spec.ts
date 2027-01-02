import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `announce` (G38): the message is in a live region the browser exposes, in
 * the modal that is open, and nothing on the page moves for it. What a screen
 * reader says is not tested here.
 */

const REGION = "[data-zabi-announce]";

/** Every box in the page but the regions' own, with the lines and margins an extra child would add. */
const boxes = (page: Page) =>
    page.evaluate((region) => {
        const list = [...document.querySelectorAll<HTMLElement>("body *")].filter((element) => !element.closest(region) && !element.closest("script, style, vite-error-overlay"));
        return list.map((element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return [element.tagName, x, y, width, height, style.marginBlockEnd, style.borderBottomWidth, style.borderTopWidth].join(" ");
        });
    }, REGION);

const settle = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));

test.beforeEach(async ({ page }) => {
    await gotoHydrated(page, "/chaos-lab/announce");
});

test("a component that mounts with something to say is heard", async ({ page }) => {
    await expect(page.locator(`body > ${REGION}`)).toHaveText("The game has started");
});

test("on the page: in the body, twice for two presses, and nothing moves", async ({ page }) => {
    // The body spaces its children too, as an app's own might.
    await page.evaluate(() => document.body.classList.add(...document.querySelector<HTMLElement>("main")!.dataset.spaced!.split(" ")));
    await expect(page.locator(REGION)).toHaveCount(0, { timeout: 20_000 });
    const before = await boxes(page);
    const button = page.getByRole("button", { name: "Lose the connection" });
    await button.click();
    await button.click();
    const region = page.getByRole("log");
    await expect(region.getByText("Connection lost")).toHaveCount(2);
    await expect(region).toHaveAttribute("aria-live", "assertive");
    await settle(page);
    expect(await boxes(page)).toEqual(before);
    const size = await region.boundingBox();
    expect([size!.width, size!.height]).toEqual([1, 1]);
    await expect(page.locator(REGION)).toHaveCount(0, { timeout: 20_000 });
});

test("in an open Modal: inside it, and nothing in it moves", async ({ page }) => {
    await page.getByRole("button", { name: "Open the modal" }).click();
    const modal = page.getByRole("dialog", { name: "A round" });
    await expect(modal).toBeVisible();
    await expect(page.locator(REGION)).toHaveCount(0, { timeout: 20_000 });
    await settle(page);
    const before = await boxes(page);
    await modal.getByRole("button", { name: "Answer" }).click();
    await expect(modal.getByRole("log").getByText("Wrong answer")).toHaveCount(1);
    await settle(page);
    expect(await boxes(page)).toEqual(before);
});

test("said by the press that closes the Modal: in the page, not in what is sliding out", async ({ page }) => {
    await page.getByRole("button", { name: "Open the modal" }).click();
    await page.getByRole("button", { name: "Save and close" }).click();
    await expect(page.locator(`body > ${REGION}`).getByText("Round saved")).toHaveCount(1);
    await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("in a native dialog, which makes the rest of the page inert", async ({ page }) => {
    await page.getByRole("button", { name: "Open the native dialog" }).click();
    const dialog = page.getByRole("dialog", { name: "Native" });
    await dialog.getByRole("button", { name: "Say it" }).click();
    await expect(dialog.getByRole("log").getByText("Heard in here")).toHaveCount(1);
});
