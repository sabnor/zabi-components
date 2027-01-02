import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * Row selection in Table (TableSelectAll, TableRowSelect, TableBulkBar), in a
 * real browser: the stacked layout, real clicks and keys, the mixed state,
 * where focus goes when the bar goes, forced colours, and a table that does
 * not use selection staying as it was. jsdom applies no stylesheet, so
 * tests/table-selection.test.ts can only see the markup.
 *
 * State is changed from outside by plain buttons on /chaos-lab/table-selection,
 * not by a hook on `window`: a demo can be mounted several times on one page.
 */

const LAB = "/chaos-lab/table-selection";
const PHONE = { width: 390, height: 844 };
const NARROW = { width: 320, height: 640 };

const all = (page: Page) => page.getByRole("checkbox", { name: "Select all rows" });
const row = (page: Page, name: string) => page.getByRole("checkbox", { name: `Select ${name}` });
const bar = (page: Page) => page.getByTestId("lab-bar");
const held = (page: Page) => page.getByTestId("lab-held");
const actsOn = (page: Page) => page.getByTestId("lab-acts-on");
const count = (page: Page) => bar(page).getByRole("status");
const press = (page: Page, id: string) => page.getByTestId(id).click();
/** The native state of the select-all box: what a screen reader says as unchecked, mixed or checked. */
const state = (page: Page) =>
    all(page).evaluate((input) => ({
        checked: (input as HTMLInputElement).checked,
        indeterminate: (input as HTMLInputElement).indeterminate,
    }));

async function open(page: Page, query = "", size: { width: number; height: number } | null = null) {
    if (size) await page.setViewportSize(size);
    await gotoHydrated(page, `${LAB}${query}`);
}

const box = async (locator: Locator) => (await locator.boundingBox())!;

/** The page does not scroll sideways, and neither does the table's wrapper. */
async function noSidewaysScroll(page: Page) {
    const facts = await page.evaluate(() => {
        const wrapper = document.querySelector('[data-testid="lab-table"] > div') as HTMLElement;
        return {
            page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            wrapper: wrapper.scrollWidth - wrapper.clientWidth,
        };
    });
    expect(facts.page, "The page scrolls sideways").toBeLessThanOrEqual(0);
    expect(facts.wrapper, "The table scrolls sideways").toBeLessThanOrEqual(0);
}

/** No control of the table or the bar is visually hidden: each is as big as its box, and on screen. */
async function noControlHidden(page: Page) {
    const hidden = await page.evaluate(() => {
        const found: string[] = [];
        const scope = [document.querySelector('[data-testid="lab-table"]')!, document.querySelector('[data-testid="lab-bar"]')!];
        for (const root of scope) {
            for (const control of root.querySelectorAll<HTMLElement>("input, button, a[href], [tabindex]:not([tabindex='-1'])")) {
                const rect = control.getBoundingClientRect();
                const style = getComputedStyle(control);
                const name = control.closest("label")?.textContent?.trim() || control.textContent?.trim() || control.tagName;
                const inView = rect.left >= -0.5 && rect.right <= window.innerWidth + 0.5;
                const sized = rect.width >= 19 && rect.height >= 19;
                if (style.display === "none" || style.visibility === "hidden" || !sized || !inView) found.push(name);
            }
        }
        return found;
    });
    expect(hidden, "Controls that are clipped, collapsed or off screen").toEqual([]);
}

for (const [label, size] of [["390px", PHONE], ["320px", NARROW]] as const) {
    for (const sort of [false, true]) {
        test.describe(`stacked table at ${label}, ${sort ? "with" : "without"} sort headers`, () => {
            test.use({ hasTouch: true });

            test.beforeEach(async ({ page }) => {
                await open(page, `?stacked=sm${sort ? "&sort=1" : ""}`, size);
            });

            test("select-all is seen and usable, with its words beside it", async ({ page }) => {
                await expect(all(page)).toBeVisible();
                await expect(page.getByTestId("lab-table").getByText("Select all rows")).toBeVisible();
                // 44px on a coarse pointer, and the real box is what gets the click.
                const target = await box(all(page));
                expect(target.width).toBeGreaterThanOrEqual(43.5);
                expect(target.height).toBeGreaterThanOrEqual(43.5);
                // The header row is out of the way of nothing: it is a row above the rows.
                const head = await box(page.getByRole("columnheader", { name: "Select all rows" }));
                expect(head.y).toBeLessThan((await box(row(page, "Ada"))).y);
                await all(page).click();
                await expect(held(page)).toHaveText("a,b,d,e");
                await expect(all(page)).toBeChecked();
                await noSidewaysScroll(page);
                await noControlHidden(page);
            });

            test("only the other headers are hidden, and sort buttons stay when there are some", async ({ page }) => {
                const name = page.getByRole("columnheader", { name: "Name" });
                // Hidden from view, still the column's name.
                expect((await box(name)).height).toBeLessThanOrEqual(1);
                if (sort) {
                    await expect(page.getByRole("button", { name: "Amount" })).toBeVisible();
                    expect((await box(page.getByRole("button", { name: "Amount" }))).height).toBeGreaterThanOrEqual(43.5);
                }
            });

            test("a row's box is at the start of its block, with no label of its own", async ({ page }) => {
                const first = await box(row(page, "Ada"));
                const block = await box(page.locator("tbody tr").first());
                expect(first.x, "At the start edge of the row").toBeLessThan(block.x + 40);
                expect(first.height).toBeGreaterThanOrEqual(43.5);
                // The name is required, so it is in the DOM; what matters is that nothing of it is drawn.
                await expect(row(page, "Ada")).toHaveAccessibleName("Select Ada");
                const cell = page.locator("tbody tr").first().locator(".table-select-cell");
                const facts = await cell.evaluate((td) => {
                    const name = td.querySelector("span.sr-only") as HTMLElement;
                    const rect = name.getBoundingClientRect();
                    const style = getComputedStyle(name);
                    return {
                        before: getComputedStyle(td, "::before").content,
                        text: name.textContent,
                        width: rect.width,
                        height: rect.height,
                        position: style.position,
                        clipped: style.overflow === "hidden" || style.clipPath !== "none" || style.clip !== "auto",
                    };
                });
                expect(facts.before, "No generated label beside the box").toBe("none");
                expect(facts.text).toBe("Select Ada");
                // sr-only: a 1px box, taken out of the flow and clipped, so no words are drawn.
                expect(facts.width).toBeLessThanOrEqual(1);
                expect(facts.height).toBeLessThanOrEqual(1);
                expect(facts.position).toBe("absolute");
                expect(facts.clipped).toBe(true);
            });

            test("the roles of the rows survive, with the new cells in them", async ({ page }) => {
                await expect(page.locator("tbody tr").first()).toHaveAttribute("role", "row");
                await expect(page.locator("tbody tr").first().locator(".table-select-cell")).toHaveAttribute("role", "cell");
                await expect(page.getByRole("columnheader", { name: "Select all rows" })).toBeVisible();
                await expect(page.getByRole("table", { name: "People" })).toBeVisible();
                // Rows are added and taken away: the roles follow.
                await press(page, "restore");
                await press(page, "drop-first");
                await expect(page.locator("tbody tr")).toHaveCount(4);
                await expect(page.locator("tbody tr").first().locator(".table-select-cell")).toHaveAttribute("role", "cell");
            });
        });
    }
}

