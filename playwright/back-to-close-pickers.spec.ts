import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `createBackToClose` with `pickersFirst` (G50) on SvelteKit's own router, on
 * /chaos-lab/back-to-close/pickers: Back closes the open picker, and the next
 * Back the overlay it is in. The page before the lab is the lab's next page
 * with `?from=start`, so a Back too many shows.
 */

const LAB = "/chaos-lab/back-to-close/pickers";

const outer = (page: Page) => page.getByTestId("outer");
const nested = (page: Page) => page.getByTestId("nested");
const lab = (page: Page) => page.getByTestId("pickers-lab");
const read = (page: Page) => page.getByTestId("read");
const entries = (page: Page) => page.evaluate(() => history.length);
/** Long enough for the router to have made its entry, or stepped back. */
const settle = (page: Page) => page.waitForTimeout(350);

const errors = new WeakMap<Page, string[]>();

async function openSheet(page: Page) {
    await page.getByTestId("open-sheet").click();
    await expect(outer(page)).toBeVisible();
    await settle(page);
}

async function press(page: Page, name: string, within: Locator = outer(page)) {
    await within
        .getByRole("combobox", { name: new RegExp(`^${name}`) })
        .or(within.getByRole("button", { name, exact: true }))
        .first()
        .click();
    await settle(page);
}

