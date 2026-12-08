import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * Breadcrumbs in a browser: the parts jsdom cannot show.
 *
 * jsdom has no layout, no media queries and no real focus handling, so these
 * are here: names and the current page in the accessibility tree, the keyboard
 * path through the collapsed trail and where focus lands, a trail that wraps
 * and cuts long labels instead of scrolling sideways at 320px, 44px targets on
 * a touch screen, and the separators in a right-to-left page.
 *
 * Written against /components/Breadcrumbs (src/routes/components/demos/
 * BreadcrumbsDemo.svelte) and /chaos-lab/breadcrumbs. Not run when it was written.
 */

const MIN_TARGET = 44;

const DEMO = "/components/Breadcrumbs";
const LAB = "/chaos-lab/breadcrumbs";

const basic = (page: Page) => page.getByTestId("breadcrumbs-demo-basic");
const collapsed = (page: Page) => page.getByTestId("breadcrumbs-demo-collapsed");
const translated = (page: Page) => page.getByTestId("breadcrumbs-demo-translated");
const moreOf = (host: Locator) => host.locator("[data-breadcrumbs-more]");
const controlsOf = (host: Locator) => host.locator("a[href], button");

async function boxes(locator: Locator) {
    return locator.evaluateAll((elements) =>
        elements.map((element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            return { x, y, width, height };
        }),
    );
}

/** The page does not scroll sideways, and the trail is inside the screen and no wider than itself. */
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
    const spill = await host.evaluate((nav) => nav.scrollWidth - nav.clientWidth);
    expect(spill, `${id}: the nav has content wider than itself`).toBeLessThanOrEqual(0);
    for (const box of await boxes(host.locator("li"))) {
        expect(box.x + box.width, `${id}: a level goes past the screen`).toBeLessThanOrEqual(viewport.width + 0.5);
    }
}