test.describe("bar at 320px", () => {
    test.use({ hasTouch: true });

    test("fits the screen, its buttons are 44px, and nothing scrolls sideways", async ({ page }) => {
        await open(page, "?stacked=sm&sort=1", NARROW);
        await row(page, "Ada").click();
        await expect(bar(page)).toBeVisible();
        const shown = await box(bar(page));
        expect(shown.x).toBeGreaterThanOrEqual(0);
        expect(shown.x + shown.width).toBeLessThanOrEqual(NARROW.width + 0.5);
        for (const name of ["Delete", "Clear selection"]) {
            const button = await box(bar(page).getByRole("button", { name }));
            expect(button.height, name).toBeGreaterThanOrEqual(43.5);
            expect(button.x + button.width, name).toBeLessThanOrEqual(NARROW.width + 0.5);
        }
        await noSidewaysScroll(page);
    });
});

test.describe("keyboard and pointer", () => {
    test.beforeEach(async ({ page }) => {
        await open(page, "?sort=1", { width: 1024, height: 800 });
    });

    test("Space ticks a row's box, Tab goes box to box, and the count follows", async ({ page }) => {
        await row(page, "Ada").focus();
        await page.keyboard.press("Space");
        await expect(row(page, "Ada")).toBeChecked();
        await expect(count(page)).toHaveText("1 row selected");
        await page.keyboard.press("Tab");
        await expect(row(page, "Bo")).toBeFocused();
        await page.keyboard.press("Space");
        await expect(count(page)).toHaveText("2 rows selected");
        await expect(held(page)).toHaveText("a,b");
    });

    test("select-all is mixed for some rows, selects all from there, and clears from all", async ({ page }) => {
        expect(await state(page)).toEqual({ checked: false, indeterminate: false });
        await row(page, "Bo").click();
        // Native `indeterminate`, so assistive technology says "mixed" without ARIA.
        await expect(all(page)).toBeChecked({ indeterminate: true });
        expect(await state(page)).toEqual({ checked: false, indeterminate: true });
        await expect(page.locator("[data-table-select-all] .selection-control-mixed")).toHaveCSS("opacity", "1");

        await all(page).click();
        await expect(all(page)).toBeChecked();
        expect(await state(page)).toEqual({ checked: true, indeterminate: false });
        await expect(page.locator("[data-table-select-all] .selection-control-mixed")).toHaveCSS("opacity", "0");
        await expect(held(page)).toHaveText("a,b,d,e");

        await all(page).click();
        await expect(held(page)).toHaveText("");
        expect(await state(page)).toEqual({ checked: false, indeterminate: false });
    });

    test("a disabled row cannot be ticked, is skipped by select-all and by Tab", async ({ page }) => {
        await expect(row(page, "Cia")).toBeDisabled();
        await row(page, "Bo").focus();
        await page.keyboard.press("Tab");
        await expect(row(page, "Dan")).toBeFocused();
        await all(page).click();
        await expect(row(page, "Cia")).not.toBeChecked();
        await expect(actsOn(page)).toHaveText("a,b,d,e");
    });

    test("the table does not move when the bar appears", async ({ page }) => {
        const before = (await box(page.getByTestId("lab-table"))).y;
        await row(page, "Ada").click();
        await expect(bar(page)).toBeVisible();
        const after = (await box(page.getByTestId("lab-table"))).y;
        expect(after).toBeCloseTo(before, 0);
    });

    test("sorting keeps the selection, which is by id", async ({ page }) => {
        await row(page, "Ada").click();
        await page.getByRole("button", { name: "Amount" }).click();
        await page.getByRole("button", { name: "Amount" }).click();
        await expect(row(page, "Ada")).toBeChecked();
        await expect(held(page)).toHaveText("a");
    });

    test("a selected row is tinted, and the tick says it without colour", async ({ page }) => {
        const tr = page.locator("tbody tr").first();
        const plain = await tr.evaluate((element) => getComputedStyle(element).backgroundColor);
        await row(page, "Ada").click();
        const tinted = await tr.evaluate((element) => getComputedStyle(element).backgroundColor);
        expect(tinted).not.toBe(plain);
        await expect(row(page, "Ada")).toBeChecked();
        // No aria-selected anywhere: a plain table is not a grid.
        await expect(page.locator("[aria-selected]")).toHaveCount(0);
    });
});

