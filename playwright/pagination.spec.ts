import { expect, test, type Locator, type Page } from "@playwright/test";

import { waitForHydration } from "./helpers/hydration";

/**
 * Pagination in a browser: the parts jsdom cannot show.
 *
 * jsdom has no layout, no media queries and no real focus handling for a
 * control that has just become disabled, so these are here: a row that does
 * not overflow at 320px, 44px targets on a touch screen, where focus is when
 * Previous or Next becomes unavailable, and the arrows in a right-to-left page.
 *
 * Written against /components/Pagination (src/routes/components/demos/
 * PaginationDemo.svelte). Not run when it was written.
 */

const MIN_TARGET = 44;

const basic = (page: Page) => page.getByTestId("pagination-demo-basic");
const basicValue = (page: Page) => page.getByTestId("pagination-demo-basic-value");
const links = (page: Page) => page.getByTestId("pagination-demo-links");
const large = (page: Page) => page.getByTestId("pagination-demo-large");
const translated = (page: Page) => page.getByTestId("pagination-demo-translated");
const previousOf = (host: Locator) => host.locator("[data-pagination-previous]");
const nextOf = (host: Locator) => host.locator("[data-pagination-next]");
const pageOf = (host: Locator, n: number) => host.locator(`[data-page="${n}"]`);
const currentOf = (host: Locator) => host.locator('[aria-current="page"]');
/** The ones on screen: a narrow touch screen leaves the siblings out. */
const controlsOf = (host: Locator) => host.locator("button, a[href], a[aria-disabled]").filter({ visible: true });

async function gotoHydrated(page: Page) {
    await page.goto("/components/Pagination", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    await expect(basic(page)).toBeVisible();
}

async function boxes(locator: Locator) {
    return locator.evaluateAll((elements) =>
        elements.map((element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            return { x, y, width, height };
        }),
    );
}

/** The page does not scroll sideways, and nothing in the row is outside the screen. */
async function expectNoOverflow(page: Page, host: Locator, id: string) {
    const viewport = page.viewportSize()!;
    const horizontal = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
    }));
    expect(horizontal.scroll, `${id}: the page scrolls sideways`).toBeLessThanOrEqual(horizontal.client);
    const nav = (await boxes(host))[0];
    expect(nav.x, id).toBeGreaterThanOrEqual(0);
    expect(nav.x + nav.width, id).toBeLessThanOrEqual(viewport.width + 0.5);
    for (const box of await boxes(controlsOf(host))) {
        expect(box.x, id).toBeGreaterThanOrEqual(-0.5);
        expect(box.x + box.width, id).toBeLessThanOrEqual(viewport.width + 0.5);
    }
    // The row's own box is no wider than its container: nothing is clipped or spilling out of it.
    const spill = await host.evaluate((nav) => nav.scrollWidth - nav.clientWidth);
    expect(spill, `${id}: the nav has content wider than itself`).toBeLessThanOrEqual(0);
}

test.describe("Pagination, 320px", () => {
    test.use({ viewport: { width: 320, height: 700 } });

    test.beforeEach(async ({ page }) => {
        await gotoHydrated(page);
    });

    test("the default row and the widest one do not overflow, and no target is cut off", async ({ page }) => {
        await expectNoOverflow(page, basic(page), "basic");
        await expectNoOverflow(page, links(page), "links");
        await expectNoOverflow(page, translated(page), "translated");
        // Three rows with 0, 1 and 2 siblings on a thousand pages: 5, 7 and 9 pages, plus Previous and Next.
        const navs = large(page).locator("nav");
        await expect(navs).toHaveCount(3);
        for (let index = 0; index < 3; index += 1) {
            await expectNoOverflow(page, navs.nth(index), `large ${index}`);
        }
    });

    test("a row too long for one line wraps, so every control stays pressable", async ({ page }) => {
        const wide = large(page).locator("nav").nth(2);
        const rows = new Set((await boxes(controlsOf(wide))).map((box) => Math.round(box.y)));
        // 2 siblings is 9 pages and 2 arrows: more than 320px of 32px controls with gaps.
        expect(rows.size).toBeGreaterThan(1);
        for (const box of await boxes(controlsOf(wide))) expect(box.width).toBeGreaterThanOrEqual(24);
    });
});

