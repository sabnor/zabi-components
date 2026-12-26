import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";

/** ChipGroup's `clearable` on /chaos-lab/chip-group-clearable: one choice that a press on it takes back. */

const LAB = "/chaos-lab/chip-group-clearable";

const chip = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
const sent = (page: Page) => page.getByTestId("form").evaluate((form) => new FormData(form as HTMLFormElement).getAll("distance"));
/** Every place that says what is chosen, together. */
async function expectChosen(page: Page, value: string | undefined) {
    await expect(page.getByTestId("value")).toHaveText(value ?? "none");
    await expect(page.getByTestId("form").locator("input:checked")).toHaveCount(value ? 1 : 0);
    expect(await sent(page)).toEqual(value ? [value] : []);
}

test("a press and Space choose, replace and clear; Tab reaches every chip", async ({ page }) => {
    await gotoHydrated(page, LAB);
    await expect(page.getByRole("group", { name: "Distance" })).toBeVisible();
    await chip(page, "5 km").click();
    await expectChosen(page, undefined);
    await chip(page, "1 km").click();
    await expectChosen(page, "1");
    await page.keyboard.press("Tab");
    await expect(chip(page, "5 km")).toBeFocused();
    await page.keyboard.press("Space");
    await expectChosen(page, "5");
    await page.keyboard.press("Space");
    await expectChosen(page, undefined);
    await expect(page.getByTestId("calls")).toHaveText("undefined 1 5 undefined");
});

test("in a row the new choice comes into view, and clearing it moves nothing", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const row = page.getByRole("group", { name: "Area" });
    await page.getByRole("button", { name: "Set Area 12" }).click();
    await expect(chip(page, "Area 12")).toBeInViewport({ ratio: 1 });
    await expect.poll(() => row.evaluate((element) => element.scrollLeft)).toBeGreaterThan(100);
    await chip(page, "Area 12").click();
    await expect(row.locator("input:checked")).toHaveCount(0);
    expect(await row.evaluate((element) => element.scrollLeft)).toBeGreaterThan(100);
});

for (const [what, presses, value, calls] of [
    ["another chip", ["10 km"], "10", "10"],
    ["the chosen chip", ["5 km"], undefined, "undefined"],
    ["the chosen chip and then another", ["5 km", "1 km"], "1", "1"],
    ["two others, both ticked until then", ["1 km", "10 km"], "10", "10"],
] as const) {
    test(`before hydration, a press on ${what} is kept as one choice and reported once`, async ({ page }) => {
        const release = await holdScripts(page);
        await page.goto(LAB, { waitUntil: "commit" });
        await expect(page.locator("main h1")).toBeVisible();
        for (const name of presses) await chip(page, name).click();
        await release();
        await waitForHydration(page);
        await expectChosen(page, value);
        await expect(page.getByTestId("calls")).toHaveText(calls);
    });
}
