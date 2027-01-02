import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated, markDocument, sameDocument, scrollLock, waitForHydration, watch } from "./support";

/**
 * What depends on SvelteKit, in the built app: the pages under /kit of the compatibility app.
 *
 *   Pagination with `href` on SvelteKit's navigation, the cases of playwright/pagination.spec.ts in the main
 *   repository that are about navigation and focus (they run there on SvelteKit 3);
 *   an overlay that is open when the app navigates;
 *   createBackToClose with the router's pushState: Back, every other way to close, and links;
 *   the fields in a form with a form action, with and without `use:enhance`, and `focusFirstInvalid` after
 *   an action that fails;
 *   CommandPalette opened by its button and by its shortcut, narrowed by typing, and a command run;
 *   components that draw a link, which the router has to pick up;
 *   AppNavigation with the address from SvelteKit.
 */

const pageOf = (host: Locator, n: number) => host.locator(`[data-page="${n}"]`);
const currentOf = (host: Locator) => host.locator('[aria-current="page"]');

const NAV_LAB = "/kit/pagination";

async function gotoNavLab(page: Page, mode: string) {
    await gotoHydrated(page, `${NAV_LAB}?mode=${mode}`);
    await expect(page.getByTestId("nav-pagination")).toBeVisible();
    await expect(page.getByTestId("nav-data-page")).toHaveText("3");
}

const counter = async (page: Page, id: string) => Number(await page.getByTestId(id).textContent());
const navControl = (page: Page) => page.getByTestId("nav-pagination");

for (const mode of ["unbound", "bound", "callback"]) {
    test.describe(`Pagination with href on SvelteKit navigation, ${mode}`, () => {
        test.beforeEach(async ({ page }) => {
            await gotoNavLab(page, mode);
        });

        test("a successful navigation: the address, the rows and the control agree on the new page, and the document is not loaded again", async ({
            page,
        }) => {
            await markDocument(page);
            const completed = await counter(page, "nav-completed");
            await pageOf(navControl(page), 5).click();
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}&p=5`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("5");
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "5");
            if (mode === "callback") await expect(page.getByTestId("nav-told")).toHaveText("5");
            expect(await sameDocument(page)).toBe(true);
        });

        test("a cancelled navigation: the address and the rows stay, and so does the control", async ({ page }) => {
            await page.evaluate(() => window.dispatchEvent(new CustomEvent("pagination-nav-lab", { detail: { block: true } })));
            const cancelled = await counter(page, "nav-cancelled");
            await pageOf(navControl(page), 5).click();
            await expect(page.getByTestId("nav-cancelled")).toHaveText(String(cancelled + 1));
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("3");
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "3");
            await expect(navControl(page).locator('[aria-current="page"]')).toHaveCount(1);
            if (mode === "callback") await expect(page.getByTestId("nav-told")).toHaveText("5");
        });

        test("a refused navigation (the load sends page 7 back to 3): the control is on page 3 too", async ({ page }) => {
            await pageOf(navControl(page), 5).click();
            await expect(page.getByTestId("nav-data-page")).toHaveText("5");
            await pageOf(navControl(page), 6).click();
            await expect(page.getByTestId("nav-data-page")).toHaveText("6");
            const completed = await counter(page, "nav-completed");
            await pageOf(navControl(page), 7).click();
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}&p=3`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("3");
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "3");
        });

        test("a navigation whose load fails (page 10): the error page shows, and the control follows the address", async ({ page }) => {
            await pageOf(navControl(page), 12).click();
            await expect(page.getByTestId("nav-data-page")).toHaveText("12");
            const completed = await counter(page, "nav-completed");
            await pageOf(navControl(page), 10).click();
            await expect(page.getByTestId("nav-error")).toBeVisible();
            await expect(page.getByTestId("nav-error")).toContainText("500");
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}&p=10`);
            await expect(page.getByTestId("nav-data-page")).toHaveCount(0);
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            await expect(navControl(page)).toBeVisible();
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "10");
            await expect(navControl(page).locator('[aria-current="page"]')).toHaveCount(1);
            await pageOf(navControl(page), 12).click();
            await expect(page.getByTestId("nav-data-page")).toHaveText("12");
            await expect(page.getByTestId("nav-error")).toHaveCount(0);
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "12");
        });

        test("Next into the last page after the navigation ends: focus goes to the current page, and the status says nothing", async ({
            page,
        }) => {
            await gotoHydrated(page, `${NAV_LAB}?mode=${mode}&p=11`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("11");
            const next = navControl(page).locator("[data-pagination-next]");
            await next.focus();
            await expect(next).toBeFocused();
            const completed = await counter(page, "nav-completed");
            await page.keyboard.press("Enter");
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}&p=12`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("12");
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "12");
            await expect(next).toHaveAttribute("aria-disabled", "true");
            await expect(pageOf(navControl(page), 12)).toBeFocused();
            expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
            await expect(navControl(page).locator("[data-pagination-status]")).toHaveText("");
        });

        test("the status says the new page once it is current, and nothing when the navigation is cancelled", async ({ page }) => {
            const status = navControl(page).locator("[data-pagination-status]");
            await page.evaluate(() => window.dispatchEvent(new CustomEvent("pagination-nav-lab", { detail: { block: true } })));
            const cancelled = await counter(page, "nav-cancelled");
            await pageOf(navControl(page), 4).click();
            await expect(page.getByTestId("nav-cancelled")).toHaveText(String(cancelled + 1));
            await expect(page.getByTestId("nav-data-page")).toHaveText("3");
            await expect(status).toHaveText("");
            await page.evaluate(() => window.dispatchEvent(new CustomEvent("pagination-nav-lab", { detail: { block: false } })));
            const completed = await counter(page, "nav-completed");
            await pageOf(navControl(page), 4).click();
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            await expect(page.getByTestId("nav-data-page")).toHaveText("4");
            await expect(status).toHaveText("Page 4 of 12");
        });
    });
}