test.describe("rows that change under a selection", () => {
    test("a row that disappears: the app drops its id, and the count says what is left", async ({ page }) => {
        await open(page, "", { width: 1024, height: 800 });
        await row(page, "Ada").click();
        await row(page, "Bo").click();
        await press(page, "drop-first");
        await expect(held(page)).toHaveText("b");
        await expect(count(page)).toHaveText("1 row selected");
        await expect(all(page)).toBeChecked({ indeterminate: true });
        // And it does not come back with the row.
        await press(page, "restore");
        await expect(row(page, "Ada")).not.toBeChecked();
    });

    test("an app that does not clean up is still told the truth", async ({ page }) => {
        await open(page, "?prune=0", { width: 1024, height: 800 });
        await row(page, "Ada").click();
        await row(page, "Bo").click();
        await press(page, "drop-first");
        await expect(held(page)).toHaveText("a,b");
        await expect(actsOn(page)).toHaveText("b");
        await expect(count(page)).toHaveText("1 row selected");
    });

    test("a row that becomes disabled is no longer acted on", async ({ page }) => {
        await open(page, "", { width: 1024, height: 800 });
        await all(page).click();
        await press(page, "disable-bo");
        await expect(actsOn(page)).toHaveText("a,d,e");
        await expect(count(page)).toHaveText("3 rows selected");
        await expect(row(page, "Bo")).toBeDisabled();
    });

    test("an emptied table: nothing selected, the box is disabled, the bar is gone", async ({ page }) => {
        await open(page, "", { width: 1024, height: 800 });
        await all(page).click();
        await press(page, "empty");
        await expect(all(page)).toBeDisabled();
        expect(await state(page)).toEqual({ checked: false, indeterminate: false });
        await expect(bar(page)).not.toHaveAttribute("role", "region");
        await expect(bar(page).getByRole("button")).toHaveCount(0);
        await press(page, "restore");
        await expect(all(page)).toBeEnabled();
    });
});

test.describe("focus when the bar goes", () => {
    test.beforeEach(async ({ page }) => {
        await open(page, "?stacked=sm", PHONE);
    });

    test("Clear, by keyboard: focus goes back to the box it came from", async ({ page }) => {
        await row(page, "Dan").focus();
        await page.keyboard.press("Space");
        await expect(count(page)).toHaveText("1 row selected");
        // Into the bar by keyboard, as a user who tabbed up to it would.
        await bar(page).getByRole("button", { name: "Clear selection" }).focus();
        await page.keyboard.press("Enter");
        await expect(bar(page)).not.toHaveAttribute("role", "region");
        await expect(page.locator(":focus")).toHaveCount(1);
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
    });

    test("Clear, by click: focus returns to the box that was last used", async ({ page }) => {
        await row(page, "Dan").click();
        await bar(page).getByRole("button", { name: "Clear selection" }).click();
        await expect(row(page, "Dan")).toBeFocused();
        await expect(row(page, "Dan")).not.toBeChecked();
    });

    test("an action that deletes the rows: focus goes to the named select-all, not to the page or a blank bar", async ({ page }) => {
        await row(page, "Dan").click();
        await bar(page).getByTestId("lab-delete").click();
        await expect(page.locator("tbody tr")).toHaveCount(4);
        await expect(bar(page)).not.toHaveAttribute("role", "region");
        await expect(all(page)).toBeFocused();
        await expect(page.locator(":focus")).toHaveAccessibleName("Select all rows");
        // Nothing is said by the bar: the app says what was deleted.
        await expect(count(page)).toHaveText("");
        // Tab goes on from there.
        await page.keyboard.press("Tab");
        await expect(page.locator("body")).not.toBeFocused();
    });

    // Confirmed against round0's bar: it failed on "unticking the last row says nothing".
    test("the count is announced politely, once per change, and the buttons are not in the region", async ({ page }) => {
        await expect(count(page)).toHaveText("");
        await row(page, "Ada").click();
        await expect(count(page)).toHaveText("1 row selected");
        // role=status is a polite live region, and the only one in the bar.
        await expect(count(page)).toHaveAttribute("role", "status");
        await expect(bar(page).locator("[aria-live], [role=alert]")).toHaveCount(0);
        expect(await count(page).locator("button").count()).toBe(0);
        // Unticking the last row says nothing: only Clear says it was cleared.
        await row(page, "Ada").click();
        await expect(count(page)).toHaveText("");
        await row(page, "Ada").click();
        await bar(page).getByRole("button", { name: "Clear selection" }).click();
        await expect(count(page)).toHaveText("Selection cleared");
        await expect(count(page)).toHaveClass(/sr-only/);
    });
});

test.describe("forced colours", () => {
    test.use({ forcedColors: "active" });

    test("a selected row is outlined, and the mixed and ticked boxes are drawn in the system pair", async ({ page }) => {
        await open(page, "", { width: 1024, height: 800 });
        const tr = page.locator("tbody tr").first();
        const outline = (el: Locator) =>
            el.evaluate((node) => {
                const style = getComputedStyle(node);
                return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
            });
        expect((await outline(tr)).style).toBe("none");
        await row(page, "Ada").click();
        const selected = await outline(tr);
        expect(selected.style).toBe("solid");
        expect(selected.width).toBeGreaterThanOrEqual(2);
        // Unselected rows are not outlined.
        expect((await outline(page.locator("tbody tr").nth(1))).style).toBe("none");

        // The dash: Highlight on the fill, not the canvas, so it is seen.
        await row(page, "Bo").click();
        const dash = page.locator("[data-table-select-all] .selection-control-mixed");
        const colours = await dash.evaluate((node) => {
            const probe = document.createElement("span");
            probe.style.backgroundColor = "Highlight";
            document.body.append(probe);
            const highlight = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return { fill: getComputedStyle(node).backgroundColor, highlight, opacity: getComputedStyle(node).opacity };
        });
        expect(colours.opacity).toBe("1");
        expect(colours.fill).toBe(colours.highlight);
    });
});

