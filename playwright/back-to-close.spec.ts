import { expect, test, type Locator, type Page } from "@playwright/test";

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

for (const navigationApi of [true, false]) {
    test.describe(navigationApi ? "with the Navigation API" : "without the Navigation API", () => {
        test.beforeEach(async ({ page }) => {
            const messages: string[] = [];
            said.set(page, messages);
            page.on("pageerror", (error) => messages.push(String(error)));
            page.on("console", (message) => {
                // SvelteKit 3 says once that `pushState` and `use:enhance` have newer forms; the recipes are right on both majors.
                const newer = /(pushState|enhance).*deprecated|deprecated.*pushState/i.test(message.text());
                // The browser's own line for the answer of `fail(400)`.
                const refused = /status of 400/.test(message.text()) && page.url().endsWith("/form");
                if (["error", "warning"].includes(message.type()) && !newer && !refused) {
                    messages.push(message.text());
                }
            });
            if (!navigationApi) {
                await page.addInitScript(() => Object.defineProperty(window, "navigation", { value: undefined, configurable: true }));
            }
            await gotoHydrated(page, `${LAB}/next?from=start`);
            await page.getByTestId("to-lab").click();
            await expect(lab(page)).toBeVisible();
            // Marks the document, so a full load of the page would show.
            await page.evaluate(() => ((window as unknown as { marked: boolean }).marked = true));
        });

        test.afterEach(({ page }) => {
            expect(said.get(page)).toEqual([]);
        });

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

        test.describe("a step past entries nobody has told the helper about", () => {
            test.skip(!navigationApi, "Without the Navigation API nothing says whether an unknown entry is above or below.");

            test("two entries back at once, to another query of the same page: the sheet closes", async ({ page }) => {
                for (const n of [1, 2]) {
                    await page.getByTestId(`to-p${n}`).click();
                    await expect.poll(() => page.evaluate(() => location.search)).toBe(`?p=${n}`);
                }
                await open(page);
                await page.evaluate(() => history.go(-2));
                await expect.poll(() => page.evaluate(() => location.search)).toBe("?p=1");
                await expect(sheet(page)).toHaveCount(0);
                await expect(page.getByTestId("backs")).toHaveText("1");
                await page.goBack();
                await expectNothingLeft(page);
            });

            test("a full history, which drops its first entry for each new one: nested, one Back closes one", async ({ page }) => {
            // Until one more adds nothing: 50 entries in Chromium, 100 in WebKit.
            const full = await page.evaluate(() => {
                for (let before = 0, i = 0; before < history.length; i += 1) {
                    before = history.length;
                    History.prototype.pushState.call(history, { ...history.state, i }, "");
                }
                return history.length;
            });
            // WebKit refuses more than 100 new entries in 10 seconds.
            if (full >= 100) await page.waitForTimeout(11_000);
            await open(page);
            const all = await entries(page);
            expect(all, "The history is full").toBe(full);
            await page.getByTestId("open-nested").click();
            await expect(nested(page)).toBeVisible();
            await page.waitForTimeout(150);
            expect(await entries(page)).toBe(all);
            await page.goBack();
            await expect(nested(page)).toHaveCount(0);
            await page.waitForTimeout(150);
            await expect(sheet(page)).toBeVisible();
            await page.goBack();
            await expect(sheet(page)).toHaveCount(0);
        });

        test("opened on an entry the router has not marked: Back closes it", async ({ page }) => {
                await page.evaluate(() => (location.hash = "x"));
                await page.waitForTimeout(150);
                expect(await page.evaluate(() => history.state)).toBeNull();
                await open(page);
                await page.goBack();
                await expect(sheet(page)).toHaveCount(0);
                await expect(page.getByTestId("backs")).toHaveText("1");
                await expect.poll(() => page.evaluate(() => location.hash)).toBe("#x");
            });
        });

        test.describe("the form of the guide", () => {
            const form = (page: Page) => page.getByTestId("form-sheet");
            const send = async (page: Page, text: string) => {
                await page.getByTestId("to-form").click();
                await page.getByTestId("open-form").click();
                await expect(form(page)).toBeVisible();
                await page.waitForTimeout(150);
                const read = (await page.getByTestId("form-read").textContent())!;
                await form(page).getByLabel("Note").fill(text);
                await form(page).getByRole("button", { name: "Save" }).click();
                return read;
            };

            test("fail(400): the sheet stays with the error, and Back still closes it", async ({ page }) => {
                await send(page, "");
                await expect(form(page).getByText("Write something first.")).toBeVisible();
                await page.waitForTimeout(300);
                await expect(form(page)).toBeVisible();
                await page.goBack();
                await expect(form(page)).toHaveCount(0);
                await expect(page.getByTestId("form-lab")).toBeVisible();
                await page.goBack();
                await expectNothingLeft(page);
            });

            test("success: the sheet closes and the page's data is read again", async ({ page }) => {
                const read = await send(page, "Milk");
                await expect(form(page)).toHaveCount(0);
                await expect(page.getByTestId("form-saved")).toHaveText("Milk");
                await expect(page.getByTestId("form-read")).not.toHaveText(read);
                await page.goBack();
                await expectNothingLeft(page);
            });

            test("a redirect is followed", async ({ page }) => {
                await send(page, "go");
                await expect(before(page)).toHaveText("action");
                await page.goBack();
                await expect(page.getByTestId("form-lab")).toBeVisible();
                await expect(form(page)).toHaveCount(0);
                await page.goBack();
                await expectNothingLeft(page);
            });
        });
    });
}