test.describe("Pagination with href keeps focus after a SvelteKit navigation, with no attribute from the app", () => {
    test("focus stays on the pressed link, which is now the current page", async ({ page }) => {
        await gotoNavLab(page, "unbound");
        // The app does not set data-sveltekit-keepfocus: the component does, and SvelteKit 2 reads it.
        await expect(navControl(page)).toHaveAttribute("data-sveltekit-keepfocus", "");
        const link = pageOf(navControl(page), 5);
        await link.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("nav-data-page")).toHaveText("5");
        await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "5");
        // Not <body>, which is where SvelteKit puts focus on a navigation without keepfocus.
        await expect(currentOf(navControl(page))).toBeFocused();
    });

    test("with data-sveltekit-keepfocus=off SvelteKit's own focus handling applies", async ({ page }) => {
        await gotoNavLab(page, "unbound");
        await navControl(page).evaluate((nav) => nav.setAttribute("data-sveltekit-keepfocus", "off"));
        await pageOf(navControl(page), 5).focus();
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("nav-data-page")).toHaveText("5");
        await expect(navControl(page).locator(":focus")).toHaveCount(0);
    });

    test("Back after the navigation: focus is not pulled back to the pressed link, which is no longer current", async ({ page }) => {
        await gotoNavLab(page, "unbound");
        const pressed = pageOf(navControl(page), 5);
        await pressed.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("nav-data-page")).toHaveText("5");
        await expect(pressed).toBeFocused();
        await page.goBack();
        await expect(page.getByTestId("nav-data-page")).toHaveText("3");
        await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "3");
        // Past anything the component could still do about it.
        await page.waitForTimeout(300);
        await expect(navControl(page).locator(":focus")).toHaveCount(0);
    });
});

