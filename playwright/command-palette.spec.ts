import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * CommandPalette on its docs page (/components/CommandPalette).
 *
 * What jsdom cannot show: that focus is in the field and goes back to what
 * opened the palette, that a link is followed, that the shortcut works from a
 * text field of the page, that the field keeps its place while the list is
 * narrowed, the sheet on a phone with its 44px targets, and the mirrored
 * layout in a right-to-left page.
 */

const PAGE = "/components/CommandPalette";

const opener = (page: Page) => page.locator("main").getByRole("button", { name: "Open command palette" });
const palette = (page: Page) => page.getByRole("dialog", { name: "Command palette" });
const field = (page: Page) => palette(page).getByRole("combobox", { name: "Search commands" });
const last = (page: Page) => page.getByTestId("command-palette-demo-last");
const rect = (locator: Locator) =>
    locator.evaluate((element) => {
        const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
    });
const activeLabel = (page: Page) =>
    field(page).evaluate((input) => {
        const id = input.getAttribute("aria-activedescendant");
        return id ? (document.getElementById(id)?.querySelector("[data-command-label]")?.textContent?.trim() ?? null) : null;
    });

test.describe("with a keyboard", () => {
    test("open, type, move and run a command; focus goes back to the button", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await opener(page).focus();
        await page.keyboard.press("Enter");
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toBeFocused();
        expect(await activeLabel(page)).toBe("Sign out");

        await page.keyboard.press("ArrowDown");
        expect(await activeLabel(page)).toBe("New trip");
        await page.keyboard.press("End");
        expect(await activeLabel(page)).toBe("Accessibility");
        await page.keyboard.press("ArrowDown");
        expect(await activeLabel(page)).toBe("Sign out");
        // The disabled command is passed.
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        expect(await activeLabel(page)).toBe("Theming");
        await expect(field(page)).toBeFocused();

        // A keyword, in another case and without the accent it does not have.
        await page.keyboard.type("SHARE");
        await expect(palette(page).getByRole("option")).toHaveCount(1);
        expect(await activeLabel(page)).toBe("Invite a traveller");
        await page.keyboard.press("Enter");
        await expect(palette(page)).toHaveCount(0);
        await expect(last(page)).toHaveText("Invite a traveller");
        await expect(opener(page)).toBeFocused();
    });

    test("Escape clears the text first and closes second; Tab stays in the palette", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await opener(page).click();
        await expect(field(page)).toBeFocused();
        await page.keyboard.type("zzz");
        await expect(palette(page).locator("[data-command-palette-status]")).toHaveText("No commands found");
        await page.keyboard.press("Escape");
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toHaveValue("");
        await expect(palette(page).getByRole("option")).toHaveCount(6);

        await page.keyboard.press("Tab");
        await expect(palette(page).getByRole("button", { name: "Close" })).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(field(page)).toBeFocused();

        await page.keyboard.press("Escape");
        await expect(palette(page)).toHaveCount(0);
        await expect(opener(page)).toBeFocused();
    });

    test("Enter on a command that is a link follows the link", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await opener(page).click();
        await expect(field(page)).toBeFocused();
        await page.keyboard.type("them");
        const link = palette(page).getByRole("option", { name: "Theming" });
        await expect(link).toHaveAttribute("href", "/theming");
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(/\/theming$/);
        await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("the field keeps its place while the list is narrowed, and a press on the list leaves focus in the field", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await opener(page).click();
        await expect(field(page)).toBeFocused();
        const before = await rect(field(page));
        await page.keyboard.type("new");
        await expect(palette(page).getByRole("option")).toHaveCount(1);
        expect((await rect(field(page))).top).toBe(before.top);
        await page.keyboard.type("zzz");
        await expect(palette(page).getByRole("option")).toHaveCount(0);
        expect((await rect(field(page))).top).toBe(before.top);
        await page.keyboard.press("Escape");

        // The disabled command: pressed, nothing runs, and the field still has focus.
        // Playwright does not press what is aria-disabled unless it is told to.
        await palette(page).getByRole("option", { name: /Export as PDF/ }).click({ force: true });
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toBeFocused();
        await palette(page).getByRole("option", { name: /New trip/ }).click();
        await expect(palette(page)).toHaveCount(0);
        await expect(last(page)).toHaveText("New trip");
    });
});

test.describe("the shortcut", () => {
    test("Control K opens it and closes it, from the page and from a text field, and focus goes back", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await page.locator("body").click({ position: { x: 5, y: 5 } });
        await page.keyboard.press("Control+k");
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toBeFocused();
        await page.keyboard.press("Control+k");
        await expect(palette(page)).toHaveCount(0);

        // The catalog's own search field: the modifier is held, so the key is not text.
        const search = page.getByRole("searchbox").or(page.getByPlaceholder("Search...")).first();
        await search.focus();
        await page.keyboard.press("Control+k");
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toBeFocused();
        await expect(search).toHaveValue("");
        await page.keyboard.press("Escape");
        await expect(palette(page)).toHaveCount(0);
        await expect(search).toBeFocused();
    });
});