test.describe("Breadcrumbs on the demo page", () => {
    test.beforeEach(async ({ page }) => {
        await gotoHydrated(page, DEMO);
        await expect(basic(page)).toBeVisible();
    });

    test("is a navigation landmark with a name, a list, links and the current page", async ({ page }) => {
        const landmark = page.getByRole("navigation", { name: "Product path" });
        await expect(landmark).toBeVisible();
        const links = landmark.getByRole("link");
        await expect(links).toHaveCount(3);
        await expect(links.nth(0)).toHaveAttribute("href", /#home$/);
        await expect(landmark.getByRole("listitem")).toHaveCount(4);
        const current = landmark.locator('[aria-current="page"]');
        await expect(current).toHaveCount(1);
        await expect(current).toHaveText("Jackets");
        // The current page is text: it is not a link, so Tab does not stop on it.
        await expect(landmark.getByRole("link", { name: "Jackets" })).toHaveCount(0);
    });

    test("the separators are decoration: hidden from the accessibility tree, and not text", async ({ page }) => {
        const separators = basic(page).locator("[data-breadcrumb-separator]");
        await expect(separators).toHaveCount(3);
        for (let index = 0; index < 3; index += 1) {
            await expect(separators.nth(index)).toHaveAttribute("aria-hidden", "true");
        }
        const spoken = await basic(page).evaluate((nav) => nav.textContent!.replace(/\s+/g, " ").trim());
        expect(spoken).toBe("Home Shop Clothes Jackets");
    });

    test("Tab goes through the links in order and skips the current page, with a visible focus ring", async ({ page }) => {
        await basic(page).getByRole("link", { name: "Home" }).focus();
        await page.keyboard.press("Tab");
        await expect(basic(page).getByRole("link", { name: "Shop" })).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(basic(page).getByRole("link", { name: "Clothes" })).toBeFocused();
        const shadow = await basic(page)
            .getByRole("link", { name: "Clothes" })
            .evaluate((link) => {
                const style = getComputedStyle(link);
                return `${style.boxShadow} ${style.outlineStyle}`;
            });
        expect(shadow, "no focus ring").not.toMatch(/^none none$/);
        await page.keyboard.press("Tab");
        await expect(basic(page).locator(":focus")).toHaveCount(0);
    });

    test("a collapsed trail shows the first level, one button and the last levels", async ({ page }) => {
        const host = collapsed(page);
        await expect(host.getByRole("listitem")).toHaveCount(4);
        const button = host.getByRole("button", { name: "Show all levels, 4 hidden" });
        await expect(button).toBeVisible();
        await expect(host.getByRole("link", { name: "Home" })).toBeVisible();
        await expect(host.getByRole("link", { name: "Parkas" })).toBeVisible();
        await expect(host.getByRole("link", { name: "Shop" })).toHaveCount(0);
        await expect(host.locator('[aria-current="page"]')).toHaveText("Down parka with a hood");
    });

    test("the button opens with Enter, and focus goes to the first level that was hidden", async ({ page }) => {
        const host = collapsed(page);
        await host.getByRole("link", { name: "Home" }).focus();
        await page.keyboard.press("Tab");
        const button = moreOf(host);
        await expect(button).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(button).toHaveCount(0);
        await expect(host.getByRole("listitem")).toHaveCount(7);
        await expect(host.getByRole("link", { name: "Shop" })).toBeFocused();
        // And the keyboard goes on from there, in the order of the trail.
        await page.keyboard.press("Tab");
        await expect(host.getByRole("link", { name: "Clothes" })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(host.getByRole("link", { name: "Home" })).toBeFocused();
    });

    test("the button opens with Space too", async ({ page }) => {
        const host = collapsed(page);
        await moreOf(host).focus();
        await page.keyboard.press("Space");
        await expect(moreOf(host)).toHaveCount(0);
        await expect(host.getByRole("link", { name: "Shop" })).toBeFocused();
    });

    test("the button opens with a click, and the full trail stays open", async ({ page }) => {
        const host = collapsed(page);
        await moreOf(host).click();
        await expect(host.getByRole("listitem")).toHaveCount(7);
        await expect(host.getByRole("link", { name: "Winter" })).toBeVisible();
        await expect(moreOf(host)).toHaveCount(0);
    });

    test("says its words in Swedish when it is given them", async ({ page }) => {
        await expect(page.getByRole("navigation", { name: "Sökväg" })).toBeVisible();
        await expect(moreOf(translated(page))).toHaveAttribute("aria-label", "Visa alla nivåer, 3 dolda");
    });

    test("the separators turn over in a right-to-left page", async ({ page }) => {
        const separator = basic(page).locator("[data-breadcrumb-separator]").first();
        // Tailwind v4 sets the `rotate` property for rotate-180; an older build sets `transform`.
        const turn = () =>
            separator.evaluate((element) => {
                const style = getComputedStyle(element);
                return { rotate: style.rotate, transform: style.transform };
            });
        const before = await turn();
        expect(before.rotate === "none" || before.rotate === "0deg").toBe(true);
        await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
        await expect
            .poll(async () => {
                const { rotate, transform } = await turn();
                return rotate === "180deg" || /matrix\(-1,/.test(transform);
            })
            .toBe(true);
    });

    test("every link is underlined at rest", async ({ page }) => {
        const links = basic(page).getByRole("link");
        for (let index = 0; index < (await links.count()); index += 1) {
            const line = await links.nth(index).evaluate((link) => getComputedStyle(link).textDecorationLine);
            expect(line).toContain("underline");
        }
    });
});

test.describe("Breadcrumbs, 320px", () => {
    test.use({ viewport: { width: 320, height: 700 } });

    test("a trail with long labels wraps and cuts, and the page does not scroll sideways", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const host = page.getByTestId("lab-long");
        await expect(host).toBeVisible();
        await expectNoOverflow(page, host, "long labels");
        await expectNoOverflow(page, page.getByTestId("lab-collapsed"), "collapsed");
    });

    test("a long label wraps and is all there: nothing is cut, and no title repeats it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const host = page.getByTestId("lab-long");
        const item = host.locator("li").nth(2);
        const full = "Supercalifragilisticexpialidocious_unbreakable_page_title_without_any_space_to_wrap_at";
        const label = item.locator('[aria-current="page"] > span');
        await expect(label).toHaveText(full);
        await expect(item.locator("[title]")).toHaveCount(0);
        const shape = await label.evaluate((element) => {
            const style = getComputedStyle(element);
            const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4;
            return {
                clipped: element.scrollWidth > element.clientWidth + 1,
                overflow: style.textOverflow,
                lines: Math.round(element.getBoundingClientRect().height / lineHeight),
            };
        });
        expect(shape.clipped, "text spills out of its box").toBe(false);
        expect(shape.overflow).not.toBe("ellipsis");
        expect(shape.lines, "an unbreakable title this long should wrap onto more lines at 320px").toBeGreaterThan(1);
        const first = host.locator("li").nth(1).getByRole("link");
        const box = (await boxes(first))[0];
        expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width + 0.5);
    });

    test("the demo's trails fit as well", async ({ page }) => {
        await gotoHydrated(page, DEMO);
        for (const host of [basic(page), collapsed(page), translated(page), page.getByTestId("breadcrumbs-demo-long")]) {
            await expectNoOverflow(page, host, "demo");
        }
    });

    test("a trail that wraps to more lines keeps every link pressable", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await moreOf(page.getByTestId("lab-collapsed")).click();
        const host = page.getByTestId("lab-collapsed");
        const rows = new Set((await boxes(host.locator("li"))).map((box) => Math.round(box.y)));
        // Seven levels with their separators are more than 288px wide: they wrap onto more than one line.
        expect(rows.size).toBeGreaterThan(1);
        for (const box of await boxes(controlsOf(host))) {
            expect(box.width).toBeGreaterThanOrEqual(24);
            expect(box.height).toBeGreaterThanOrEqual(24);
        }
        await expectNoOverflow(page, host, "opened");
    });
});

