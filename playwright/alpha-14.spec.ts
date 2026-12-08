import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * What jsdom cannot show of the 9.1.0-alpha.13 and alpha.14 additions: which
 * files an input really holds and a form submits, the header row of a stacked
 * table, and the parts of BottomSheet and Checkbox that need layout.
 */

const PHONE = { width: 390, height: 844 };
const file = (name: string, size = 4) => ({
    name,
    mimeType: "application/octet-stream",
    buffer: Buffer.alloc(size, "a"),
});

test.describe("FileUpload in a form", () => {
    const form = (page: Page) => page.getByTestId("file-upload-demo-form");
    const input = (page: Page) => form(page).locator('input[type="file"]');
    const sent = (page: Page) => page.getByTestId("file-upload-demo-sent");
    const held = (page: Page) =>
        input(page).evaluate((element) =>
            [...((element as HTMLInputElement).files ?? [])].map((item) => item.name),
        );
    const submit = (page: Page) => form(page).getByRole("button", { name: "Send receipts" }).click();

    /** Drops files on the area, as a drag from the desktop does. */
    async function drop(page: Page, names: string[]) {
        const dataTransfer = await page.evaluateHandle((all) => {
            const transfer = new DataTransfer();
            for (const name of all) transfer.items.add(new File(["a"], name));
            return transfer;
        }, names);
        await form(page).locator("label[for]").dispatchEvent("drop", { dataTransfer });
    }

    test.beforeEach(async ({ page }) => {
        await gotoHydrated(page, "/components/FileUpload");
    });

    test("required blocks an empty form, and a chosen file satisfies it and is submitted", async ({ page }) => {
        await submit(page);
        await expect(sent(page)).toHaveText("Sent: nothing yet");
        await input(page).setInputFiles(file("a.pdf"));
        expect(await input(page).evaluate((element) => (element as HTMLInputElement).checkValidity())).toBe(true);
        await submit(page);
        await expect(sent(page)).toHaveText("Sent: a.pdf");
    });

    test("only accepted files are held and submitted, from the chooser", async ({ page }) => {
        await input(page).setInputFiles([file("a.pdf"), file("b.txt"), file("c.pdf"), file("d.pdf")]);
        expect(await held(page)).toEqual(["a.pdf", "c.pdf"]);
        // The names are isolated for right-to-left text (U+2068 ... U+2069): the visible words are what is checked.
        await expect(form(page).getByRole("alert")).toHaveText(/\s*"[⁨]?b\.txt[⁩]?" can't be used\. Accepted types: \.pdf\. "[⁨]?d\.pdf[⁩]?" was left out\. Choose up to 2 files at a time\.\s*/);
        await submit(page);
        await expect(sent(page)).toHaveText("Sent: a.pdf, c.pdf");
    });

    test("a drop is held and submitted; one where nothing passes leaves it; a reset empties it", async ({ page }) => {
        await drop(page, ["a.pdf"]);
        expect(await held(page)).toEqual(["a.pdf"]);
        await drop(page, ["b.txt"]);
        expect(await held(page)).toEqual(["a.pdf"]);
        await submit(page);
        await expect(sent(page)).toHaveText("Sent: a.pdf");

        await form(page).getByRole("button", { name: "Start over" }).click();
        expect(await held(page)).toEqual([]);
        await expect(form(page).locator("[data-file-upload-names]")).toHaveCount(0);
        await expect(form(page).getByRole("alert")).toHaveCount(0);
    });

    test("a pressed reset button that a later listener cancels leaves the file", async ({ page }) => {
        await input(page).setInputFiles(file("a.pdf"));
        // A real press: between its listeners microtasks run, which `form.reset()` from a script hides.
        await page.evaluate(() =>
            window.addEventListener("reset", (event) => event.preventDefault(), { once: true }),
        );
        await form(page).getByRole("button", { name: "Start over" }).click();
        await page.waitForTimeout(100);
        expect(await held(page)).toEqual(["a.pdf"]);
        await expect(form(page).locator("[data-file-upload-names]")).toHaveText("a.pdf");
    });

    test("a long file name wraps inside the area on a narrow phone", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await input(page).setInputFiles(file(`${"x".repeat(120)}.pdf`));
        const area = form(page).locator("label[for]");
        await expect(area).toContainText("xxx");
        expect(await area.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    });

    test("without name or required the same file can be chosen twice", async ({ page }) => {
        const plain = page.getByLabel("SIE file").first();
        await plain.setInputFiles(file("a.se"));
        await expect(page.getByTestId("file-upload-demo-imported")).toHaveText("Imported: a.se");
        expect(await plain.evaluate((element) => (element as HTMLInputElement).files?.length)).toBe(0);
    });
});

test.describe("TableSortHeader in a stacked table", () => {
    const demo = (page: Page) => page.getByTestId("table-sort-demo-1");
    const firstCustomer = (page: Page) => demo(page).locator("tbody td").first();

    test("phone: the sort buttons are seen, can be pressed and focused, and sort", async ({ page }) => {
        await page.setViewportSize(PHONE);
        await gotoHydrated(page, "/components/TableSortHeader");
        const amount = demo(page).getByRole("button", { name: "Amount" });
        for (const name of ["Customer", "Amount"]) {
            const box = (await demo(page).getByRole("button", { name }).boundingBox())!;
            expect(box.height).toBeGreaterThanOrEqual(43.5);
            expect(box.width).toBeGreaterThanOrEqual(43.5);
        }
        await expect(firstCustomer(page)).toHaveText("Alm & Co");
        // A real click: it fails on a clipped button or one under something else.
        await amount.click();
        await expect(firstCustomer(page)).toHaveText("Cedern HB");
        await amount.focus();
        await page.keyboard.press("Enter");
        await expect(firstCustomer(page)).toHaveText("Alm & Co");
        await expect(demo(page).getByRole("columnheader", { name: "Amount" })).toHaveAttribute(
            "aria-sort",
            "descending",
        );
    });

    test("phone: a header that does not sort is hidden from view but still names its column", async ({ page }) => {
        await page.setViewportSize(PHONE);
        await gotoHydrated(page, "/components/TableSortHeader");
        const status = demo(page).getByRole("columnheader", { name: "Status" });
        const box = (await status.boundingBox())!;
        expect(Math.max(box.width, box.height)).toBeLessThanOrEqual(1);
        await expect(demo(page).getByRole("columnheader")).toHaveCount(3);
        const scroller = demo(page).locator("table").locator("..");
        expect(await scroller.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    });

    test("desktop: an ordinary header row", async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 900 });
        await gotoHydrated(page, "/components/TableSortHeader");
        await expect(demo(page).locator("thead")).toHaveCSS("display", "table-header-group");
        await expect(demo(page).locator("thead th").nth(1)).toHaveCSS("display", "table-cell");
    });
});