test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("is a sheet at the bottom edge, with the field focused and 44px targets", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await opener(page).tap();
        const dialog = palette(page);
        await expect(dialog).toBeVisible();
        // The sheet slides in over the slow duration.
        await page.waitForTimeout(400);
        await expect(dialog).toHaveAttribute("data-modal-presentation", "sheet");
        await expect(dialog).toHaveAttribute("aria-modal", "true");
        const box = await rect(dialog);
        expect(box.left).toBe(0);
        expect(box.width).toBe(390);
        expect(Math.round(box.bottom)).toBe(844);
        await expect(dialog.locator("[data-sheet-grip]")).toBeVisible();
        await expect(field(page)).toBeFocused();

        expect((await rect(field(page))).height).toBeGreaterThanOrEqual(44);
        const close = await rect(dialog.getByRole("button", { name: "Close" }));
        expect(close.height).toBeGreaterThanOrEqual(44);
        expect(close.width).toBeGreaterThanOrEqual(44);
        const options = dialog.getByRole("option");
        await expect(options).toHaveCount(6);
        for (const option of await options.all()) {
            expect((await rect(option)).height).toBeGreaterThanOrEqual(44);
        }
        // Nothing is wider than the screen.
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

        await dialog.getByRole("option", { name: /Invite a traveller/ }).tap();
        await expect(dialog).toHaveCount(0);
        await expect(last(page)).toHaveText("Invite a traveller");
    });

    test("the close button closes it, and focus goes back to the button that opened it", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await opener(page).tap();
        await expect(palette(page)).toBeVisible();
        await page.waitForTimeout(400);
        await palette(page).getByRole("button", { name: "Close" }).tap();
        await expect(palette(page)).toHaveCount(0);
        await expect(opener(page)).toBeFocused();
    });
});

test.describe("forced colours", () => {
    test.use({ forcedColors: "active" });

    test("the active row is Highlight with HighlightText on all of it, and a disabled row is GrayText", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
        await opener(page).click();
        await expect(field(page)).toBeFocused();
        await page.keyboard.press("ArrowDown");
        expect(await activeLabel(page)).toBe("New trip");

        // What the system colours are here, read from an element that asks for them by name.
        const system = await page.evaluate(() => {
            const probe = document.createElement("span");
            probe.style.forcedColorAdjust = "none";
            document.body.append(probe);
            const read = (name: string) => {
                probe.style.color = name;
                return getComputedStyle(probe).color;
            };
            const colours = { highlight: read("Highlight"), highlightText: read("HighlightText"), grayText: read("GrayText"), canvasText: read("CanvasText") };
            probe.remove();
            return colours;
        });
        expect(new Set(Object.values(system)).size).toBe(4);

        const colours = (name: string) =>
            palette(page)
                .getByRole("option", { name })
                .evaluate((row) => {
                    const colour = (selector: string) => {
                        const part = row.querySelector(selector);
                        return part ? getComputedStyle(part).color : null;
                    };
                    return {
                        background: getComputedStyle(row).backgroundColor,
                        row: getComputedStyle(row).color,
                        label: colour("[data-command-label]"),
                        icon: colour("[data-command-icon]"),
                        // The stroke of the drawing is what is seen of the icon.
                        drawing: colour("[data-command-icon] svg"),
                        hint: colour("[data-command-hint]"),
                    };
                });

        expect(await colours("New trip")).toEqual({
            background: system.highlight,
            row: system.highlightText,
            label: system.highlightText,
            icon: system.highlightText,
            drawing: system.highlightText,
            hint: system.highlightText,
        });
        const disabled = await colours("Export as PDF");
        expect(disabled).toMatchObject({ row: system.grayText, label: system.grayText, icon: system.grayText, drawing: system.grayText, hint: system.grayText });
        expect(disabled.background).not.toBe(system.highlight);
        // A row that is neither keeps the text colour of the page.
        const plain = await colours("Invite a traveller");
        expect(plain).toMatchObject({ row: system.canvasText, label: system.canvasText, icon: system.canvasText });
    });
});

test.describe("right to left", () => {
    test("rtl: the close button, the icons and the hints change sides", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
        await opener(page).click();
        await expect(field(page)).toBeFocused();
        const input = await rect(field(page));
        const close = await rect(palette(page).getByRole("button", { name: "Close" }));
        expect(close.right).toBeLessThanOrEqual(input.left);

        const row = palette(page).getByRole("option", { name: /New trip/ });
        const label = await rect(row.locator("[data-command-label]"));
        const hint = await rect(row.locator("[data-command-hint]"));
        const icon = await rect(row.locator("svg"));
        expect(hint.right).toBeLessThanOrEqual(label.left);
        expect(icon.left).toBeGreaterThanOrEqual(label.right);
        // The text of a row starts at the right.
        expect(await row.locator("[data-command-label]").evaluate((element) => getComputedStyle(element).direction)).toBe("rtl");
        const panel = await rect(palette(page));
        const rowBox = await rect(row);
        expect(rowBox.left).toBeGreaterThanOrEqual(panel.left);
        expect(rowBox.right).toBeLessThanOrEqual(panel.right);
    });
});
