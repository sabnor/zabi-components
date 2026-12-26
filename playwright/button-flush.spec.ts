import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** Button's `flush` on /chaos-lab/button-flush: the label stands in the column of the text. */

test.use({ viewport: { width: 375, height: 900 } });
test.beforeEach(async ({ page }) => gotoHydrated(page, "/chaos-lab/button-flush"));

/** How far every label in the part is from the column's edge at that side. */
const off = (page: Page, part: string, side: "start" | "end") =>
    page.getByTestId(part).evaluate((element, at) => {
        const main = element.closest("main")!;
        const style = getComputedStyle(main);
        const box = main.getBoundingClientRect();
        const left = (at === "start") === (style.direction === "ltr");
        const edge = left ? box.left + parseFloat(style.paddingLeft) : box.right - parseFloat(style.paddingRight);
        return [...element.querySelectorAll("[data-label]")].map((label) => {
            const range = document.createRange();
            range.selectNodeContents(label);
            const rect = label.tagName === "svg" ? label.getBoundingClientRect() : range.getBoundingClientRect();
            return Math.abs((left ? rect.left : rect.right) - edge);
        });
    }, side);

for (const dir of ["ltr", "rtl"] as const) {
    test(`${dir}: every size and state starts in the column, the last of a row ends in it, and nothing widens the page`, async ({ page }) => {
        await page.evaluate((value) => (document.documentElement.dir = value), dir);
        const starts = [...(await off(page, "column", "start")), ...(await off(page, "wide", "start")), (await off(page, "pair", "start"))[0]];
        expect(starts).toHaveLength(22);
        for (const distance of starts) expect(distance).toBeLessThanOrEqual(1);
        for (const distance of await off(page, "end", "end")) expect(distance).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
}

test("full width reaches 8px past the column at both sides", async ({ page }) => {
    const box = (await page.getByRole("button", { name: "Full width" }).boundingBox())!;
    expect([box.x, box.x + box.width]).toEqual([8, 367]);
});

test("two of them 8px apart: a press on a label is that button's, out to its last pixel", async ({ page }) => {
    const labels = page.getByTestId("pair").locator("[data-label]");
    // By place: a click on a locator would take the middle of it.
    await labels.nth(0).scrollIntoViewIfNeeded();
    const first = (await labels.nth(0).boundingBox())!;
    const second = (await labels.nth(1).boundingBox())!;
    await page.mouse.click(first.x + first.width - 1, first.y + first.height / 2);
    await page.mouse.click(second.x + 1, second.y + second.height / 2);
    await expect(page.getByTestId("presses")).toHaveText("ab");
});

test("in a box that clips the label is whole, and the focus ring is inside the button", async ({ page }) => {
    const button = page.getByRole("button", { name: "In a box that clips" });
    expect((await off(page, "clipped", "start"))[0]).toBeLessThanOrEqual(1);
    await page.getByRole("button", { name: "Remove" }).focus();
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect.poll(() => button.evaluate((element) => getComputedStyle(element).boxShadow)).toMatch(/0px 0px 0px 2px inset/);
    const shadow = await button.evaluate((element) => getComputedStyle(element).boxShadow);
    expect(shadow).not.toMatch(/0px 0px 0px [24]px(?! inset)/);
    await page.emulateMedia({ forcedColors: "active" });
    expect(await button.evaluate((element) => [getComputedStyle(element).outlineStyle, getComputedStyle(element).outlineOffset])).toEqual(["solid", "-2px"]);
});

test("in forced colours a button that is disabled or held has the label and the width it has at rest", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const distances = await off(page, "column", "start");
    expect(distances).toHaveLength(19);
    for (const distance of distances) expect(distance).toBeLessThan(0.5);
    for (const name of ["text off", "text held", "ghost off", "ghost held"]) {
        const extra = await page.getByRole("button", { name, exact: true }).evaluate((button) => {
            const label = button.querySelector("[data-label]")!.getBoundingClientRect().width;
            return button.getBoundingClientRect().width - label;
        });
        expect(extra, name).toBeCloseTo(16, 1);
    }
});
