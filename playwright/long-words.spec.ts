import { expect, test, type Page } from "@playwright/test";

import { waitForHydration } from "./helpers/hydration";

/** Words that cannot break, in the lists and in a growing text area (#34, #35). */
const open = async (page: Page, width: number) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/chaos-lab/long-words", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
};

/** How far an option's text, or the option itself, reaches past the list. 0 is inside. */
const overhang = (page: Page) =>
    page.getByRole("option").first().evaluate((option) => {
        const list = option.closest('[role="listbox"]')!.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(option);
        return Math.max(0, Math.ceil(text.getBoundingClientRect().right - list.right), Math.ceil(option.getBoundingClientRect().right - list.right));
    });

for (const field of ["List", "Lists", "Find"]) {
    test(`${field}: an option of 60 characters with no space stays in the list at 320px`, async ({ page }) => {
        await open(page, 320);
        const box = page.getByRole("combobox", { name: field, exact: true });
        await box.click();
        if (field === "Find") await box.pressSequentially("Abc");
        await expect(page.getByRole("option").first()).toBeVisible();
        expect(await overhang(page)).toBe(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
}

test("an autogrow Textarea with a long link stays in a grid form, and grows in height", async ({ page }) => {
    await open(page, 320);
    const sizes = await page.getByTestId("form").evaluate((form) => {
        const notes = form.querySelector("textarea")!;
        return { form: form.clientWidth, notes: notes.offsetWidth, title: form.querySelector("input")!.offsetWidth, tall: notes.offsetHeight > 60, cut: notes.scrollHeight > notes.clientHeight };
    });
    expect(sizes).toEqual({ form: 288, notes: 288, title: 288, tall: true, cut: false });
});

test("a Textarea and a button aligned to the bottom end on the same line", async ({ page }) => {
    await open(page, 390);
    const ends = await page.getByTestId("row").evaluate((row) => [...row.querySelectorAll("textarea, button")].map((el) => el.getBoundingClientRect().bottom));
    expect(Math.abs(ends[0] - ends[1])).toBeLessThanOrEqual(0.5);
});

test("an autogrow Textarea where the width comes from the content is still wide enough to write in", async ({ page }) => {
    await open(page, 390);
    expect(await page.getByLabel("Short note").evaluate((el) => (el as HTMLElement).offsetWidth)).toBe(192);
});