test.describe("right to left", () => {
    test("select-all and the row boxes are at the right edge of the stacked block", async ({ page }) => {
        await open(page, "?stacked=sm&sort=1", PHONE);
        await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
        const first = await box(row(page, "Ada"));
        const block = await box(page.locator("tbody tr").first());
        expect(first.x + first.width, "At the start, which is the right").toBeGreaterThan(block.x + block.width - 40);
        const head = await box(all(page));
        expect(head.x + head.width).toBeGreaterThan(PHONE.width / 2);
        await noSidewaysScroll(page);
    });
});

test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the bar has no entrance to reduce: it is not animated", async ({ page }) => {
        await open(page, "", { width: 1024, height: 800 });
        await row(page, "Ada").click();
        await expect(bar(page)).toBeVisible();
        expect(await bar(page).evaluate((el) => el.getAnimations().length)).toBe(0);
        expect(await bar(page).evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^0s(, 0s)*$/);
    });
});

test.describe("a table that does not use selection", () => {
    const table = (page: Page) => page.getByRole("table", { name: "Q1 results" }).first();

    test("is as it was, stacked and not", async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 900 });
        await gotoHydrated(page, "/components/Table");
        const wide = await table(page).evaluate((element) => ({
            display: getComputedStyle(element).display,
            cell: getComputedStyle(element.querySelector("tbody td")!).display,
            selectCells: element.querySelectorAll(".table-select-cell, [data-table-select-all]").length,
            rowOutline: getComputedStyle(element.querySelector("tbody tr")!).outlineStyle,
            rowFill: getComputedStyle(element.querySelector("tbody tr")!).backgroundColor,
            head: element.querySelector("thead")!.getBoundingClientRect().height,
        }));
        expect(wide).toMatchObject({ display: "table", cell: "table-cell", selectCells: 0, rowOutline: "none", rowFill: "rgba(0, 0, 0, 0)" });
        expect(wide.head).toBeGreaterThan(20);

        await page.setViewportSize(PHONE);
        const phone = await table(page).evaluate((element) => ({
            display: getComputedStyle(element).display,
            cell: getComputedStyle(element.querySelector("tbody td")!).display,
            head: element.querySelector("thead")!.getBoundingClientRect().height,
            label: getComputedStyle(element.querySelector("tbody td")!, "::before").content,
        }));
        expect(phone.display).toBe("block");
        expect(phone.cell).toBe("flex");
        expect(phone.head, "The header row of a table with nothing to keep in view is still hidden").toBeLessThanOrEqual(1);
        expect(phone.label).toContain('"Region"');
    });
});

test.describe("the demo: sorting, selection and stacked rows together", () => {
    test.use({ hasTouch: true });

    test("select, sort, and delete, on a phone", async ({ page }) => {
        await page.setViewportSize(PHONE);
        await gotoHydrated(page, "/components/TableSelectAll");
        const demo = page.getByTestId("table-selection-demo-0");
        await expect(demo.getByRole("checkbox", { name: "Select all rows" })).toBeVisible();
        await demo.getByRole("checkbox", { name: "Select Björk AB" }).click();
        await demo.getByRole("button", { name: "Amount" }).click();
        await demo.getByRole("button", { name: "Amount" }).click();
        await expect(demo.getByRole("checkbox", { name: "Select Björk AB" })).toBeChecked();
        await expect(demo.getByRole("status")).toHaveText("1 row selected");
        await demo.getByRole("checkbox", { name: "Select all rows" }).click();
        await expect(demo.getByRole("status")).toHaveText("3 rows selected");
        await expect(demo.getByRole("checkbox", { name: "Select Cedern HB" })).toBeDisabled();
        await demo.getByRole("button", { name: "Delete" }).click();
        await expect(demo.getByRole("checkbox", { name: "Select Björk AB" })).toHaveCount(0);
        await expect(demo.getByRole("checkbox", { name: "Select Cedern HB" })).toBeVisible();
        await expect(demo.getByRole("checkbox", { name: "Select all rows" })).toBeDisabled();
    });
});