test.describe("Pagination on a phone, touch", () => {
    test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

    test.beforeEach(async ({ page }) => {
        await gotoHydrated(page);
    });

    test("every control is at least 44 by 44px, and the pointer is coarse", async ({ page }) => {
        expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
        for (const host of [basic(page), large(page).locator("nav").nth(0), large(page).locator("nav").nth(2)]) {
            for (const box of await boxes(controlsOf(host))) {
                expect(Math.round(box.height)).toBeGreaterThanOrEqual(MIN_TARGET);
                expect(Math.round(box.width)).toBeGreaterThanOrEqual(MIN_TARGET);
            }
        }
    });

    test("the row does not overflow at 320px with 44px targets", async ({ page }) => {
        await expectNoOverflow(page, basic(page), "basic");
        await expectNoOverflow(page, large(page).locator("nav").nth(2), "wide");
    });

    test("a tap goes to the page", async ({ page }) => {
        // 320px is less than the phone row needs here: the first, the current and the last page show, on one line.
        const last = basic(page).locator("[data-page]").last();
        await expect(last).toBeVisible();
        const number = (await last.getAttribute("data-page"))!;
        await last.tap();
        await expect(basicValue(page)).toHaveText(number);
        await expect(last).toHaveAttribute("aria-current", "page");
        await basic(page).getByRole("button", { name: /previous/i }).tap();
        await expect(basicValue(page)).toHaveText(String(Number(number) - 1));
        const rows = new Set((await boxes(controlsOf(basic(page)))).map((box) => Math.round(box.y)));
        expect(rows.size).toBe(1);
    });
});

test.describe("Pagination on a phone of 390px, touch", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("every row is one line, whatever its siblings, with the gaps the shorter row needs", async ({ page }) => {
        await gotoHydrated(page);
        for (const host of [basic(page), links(page), translated(page), ...(await large(page).locator("nav").all())]) {
            const rows = new Set((await boxes(controlsOf(host))).map((box) => Math.round(box.y)));
            expect(rows.size).toBe(1);
            await expect(currentOf(host)).toBeVisible();
            await expect(previousOf(host)).toBeVisible();
            await expect(nextOf(host)).toBeVisible();
        }
        // Page 4 of 12: 1 … 4 … 12, where the full row is 1 2 3 4 5 … 12.
        await expect(translated(page).locator("[data-pagination-gap]").filter({ visible: true })).toHaveCount(2);
        await expect(pageOf(translated(page), 3)).toBeHidden();
    });

    test("focus on a page that the shorter row then leaves out goes to the current page", async ({ page }) => {
        await gotoHydrated(page);
        // Buttons: page 4 has focus, and the page becomes 5 by a press that does not move focus.
        await pageOf(translated(page), 4).focus();
        await nextOf(translated(page)).evaluate((next: HTMLElement) => next.click());
        await expect(pageOf(translated(page), 4)).toBeHidden();
        await expect(pageOf(translated(page), 5)).toBeFocused();

        // Links: page 2 of 1 2 3 … 12 has focus, and the app goes to page 7.
        await pageOf(links(page), 2).focus();
        await page.evaluate(() => (window.location.hash = "#page-7"));
        await expect(pageOf(links(page), 2)).toBeHidden();
        await expect(pageOf(links(page), 7)).toBeFocused();
    });
});

