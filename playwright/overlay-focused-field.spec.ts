import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";
import { touchDrag } from "./helpers/touch";

/**
 * The field that has focus stays above the footer of its overlay when the part
 * that scrolls gets lower: a footer that grows, or a page the browser shrinks
 * by itself for the on-screen keyboard. See `followKeyboard` in
 * src/components/util/overlay.ts.
 */

const PHONE = { width: 390, height: 740 };
const KINDS = ["sheet", "modal", "full", "slide", "drawer"] as const;
type Kind = (typeof KINDS)[number] | "bar";

test.use({ viewport: PHONE });

async function openForm(page: Page, kind: Kind) {
    await gotoHydrated(page, "/chaos-lab/overlay-focused-field");
    await page.getByTestId(`open-${kind}`).click();
    const dialog = page.getByRole("dialog", { name: "Form" });
    await expect(dialog).toBeVisible();
    await expect.poll(() => dialog.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    return dialog;
}

/** The field has been drawn in the same place for some frames. */
const settled = (field: Locator) =>
    field.evaluate(async (el) => {
        const top = () => el.getBoundingClientRect().top;
        for (let same = 0, last = top(); same < 6; ) {
            await new Promise((done) => requestAnimationFrame(done));
            same = top() === last ? same + 1 : 0;
            last = top();
        }
    });

/**
 * Focus, and the whole field in view. WebKit scrolls to a field some frames
 * after it has taken focus, and no further than to the line of the caret.
 */
async function focusOn(field: Locator) {
    await field.focus();
    await settled(field);
    await field.evaluate((el) => el.scrollIntoView({ block: "nearest" }));
    await settled(field);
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
        await focusOn(field);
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
        await focusOn(field);
        await page.setViewportSize({ width: PHONE.width, height: 420 });
        await expect.poll(() => wholeInView(field), "The field is above the footer").toBe(true);
    });
}

test("a field that was scrolled away is left there", async ({ page }) => {
    const dialog = await openForm(page, "sheet");
    const field = dialog.getByLabel("Last field");
    await focusOn(field);
    const scroller = dialog.locator("[data-bottom-sheet-content]");
    await scroller.evaluate((el) => (el.scrollTop = 0));
    const before = await scroller.evaluate((el) => el.clientHeight);
    await page.setViewportSize({ width: PHONE.width, height: 420 });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await scroller.evaluate((el) => el.clientHeight), "It did get lower").toBeLessThan(before);
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
});

test("a field that was scrolled away and left there, then focused again without scrolling, stays there", async ({
    page,
}) => {
    const dialog = await openForm(page, "full");
    const field = dialog.getByLabel("Last field");
    await focusOn(field);
    const scroller = dialog.locator("[data-modal-content]");
    await scroller.evaluate((el) => (el.scrollTop = 0));
    await field.evaluate((el: HTMLElement) => {
        el.blur();
        el.focus({ preventScroll: true });
    });
    await page.setViewportSize({ width: PHONE.width, height: 420 });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
});

test("a field that is back in view because there is more room is kept in view the next time", async ({ page }) => {
    const dialog = await openForm(page, "full");
    const field = dialog.getByLabel("Field 6", { exact: true });
    const low = () => page.setViewportSize({ width: PHONE.width, height: 460 });
    await focusOn(field);
    await low();
    await expect.poll(() => wholeInView(field)).toBe(true);
    const scroller = dialog.locator("[data-modal-content]");
    await scroller.evaluate((el) => (el.scrollTop = 0));
    await expect.poll(() => wholeInView(field), "Scrolled away").toBe(false);
    await page.setViewportSize(PHONE);
    await expect.poll(() => wholeInView(field), "The keyboard is gone").toBe(true);
    await settled(field);
    await low();
    await expect.poll(() => wholeInView(field), "And is back").toBe(true);
});

test("a field in a column that sticks sideways is kept in view too", async ({ page }) => {
    const dialog = await openForm(page, "full");
    const field = dialog.getByLabel("Field 6", { exact: true });
    await field.evaluate((el) => Object.assign(el.parentElement!.style, { position: "sticky", left: "0px" }));
    await focusOn(field);
    await page.setViewportSize({ width: PHONE.width, height: 460 });
    await expect.poll(() => wholeInView(field)).toBe(true);
});

for (const kind of KINDS) {
    test(`${kind}: error lines above the field push it down as the footer grows`, async ({ page }) => {
        const dialog = await openForm(page, kind);
        const field = dialog.getByLabel("Field 6", { exact: true });
        await focusOn(field);
        // From script: a press on Save would move the focus.
        await page.getByTestId("save").evaluate((el: HTMLButtonElement) => el.click());
        await expect(page.getByTestId("footer-error")).toBeVisible();
        await expect(field).toBeFocused();
        await expect.poll(() => wholeInView(field)).toBe(true);
    });
}

test("an action bar in the content: the field is above the bar", async ({ page }) => {
    const dialog = await openForm(page, "bar");
    const field = dialog.getByLabel("Field 6", { exact: true });
    await focusOn(field);
    await page.setViewportSize({ width: PHONE.width, height: 460 });
    await expect.poll(() => wholeInView(field)).toBe(true);
    const bar = await page.getByTestId("bar-save").boundingBox();
    const box = await field.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(bar!.y);
});

test.describe("a sheet that is pulled", () => {
    test.use({ hasTouch: true, isMobile: true });

    test("a pull that springs back scrolls nothing; one that ends at half shows the field", async ({ page }) => {
        const dialog = await openForm(page, "sheet");
        const scroller = dialog.locator("[data-bottom-sheet-content]");
        const scrollTop = () => scroller.evaluate((el) => el.scrollTop);
        const height = () => dialog.evaluate((el) => Math.round(el.getBoundingClientRect().height));
        const atRest = () =>
            expect
                .poll(() =>
                    dialog.evaluate((el) => !el.hasAttribute("data-dragging") && el.getAnimations().length === 0),
                )
                .toBe(true);
        const field = dialog.getByLabel("Field 6", { exact: true });
        await focusOn(field);
        await scroller.evaluate((el) => (el.scrollTop = 0));
        expect(await wholeInView(field), "The field can be seen from the top of the form").toBe(true);
        const full = await height();
        const from = { x: 30, y: 200 };

        for (let pull = 0; pull < 2; pull += 1) {
            await touchDrag(page, from, { x: from.x, y: from.y + 100 }, { duration: 600 });
            await atRest();
            await expect.poll(height, "It springs back").toBe(full);
            expect(await scrollTop(), "And the content is where it was, so the next pull moves the sheet").toBe(0);
        }

        await touchDrag(page, from, { x: from.x, y: from.y + 330 }, { duration: 600 });
        await expect.poll(height).toBe(PHONE.height / 2);
        await expect.poll(() => wholeInView(field), "At half the field is above the footer").toBe(true);
    });
});