test.describe("the table follows the app, not the click", () => {
    const calls = (page: Page) => page.getByTestId("lab-calls");
    const native = (page: Page, name: string) =>
        row(page, name).evaluate((input) => (input as HTMLInputElement).checked);
    const fill = (page: Page, name: string) =>
        row(page, name).evaluate((input) => getComputedStyle(input.closest("tr")!).backgroundColor);

    test("an app that refuses: the row box is put back and the row is not tinted", async ({ page }) => {
        await open(page, "?mode=reject", { width: 1024, height: 800 });
        const plain = await fill(page, "Bo");
        await row(page, "Ada").click();
        await expect(calls(page), "the app heard the press").toHaveText("1");
        await expect(held(page)).toHaveText("");
        await expect.poll(() => native(page, "Ada")).toBe(false);
        expect(await fill(page, "Ada")).toBe(plain);
    });

    test("an app that refuses select-all: the box stays empty", async ({ page }) => {
        await open(page, "?mode=reject", { width: 1024, height: 800 });
        await all(page).click();
        await expect(calls(page)).toHaveText("1");
        await expect.poll(() => state(page)).toEqual({ checked: false, indeterminate: false });
    });

    test("an app that takes only some rows: select-all shows mixed, not ticked", async ({ page }) => {
        await open(page, "?mode=some", { width: 1024, height: 800 });
        await all(page).click();
        await expect(calls(page)).toHaveText("1");
        await expect(held(page)).toHaveText("a,b");
        await expect.poll(() => state(page)).toEqual({ checked: false, indeterminate: true });
        await expect(page.locator("[data-table-select-all] .selection-control-mixed")).toHaveCSS("opacity", "1");
        // Pressing the mixed box is refused in the same way: it takes two rows again.
        await all(page).click();
        await expect.poll(() => state(page)).toEqual({ checked: false, indeterminate: true });
    });

    // Passed on round0 as well: an app that accepts, even late, was never out of step. It pins that
    // the fix does not undo or lose a late acceptance.
    test("an app that answers late: the box shows the app's state until it answers, then follows", async ({ page }) => {
        await open(page, "?mode=later", { width: 1024, height: 800 });
        await row(page, "Ada").click();
        await expect(calls(page)).toHaveText("1");
        await expect(held(page)).toHaveText("");
        await expect(held(page)).toHaveText("a");
        await expect.poll(() => native(page, "Ada")).toBe(true);
        await expect.poll(() => state(page)).toEqual({ checked: false, indeterminate: true });
        expect(await fill(page, "Ada")).not.toBe(await fill(page, "Bo"));
    });

    test("a form reset leaves the boxes showing what the app holds", async ({ page }) => {
        await open(page, "?form=1", { width: 1024, height: 800 });
        await row(page, "Ada").click();
        await expect(held(page)).toHaveText("a");
        await page.getByTestId("lab-reset").click();
        await expect(held(page)).toHaveText("a");
        await expect.poll(() => native(page, "Ada")).toBe(true);
        await expect.poll(() => state(page)).toEqual({ checked: false, indeterminate: true });
        expect(await fill(page, "Ada")).not.toBe(await fill(page, "Bo"));
    });
});

test.describe("the bar does not cover what is focused", () => {
    /**
     * The focused control is on screen and nothing lies over its centre. The
     * lab page leaves the docs site's sticky header out (src/routes/+layout.svelte),
     * so whatever covers a control here is the page's own: the bar, and the
     * failure message names what it is. With the round0 sticky bar
     * (`sm:sticky sm:top-2`) the bar sat at the top edge, where Shift+Tab
     * leaves a control. Confirmed in Chromium: the desktop, 200% text and
     * 640x360 cases failed against round0's bar, on the overlap check.
     */
    async function clear(page: Page) {
        // WebKit scrolls to what Tab reached with the next frame.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const facts = await page.evaluate(() => {
            const active = document.activeElement as HTMLElement;
            const rect = active.getBoundingClientRect();
            const bar = document.querySelector('[data-testid="lab-bar"]')!.getBoundingClientRect();
            const overlap =
                rect.left < bar.right && rect.right > bar.left && rect.top < bar.bottom && rect.bottom > bar.top;
            const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
            const describe = (el: Element | null) =>
                el
                    ? `<${el.tagName.toLowerCase()}${el.getAttribute("data-testid") ? ` data-testid="${el.getAttribute("data-testid")}"` : ""}${el.getAttribute("role") ? ` role="${el.getAttribute("role")}"` : ""}> ${(el.textContent ?? "").trim().slice(0, 40)}`
                    : "nothing";
            return {
                coveredBy: describe(top),
                name: active.getAttribute("aria-label") ?? active.closest("label")?.textContent?.trim() ?? active.tagName,
                onScreen: rect.top >= 0 && rect.bottom <= window.innerHeight,
                overlap: overlap && bar.height > 0,
                hit: top === active || !!active.closest("label")?.contains(top),
            };
        });
        expect(facts.onScreen, `${facts.name} is on screen`).toBe(true);
        expect(facts.overlap, `${facts.name} is not under the bar`).toBe(false);
        expect(facts.hit, `${facts.name} is covered by ${facts.coveredBy}`).toBe(true);
    }

    async function shiftTabUp(page: Page, steps: number) {
        await row(page, "Row 30").focus();
        await page.keyboard.press("Space");
        await expect(bar(page)).toHaveAttribute("role", "region");
        for (let step = 0; step < steps; step += 1) {
            await page.keyboard.press("Shift+Tab");
            await clear(page);
        }
    }

    for (const [label, size, scale] of [
        ["desktop", { width: 1280, height: 720 }, null],
        ["200% text", { width: 1280, height: 720 }, "200%"],
        ["640x360 landscape", { width: 640, height: 360 }, null],
    ] as const) {
        test(`Shift+Tab up a long table, ${label}`, async ({ page }) => {
            await open(page, "?n=40", size);
            if (scale) await page.evaluate((value) => (document.documentElement.style.fontSize = value), scale);
            await shiftTabUp(page, 20);
        });
    }

    // Passed on round0 as well (the bar is outside the scroller there), so it does not catch the old
    // sticky bar; it guards visibility and focus order inside a scroller of its own.
    test("Shift+Tab up a long table in a scroller of its own", async ({ page }) => {
        await open(page, "?n=40&nested=1", { width: 1024, height: 700 });
        await shiftTabUp(page, 20);
    });
});

test.describe("the bar after the table", () => {
    test("announces, clears and returns focus as it does before the table", async ({ page }) => {
        await open(page, "?bar=after&n=40", { width: 1024, height: 700 });
        const table = await box(page.getByTestId("lab-table"));
        expect((await box(bar(page))).y, "after the table in the page").toBeGreaterThan(table.y + table.height - 1);
        await row(page, "Row 30").click();
        await expect(count(page)).toHaveText("1 row selected");
        await bar(page).getByRole("button", { name: "Clear selection" }).click();
        await expect(count(page)).toHaveText("Selection cleared");
        await expect(row(page, "Row 30")).toBeFocused();

        await row(page, "Row 30").click();
        await bar(page).getByTestId("lab-delete").click();
        await expect(all(page)).toBeFocused();
        await expect(count(page)).toHaveText("");
    });

    // Passed on round0 too: a layout property of putting the bar after the table, not a regression test.
    test("nothing above it moves when it appears, at 320px", async ({ page }) => {
        await open(page, "?bar=after&stacked=sm&sort=1", NARROW);
        const before = (await box(row(page, "Ada"))).y;
        await row(page, "Ada").click();
        await expect(bar(page)).toBeVisible();
        expect((await box(row(page, "Ada"))).y).toBeCloseTo(before, 0);
    });
});

