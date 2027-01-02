import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Two things 10.0 changed that only a browser can measure, on /phone-lab.
 *
 * A Modal drawn as a dialog with more content than the window holds: the
 * content scrolls between the header and the footer, and the title, the
 * close button and the footer stay where they are. In 9 the whole panel
 * scrolled and took them with it. The classes are held in
 * tests/modal-scroll.test.ts; that they give this layout is measured here.
 *
 * A SlideUp is rendered in `document.body` unless `portal={false}`.
 */

const DESKTOP = { width: 1280, height: 600 };

async function gotoLab(page: Page) {
    await page.goto("/phone-lab", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("phone-lab-hydrated"), "The lab must hydrate before anything is pressed").toBeAttached({
        timeout: 30_000,
    });
}

async function box(locator: Locator) {
    const rect = await locator.boundingBox();
    expect(rect, "The element must be laid out").not.toBeNull();
    return rect!;
}

/** The panel has stopped moving: two readings a frame apart are the same. */
async function settled(page: Page, locator: Locator) {
    await expect
        .poll(async () => {
            const first = await box(locator);
            await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
            const second = await box(locator);
            return first.y === second.y && first.height === second.height;
        })
        .toBe(true);
}

test.describe("a long Modal as a dialog", () => {
    test.use({ viewport: DESKTOP });

    test("the content scrolls; the title, the close button and the footer stay", async ({ page }) => {
        await gotoLab(page);
        await page.getByTestId("modal-long-open").click();
        const dialog = page.getByTestId("modal-long");
        await expect(dialog).toBeVisible();
        await settled(page, dialog);

        const body = dialog.locator("[data-modal-body]");
        expect(
            await body.evaluate((el) => el.scrollHeight > el.clientHeight),
            "The text must be longer than the dialog, or this proves nothing",
        ).toBe(true);

        const panel = await box(dialog);
        expect(panel.y, "The whole dialog is in the window").toBeGreaterThanOrEqual(0);
        expect(panel.y + panel.height).toBeLessThanOrEqual(DESKTOP.height);

        const title = dialog.getByRole("heading", { name: "Terms of play" });
        const close = dialog.getByRole("button", { name: "Close" });
        const accept = page.getByTestId("modal-long-accept");
        const before = { title: await box(title), close: await box(close), accept: await box(accept) };
        expect(before.accept.y + before.accept.height, "The footer is in the dialog").toBeLessThanOrEqual(
            panel.y + panel.height,
        );

        await body.evaluate((el) => (el.scrollTop = el.scrollHeight));
        expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
        expect(await box(title)).toEqual(before.title);
        expect(await box(close)).toEqual(before.close);
        expect(await box(accept)).toEqual(before.accept);
        expect(await dialog.evaluate((el) => el.scrollTop), "The panel itself does not scroll").toBe(0);

        // The last paragraph has scrolled clear of the footer.
        const last = await box(dialog.locator("[data-long-paragraph]").last());
        expect(last.y + last.height).toBeLessThanOrEqual(before.accept.y);
    });

    test("the wheel over the content scrolls the content", async ({ page }) => {
        await gotoLab(page);
        await page.getByTestId("modal-long-open").click();
        const dialog = page.getByTestId("modal-long");
        await expect(dialog).toBeVisible();
        await settled(page, dialog);
        const body = dialog.locator("[data-modal-body]");
        await body.hover();
        await page.mouse.wheel(0, 400);
        await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    });
});

test.describe("SlideUp and the portal", () => {
    test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

    test("is rendered in document.body by default, and in place with portal={false}", async ({ page }) => {
        await gotoLab(page);
        await page.getByTestId("slide-open").click();
        const sheet = page.getByRole("dialog", { name: "Rename team" });
        await expect(sheet).toBeVisible();
        expect(
            await sheet.evaluate((el) => {
                // The child of <body> that holds the app, found from the page's <main>.
                let app: Element = document.querySelector("main")!;
                while (app.parentElement && app.parentElement !== document.body) app = app.parentElement;
                return document.body.contains(el) && !app.contains(el);
            }),
            "The sheet is under <body>, outside the element the app is rendered in",
        ).toBe(true);
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();

        await page.getByTestId("chrome-slide-open").evaluate((el) => (el as HTMLElement).click());
        await expect(page.getByTestId("chrome-slide-host").getByRole("dialog")).toBeVisible();
    });
});
