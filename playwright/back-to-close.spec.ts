import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `createBackToClose` (G27) on SvelteKit's own router, on
 * /chaos-lab/back-to-close. The page before the lab is the lab's next page
 * with `?from=start`: a test that ends on it knows the helper left nothing
 * behind, and one that sees it too early knows the helper left the page.
 *
 * Playwright's Back goes to the entry before whatever it is. A browser's own
 * button passes over entries made without a press (see the guide on overlays),
 * which no test here can show.
 */

const LAB = "/chaos-lab/back-to-close";
test.use({ viewport: { width: 390, height: 780 }, hasTouch: true });

const lab = (page: Page) => page.getByTestId("back-lab");
const before = (page: Page) => page.getByTestId("from");
const sheet = (page: Page) => page.getByTestId("sheet");
const nested = (page: Page) => page.getByTestId("nested");
const entries = (page: Page) => page.evaluate(() => history.length);

/** Errors and router warnings: none is expected from any of this. */
const said = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
    const messages: string[] = [];
    said.set(page, messages);
    page.on("pageerror", (error) => messages.push(String(error)));
    page.on("console", (message) => {
        // SvelteKit 3 says once that `pushState` has a newer form; the recipe is right on both majors.
        if (["error", "warning"].includes(message.type()) && !/pushState.*deprecated|deprecated.*pushState/i.test(message.text())) {
            messages.push(message.text());
        }
    });
    await gotoHydrated(page, `${LAB}/next?from=start`);
    await page.getByTestId("to-lab").click();
    await expect(lab(page)).toBeVisible();
    // Marks the document, so a full load of the page would show.
    await page.evaluate(() => ((window as unknown as { marked: boolean }).marked = true));
});

test.afterEach(({ page }) => {
    expect(said.get(page)).toEqual([]);
});

async function open(page: Page) {
    await page.getByTestId("open-sheet").click();
    await expect(sheet(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => JSON.stringify(history.state).includes("pageUrl") || JSON.stringify(history.state).includes("pageurl"))).toBe(true);
}

/** One more Back is the page before the lab, by the router and in the same document. */
async function expectNothingLeft(page: Page) {
    await expect(lab(page)).toBeVisible();
    await page.goBack();
    await expect(before(page)).toHaveText("start");
    await expect(lab(page)).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { marked?: boolean }).marked)).toBe(true);
}

test("Back closes the sheet and stays; the next Back leaves. Focus and the scroll position are where they were", async ({ page }) => {
    await page.getByTestId("open-sheet").scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => window.scrollY);
    expect(scrolled).toBeGreaterThan(100);
    await open(page);
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId("open-sheet")).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
    await expect(page.getByTestId("last")).toHaveText("none");
    // Shallow: no navigation, so no beforeNavigate.
    await expect(page.getByTestId("navigations")).toHaveText("0");
    await expectNothingLeft(page);
});

for (const [way, close] of Object.entries({
    "Escape": (page: Page) => page.keyboard.press("Escape"),
    "the close button": (page: Page) => sheet(page).getByRole("button", { name: "Close", exact: true }).click(),
    "the backdrop": (page: Page) => page.evaluate(() => (document.querySelector('[data-testid="sheet"]')!.parentElement as HTMLElement).click()),
    "a button of the app": (page: Page) => page.getByTestId("close-both").click(),
})) {
    test(`${way} takes the entry off; opened again it works as before`, async ({ page }) => {
        await open(page);
        const length = await entries(page);
        await close(page);
        await expect(sheet(page)).toHaveCount(0);
        await open(page);
        await page.goBack();
        await expect(sheet(page)).toHaveCount(0);
        // Used again, not added to.
        expect(await entries(page)).toBe(length);
        await expectNothingLeft(page);
    });
}

test("opened, closed and opened many times quickly: nothing is left over", async ({ page }) => {
    await page.evaluate(async () => {
        const opener = document.querySelector<HTMLElement>('[data-testid="open-sheet"]')!;
        for (let round = 0; round < 12; round += 1) {
            opener.click();
            await new Promise((resolve) => setTimeout(resolve, (round * 7) % 20));
            document.querySelector<HTMLElement>('[data-testid="close-both"]')?.click();
            await new Promise((resolve) => setTimeout(resolve, (round * 5) % 15));
        }
    });
    await expect(sheet(page)).toHaveCount(0);
    await page.waitForTimeout(300);
    await expectNothingLeft(page);
});