test.describe("how far the focused box moves at 320px when the first row is selected", () => {
    test("bar before the table: measured and bounded; after the table: none", async ({ page }, info) => {
        await open(page, "?stacked=sm&sort=1", NARROW);
        const before = (await box(row(page, "Ada"))).y;
        await row(page, "Ada").click();
        await expect(bar(page)).toBeVisible();
        const moved = (await box(row(page, "Ada"))).y - before;
        info.annotations.push({ type: "move at 320px, bar before the table", description: `${moved}px` });
        // It is the bar's wrapped height less the one line that was kept for it.
        expect(moved).toBeLessThanOrEqual(120);
    });
});

/**
 * A real press of a reset button, with the reset left alone, cancelled early
 * (a capture listener on window, before Svelte's own at the document) or
 * cancelled late (a bubble listener on window, after Svelte has looked at
 * `defaultPrevented` in its microtask).
 *
 * A reset changes no selection, so after it every box, the tint, the count and
 * the app's own list must still agree with what the app holds, and no change
 * callback must have run. The cases are built so that the boxes' defaults differ
 * from what the app holds, or a missed resync could not show:
 * - some held, all held: every box's default is "unchecked" (see below), and the test ticks Ada, or
 *   presses select-all, so the app holds rows whose default is "unchecked";
 * - none held: an ordinary page cannot be here. The server renders a held row's box with the
 *   `checked` attribute, but Svelte removes it again as it hydrates (`remove_input_defaults`),
 *   so on a hydrated page every default is "unchecked" and a reset can only untick. The test sets
 *   this state up itself: it ticks and unticks Ada and Dan (so their checkedness is dirty and
 *   changing the default does not change `checked`), then sets `defaultChecked = true` on both.
 *   That is still worth testing: a native reset would tick two rows the app does not hold, the
 *   dangerous direction, and the page after a late cancellation shows what Svelte's own reset
 *   handler does with a default of "checked".
 * Each case first checks that its setup holds (`checked`, `defaultChecked` and what the app
 * holds, all before the reset), and that the reset was sent and was cancelled, or not, as planned.
 *
 * Confirmed in Chromium against round0's pieces: "reset left alone" and "cancelled late" fail at
 * the first native-box check, with some rows and with all rows held. "Cancelled early" passes on
 * round0 too, because then neither the browser nor Svelte resets anything: those cases only guard
 * against a future change. The "no rows held" cases also fail on round0 when the reset is left
 * alone and when it is cancelled late: Ada's native box ends up ticked although the app holds no
 * rows, the dangerous direction. Early cancellation passes there as well.
 */
