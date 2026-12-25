import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** Controls inside a Card with `onclick`, on /chaos-lab/card: what the browser makes of a key and of a label. */

const counts = async (page: Page, card: number, inside: number) => {
    await expect(page.getByTestId("inner-count")).toHaveText(String(inside));
    await expect(page.getByTestId("card-count")).toHaveText(String(card));
};

test.beforeEach(async ({ page }) => gotoHydrated(page, "/chaos-lab/card"));

test("a press or a key on a control inside is that control's alone", async ({ page }) => {
    const card = page.getByTestId("card");
    const save = card.getByRole("button", { name: "Save" });
    await save.click();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await counts(page, 0, 3);
    await card.getByRole("textbox").click();
    await page.keyboard.type("a b");
    await page.keyboard.press("Enter");
    await expect(card.getByRole("textbox")).toHaveValue("a b");
    await card.getByText("Follow").click();
    await counts(page, 0, 4);
    await card.getByRole("button", { name: "In a shadow root" }).click();
    await page.keyboard.press("Enter");
    await counts(page, 0, 6);
    await card.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("menuitem", { name: "Archive" }).click();
    await counts(page, 0, 7);
});

test("a press on the padding of an open list is the list's", async ({ page }) => {
    await page.getByTestId("card").getByRole("combobox", { name: "Town" }).click();
    const panel = page.locator("[data-float-layer] > *").first();
    await expect(panel).toBeVisible();
    const box = (await panel.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 3);
    await page.mouse.click(box.x + 3, box.y + box.height / 2);
    await counts(page, 0, 0);
});

test("the card itself answers a press on its content, and Enter and Space", async ({ page }) => {
    await page.getByTestId("text").click();
    await page.getByTestId("card").focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await counts(page, 3, 0);
});
