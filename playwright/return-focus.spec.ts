import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * G6. `returnFocus` in a real browser, on /chaos-lab/modal-overlays: focus
 * that the browser itself moves (to `<body>` when a focused node is removed),
 * the focus ring, and scrolling the target into view.
 */

const LAB = "/chaos-lab/modal-overlays";
test.use({ viewport: { width: 1280, height: 800 } });

const active = (page: Page) =>
    page.evaluate(() => {
        const element = document.activeElement;
        return element ? `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}:${element.textContent?.trim()}` : null;
    });

test("a row that was added takes focus when the modal closes, with the keyboard focus ring", async ({ page }) => {
    await gotoHydrated(page, LAB);
    await page.getByTestId("new-trip").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "New trip" })).toBeVisible();
    await page.keyboard.type("Faro");
    await page.getByTestId("trip-add").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const added = page.getByRole("link", { name: "Faro" });
    await expect(added).toBeFocused();
    expect(await added.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
});

test("closed without adding, the target is the last row all the same; Escape reports escape", async ({ page }) => {
    await gotoHydrated(page, LAB);
    await page.getByTestId("new-trip").click();
    await expect(page.getByRole("dialog", { name: "New trip" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Porto" })).toBeFocused();
    await expect(page.getByTestId("last-close")).toHaveText("Last close: escape");
});

test("deleting a row: focus goes to the next row, then the one before, then the heading; never to body", async ({
    page,
}) => {
    await gotoHydrated(page, LAB);
    const confirm = () => page.getByRole("alertdialog", { name: "Delete this trip?" });

    await page.getByTestId("trip-delete-1").click();
    await expect(confirm()).toBeVisible();
    await confirm().getByRole("button", { name: "Delete" }).click();
    await expect(confirm()).toHaveCount(0);
    await expect(page.getByTestId("trip-link-1")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Porto" })).toBeFocused();

    await page.getByTestId("trip-delete-2").click();
    await expect(confirm()).toBeVisible();
    await confirm().getByRole("button", { name: "Delete" }).click();
    await expect(confirm()).toHaveCount(0);
    // No row is left: the heading of the list, which has tabindex="-1".
    await expect(page.locator("#trips-heading")).toBeFocused();
    expect(await active(page)).toBe("h1#trips-heading:Trips");
});

test("cancelling the confirmation goes to the neighbour too, since the prop says so", async ({ page }) => {
    await gotoHydrated(page, LAB);
    await page.getByTestId("trip-delete-1").click();
    const confirm = page.getByRole("alertdialog", { name: "Delete this trip?" });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(confirm).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Porto" })).toBeFocused();
});