test.describe("a real reset of the form around the table", () => {
    const ROWS = [
        ["Ada", "a"],
        ["Bo", "b"],
        ["Cia", "c"],
        ["Dan", "d"],
        ["Eva", "e"],
    ] as const;
    const ENABLED = ["a", "b", "d", "e"];

    type Cancel = "none" | "early" | "late";

    /** Arms the listeners on window, in the order that makes the logger see the final state. */
    async function arm(page: Page, cancel: Cancel) {
        await page.evaluate((mode) => {
            const log: { seen: number; prevented: boolean | null } = { seen: 0, prevented: null };
            (window as unknown as { __resetLog: typeof log }).__resetLog = log;
            if (mode === "early") window.addEventListener("reset", (event) => event.preventDefault(), { capture: true });
            if (mode === "late") window.addEventListener("reset", (event) => event.preventDefault());
            // Last on the bubble path: it sees whether anything cancelled the event.
            window.addEventListener("reset", (event) => {
                log.seen += 1;
                log.prevented = event.defaultPrevented;
            });
        }, cancel);
    }

    const resetLog = (page: Page) =>
        page.evaluate(() => (window as unknown as { __resetLog: { seen: number; prevented: boolean | null } }).__resetLog);

    /** One task later: the zero-delay resync has run. */
    const afterATask = (page: Page) => page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));

    const defaults = (page: Page) =>
        page.evaluate(() =>
            Object.fromEntries(
                [...document.querySelectorAll<HTMLInputElement>('[data-testid="lab-table"] tbody input[type=checkbox]')].map((input) => [
                    input.closest("label")!.textContent!.trim().replace(/^Select /, ""),
                    input.defaultChecked,
                ]),
            ),
        );

    /** Everything that shows a selection agrees with `held`, and nothing else ran. */
    async function agree(page: Page, held: string[], calls: string) {
        const plain = await fill(page, "Cia");
        for (const [name, id] of ROWS) {
            const want = held.includes(id);
            expect(await nativeChecked(page, name), `${name}'s native box`).toBe(want);
            if (id !== "c") expect((await fill(page, name)) !== plain, `${name}'s tint`).toBe(want);
        }
        const chosen = held.filter((id) => ENABLED.includes(id)).length;
        expect(await state(page), "select-all").toEqual({
            checked: chosen === ENABLED.length,
            indeterminate: chosen > 0 && chosen < ENABLED.length,
        });
        await expect(held_(page), "the app's own list").toHaveText([...held].sort().join(","));
        await expect(actsOn(page)).toHaveText(held.filter((id) => ENABLED.includes(id)).join(","));
        if (chosen > 0) await expect(count(page)).toHaveText(chosen === 1 ? "1 row selected" : `${chosen} rows selected`);
        else await expect(bar(page)).not.toHaveAttribute("role", "region");
        await expect(page.getByTestId("lab-calls"), "no change callback ran").toHaveText(calls);
    }

    const held_ = (page: Page) => page.getByTestId("lab-held");
    const nativeChecked = (page: Page, name: string) =>
        row(page, name).evaluate((input) => (input as HTMLInputElement).checked);
    const fill = (page: Page, name: string) =>
        row(page, name).evaluate((input) => getComputedStyle(input.closest("tr")!).backgroundColor);

    const STATES = [
        {
            label: "no rows held",
            query: "?form=1",
            async setup(page: Page) {
                // Tick and untick both, so each box's checkedness is dirty. Calls: 4.
                for (const name of ["Ada", "Dan"]) {
                    await row(page, name).click();
                    await row(page, name).click();
                }
                await expect(held_(page), "setup: the app holds none").toHaveText("");
                // The page's defaults are "unchecked" once hydrated; make them say "checked".
                await page.evaluate(() => {
                    for (const input of document.querySelectorAll<HTMLInputElement>('[data-testid="lab-table"] tbody input[type=checkbox]')) {
                        const label = input.closest("label")!.textContent!;
                        if (label.includes("Select Ada") || label.includes("Select Dan")) input.defaultChecked = true;
                    }
                });
                expect(await defaults(page), "setup: the defaults say Ada and Dan are ticked").toMatchObject({ Ada: true, Dan: true });
                expect(await nativeChecked(page, "Ada"), "setup: Ada is still unticked").toBe(false);
                expect(await nativeChecked(page, "Dan"), "setup: Dan is still unticked").toBe(false);
                return { held: [] as string[], calls: "4" };
            },
        },
        {
            label: "some rows held (select-all mixed)",
            query: "?form=1",
            async setup(page: Page) {
                await row(page, "Ada").click();
                const rowDefaults = await defaults(page);
                expect(rowDefaults, "setup: every default is unticked, the app holds Ada").toMatchObject({ Ada: false });
                expect(await state(page)).toEqual({ checked: false, indeterminate: true });
                return { held: ["a"], calls: "1" };
            },
        },
        {
            label: "all rows held",
            query: "?form=1",
            async setup(page: Page) {
                await all(page).click();
                const rowDefaults = await defaults(page);
                expect(rowDefaults, "setup: every default is unticked, the app holds all").toMatchObject({ Ada: false, Eva: false });
                expect(await state(page)).toEqual({ checked: true, indeterminate: false });
                return { held: ["a", "b", "d", "e"], calls: "1" };
            },
        },
    ];

    for (const cancel of ["none", "early", "late"] as const) {
        for (const initial of STATES) {
            test(`reset ${cancel === "none" ? "left alone" : `cancelled ${cancel}`}, ${initial.label}`, async ({ page }) => {
                await open(page, initial.query, { width: 1024, height: 800 });
                const { held, calls } = await initial.setup(page);
                await agree(page, held, calls);

                await arm(page, cancel);
                await page.getByTestId("lab-reset").click();
                await afterATask(page);

                // The reset was sent once, and was cancelled or not as planned.
                expect(await resetLog(page)).toEqual({ seen: 1, prevented: cancel !== "none" });

                // A reset is not a change of the selection.
                await agree(page, held, calls);

                // And the table still works: pressing Eva tells the app the right thing.
                const willHold = held.includes("e") ? held.filter((id) => id !== "e") : [...held, "e"];
                await row(page, "Eva").click();
                await agree(page, willHold, String(Number(calls) + 1));
            });
        }
    }
});

test.describe("which table the bar sends focus to, and what it is when there is none", () => {
    const otherAll = (page: Page) => page.getByRole("checkbox", { name: "Select all other" });

    /** Selects Dan and presses Delete: the box focus came from is gone, so the bar falls back. */
    async function deleteDan(page: Page) {
        await row(page, "Dan").click();
        await bar(page).getByTestId("lab-delete").click();
        await expect(page.locator("tbody tr").filter({ hasText: "Dan" })).toHaveCount(0);
    }

    test("one table, the bar before or after it: that table's select-all", async ({ page }) => {
        for (const query of ["", "?bar=after"]) {
            await open(page, query, { width: 1024, height: 800 });
            await deleteDan(page);
            await expect(all(page)).toBeFocused();
        }
    });

    for (const other of ["before", "after"]) {
        test(`a second table ${other} the bar's: no table is guessed; the bar is named and Tab goes on`, async ({ page }) => {
            await open(page, `?other=${other}`, { width: 1024, height: 800 });
            await deleteDan(page);
            // Not the other table's box, and not this table's: nothing says which is the bar's.
            await expect(otherAll(page)).not.toBeFocused();
            await expect(all(page)).not.toBeFocused();
            await expect(bar(page)).toBeFocused();
            // Named while it holds focus, so it is not read out as nothing; nothing is announced twice.
            await expect(bar(page)).toHaveAttribute("role", "group");
            await expect(bar(page)).toHaveAccessibleName("Nothing selected");
            await expect(count(page)).toHaveText("");
            // Tab goes on from the bar's place, and the name and role go once focus has left.
            await page.keyboard.press("Tab");
            await expect(bar(page)).not.toBeFocused();
            await expect(bar(page)).not.toHaveAttribute("role", /.+/);
            await expect(bar(page)).not.toHaveAttribute("aria-label", /.+/);
        });
    }

    test("tableid names the table: the other one is left alone", async ({ page }) => {
        await open(page, "?other=before&tableid=1", { width: 1024, height: 800 });
        await deleteDan(page);
        await expect(all(page)).toBeFocused();
    });

    test("with no rows left the bar is the last place, and it is named", async ({ page }) => {
        await open(page, "?other=before", { width: 1024, height: 800 });
        await all(page).click();
        await bar(page).getByTestId("lab-delete").click();
        await expect(bar(page)).toBeFocused();
        await expect(bar(page)).toHaveAccessibleName("Nothing selected");
    });
});