test.describe("Pagination, focus at the two ends", () => {
    test.beforeEach(async ({ page }) => {
        await gotoHydrated(page);
    });

    test("stepping Next with the keyboard to the last page leaves focus on the current page, not on the body", async ({
        page,
    }) => {
        const host = basic(page);
        await nextOf(host).focus();
        // Five pages in the example, at the first.
        for (let step = 2; step <= 5; step += 1) {
            await page.keyboard.press("Enter");
            await expect(basicValue(page)).toHaveText(String(step));
        }
        await expect(nextOf(host)).toBeDisabled();
        await expect(pageOf(host, 5)).toBeFocused();
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
        // And keyboard focus is where it can go on from: Shift+Tab reaches the page before.
        await page.keyboard.press("Shift+Tab");
        await expect(pageOf(host, 4)).toBeFocused();
    });

    test("stepping Previous to the first page leaves focus on the current page", async ({ page }) => {
        const host = basic(page);
        await pageOf(host, 2).click();
        await expect(basicValue(page)).toHaveText("2");
        await previousOf(host).focus();
        await page.keyboard.press("Space");
        await expect(basicValue(page)).toHaveText("1");
        await expect(previousOf(host)).toBeDisabled();
        await expect(pageOf(host, 1)).toBeFocused();
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
        await page.keyboard.press("Tab");
        await expect(pageOf(host, 2)).toBeFocused();
    });

    test("Next keeps focus while it is still available", async ({ page }) => {
        const host = basic(page);
        await nextOf(host).focus();
        await page.keyboard.press("Enter");
        await expect(basicValue(page)).toHaveText("2");
        await expect(nextOf(host)).toBeFocused();
    });

    test("a gap is not a Tab stop", async ({ page }) => {
        const navs = large(page).locator("nav");
        const host = navs.nth(0);
        await expect(host.locator("[data-pagination-gap]")).not.toHaveCount(0);
        const stops = await controlsOf(host).evaluateAll((elements) => elements.length);
        let tabbed = 0;
        await controlsOf(host).first().focus();
        // Tab through the row: one stop per control, none for a gap.
        for (let index = 1; index < stops; index += 1) {
            await page.keyboard.press("Tab");
            tabbed += 1;
            expect(await page.evaluate(() => document.activeElement?.closest("[data-pagination-gap]") === null)).toBe(true);
        }
        expect(tabbed).toBe(stops - 1);
    });

    test("with links, a middle click or Cmd-click opens another tab and leaves the page as it was", async ({
        page,
        context,
    }) => {
        const host = links(page);
        const before = await page.url();
        const opened = context.waitForEvent("page");
        await pageOf(host, 4).click({ modifiers: [process.platform === "darwin" ? "Meta" : "Control"] });
        const tab = await opened;
        await tab.close();
        expect(page.url()).toBe(before);
        await expect(page.getByTestId("pagination-demo-links-value")).toHaveText("3");
    });
});