test.describe("an overlay that is open when the app navigates", () => {
    const overlays = [
        { id: "modal", open: "open-modal", leave: "modal-link", from: "modal" },
        { id: "modal, through goto()", open: "open-modal", leave: "modal-goto", from: "modal-goto" },
        { id: "drawer", open: "open-drawer", leave: "drawer-link", from: "drawer" },
        { id: "bottom sheet", open: "open-sheet", leave: "sheet-link", from: "sheet" },
        { id: "slide-up", open: "open-slideup", leave: "slideup-link", from: "slideup" },
    ];

    for (const overlay of overlays) {
        test(`${overlay.id}: the next page has no panel, scrolls, has focus in the document and answers a press`, async ({ page }, info) => {
            const watched = await watch(page, "/kit/overlay");
            await gotoHydrated(page, "/kit/overlay");
            await markDocument(page);
            expect((await scrollLock(page)).attribute).toBeNull();

            await page.getByTestId(overlay.open).click();
            const dialog = page.getByRole("dialog");
            await expect(dialog).toBeVisible();
            // The page behind is held still while the overlay is open.
            await expect.poll(async () => (await scrollLock(page)).computed).toBe("hidden");
            expect((await scrollLock(page)).attribute).toBe("1");
            // Focus has moved into the panel before anything in it is pressed.
            await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);

            await page.getByTestId(overlay.leave).click();
            await expect(page.getByTestId("overlay-next")).toBeVisible();
            await expect(page.getByTestId("next-from")).toHaveText(overlay.from);
            expect(await sameDocument(page), "a client-side navigation").toBe(true);

            // Nothing of the overlay is left, and the page scrolls again.
            await expect(page.getByRole("dialog")).toHaveCount(0);
            await expect.poll(() => scrollLock(page)).toEqual({ attribute: null, overflow: "", computed: "visible" });
            await page.evaluate(() => window.scrollTo(0, 400));
            await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
            // Focus is on something that is in the document: the body, where SvelteKit puts it, or an element.
            expect(await page.evaluate(() => document.activeElement !== null && document.contains(document.activeElement))).toBe(true);
            expect(await page.evaluate(() => document.querySelectorAll("[inert]").length), "nothing is left inert").toBe(0);

            await page.getByTestId("next-button").click();
            await expect(page.getByTestId("next-pressed")).toHaveText("1");

            // Back to the page with the overlays: it starts closed and opens again.
            await page.getByTestId("next-back").click();
            await expect(page.getByTestId("overlay-page")).toBeVisible();
            await expect(page.getByRole("dialog")).toHaveCount(0);
            expect((await scrollLock(page)).attribute).toBeNull();
            await page.getByTestId(overlay.open).click();
            await expect(page.getByRole("dialog")).toBeVisible();
            await page.keyboard.press("Escape");
            await expect(page.getByRole("dialog")).toHaveCount(0);
            await expect.poll(async () => (await scrollLock(page)).attribute).toBeNull();
            watched.expectClean(info);
        });
    }

    test("the browser's Back while a modal is open: the page before has no panel and scrolls", async ({ page }) => {
        await gotoHydrated(page, "/kit/overlay/next?from=start");
        await page.getByTestId("next-back").click();
        await expect(page.getByTestId("overlay-page")).toBeVisible();
        await page.getByTestId("open-modal").click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await expect.poll(async () => (await scrollLock(page)).attribute).toBe("1");
        await page.goBack();
        await expect(page.getByTestId("overlay-next")).toBeVisible();
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect.poll(() => scrollLock(page)).toEqual({ attribute: null, overflow: "", computed: "visible" });
    });
});