test.describe("rows removed after an await", () => {
    test("focus goes back to the box, then to select-all when the row goes (not to the page)", async ({ page }) => {
        await open(page, "?delete=later", { width: 1024, height: 800 });
        await row(page, "Dan").click();
        await bar(page).getByTestId("lab-delete").click();
        // The selection is clear at once and focus is on the box; the rows go 150ms later.
        await expect(row(page, "Dan")).toBeFocused();
        await expect(page.locator("tbody tr")).toHaveCount(4);
        await expect(all(page)).toBeFocused();
        await expect(page.locator(":focus")).toHaveAccessibleName("Select all rows");
    });

    test("focus the person moved elsewhere meanwhile is not taken", async ({ page }) => {
        await open(page, "?delete=later", { width: 1024, height: 800 });
        await row(page, "Dan").click();
        await bar(page).getByTestId("lab-delete").click();
        await expect(row(page, "Dan")).toBeFocused();
        await page.getByTestId("lab-after").focus();
        await expect(page.locator("tbody tr")).toHaveCount(4);
        await expect(page.getByTestId("lab-after")).toBeFocused();
    });

    test("a click on empty page in between is the person's: focus stays on the page", async ({ page }) => {
        await open(page, "?delete=later", { width: 1024, height: 800 });
        await row(page, "Dan").click();
        await bar(page).getByTestId("lab-delete").click();
        await expect(row(page, "Dan")).toBeFocused();
        await page.mouse.click(1010, 790);
        await expect(page.locator("tbody tr")).toHaveCount(4);
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    });
});

test.describe("the box's hit area and sideways scroll", () => {
    /**
     * A full-width scroller around a full-width table whose select column has no padding, so the box
     * is flush with the table's edge. `start`: the column is first, `end`: last. The box's row
     * reached 8px past the box on every side before: at the start that is the side a scroller cannot
     * scroll to (so `start` passes either way and guards the new start-side reach), but at the end it
     * added 8px of sideways scroll, which is what `end` catches.
     */
    for (const [edge, size] of [
        ["start", { width: 1024, height: 800 }],
        ["end", { width: 1024, height: 800 }],
        // Table has a 20rem minimum, so it fits its scroller from about 354px (320 + the lab's 32px padding + borders).
        // Narrower, the wrapper scrolls by design with or without the select column, which would not be like with like.
        ["end", { width: 400, height: 800 }],
    ] as const) {
        test(`select cells with no padding flush at the ${edge} of a scroller add no sideways scroll (${size.width}px)`, async ({ page }) => {
            await open(page, "?flush=1", size);
            const over = await page.evaluate((testid) => {
                const wrapper = document.querySelector(`[data-testid="${testid}"]`) as HTMLElement;
                const describe = (el: Element) =>
                    `${el.tagName.toLowerCase()}${el.getAttribute("data-testid") ? `[data-testid=${el.getAttribute("data-testid")}]` : ""}.${String(el.className).trim().replace(/\s+/g, ".").slice(0, 80)}`;
                // The wrapper, everything inside it, and every ancestor up to the page.
                const ancestors: HTMLElement[] = [];
                for (let el = wrapper.parentElement; el; el = el.parentElement) ancestors.push(el);
                const candidates = [wrapper, ...wrapper.querySelectorAll<HTMLElement>("*"), ...ancestors];
                return candidates
                    .filter((el) => {
                        // Only what can scroll sideways: not sr-only text or anything that clips (overflow hidden/clip).
                        if (el.classList.contains("sr-only")) return false;
                        const overflowX = getComputedStyle(el).overflowX;
                        return el === document.documentElement || overflowX === "auto" || overflowX === "scroll";
                    })
                    .map((el) => ({
                        el: describe(el),
                        extra: el.scrollWidth - el.clientWidth,
                        scrollWidth: el.scrollWidth,
                        clientWidth: el.clientWidth,
                    }))
                    // One pixel of rounding is allowed.
                    .filter((entry) => entry.extra > 1);
            }, `lab-flush-${edge}`);
            expect(
                over,
                `Scrolls sideways: ${over.map((o) => `${o.el} by ${o.extra}px (scrollWidth ${o.scrollWidth}, clientWidth ${o.clientWidth})`).join("; ")}`,
            ).toEqual([]);
        });
    }

    test("the box's hit area is still 44px tall on a coarse pointer, and as wide as before", async ({ browser }) => {
        const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: PHONE });
        const page = await context.newPage();
        await gotoHydrated(page, LAB);
        const target = await row(page, "Ada").evaluate((input) => {
            const rect = input.closest("label")!.getBoundingClientRect();
            return { height: rect.height, width: rect.width };
        });
        expect(target.height).toBeGreaterThanOrEqual(44);
        // 20px box and 8px padding on each side.
        expect(target.width).toBeGreaterThanOrEqual(36);
        await context.close();
    });
});

test.describe("Selection cleared is not left in the status", () => {
    test("it goes at the next key press, and a pointer press does the same", async ({ page }) => {
        await open(page, "", { width: 1024, height: 800 });
        await row(page, "Ada").click();
        await bar(page).getByRole("button", { name: "Clear selection" }).click();
        await expect(count(page)).toHaveText("Selection cleared");
        await page.keyboard.press("ArrowDown");
        await expect(count(page)).toHaveText("");

        await row(page, "Ada").click();
        await bar(page).getByRole("button", { name: "Clear selection" }).click();
        await expect(count(page)).toHaveText("Selection cleared");
        await page.getByTestId("lab-after").click();
        await expect(count(page)).toHaveText("");
    });
});