test.describe("Breadcrumbs on a phone, touch", () => {
    test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

    test("every link and the button are at least 44px high, and the pointer is coarse", async ({ page }) => {
        await gotoHydrated(page, DEMO);
        expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
        for (const host of [basic(page), collapsed(page)]) {
            for (const box of await boxes(controlsOf(host))) {
                expect(Math.round(box.height)).toBeGreaterThanOrEqual(MIN_TARGET);
            }
        }
        for (const box of await boxes(moreOf(collapsed(page)))) {
            expect(Math.round(box.width)).toBeGreaterThanOrEqual(MIN_TARGET);
        }
    });

    test("a tap on the button shows the whole trail", async ({ page }) => {
        await gotoHydrated(page, DEMO);
        await moreOf(collapsed(page)).tap();
        await expect(collapsed(page).getByRole("listitem")).toHaveCount(7);
        await expectNoOverflow(page, collapsed(page), "opened on a phone");
    });
});

test.describe("Breadcrumbs when the app changes the trail", () => {
    test("an opened trail is collapsed again for another page", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const host = page.getByTestId("lab-collapsed");
        await moreOf(host).click();
        await expect(moreOf(host)).toHaveCount(0);
        // Another page with a trail that is short enough not to need the button, then back to the long one.
        await page.evaluate(() => window.dispatchEvent(new CustomEvent("breadcrumbs-lab", { detail: { trail: "short" } })));
        await expect(host.locator('[aria-current="page"]')).toHaveText("Other page");
        await expect(moreOf(host)).toHaveCount(0);
        await page.evaluate(() => window.dispatchEvent(new CustomEvent("breadcrumbs-lab", { detail: { trail: "deep" } })));
        await expect(host.locator('[aria-current="page"]')).toHaveText("Down parka with a hood");
        await expect(moreOf(host)).toHaveCount(1);
    });
});