/** Closed, on the lab, and one more Back is the page before it. */
async function expectNothingLeft(page: Page) {
    await expect(lab(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await settle(page);
    await page.goBack();
    await expect(page.getByTestId("from")).toHaveText("start");
}

const pickers: Record<string, { open: (page: Page) => Promise<void>; shown: (page: Page) => Locator }> = {
    "a Select": { open: (page) => press(page, "Kind"), shown: (page) => page.getByRole("option", { name: "Pear" }) },
    "a Select in a sheet": { open: (page) => press(page, "Place"), shown: (page) => page.getByRole("option", { name: "Pear" }) },
    "a Dropdown": { open: (page) => press(page, "Menu"), shown: (page) => page.getByRole("menuitem", { name: "Copy" }) },
    "a Dropdown in a sheet": { open: (page) => press(page, "Menu in a sheet"), shown: (page) => page.getByRole("menuitem", { name: "Paste" }) },
    "a DateField": { open: (page) => press(page, "Day"), shown: (page) => page.locator('[data-temporal-sheet="date"]') },
    "a TimeField": { open: (page) => press(page, "Time"), shown: (page) => page.locator('[data-temporal-sheet="time"]') },
    "a MonthField": { open: (page) => press(page, "Month"), shown: (page) => page.locator('[data-temporal-sheet="month"]') },
    "a DateRangeField": { open: (page) => press(page, "Start date"), shown: (page) => page.locator('[data-temporal-sheet="date"]') },
    "a MultiSelect": { open: (page) => press(page, "Many"), shown: (page) => page.getByRole("option", { name: "Pear" }) },
    "a Combobox": {
        open: async (page) => {
            await outer(page).getByRole("combobox", { name: /^Town/ }).pressSequentially("Oslo", { delay: 60 });
            await settle(page);
            // The entry is made while the person types: focus and the text stay.
            await expect(outer(page).getByRole("combobox", { name: /^Town/ })).toHaveValue("Oslo");
            await expect(outer(page).getByRole("combobox", { name: /^Town/ })).toBeFocused();
        },
        shown: (page) => page.getByRole("option", { name: "Oslo" }),
    },
    "a ColorPicker": {
        open: async (page) => {
            await outer(page).locator("[data-color-picker-open]").click();
            await settle(page);
        },
        shown: (page) => page.getByRole("slider").first(),
    },
};

for (const navigationApi of [true, false]) {
    test.describe(navigationApi ? "with the Navigation API" : "without the Navigation API", () => {
        test.use({ viewport: { width: 390, height: 780 }, hasTouch: true });
        test.beforeEach(async ({ page }) => {
            const messages: string[] = [];
            errors.set(page, messages);
            page.on("pageerror", (error) => messages.push(String(error)));
            if (!navigationApi) {
                await page.addInitScript(() => Object.defineProperty(window, "navigation", { value: undefined, configurable: true }));
            }
            await gotoHydrated(page, "/chaos-lab/back-to-close/next?from=start");
            await page.evaluate((to) => {
                const link = Object.assign(document.createElement("a"), { href: to, textContent: "Lab" });
                document.body.append(link);
                link.click();
                link.remove();
            }, LAB);
            await expect(lab(page)).toBeVisible();
        });
        test.afterEach(({ page }) => {
            expect(errors.get(page)).toEqual([]);
        });

        for (const [what, { open, shown }] of Object.entries(pickers)) {
            test(`${what}: Back closes it, the next Back the sheet, and nothing is left`, async ({ page }) => {
                await openSheet(page);
                await open(page);
                await expect(shown(page)).toBeVisible();
                await page.goBack();
                await expect(shown(page)).toHaveCount(0);
                await settle(page);
                await expect(outer(page)).toBeVisible();
                expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
                await page.goBack();
                await expect(outer(page)).toHaveCount(0);
                await expect(page.getByTestId("backs")).toHaveText("1");
                await expectNothingLeft(page);
            });
        }

        test("choosing: the refresh it starts is not stopped, no entry is added for the next picker, and one Back closes the sheet", async ({ page }) => {
            await openSheet(page);
            const before = await read(page).textContent();
            await press(page, "Kind");
            await page.getByRole("option", { name: "Pear" }).click();
            await expect(read(page)).not.toHaveText(before!);
            const length = await entries(page);
            await press(page, "Day");
            await page.keyboard.press("Escape");
            await press(page, "Menu");
            await page.getByRole("menuitem", { name: "Copy" }).click();
            await settle(page);
            expect(await entries(page)).toBe(length);
            const again = await read(page).textContent();
            await page.goBack();
            await expect(outer(page)).toHaveCount(0);
            // What `onback` read again was not stopped by the step the helper took.
            await expect(read(page)).not.toHaveText(again!);
            await expect(page.getByTestId("backs")).toHaveText("1");
            await expectNothingLeft(page);
        });

        test("a Dropdown with a one-way `open`: closed by Back, one press opens it again", async ({ page }) => {
            const item = page.getByRole("menuitem", { name: "Rename" });
            await openSheet(page);
            for (let i = 0; i < 2; i += 1) {
                await press(page, "One-way menu");
                await expect(item).toBeVisible();
                await page.goBack();
                await expect(item).toHaveCount(0);
                await settle(page);
                await expect(outer(page)).toBeVisible();
            }
        });

        test("a picker opened while the page reads its data: the refresh goes on", async ({ page }) => {
            await openSheet(page);
            await press(page, "Kind");
            await page.goBack();
            await settle(page);
            await press(page, "Kind");
            await page.goBack();
            await settle(page);
            const before = await read(page).textContent();
            await outer(page).getByRole("combobox", { name: /^Kind/ }).click();
            await page.getByRole("option", { name: "Pear" }).click();
            await outer(page).getByRole("button", { name: "Menu", exact: true }).click();
            await expect(read(page)).not.toHaveText(before!);
            await expect(page.getByRole("menuitem", { name: "Copy" })).toBeVisible();
        });

        test("a choice that navigates is followed; the two entries cost two more Backs", async ({ page }) => {
            await openSheet(page);
            await press(page, "Place");
            await page.getByRole("option", { name: "Pear" }).click();
            await expect(page.getByTestId("from")).toHaveText("choice");
            await settle(page);
            await expect(page.getByTestId("from")).toHaveText("choice");
            for (let i = 0; i < 3; i += 1) {
                await page.goBack();
                await expect(lab(page)).toBeVisible();
                await expect(page.getByRole("dialog")).toHaveCount(0);
                await settle(page);
            }
            await expectNothingLeft(page);
        });

        test("the menu and the sheet closed in one handler, and close() before a refresh", async ({ page }) => {
            await openSheet(page);
            await press(page, "Menu");
            await page.getByRole("menuitem", { name: "Finish" }).click();
            await expect(outer(page)).toHaveCount(0);
            await settle(page);
            await openSheet(page);
            await press(page, "Kind");
            await page.keyboard.press("Escape");
            const before = await read(page).textContent();
            await page.getByTestId("save").click();
            await expect(outer(page)).toHaveCount(0);
            await expect(read(page)).not.toHaveText(before!);
            await expect(page.getByTestId("backs")).toHaveText("0");
            await expectNothingLeft(page);
        });

        test("a dialog opened from the menu, with a Select of its own: one Back closes one thing", async ({ page }) => {
            await openSheet(page);
            await press(page, "Menu");
            await page.getByRole("menuitem", { name: "More" }).click();
            await expect(nested(page)).toBeVisible();
            await settle(page);
            await press(page, "Inner", nested(page));
            await expect(page.getByRole("option", { name: "Pear" })).toBeVisible();
            await page.goBack();
            await expect(page.getByRole("option", { name: "Pear" })).toHaveCount(0);
            await expect(nested(page)).toBeVisible();
            await settle(page);
            await page.goBack();
            await expect(nested(page)).toHaveCount(0);
            await settle(page);
            await expect(outer(page)).toBeVisible();
            await page.goBack();
            await expect(outer(page)).toHaveCount(0);
            await expectNothingLeft(page);
        });

        test("Forward does not open or close anything; a reload shows it closed", async ({ page }) => {
            await openSheet(page);
            await press(page, "Kind");
            await page.goBack();
            await settle(page);
            await page.goForward();
            await settle(page);
            await expect(outer(page)).toBeVisible();
            await expect(page.getByRole("option", { name: "Pear" })).toHaveCount(0);
            await press(page, "Kind");
            await page.goBack();
            await expect(page.getByRole("option", { name: "Pear" })).toHaveCount(0);
            await expect(outer(page)).toBeVisible();
            await settle(page);
            await page.reload();
            await expect(page.locator("html[data-zabi-hydrated]")).toBeAttached();
            await expect(page.getByRole("dialog")).toHaveCount(0);
            await openSheet(page);
            await press(page, "Kind");
            await page.goBack();
            await settle(page);
            await expect(outer(page)).toBeVisible();
            await page.goBack();
            await expect(outer(page)).toHaveCount(0);
            await expect(lab(page)).toBeVisible();
        });

        test("an entry of the app's after a picker: a Back never closes two things or leaves", async ({ page }) => {
            await openSheet(page);
            await press(page, "Kind");
            await page.keyboard.press("Escape");
            await page.getByTestId("shallow").click();
            await settle(page);
            await press(page, "Kind");
            await page.goBack();
            await expect(page.getByRole("option", { name: "Pear" })).toHaveCount(0);
            await expect(outer(page)).toBeVisible();
            await settle(page);
            await page.goBack(); // The app's own.
            await settle(page);
            await expect(outer(page)).toBeVisible();
            await page.goBack();
            await expect(outer(page)).toHaveCount(0);
            await expectNothingLeft(page);
        });

        test("opened by script with the sheet, two Backs; two entries back at once closes both", async ({ page }) => {
            await page.getByTestId("open-by-script").click();
            const copy = page.getByRole("menuitem", { name: "Copy" });
            await expect(copy).toBeVisible();
            await settle(page);
            await page.goBack();
            await expect(copy).toHaveCount(0);
            await expect(outer(page)).toBeVisible();
            await settle(page);
            await press(page, "Menu");
            // What a browser does that passes over an entry made without a press.
            await page.evaluate(() => history.go(-2));
            await expect(outer(page)).toHaveCount(0);
            await expect(page.getByTestId("backs")).toHaveText("1");
            await expectNothingLeft(page);
        });

        test("without `pickersFirst` one Back closes both", async ({ page }) => {
            await page.getByTestId("open-plain").click();
            await settle(page);
            const length = await entries(page);
            await press(page, "Plain kind", page.getByTestId("plain"));
            expect(await entries(page)).toBe(length);
            await page.goBack();
            await expect(page.getByTestId("plain")).toHaveCount(0);
            await expectNothingLeft(page);
        });
    });
}

test.describe("on a wide screen", () => {
    test.use({ viewport: { width: 1200, height: 800 } });
    test("Back closes the pop-over of a Select, then the dialog, as Escape does", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await openSheet(page);
        for (const back of [() => page.keyboard.press("Escape"), () => page.goBack()]) {
            await press(page, "Kind");
            await expect(page.getByRole("option", { name: "Pear" })).toBeVisible();
            await back();
            await expect(page.getByRole("option", { name: "Pear" })).toHaveCount(0);
            await settle(page);
            await expect(outer(page)).toBeVisible();
        }
        await page.goBack();
        await expect(outer(page)).toHaveCount(0);
    });
});