test("a dialog over the sheet: Back closes one at a time; Forward does not close the sheet", async ({ page }) => {
    await open(page);
    await page.getByTestId("open-nested").click();
    await expect(nested(page)).toBeVisible();
    await page.waitForTimeout(100);
    await page.goBack();
    await expect(nested(page)).toHaveCount(0);
    await expect(sheet(page)).toBeVisible();
    await page.goForward();
    await page.waitForTimeout(200);
    await expect(sheet(page)).toBeVisible();
    await expect(nested(page)).toHaveCount(0);
    await page.goBack();
    await page.waitForTimeout(200);
    await expect(sheet(page)).toBeVisible();
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expectNothingLeft(page);
});

test("both closed in one handler, and one opened in the place of the other", async ({ page }) => {
    await open(page);
    await page.getByTestId("open-nested").click();
    await expect(nested(page)).toBeVisible();
    await page.waitForTimeout(100);
    await page.getByTestId("nested-close-both").click();
    await expect(sheet(page)).toHaveCount(0);
    await page.waitForTimeout(200);

    await open(page);
    const length = await entries(page);
    await page.getByTestId("swap").click();
    await expect(page.getByTestId("other")).toBeVisible();
    await expect(sheet(page)).toHaveCount(0);
    await page.waitForTimeout(200);
    expect(await entries(page)).toBe(length);
    await page.goBack();
    await expect(page.getByTestId("other")).toHaveCount(0);
    await expectNothingLeft(page);
});

test("a link in the sheet: the next page, and the entry costs one more Back", async ({ page }) => {
    await open(page);
    await page.getByTestId("link").click();
    await expect(before(page)).toHaveText("link");
    await expect(sheet(page)).toHaveCount(0);
    await page.goBack();
    await expect(lab(page)).toBeVisible();
    await expect(sheet(page)).toHaveCount(0);
    await page.goBack();
    await expect(lab(page)).toBeVisible();
    await expectNothingLeft(page);
});

test("a menu in the layout, closed in afterNavigate: the page changes, and the entry costs one more Back", async ({ page }) => {
    await page.getByTestId("open-menu").click();
    await expect(page.getByTestId("menu")).toBeVisible();
    await page.waitForTimeout(100);
    await page.getByTestId("menu-link").click();
    await expect(before(page)).toHaveText("menu");
    await expect(page.getByTestId("menu")).toHaveCount(0);
    await page.waitForTimeout(200);
    await expect(before(page)).toHaveText("menu");
    await page.goBack();
    await expect(lab(page)).toBeVisible();
    await expect(page.getByTestId("menu")).toHaveCount(0);
    await page.goBack();
    await expectNothingLeft(page);
});

test("close() and then goto(): the navigation is made, and Back goes to the page with the sheet closed", async ({ page }) => {
    await open(page);
    await page.getByTestId("close-and-go").click();
    await expect(before(page)).toHaveText("goto");
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expectNothingLeft(page);
});

test("a link to a place on the page: the sheet stays open, Back returns to it, and the next Back closes it", async ({ page }) => {
    await open(page);
    await page.getByTestId("link-hash").click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#place");
    await page.waitForTimeout(200);
    await expect(sheet(page)).toBeVisible();
    await page.goBack();
    await page.waitForTimeout(200);
    await expect(sheet(page)).toBeVisible();
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expectNothingLeft(page);
});

test("Forward to the entry: the page with the sheet closed, and one more Back", async ({ page }) => {
    await open(page);
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await page.goForward();
    await page.waitForTimeout(200);
    await expect(sheet(page)).toHaveCount(0);
    // Opened from there, it still closes on Back.
    await open(page);
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expect(lab(page)).toBeVisible();
    await page.goBack();
    await expectNothingLeft(page);
});

test("a reload with the sheet open: the sheet is closed, and one more Back", async ({ page }) => {
    await open(page);
    await page.reload();
    await expect(page.locator("html[data-zabi-hydrated]")).toBeAttached();
    await expect(sheet(page)).toHaveCount(0);
    await page.evaluate(() => ((window as unknown as { marked: boolean }).marked = true));
    await open(page);
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await page.goBack();
    await expectNothingLeft(page);
});

