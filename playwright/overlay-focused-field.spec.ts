import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * The field that has focus stays above the footer of its overlay when the part
 * that scrolls gets lower: a footer that grows, or a page the browser shrinks
 * by itself for the on-screen keyboard. See `followKeyboard` in
 * src/components/util/overlay.ts.
 */

const PHONE = { width: 390, height: 740 };
const KINDS = ["sheet", "modal", "full", "slide", "drawer"] as const;

test.use({ viewport: PHONE });

async function openForm(page: Page, kind: (typeof KINDS)[number]) {
    await gotoHydrated(page, "/chaos-lab/overlay-focused-field");
    await page.getByTestId(`open-${kind}`).click();
    const dialog = page.getByRole("dialog", { name: "Form" });
    await expect(dialog).toBeVisible();
    await expect.poll(() => dialog.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    return dialog;
}

/** Nothing is drawn over the field at its top and bottom edges: it is whole, inside the part that scrolls. */
const wholeInView = (field: Locator) =>
    field.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return [rect.top + 2, rect.bottom - 2].every(
            (y) => document.elementFromPoint(rect.left + rect.width / 2, y) === el,
        );
    });

for (const kind of KINDS) {
    test(`${kind}: the footer grows while the last field has focus`, async ({ page }) => {
        const dialog = await openForm(page, kind);
        const field = dialog.getByLabel("Last field");
        await field.focus();
        await expect.poll(() => wholeInView(field)).toBe(true);
        await field.evaluate((el: HTMLInputElement) => {
            // Without a key press: a browser scrolls to the caret when something is typed.
            el.value = "a";
            el.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await expect(page.getByTestId("footer-error")).toBeVisible();
        await expect.poll(() => wholeInView(field), "The field is above the taller footer").toBe(true);
    });

    test(`${kind}: the browser shrinks the page while the last field has focus`, async ({ page }) => {
        const dialog = await openForm(page, kind);
        const field = dialog.getByLabel("Last field");
        await field.focus();
        await page.setViewportSize({ width: PHONE.width, height: 420 });
        await expect.poll(() => wholeInView(field), "The field is above the footer").toBe(true);
    });
}

test("a field that was scrolled away is left there", async ({ page }) => {
    const dialog = await openForm(page, "sheet");
    const field = dialog.getByLabel("Last field");
    await field.focus();
    const scroller = dialog.locator("[data-bottom-sheet-content]");
    await scroller.evaluate((el) => (el.scrollTop = 0));
    await page.setViewportSize({ width: PHONE.width, height: 420 });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
});
