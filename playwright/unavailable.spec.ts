import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `unavailable` on Button and IconButton: it looks as `disabled` does and a
 * press does nothing, and focus stays where it is when it turns on and off.
 *
 * The lab is /chaos-lab/unavailable. Everything there is unavailable to begin
 * with; F2 turns it off and on without moving focus.
 */

const LAB = "/chaos-lab/unavailable";
const count = (page: Page, id: "presses" | "submits" | "resets") => page.getByTestId(id);

/** Pointer, Enter and Space, with focus on the control. */
async function pressEveryWay(page: Page, control: Locator): Promise<void> {
    await control.click({ force: true });
    await control.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
}

const settle = (page: Page) =>
    page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => undefined))));

test.beforeEach(async ({ page }) => {
    await gotoHydrated(page, LAB);
});

for (const look of ["button", "icon"]) {
    test(`${look}: no press runs onclick while it is unavailable, and one does after`, async ({ page }) => {
        const control = page.locator(`[data-variant="primary"] [data-look="${look}"]`);
        await expect(control).toHaveAttribute("aria-disabled", "true");
        await pressEveryWay(page, control);
        await expect(count(page, "presses")).toHaveText("0");
        await page.keyboard.press("F2");
        await expect(control).not.toHaveAttribute("aria-disabled");
        await pressEveryWay(page, control);
        await expect(count(page, "presses")).toHaveText("3");
    });
}

test("turning it on and off leaves focus on the control, and it stays in the Tab order", async ({ page }) => {
    const row = page.locator('[data-variant="primary"]');
    const controls = [row.locator('[data-look="button"]'), row.locator('[data-look="link"]'), row.locator('[data-look="icon"]'), page.getByTestId("icon-link")];
    for (const control of controls) {
        await control.focus();
        for (const state of ["off", "on"]) {
            await page.keyboard.press("F2");
            await expect(page.getByTestId("toggle")).toHaveText(state === "off" ? "Turn on" : "Turn off");
            await expect(control).toBeFocused();
        }
        await page.keyboard.press("Tab");
        await expect(control).not.toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(control).toBeFocused();
    }
});

test("a link goes nowhere", async ({ page }) => {
    for (const link of [page.locator('[data-variant="primary"] [data-look="link"]'), page.locator('[data-variant="link"] [data-look="link"]'), page.getByTestId("icon-link")]) {
        await expect(link).not.toHaveAttribute("href");
        await pressEveryWay(page, link);
        await expect(page).toHaveURL(new RegExp(`${LAB}$`));
    }
    await expect(count(page, "presses")).toHaveText("0");
});

test("no form is submitted or reset: by the buttons, from outside the form, or by Enter in a field", async ({ page }) => {
    await page.getByTestId("name").fill("Ada");
    for (const id of ["submit", "reset", "icon-submit", "outside"]) await pressEveryWay(page, page.getByTestId(id));
    await page.getByTestId("name").focus();
    await page.keyboard.press("Enter");
    await expect(count(page, "submits")).toHaveText("0");
    await expect(count(page, "resets")).toHaveText("0");
    await expect(page.getByTestId("name")).toHaveValue("Ada");

    await page.keyboard.press("F2");
    await page.keyboard.press("Enter");
    await expect(count(page, "submits")).toHaveText("1");
    await page.getByTestId("outside").click();
    await expect(count(page, "submits")).toHaveText("2");
    await page.getByTestId("reset").click();
    await expect(count(page, "resets")).toHaveText("1");
});

test("a toggle does not flip and a menu does not open", async ({ page }) => {
    await pressEveryWay(page, page.getByTestId("mute"));
    await expect(page.getByTestId("muted")).toHaveText("true");
    const menu = page.getByTestId("menu");
    await pressEveryWay(page, menu);
    await page.keyboard.press("ArrowDown");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("F2");
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
});

test("a tooltip on it opens on hover and on keyboard focus, and describes it", async ({ page }) => {
    for (const [id, text] of [["with-tooltip", "Only the host can start"], ["link-with-tooltip", "Only the host can open it"]]) {
        const control = page.getByTestId(id);
        const bubble = page.getByRole("tooltip").filter({ hasText: text });
        await control.hover();
        await expect(bubble).toBeVisible();
        await expect(control).toHaveAccessibleDescription(text);
        await page.mouse.move(1, 1);
        await expect(bubble).toBeHidden();
        await page.keyboard.press("Tab");
        await control.focus();
        await expect(bubble).toBeVisible();
        await page.getByTestId("toggle").focus();
        await expect(bubble).toBeHidden();
    }
    await expect(page.getByTestId("described")).toHaveAccessibleDescription("Two players are missing");
});

for (const scheme of ["light", "dark", "forced colours"] as const) {
    test(`it looks as disabled does, also under the pointer and held: ${scheme}`, async ({ page }) => {
        if (scheme === "dark") await page.evaluate(() => document.documentElement.classList.add("dark"));
        if (scheme === "forced colours") await page.emulateMedia({ forcedColors: "active" });
        await settle(page);
        const looks = (control: Locator) =>
            control.evaluate((element) => {
                const style = getComputedStyle(element);
                const box = element.getBoundingClientRect();
                const border = parseFloat(style.borderTopWidth) > 0 ? `${style.borderTopWidth} ${style.borderTopColor}` : "none";
                const outline = style.outlineStyle === "none" ? "none" : `${style.outlineWidth} ${style.outlineColor}`;
                return [style.color, style.backgroundColor, style.backgroundImage, border, outline, style.cursor, style.opacity, style.scale, style.textDecorationLine, Math.round(box.width), Math.round(box.height)].join(" | ");
            });
        for (const row of await page.locator("[data-variant]").all()) {
            const variant = await row.getAttribute("data-variant");
            for (const look of ["button", "link", "icon", "toggle"]) {
                const control = row.locator(`[data-look="${look}"]`);
                const expected = await looks(row.locator(`[data-look="${look}-disabled"]`));
                expect(await looks(control), `${variant} ${look}`).toBe(expected);
                await control.hover();
                await settle(page);
                expect(await looks(control), `${variant} ${look}, hovered`).toBe(expected);
                await page.mouse.down();
                await settle(page);
                expect(await looks(control), `${variant} ${look}, held`).toBe(expected);
                await page.mouse.up();
            }
        }
    });
}
