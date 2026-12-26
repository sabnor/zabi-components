import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** `data-required-marks="none"` (/chaos-lab/required-marks): the asterisk goes on every field, and only that. */

const LAB = "/chaos-lab/required-marks";

/** Per field: the asterisks on screen, what says it is required, and how tall it is. */
const read = (page: Page) =>
    page.evaluate(() =>
        Object.fromEntries(
            [...document.querySelectorAll<HTMLElement>("[data-field], [data-outside]")].map((field) => {
                const drawn = [...field.querySelectorAll("*")].filter((element) => {
                    const own = element.getAttribute("aria-hidden") === "true" && element.textContent === "*" && getComputedStyle(element).display !== "none";
                    const after = getComputedStyle(element, "::after");
                    return own || (/^"\*"/.test(after.content) && after.display !== "none");
                }).length;
                return [
                    field.dataset.field ?? "outside",
                    { drawn, native: field.querySelectorAll("[required]").length, aria: field.querySelectorAll('[aria-required="true"]').length, height: field.getBoundingClientRect().height },
                ];
            }),
        ),
    );

const setOn = (page: Page, selector: string) =>
    page.evaluate((where) => document.querySelector(where)!.setAttribute("data-required-marks", "none"), selector);

test("every field has its asterisk by default, and none under the setting; the rest stays", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const before = await read(page);
    expect(Object.keys(before)).toHaveLength(19);
    for (const [name, field] of Object.entries(before)) {
        expect(field.drawn, `${name} by default`).toBe(1);
        expect(field.native + field.aria, `${name} says it is required`).toBeGreaterThan(0);
    }
    const names = await page.locator("[data-part]").ariaSnapshot();

    await setOn(page, "[data-part]");
    const after = await read(page);
    for (const [name, field] of Object.entries(after)) {
        expect(field, name).toEqual({ ...before[name], drawn: name === "outside" ? 1 : 0 });
    }
    expect((await page.locator("[data-part]").ariaSnapshot())).toBe(names);

    await setOn(page, "html");
    expect((await read(page)).outside.drawn).toBe(0);
});

test("a drawer opened from the part has none either", async ({ page }) => {
    await gotoHydrated(page, LAB);
    await setOn(page, "[data-part]");
    await page.getByRole("button", { name: "Open a drawer" }).click();
    const label = page.locator("label", { hasText: "In the drawer" });
    await expect(label).toBeVisible();
    expect(await label.evaluate((element) => getComputedStyle(element, "::after").content)).toBe("none");
});