test("BottomSheet: fitMax caps the height, focus starts on the panel, the line follows the scroll", async ({
    page,
}) => {
    await page.setViewportSize(PHONE);
    await gotoHydrated(page, "/components/BottomSheet");
    await page.getByTestId("bottom-sheet-demo-terms-open").click();
    const sheet = page.getByRole("dialog", { name: "Rules" });
    await expect(sheet).toBeFocused();
    expect((await sheet.boundingBox())!.height).toBeLessThanOrEqual(PHONE.height * 0.85 + 1);

    const line = sheet.locator("[data-sheet-hairline]");
    const content = sheet.locator("[data-bottom-sheet-content]");
    await expect(line).toHaveCount(0);
    await content.evaluate((element) => element.scrollTo(0, 60));
    await expect(line).toHaveCount(1);
    await content.evaluate((element) => element.scrollTo(0, 0));
    await expect(line).toHaveCount(0);
});

test.describe("Checkbox at the end of a row, on a touch screen", () => {
    test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

    test("its touch target is 44px, ends at the row, and does not scroll the page", async ({ page }) => {
        await gotoHydrated(page, "/chaos-lab/checkbox-end");
        const row = page.getByTestId("checkbox-end-row");
        const target = (await row.getByRole("checkbox").boundingBox())!;
        expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(43.5);
        // The target itself, not the row's scrollWidth: the label's own `-m-2` reaches 8px past the row.
        const edge = (await row.boundingBox())!;
        expect(target.x + target.width).toBeLessThanOrEqual(edge.x + edge.width + 0.5);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
});