test.describe("createBackToClose with SvelteKit's pushState", () => {
    const sheet = (page: Page) => page.getByTestId("back-sheet");
    const from = (page: Page) => page.getByTestId("back-from");

    // The page before the one with the overlay: where a Back too many ends.
    test.beforeEach(async ({ page }) => {
        await gotoHydrated(page, "/kit/back/next?from=start");
        await page.getByTestId("back-to-page").click();
        await expect(page.getByTestId("back-page")).toBeVisible();
        await markDocument(page);
    });

    async function open(page: Page) {
        await page.getByTestId("open-back-sheet").click();
        await expect(sheet(page)).toBeVisible();
        await page.waitForTimeout(100);
    }

    /** Closed, on the page, and one more Back is the page before it. */
    async function expectNothingLeft(page: Page) {
        await expect(page.getByTestId("back-page")).toBeVisible();
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await page.waitForTimeout(100);
        await page.goBack();
        await expect(from(page)).toHaveText("start");
        await expect(page.getByTestId("back-page")).toHaveCount(0);
        expect(await sameDocument(page), "by the router").toBe(true);
    }

    test("Back closes the sheet and stays on the page, scrolled as it was", async ({ page }, info) => {
        const watched = await watch(page, "/kit/back");
        await page.getByTestId("open-back-sheet").scrollIntoViewIfNeeded();
        const scrolled = await page.evaluate(() => window.scrollY);
        await open(page);
        await page.goBack();
        await expect(sheet(page)).toHaveCount(0);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
        await expect(page.getByTestId("open-back-sheet")).toBeFocused();
        await expectNothingLeft(page);
        watched.expectClean(info);
    });

    test("closed with Escape or the close button, the entry is taken off", async ({ page }) => {
        await open(page);
        await page.keyboard.press("Escape");
        await expect(sheet(page)).toHaveCount(0);
        await open(page);
        await sheet(page).getByRole("button", { name: "Close", exact: true }).click();
        await expectNothingLeft(page);
    });

    test("nested: Back closes the dialog and then the sheet", async ({ page }) => {
        await open(page);
        await page.getByTestId("open-back-nested").click();
        await expect(page.getByTestId("back-nested")).toBeVisible();
        await page.waitForTimeout(100);
        await page.goBack();
        await expect(page.getByTestId("back-nested")).toHaveCount(0);
        await expect(sheet(page)).toBeVisible();
        await page.goBack();
        await expectNothingLeft(page);
    });

    test("an entry of the app's between the sheet and the dialog: one Back closes one of them", async ({ page }) => {
        await open(page);
        await page.getByTestId("back-shallow").click();
        await page.waitForTimeout(100);
        await page.goBack();
        await page.waitForTimeout(100);
        await page.goForward();
        await page.waitForTimeout(100);
        await expect(sheet(page)).toBeVisible();
        await page.getByTestId("open-back-nested").click();
        await expect(page.getByTestId("back-nested")).toBeVisible();
        await page.waitForTimeout(100);
        await page.goBack();
        await expect(page.getByTestId("back-nested")).toHaveCount(0);
        await expect(sheet(page)).toBeVisible();
        await page.goBack();
        await page.waitForTimeout(100);
        await expect(sheet(page)).toBeVisible();
        await page.goBack();
        await expectNothingLeft(page);
    });

    test("a question over the sheet: Back answers it, and the sheet can be closed after", async ({ page }) => {
        const question = page.getByRole("alertdialog");
        await page.getByTestId("open-back-note").click();
        await page.getByTestId("back-note").getByLabel("Text").fill("Milk");
        await page.keyboard.press("Escape");
        await expect(question).toBeVisible();
        await page.waitForTimeout(100);
        await page.goBack();
        await expect(question).toHaveCount(0);
        await expect(page.getByTestId("back-note")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(question).toBeVisible();
        await page.waitForTimeout(100);
        await question.getByRole("button", { name: "Leave" }).click();
        await expect(question).toHaveCount(0);
        await expect(page.getByTestId("back-note")).toHaveCount(0);
        await page.waitForTimeout(200);
        await expectNothingLeft(page);
    });

    test("pickersFirst: Back closes the list of a Select, then the sheet; one Back once the list is closed", async ({ page }) => {
        const choose = page.getByTestId("back-picker");
        const option = page.getByRole("option", { name: "Pear" });
        for (const listFirst of [true, false]) {
            await page.getByTestId("open-back-picker").click();
            await expect(choose).toBeVisible();
            await page.waitForTimeout(100);
            await choose.getByRole("combobox", { name: /^Other/ }).click();
            await expect(option).toBeVisible();
            await page.waitForTimeout(200);
            if (listFirst) await page.goBack();
            else await option.click();
            await expect(option).toHaveCount(0);
            await page.waitForTimeout(200);
            await expect(choose).toBeVisible();
            await page.goBack();
            await expect(choose).toHaveCount(0);
            await page.waitForTimeout(200);
        }
        await expectNothingLeft(page);
    });

    test("pickersFirst: a choice that navigates is followed", async ({ page }) => {
        await page.getByTestId("open-back-picker").click();
        await page.waitForTimeout(100);
        await page.getByTestId("back-picker").getByRole("combobox", { name: /^Kind/ }).click();
        await page.waitForTimeout(100);
        await page.getByRole("option", { name: "Pear" }).click();
        await expect(from(page)).toHaveText("choice");
        await page.waitForTimeout(200);
        await expect(from(page)).toHaveText("choice");
    });

    test("invalidateAll() while it is open leaves it open, and Back closes it", async ({ page }) => {
        await open(page);
        await page.getByTestId("back-invalidate").click();
        await page.waitForTimeout(200);
        await expect(sheet(page)).toBeVisible();
        await page.goBack();
        await expectNothingLeft(page);
    });

    test("close() and then goto(): the navigation is made", async ({ page }) => {
        await open(page);
        await page.getByTestId("back-goto").click();
        await expect(from(page)).toHaveText("goto");
        await page.goBack();
        await expectNothingLeft(page);
    });

    test("a link: the next page, and the entry costs one more Back", async ({ page }) => {
        await open(page);
        await page.getByTestId("back-link").click();
        await expect(from(page)).toHaveText("link");
        await page.goBack();
        await expect(page.getByTestId("back-page")).toBeVisible();
        await expect(sheet(page)).toHaveCount(0);
        await page.goBack();
        await expectNothingLeft(page);
    });
});

test.describe("the fields in a form with a SvelteKit form action", () => {
    const posted = { role: "member", terms: true, notes: "hello", seats: "4", channels: "email,sms", plan: "pro" };

    async function open(page: Page) {
        await gotoHydrated(page, "/kit/form");
        await page.getByTestId("count").click();
        await expect(page.getByTestId("count-value")).toHaveText("1");
        await markDocument(page);
    }

    test("Form posts natively: the action gets every field under its name, and the page is loaded again", async ({ page }) => {
        await open(page);
        await page.getByTestId("form-native").getByLabel("Name").fill("Ada");
        await page.getByTestId("submit-native").click();
        await expect(page.getByTestId("result-saved")).toHaveText("true");
        await waitForHydration(page);
        expect(JSON.parse((await page.getByTestId("result-values").textContent())!)).toEqual({ name: "Ada", ...posted, via: "native" });
        expect(await sameDocument(page), "a native post loads the document again").toBe(false);
        await expect(page.getByTestId("count-value")).toHaveText("0");
    });

    test("Form takes use:enhance as an attachment: the action runs and the page is not loaded again", async ({ page }) => {
        await open(page);
        await page.getByTestId("form-enhanced").getByLabel("Name").fill("Grace");
        await page.getByTestId("submit-enhanced").click();
        await expect(page.getByTestId("result-saved")).toHaveText("true");
        expect(JSON.parse((await page.getByTestId("result-values").textContent())!)).toEqual({ name: "Grace", ...posted, via: "enhanced" });
        expect(await sameDocument(page), "enhance keeps the document").toBe(true);
        await expect(page.getByTestId("count-value")).toHaveText("1");
    });

    test("a form element with use:enhance around the fields: the same", async ({ page }) => {
        await open(page);
        await page.getByTestId("form-plain").getByLabel("Name").fill("Edsger");
        await page.getByTestId("submit-plain").click();
        await expect(page.getByTestId("result-saved")).toHaveText("true");
        expect(JSON.parse((await page.getByTestId("result-values").textContent())!)).toEqual({ name: "Edsger", ...posted, via: "plain" });
        expect(await sameDocument(page)).toBe(true);
        await expect(page.getByTestId("count-value")).toHaveText("1");
    });

    test("an action that fails: the message it returns is the field's error, in the form that was sent", async ({ page }) => {
        await open(page);
        await page.getByTestId("submit-enhanced").click();
        await expect(page.getByTestId("result-saved")).toHaveText("false");
        const name = page.getByTestId("form-enhanced").getByLabel("Name");
        await expect(name).toHaveAttribute("aria-invalid", "true");
        await expect(page.getByTestId("form-enhanced").getByText("Enter a name.")).toBeVisible();
        await expect(page.getByTestId("form-native").getByText("Enter a name.")).toHaveCount(0);
        expect(await sameDocument(page)).toBe(true);
    });
});

test.describe("focusFirstInvalid after a form action that fails", () => {
    test("each field shows the first message of its list, and focus goes to the first field that has one", async ({ page }, info) => {
        const watched = await watch(page, "/kit/form");
        await gotoHydrated(page, "/kit/form");
        await markDocument(page);
        const form = page.getByTestId("form-focus");
        const name = form.getByLabel("Name");
        const notes = form.getByLabel("Notes");
        // required="mark": said to be required, and nothing for the browser to hold the form on.
        await expect(name).toHaveAttribute("aria-required", "true");
        expect(await name.evaluate((input) => (input as HTMLInputElement).required)).toBe(false);

        await page.getByTestId("submit-focus").click();
        await expect(page.getByTestId("result-saved")).toHaveText("false");
        await expect(name).toHaveAttribute("aria-invalid", "true");
        await expect(notes).toHaveAttribute("aria-invalid", "true");
        await expect(form.getByText("Enter a name.")).toBeVisible();
        await expect(form.getByText("A name has at least two letters.")).toHaveCount(0);
        await expect(form.getByText("Enter a note.")).toBeVisible();
        await expect(page.getByTestId("focus-moved")).toHaveText("true");
        await expect(name).toBeFocused();

        // With the first field mended, the next failure puts focus on the one that is left.
        await name.fill("Ada");
        await page.getByTestId("submit-focus").click();
        await expect(name).not.toHaveAttribute("aria-invalid", "true");
        await expect(notes).toBeFocused();
        await expect(name).toHaveValue("Ada");

        await notes.fill("A window seat");
        await page.getByTestId("submit-focus").click();
        await expect(page.getByTestId("result-saved")).toHaveText("true");
        expect(JSON.parse((await page.getByTestId("result-values").textContent())!)).toMatchObject({ name: "Ada", notes: "A window seat", via: "focus" });
        expect(await sameDocument(page), "enhance keeps the document").toBe(true);
        watched.expectClean(info);
    });
});

test.describe("CommandPalette", () => {
    const ROUTE = "/components/CommandPalette";
    const opener = (page: Page) => page.getByRole("button", { name: "Open command palette" });
    const palette = (page: Page) => page.getByRole("dialog", { name: "Command palette" });
    const field = (page: Page) => palette(page).getByRole("combobox", { name: "Search commands" });

    test("opens with focus in its field, narrows the list as text is typed, and runs the command on Enter", async ({ page }, info) => {
        const watched = await watch(page, ROUTE);
        await gotoHydrated(page, ROUTE);
        await opener(page).click();
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toBeFocused();
        await expect(palette(page).getByRole("option")).toHaveCount(6);

        // A keyword of one command, in another case.
        await page.keyboard.type("SHARE");
        await expect(palette(page).getByRole("option")).toHaveCount(1);
        await expect(palette(page).getByRole("option", { name: "Invite a traveller" })).toBeVisible();
        const active = await field(page).getAttribute("aria-activedescendant");
        expect(active).toBeTruthy();
        await expect(palette(page).locator(`[id="${active}"]`)).toContainText("Invite a traveller");

        await page.keyboard.press("Enter");
        await expect(palette(page)).toHaveCount(0);
        await expect(page.getByTestId("command-palette-demo-last")).toHaveText("Invite a traveller");
        await expect(opener(page)).toBeFocused();
        // Closed, the page scrolls again.
        await expect.poll(async () => (await scrollLock(page)).attribute).toBeNull();
        watched.expectClean(info);
    });

    test("the shortcut opens it, and Escape clears the text and then closes it", async ({ page }) => {
        await gotoHydrated(page, ROUTE);
        await page.locator("body").click({ position: { x: 5, y: 5 } });
        await page.keyboard.press("Control+k");
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toBeFocused();
        await page.keyboard.type("zzz");
        await expect(palette(page).getByRole("option")).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(palette(page)).toBeVisible();
        await expect(field(page)).toHaveValue("");
        await page.keyboard.press("Escape");
        await expect(palette(page)).toHaveCount(0);
    });
});

test.describe("components that draw a link navigate through the router", () => {
    const links = ["button", "action-panel", "list", "breadcrumbs", "chip", "picker-field", "top-navbar", "navigation-menu"];

    for (const id of links) {
        test(`${id}: a press goes to the address without loading the document again`, async ({ page }, info) => {
            const watched = await watch(page, "/kit/links");
            await gotoHydrated(page, "/kit/links");
            await markDocument(page);
            await page.locator(`[data-link="${id}"] a[href*="from=${id}"]`).click();
            await expect(page.getByTestId("links-target")).toBeVisible();
            await expect(page.getByTestId("target-from")).toHaveText(id);
            expect(new URL(page.url()).pathname).toBe("/kit/links/target");
            expect(await sameDocument(page), "a client-side navigation").toBe(true);
            watched.expectClean(info);
        });
    }
});

test.describe("AppNavigation with the address from SvelteKit", () => {
    for (const [form, viewport] of [
        ["tabs", { width: 390, height: 800 }],
        ["rail", { width: 900, height: 800 }],
        ["sidebar", { width: 1280, height: 800 }],
    ] as const) {
        test.describe(form, () => {
            test.use({ viewport });

            test("a press on a destination navigates in the document, and the destination becomes the current one", async ({ page }, info) => {
                const watched = await watch(page, "/kit/shell");
                await gotoHydrated(page, "/kit/shell");
                await markDocument(page);
                const nav = page.getByRole("navigation", { name: "Main" });
                await expect(nav).toHaveCount(1);
                await expect(nav.locator('[aria-current="page"]')).toContainText("Home");
                await nav.getByRole("link", { name: /Quiz/ }).click();
                await expect(page.getByTestId("shell-title")).toHaveText("quiz");
                await expect(page.getByTestId("shell-address")).toHaveText("/kit/shell/quiz");
                await expect(nav.locator('[aria-current="page"]')).toContainText("Quiz");
                await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
                await nav.getByRole("link", { name: /Inbox/ }).click();
                await expect(page.getByTestId("shell-title")).toHaveText("inbox");
                await expect(nav.locator('[aria-current="page"]')).toContainText("Inbox");
                expect(await sameDocument(page), "client-side navigations").toBe(true);
                await page.goBack();
                await expect(page.getByTestId("shell-title")).toHaveText("quiz");
                await expect(nav.locator('[aria-current="page"]')).toContainText("Quiz");
                watched.expectClean(info);
            });
        });
    }

    test("/kit/shell is rendered on the server with the destination of the address marked", async ({ request }) => {
        const html = await (await request.get("/kit/shell/quiz")).text();
        expect(html).toContain('data-testid="shell-title"');
        // Both forms are in the markup (the tabs and the rail or sidebar); in each, the link of the address is the current one.
        const current = [...html.matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map((match) => /href="([^"]*)"/.exec(match[0])?.[1]);
        expect(current.length).toBeGreaterThan(0);
        expect([...new Set(current)]).toEqual(["/kit/shell/quiz"]);
    });
});
