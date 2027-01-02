import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";

/** Select with an option of the app's own whose value is "": what the browser's select does with it. */
const LAB = "/chaos-lab/select-empty-option";

const native = (page: Page, id: string) => page.getByTestId(id).locator("select");
const trigger = (page: Page, id: string) => page.getByTestId(id).locator('button[aria-haspopup="listbox"]');
const chosen = (page: Page, id: string) =>
    native(page, id).evaluate((node: HTMLSelectElement) => [node.selectedOptions[0]?.text.trim(), node.options.length, [...node.options].filter((option) => option.value === "").length]);
const sent = (page: Page) => page.getByTestId("form").evaluate((form: HTMLFormElement) => Object.fromEntries(new FormData(form)));

test("shows the option, hydrates with nothing to say, and gives it as an empty text", async ({ page }) => {
    const warnings: string[] = [];
    page.on("console", (message) => {
        if (/hydrat/i.test(message.text())) warnings.push(message.text());
    });
    await gotoHydrated(page, LAB);
    expect(await chosen(page, "popover")).toEqual(["None", 3, 1]);
    // Not the first in the list, and no value at all: still the one shown.
    expect(await chosen(page, "last")).toEqual(["None", 3, 1]);
    await expect(trigger(page, "last")).toHaveText("None");
    expect(await chosen(page, "without")).toEqual(["Select an option", 3, 1]);
    const colour = (id: string) => trigger(page, id).locator("span").first().evaluate((node) => getComputedStyle(node).color);
    expect(await colour("popover")).toBe(await colour("sheet"));
    expect(await colour("popover")).not.toBe(await colour("without"));
    await expect(page.getByTestId("log")).toHaveText("");

    await trigger(page, "sheet").click();
    await page.locator('button[role="option"]', { hasText: "None" }).click();
    await expect(trigger(page, "sheet")).toHaveText("None");
    await native(page, "native").selectOption("");
    await expect(page.getByTestId("log")).toHaveText('sheet="" native=""');
    expect(await sent(page)).toMatchObject({ popover: "", sheet: "", native: "", last: "" });
    expect(warnings).toEqual([]);
});

test("comes with options that arrive later", async ({ page }) => {
    await gotoHydrated(page, LAB);
    expect(await chosen(page, "late")).toEqual(["Select an option", 1, 1]);
    await page.getByRole("button", { name: "Load options" }).click();
    await expect(trigger(page, "late")).toHaveText("None");
    expect(await chosen(page, "late")).toEqual(["None", 3, 1]);
    await expect(page.getByTestId("log")).toHaveText("");
});

test("a form reset puts it back", async ({ page }) => {
    await gotoHydrated(page, LAB);
    for (const id of ["popover", "last"]) {
        await trigger(page, id).click();
        await page.locator('button[role="option"]', { hasText: "Beta" }).click();
        await expect(trigger(page, id)).toHaveText("Beta");
    }
    await page.getByRole("button", { name: "Reset" }).click();
    for (const id of ["popover", "last"]) {
        await expect(trigger(page, id)).toHaveText("None");
        await expect.poll(() => chosen(page, id)).toEqual(["None", 3, 1]);
    }
    await expect(page.getByTestId("log")).toHaveText('popover="b" last="b" popover="" last=undefined');
});

test("chosen before the scripts arrive, it is the value", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto(LAB, { waitUntil: "commit" });
    await native(page, "sheet").selectOption("");
    await release();
    await waitForHydration(page);
    await expect(trigger(page, "sheet")).toHaveText("None");
    await expect(page.getByTestId("log")).toHaveText('sheet=""');
});

test("required, and a disabled empty option, answer and are sent as in 10.0.0", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const missing = (id: string) => native(page, id).evaluate((node: HTMLSelectElement) => node.validity.valueMissing);
    for (const id of ["first", "later"]) {
        expect(await missing(`${id}-empty`), id).toBe(false);
        await expect(trigger(page, `${id}-empty`)).toHaveText("None");
        expect(await missing(`${id}-none`), id).toBe(true);
        await expect(trigger(page, `${id}-none`)).toHaveText("Select an option");
    }
    await expect(trigger(page, "disabled")).toHaveText("Select an option");
    // Sent, all of them: a disabled option that is chosen would leave its field out.
    expect(await sent(page)).toMatchObject({ "first-empty": "", "first-none": "", "later-empty": "", "later-none": "", disabled: "" });
});