test("invalidate() while it is open: the data is read again and the sheet stays, with its text; Back still closes it", async ({ page }) => {
    await open(page);
    await page.getByTestId("name").fill("Ada");
    const read = await page.getByTestId("read").textContent();
    await page.getByTestId("invalidate").click();
    await expect(page.getByTestId("read")).not.toHaveText(read!);
    await expect(sheet(page)).toBeVisible();
    await expect(page.getByTestId("name")).toHaveValue("Ada");
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expectNothingLeft(page);
});

test("page.state of an entry the app made is kept", async ({ page }) => {
    await page.getByTestId("push-state").click();
    await expect(page.getByTestId("page-state")).toHaveText('{"tab":"two"}');
    await open(page);
    await expect(page.getByTestId("page-state")).toHaveText('{"tab":"two"}');
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId("page-state")).toHaveText('{"tab":"two"}');
    await page.goBack();
    await expect(page.getByTestId("page-state")).toHaveText("{}");
    await expectNothingLeft(page);
});

test("a refusal through onbeforeclose keeps the entry; Back is not asked and closes", async ({ page }) => {
    await open(page);
    await page.getByTestId("refuse").click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("asked")).toHaveText("1");
    await page.waitForTimeout(200);
    await expect(sheet(page)).toBeVisible();
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId("asked")).toHaveText("1");
    await expectNothingLeft(page);
});

test("the documented order for a save: close(), then invalidate(): the data is read again", async ({ page }) => {
    await open(page);
    const read = await page.getByTestId("read").textContent();
    await page.getByTestId("save").click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId("read")).not.toHaveText(read!);
    await expectNothingLeft(page);
});

test("the same from onclose, for a sheet the user closes", async ({ page }) => {
    await page.getByTestId("open-note").click();
    await expect(page.getByTestId("note")).toBeVisible();
    await page.waitForTimeout(100);
    const read = await page.getByTestId("read").textContent();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("note")).toHaveCount(0);
    await expect(page.getByTestId("read")).not.toHaveText(read!);
    await expectNothingLeft(page);
});

test("a question over the sheet, both with Back: Back answers it, and the sheet can be closed after", async ({ page }) => {
    const note = page.getByTestId("note");
    const question = page.getByRole("alertdialog", { name: "Leave without saving?" });
    await page.getByTestId("open-note").click();
    await note.getByLabel("Text").fill("Milk");
    await page.keyboard.press("Escape");
    await expect(question).toBeVisible();
    await page.waitForTimeout(100);
    await page.goBack();
    await expect(question).toHaveCount(0);
    await expect(note).toBeVisible();
    await expect(note.getByLabel("Text")).toHaveValue("Milk");
    // Asked again, so the first question was answered.
    await page.keyboard.press("Escape");
    await expect(question).toBeVisible();
    await page.waitForTimeout(100);
    await question.getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(question).toHaveCount(0);
    await expect(page.getByTestId("last")).toHaveText("escape");
    await page.waitForTimeout(300);
    await expectNothingLeft(page);
});

for (const [entry, press] of [["a shallow entry", "shallow-inside"], ["a link to a place on the page", "link-hash"]] as const) {
    test(`${entry} between the sheet and the dialog: one Back closes one; Forward leaves the sheet open`, async ({ page }) => {
        await open(page);
        await page.getByTestId(press).click();
        await page.waitForTimeout(150);
        await page.goBack();
        await page.waitForTimeout(150);
        await expect(sheet(page)).toBeVisible();
        await page.goForward();
        await page.waitForTimeout(150);
        await expect(sheet(page)).toBeVisible();
        await page.getByTestId("open-nested").click();
        await expect(nested(page)).toBeVisible();
        await page.waitForTimeout(150);
        await page.goBack();
        await expect(nested(page)).toHaveCount(0);
        await page.waitForTimeout(150);
        await expect(sheet(page)).toBeVisible();
        await page.goBack();
        await page.waitForTimeout(150);
        await expect(sheet(page)).toBeVisible();
        await page.goBack();
        await expect(sheet(page)).toHaveCount(0);
        await expectNothingLeft(page);
    });
}