test.describe("Pagination, right to left", () => {
    test.beforeEach(async ({ page }) => {
        await gotoHydrated(page);
        await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    });

    test("Previous is on the right and Next on the left, and the pages run from right to left", async ({ page }) => {
        const host = basic(page);
        const previous = (await boxes(previousOf(host)))[0];
        const next = (await boxes(nextOf(host)))[0];
        expect(previous.x).toBeGreaterThan(next.x);
        const first = (await boxes(pageOf(host, 1)))[0];
        const last = (await boxes(pageOf(host, 5)))[0];
        expect(first.x).toBeGreaterThan(last.x);
        // And Previous is beside the first page, Next beside the last.
        expect(previous.x).toBeGreaterThan(first.x);
        expect(next.x).toBeLessThan(last.x);
    });

    test("the arrows are turned over: Previous points right and Next points left", async ({ page }) => {
        const host = basic(page);
        const turn = (locator: Locator) =>
            locator.locator("svg").evaluate((svg) => {
                const style = getComputedStyle(svg);
                // Tailwind sets `rotate`; an older build sets `transform`.
                return { rotate: style.rotate, transform: style.transform };
            });
        for (const control of [previousOf(host), nextOf(host)]) {
            const { rotate, transform } = await turn(control);
            const turned = rotate === "180deg" || /matrix\(-1,/.test(transform);
            expect(turned, `${rotate} / ${transform}`).toBe(true);
        }
        // In a left-to-right page they are as drawn: Previous left, Next right.
        await page.evaluate(() => document.documentElement.setAttribute("dir", "ltr"));
        for (const control of [previousOf(host), nextOf(host)]) {
            const { rotate, transform } = await turn(control);
            expect(rotate === "none" || rotate === "0deg").toBe(true);
            expect(transform === "none" || /matrix\(1,/.test(transform)).toBe(true);
        }
    });

    test("it does not overflow at 320px", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await expectNoOverflow(page, basic(page), "basic rtl");
        await expectNoOverflow(page, large(page).locator("nav").nth(2), "wide rtl");
    });

    test("keyboard order follows the page: Tab moves from Previous towards the pages on its left", async ({ page }) => {
        const host = basic(page);
        await pageOf(host, 2).click();
        await previousOf(host).focus();
        await page.keyboard.press("Tab");
        await expect(pageOf(host, 1)).toBeFocused();
    });
});

/**
 * The lab page (src/routes/chaos-lab/pagination/+page.svelte): one Pagination, a control outside it, and a
 * window event, `pagination-lab`, that changes the page or the count without a press, so focus stays where the
 * test put it. A button to click would move focus off the control under test.
 *
 * Why the docs card is not used for the 200% text check: at 320px with a 32px root font the basic example's
 * nav is only 62px wide in its card, which is narrower than one control (a page is 64 to 66px), so any row
 * "overflows" it whatever it does. The lab page is the whole width with the usual 16px of padding.
 *
 * Confirmed in Chromium against the round-0 and round-1 components: the three outside-change focus tests
 * fail on round 0 at toBeFocused(), after the checks that the change took effect, and pass on round 1; the
 * "elsewhere" and "stays available" tests pass on both. The "does not announce" test passed on round 0 and
 * failed on round 1 (a stale status, fixed in round 2 and covered by unit tests). Each test reads the page
 * value, or the count, after an outside change and before it looks at focus, so a change that did not happen
 * cannot look like a focus failure.
 */
const LAB = "/chaos-lab/pagination";

async function gotoLab(page: Page) {
    await page.goto(LAB, { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    await expect(page.getByTestId("lab-pagination")).toBeVisible();
}

const lab = (page: Page) => page.getByTestId("lab-pagination");
const outside = (page: Page) => page.getByTestId("lab-outside");

/** The app changes something by itself, and the page says it took effect before the caller looks at anything else. */
async function appChanges(page: Page, detail: { page?: number; pageCount?: number }) {
    const before = Number(await page.getByTestId("lab-changes").textContent());
    await page.evaluate((value) => window.dispatchEvent(new CustomEvent("pagination-lab", { detail: value })), detail);
    await expect(page.getByTestId("lab-changes")).toHaveText(String(before + 1));
    if (detail.page !== undefined) await expect(page.getByTestId("lab-page")).toHaveText(String(detail.page));
    if (detail.pageCount !== undefined) await expect(page.getByTestId("lab-count")).toHaveText(String(detail.pageCount));
}

test.describe("Pagination lab, focus when the app changes the page or the count", () => {
    test.beforeEach(async ({ page }) => {
        await gotoLab(page);
    });

    // Confirmed: the first three fail on round 0 (focus was only handled in the click handler), pass on round 1.
    test("Next has focus and the app sets the page to the last one: focus goes to the current page", async ({
        page,
    }) => {
        await pageOf(lab(page), 4).click();
        await expect(page.getByTestId("lab-page")).toHaveText("4");
        await nextOf(lab(page)).focus();
        await expect(nextOf(lab(page))).toBeFocused();
        await appChanges(page, { page: 5 });
        await expect(nextOf(lab(page))).toBeDisabled();
        await expect(pageOf(lab(page), 5)).toBeFocused();
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
    });

    test("Next has focus and the count shrinks to the current page: focus goes to the current page", async ({
        page,
    }) => {
        await nextOf(lab(page)).focus();
        await expect(nextOf(lab(page))).toBeFocused();
        await appChanges(page, { pageCount: 3 });
        await expect(nextOf(lab(page))).toBeDisabled();
        await expect(pageOf(lab(page), 3)).toBeFocused();
    });

    test("Previous has focus and the app sets the page to the first one: focus goes to the current page", async ({
        page,
    }) => {
        await previousOf(lab(page)).focus();
        await expect(previousOf(lab(page))).toBeFocused();
        await appChanges(page, { page: 1 });
        await expect(previousOf(lab(page))).toBeDisabled();
        await expect(pageOf(lab(page), 1)).toBeFocused();
    });

    // Confirmed: passes on round 0 as well; nothing moved focus there for an outside change.
    test("focus that is elsewhere on the page is not taken", async ({ page }) => {
        await outside(page).focus();
        await expect(outside(page)).toBeFocused();
        await appChanges(page, { page: 5 });
        await expect(outside(page)).toBeFocused();
    });

    test("focus on a control that stays available is not moved", async ({ page }) => {
        await nextOf(lab(page)).focus();
        await appChanges(page, { page: 4 });
        await expect(nextOf(lab(page))).toBeFocused();
    });

    // Passed on round 0 (it did not move focus for a press into the end, so nothing to skip); failed on round 1
    // with a stale status, which round 2 clears.
    test("pressing Next into the last page does not announce it; a change that leaves focus alone does", async ({
        page,
    }) => {
        const status = lab(page).locator("[data-pagination-status]");
        await pageOf(lab(page), 4).click();
        await expect(page.getByTestId("lab-page")).toHaveText("4");
        await nextOf(lab(page)).focus();
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("lab-page")).toHaveText("5");
        await expect(pageOf(lab(page), 5)).toBeFocused();
        await expect(status).toHaveText("");
        await outside(page).focus();
        await appChanges(page, { page: 2 });
        await expect(status).toHaveText("Page 2 of 5");
    });
});

test.describe("Pagination lab, 200% text at 320px", () => {
    test.use({ viewport: { width: 320, height: 700 } });

    // Zero tolerance, as the docs-card version had. A failure here is a real overflow.
    test("the row does not overflow: nothing past the nav's edge, and no sideways scroll", async ({ page }) => {
        await gotoLab(page);
        await page.addStyleTag({ content: "html { font-size: 32px !important; }" });
        const host = lab(page);
        // The scroll widths first, at zero tolerance, so a real overflow cannot be hidden by what follows.
        await expectNoOverflow(page, host, "lab at 200%");
        const scroll = await host.evaluate((nav) => {
            const list = nav.querySelector("ul")!;
            return {
                nav: nav.scrollWidth - nav.clientWidth,
                list: list.scrollWidth - list.clientWidth,
                page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            };
        });
        expect(scroll, JSON.stringify(scroll)).toEqual({ nav: 0, list: 0, page: 0 });
        // What is wider than the nav. An element that is not rendered has no client rects (the Previous and
        // Next words are display:none below sm; their rect is 0,0), and the status is the 1px visually hidden
        // span: both are left out by what they are, not by a size.
        const report = await host.evaluate((nav) => {
            const box = nav.getBoundingClientRect();
            const right = box.left + nav.clientWidth;
            const status = nav.querySelector("[data-pagination-status]");
            return {
                navWidth: Math.round(box.width),
                widest: Math.max(
                    ...[...nav.querySelectorAll("button, a")].map((e) => Math.round(e.getBoundingClientRect().width)),
                ),
                offenders: [...nav.querySelectorAll("*")]
                    .filter((element) => element !== status && element.getClientRects().length > 0)
                    .map((element) => {
                        const rect = element.getBoundingClientRect();
                        return {
                            tag: element.tagName,
                            cls: String(element.getAttribute("class")).slice(0, 40),
                            left: Math.round(rect.left - box.left),
                            right: Math.round(rect.right - right),
                        };
                    })
                    .filter((entry) => entry.right > 0 || entry.left < 0),
            };
        });
        expect(report.offenders, JSON.stringify(report)).toEqual([]);
        // The lab is wide enough for a control, so what the docs card could not show is shown here.
        expect(report.navWidth, JSON.stringify(report)).toBeGreaterThan(report.widest);
    });
});

test.describe("Pagination lab, forced colours", () => {
    test.use({ forcedColors: "active" });

    const outline = (item: Locator) =>
        item.evaluate((element) => {
            const style = getComputedStyle(element);
            const width = parseFloat(style.outlineWidth);
            return style.outlineStyle === "none" || !(width > 0)
                ? null
                : `${style.outlineStyle} ${width}px ${style.outlineOffset}`;
        });

    test("the current page keeps a mark that is not a fill, and the others do not have it", async ({ page }) => {
        await gotoLab(page);
        expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
        // The same mark as the library's other current items (forced-colors-current.spec.ts).
        expect(await outline(currentOf(lab(page)))).toBe("solid 2px -2px");
        expect(await outline(pageOf(lab(page), 4))).toBeNull();
        expect(await outline(pageOf(lab(page), 2))).toBeNull();
    });

    test("keyboard focus on the current page draws the focus outline, which differs from the mark", async ({ page }) => {
        await gotoLab(page);
        const current = currentOf(lab(page));
        const marked = await outline(current);
        // Keyboard focus, so :focus-visible matches: the page before the current one, then Tab.
        await pageOf(lab(page), 2).focus();
        await page.keyboard.press("Tab");
        await expect(current).toBeFocused();
        const focused = await outline(current);
        // The library's focus rule (app.css, forced colours) is an outer 2px outline and replaces the inset
        // mark while focused: an element has one outline. They are told apart by their offset.
        expect(focused).toBe("solid 2px 2px");
        expect(focused).not.toBe(marked);
        // A focused page that is not current has the same focus outline.
        await page.keyboard.press("Tab");
        expect(await outline(pageOf(lab(page), 4))).toBe("solid 2px 2px");
    });
});

/**
 * With `href`, a plain click does not set `page`: the address decides. The lab page
 * (src/routes/chaos-lab/pagination-nav) uses real SvelteKit navigation: the page is in the address, and the
 * rows are what the load returned. When the navigation is cancelled (`beforeNavigate`) the control must say
 * what the address and the rows say; the same when the load redirects back (page 7 to 3) and when it fails
 * (page 10 throws; the control is in the layout above, so it stays beside the error page).
 *
 * Each test reads what the navigation did (the counters, the address, the rows' page, the error) before it
 * looks at the control, so a navigation that behaved differently than the test assumes cannot look like a
 * control fault.
 *
 * Results in Chromium. Round-2 component (a click set `page` itself), 9 of the 18 navigation tests failed:
 *   - the three "cancelled" tests, at the control: it said page 5 while the address and rows were on page 3
 *     (this is the bug the round-3 change fixes);
 *   - the three "Next into the last page" tests, at their setup check (nav-completed was 1, expected 2):
 *     the navigation did not complete;
 *   - the three "status" tests, because "Page 4 of 12" was missing at the end.
 *   The failed-load, "refused" (redirect) and "successful" tests passed on both versions. Round 3 (63aecc00):
 *   all 41 browser tests pass.
 * What the results do not show is why the last two groups failed on round 2. Reading the round-2 code
 * suggests (not proven): the press set `page` at once, so Next became unavailable in the same update and its
 * link lost its `href` before the navigation could start; and the status was said for the page the click
 * chose and cleared after 3 seconds, so none was left for the page the navigation reached. Neither is a
 * different bug on round 2: both come from setting `page` on a click.
 */
const NAV_LAB = "/chaos-lab/pagination-nav";

async function gotoNavLab(page: Page, mode: string) {
    await page.goto(`${NAV_LAB}?mode=${mode}`, { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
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

        test("a successful navigation: the address, the rows and the control agree on the new page", async ({
            page,
        }) => {
            const completed = await counter(page, "nav-completed");
            await pageOf(navControl(page), 5).click();
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}&p=5`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("5");
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "5");
            if (mode === "callback") await expect(page.getByTestId("nav-told")).toHaveText("5");
        });

        test("a cancelled navigation: the address and the rows stay, and so does the control", async ({ page }) => {
            await page.evaluate(() =>
                window.dispatchEvent(new CustomEvent("pagination-nav-lab", { detail: { block: true } })),
            );
            const cancelled = await counter(page, "nav-cancelled");
            await pageOf(navControl(page), 5).click();
            await expect(page.getByTestId("nav-cancelled")).toHaveText(String(cancelled + 1));
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("3");
            // The control is the last thing looked at.
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "3");
            await expect(navControl(page).locator('[aria-current="page"]')).toHaveCount(1);
            if (mode === "callback") await expect(page.getByTestId("nav-told")).toHaveText("5");
        });

        test("a refused navigation (the load sends page 7 back to 3): the control is on page 3 too", async ({
            page,
        }) => {
            // 3 to 5 to 6, so that page 7 is in the row (the row around page 3 stops at 5).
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

        test("a navigation whose load fails (page 10): the error page shows, and the control follows the address", async ({
            page,
        }) => {
            await pageOf(navControl(page), 12).click();
            await expect(page.getByTestId("nav-data-page")).toHaveText("12");
            const completed = await counter(page, "nav-completed");
            await pageOf(navControl(page), 10).click();
            // The load failed: the error page is where the rows were, and the address is the one asked for.
            await expect(page.getByTestId("nav-error")).toBeVisible();
            await expect(page.getByTestId("nav-error")).toContainText("500");
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}&p=10`);
            await expect(page.getByTestId("nav-data-page")).toHaveCount(0);
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            // The control is the app's page, which here is the address: 10, once, beside the error. It has to be
            // there and say the same as the address, not stay on 12 and not be gone.
            await expect(navControl(page)).toBeVisible();
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "10");
            await expect(navControl(page).locator('[aria-current="page"]')).toHaveCount(1);
            // And it still works: a page that loads brings the rows back.
            await pageOf(navControl(page), 12).click();
            await expect(page.getByTestId("nav-data-page")).toHaveText("12");
            await expect(page.getByTestId("nav-error")).toHaveCount(0);
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "12");
        });

        test("Next into the last page after the navigation ends: focus goes to the current page, and the status says nothing", async ({
            page,
        }) => {
            await page.goto(`${NAV_LAB}?mode=${mode}&p=11`, { waitUntil: "domcontentloaded" });
            await waitForHydration(page);
            await expect(page.getByTestId("nav-data-page")).toHaveText("11");
            const next = navControl(page).locator("[data-pagination-next]");
            await next.focus();
            await expect(next).toBeFocused();
            const completed = await counter(page, "nav-completed");
            await page.keyboard.press("Enter");
            // The navigation is asynchronous: what it did first, then the control.
            await expect(page.getByTestId("nav-completed")).toHaveText(String(completed + 1));
            await expect(page.getByTestId("nav-url")).toHaveText(`${NAV_LAB}?mode=${mode}&p=12`);
            await expect(page.getByTestId("nav-data-page")).toHaveText("12");
            await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "12");
            await expect(next).toHaveAttribute("aria-disabled", "true");
            await expect(pageOf(navControl(page), 12)).toBeFocused();
            expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
            // Focus reads the page out, so the status stays empty.
            await expect(navControl(page).locator("[data-pagination-status]")).toHaveText("");
        });

        test("the status says the new page once it is current, and nothing when the navigation is cancelled", async ({
            page,
        }) => {
            const status = navControl(page).locator("[data-pagination-status]");
            await page.evaluate(() =>
                window.dispatchEvent(new CustomEvent("pagination-nav-lab", { detail: { block: true } })),
            );
            const cancelled = await counter(page, "nav-cancelled");
            await pageOf(navControl(page), 4).click();
            await expect(page.getByTestId("nav-cancelled")).toHaveText(String(cancelled + 1));
            await expect(page.getByTestId("nav-data-page")).toHaveText("3");
            await expect(status).toHaveText("");
            // Let it go through: the status comes with the page, not with the press.
            await page.evaluate(() =>
                window.dispatchEvent(new CustomEvent("pagination-nav-lab", { detail: { block: false } })),
            );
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
        // The lab does not set data-sveltekit-keepfocus: the component does.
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

    test("Back after the navigation: focus is not pulled back to the pressed link, which is no longer current", async ({
        page,
    }) => {
        await gotoNavLab(page, "unbound");
        const pressed = pageOf(navControl(page), 5);
        await pressed.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("nav-data-page")).toHaveText("5");
        await expect(pressed).toBeFocused();
        // The browser's own Back: no key and no pointer reaches the page.
        await page.goBack();
        await expect(page.getByTestId("nav-data-page")).toHaveText("3");
        await expect(currentOf(navControl(page))).toHaveAttribute("data-page", "3");
        // Past anything the component could still do about it.
        await page.waitForTimeout(300);
        await expect(navControl(page).locator(":focus")).toHaveCount(0);
    });
});