test.describe("a layer without an entry of its own, open inside the overlay", () => {
    const outer = (page: Page) => page.getByTestId("outer");
    const layers = (page: Page) => page.locator('[role="dialog"], [role="listbox"], [role="menu"], [data-overlay-depth], :popover-open');
    /** What an open layer changes on the page around it. */
    const around = (page: Page) =>
        page.evaluate(() => ({
            body: document.body.style.cssText,
            root: document.documentElement.style.cssText,
            inBody: document.body.childElementCount,
            inert: document.querySelectorAll("[inert]").length,
            onTop: !!document.elementFromPoint(180, 400)?.closest("main"),
        }));

    const inner: Record<string, { open: string | RegExp; shows: (page: Page) => Locator }> = {
        "a Select": { open: /^Kind/, shows: (page) => page.getByRole("option", { name: "Apple" }) },
        "a DateField": { open: /^Day/, shows: (page) => page.getByRole("button", { name: "Next month" }) },
        "a Dropdown": { open: "Menu", shows: (page) => page.getByRole("menuitem", { name: "Copy" }) },
        "a Dropdown in a sheet": { open: "Menu in a sheet", shows: (page) => page.getByRole("menuitem", { name: "Copy" }) },
    };
    const openOuter = async (page: Page, name: string) => {
        await page.getByTestId(`open-${name}`).click();
        await expect(outer(page)).toBeVisible();
        await page.waitForTimeout(400);
    };
    const press = (page: Page, name: string | RegExp) =>
        typeof name === "string"
            ? outer(page).getByRole("button", { name, exact: true }).click()
            : outer(page).getByRole("combobox", { name }).or(outer(page).getByRole("button", { name })).first().click();

    for (const hasTouch of [true, false]) {
        test.describe(hasTouch ? "on a phone" : "in a narrow window with a mouse", () => {
            test.use({ viewport: { width: 375, height: 812 }, hasTouch, isMobile: hasTouch });

            for (const name of ["sheet", "modal"]) {
                for (const [what, { open: button, shows }] of Object.entries(inner)) {
                    test(`${what} in a ${name}: one Back closes both and leaves nothing behind`, async ({ page }) => {
                        await gotoHydrated(page, `${LAB}/inner`);
                        const before = await around(page);
                        await openOuter(page, name);
                        await outer(page).getByLabel("Text").fill("Milk");
                        await press(page, button);
                        await expect(shows(page)).toBeVisible();
                        await page.waitForTimeout(400);

                        await page.goBack();
                        await expect(layers(page)).toHaveCount(0);
                        await expect(page.getByTestId("inner-lab")).toBeVisible();
                        await expect.poll(() => around(page)).toEqual(before);
                        await expect(page.getByTestId(`open-${name}`)).toBeFocused();
                        await page.evaluate(() => window.scrollTo(0, 200));
                        expect(await page.evaluate(() => window.scrollY)).toBe(200);

                        // Opened again: what the app keeps is there, and the inner layer is closed.
                        await page.evaluate(() => window.scrollTo(0, 0));
                        await openOuter(page, name);
                        await expect(outer(page).getByLabel("Text")).toHaveValue("Milk");
                        await expect(shows(page)).toHaveCount(0);
                        await page.keyboard.press("Escape");
                        await expect(layers(page)).toHaveCount(0);
                    });
                }

                test(`a Dropdown with an entry of its own in a ${name}: Back closes the menu, then the ${name}`, async ({ page }) => {
                    await gotoHydrated(page, `${LAB}/inner`);
                    await openOuter(page, name);
                    await press(page, "Menu of its own");
                    await expect(page.getByRole("menuitem", { name: "Copy" })).toBeVisible();
                    await page.waitForTimeout(200);
                    await page.goBack();
                    await expect(page.getByRole("menuitem", { name: "Copy" })).toHaveCount(0);
                    await expect(outer(page)).toBeVisible();
                    await page.goBack();
                    await expect(layers(page)).toHaveCount(0);
                    await expect(page.getByTestId("inner-lab")).toBeVisible();
                });
            }
        });
    }
});
