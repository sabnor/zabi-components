import { expect, test, type Page } from "@playwright/test";

import { waitForHydration } from "./helpers/hydration";
import { componentsCatalog } from "../src/lib/showcase/components-catalog";

/**
 * Every page a visitor is led to (not the test fixtures, such as /phone-lab) at the width of a phone. Two things went wrong here
 * without a test noticing: the component pages scrolled inside a box of their
 * own, which hid what was wider than the screen, and the props tables gave a
 * description 90px.
 */
const COMPONENTS = Object.values(componentsCatalog).flat().map((component) => component.name);
const PAGES = ["/", "/docs", "/theming", "/accessibility", "/components", ...COMPONENTS.map((name) => `/components/${name}`)];
const GROUPS = 8;

/** Wider than 320px with the text at 200%: docs/GAPS.md G85. */
const WIDE_WITH_LARGE_TEXT = new Set(["SortableList", "NavigationMenu", "SidebarNavigation", "Calendar"]);

/** Examples that draw nothing until something happens. */
const EMPTY_BY_NATURE = new Set(["ConnectionStatus"]);

async function measure(page: Page) {
    return page.evaluate(() => {
        const root = document.documentElement;
        const descriptions = [...document.querySelectorAll<HTMLElement>("[data-prop-description]")];
        return {
            client: root.clientWidth,
            scroll: root.scrollWidth,
            // A page that scrolls in a box is exactly as tall as the screen.
            documentScrolls: root.scrollHeight > window.innerHeight,
            descriptionWidth: descriptions.length ? Math.min(...descriptions.map((cell) => cell.clientWidth)) : null,
            emptyPreviews: [...document.querySelectorAll<HTMLElement>("[data-demo-preview]")].filter(
                (preview) => !preview.innerText.trim() && !preview.querySelector("svg, img, input, button, [role], [aria-hidden]"),
            ).length,
        };
    });
}

for (const width of [320, 390]) {
    test.describe(`the site at ${width}px`, () => {
        test.use({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true });

        for (let group = 0; group < GROUPS; group += 1) {
            test(`no page is wider than the screen, and nothing is squeezed or empty, part ${group + 1}`, async ({ page }) => {
                test.setTimeout(240_000);
                for (const path of PAGES.filter((_, index) => index % GROUPS === group)) {
                    await page.goto(path, { waitUntil: "load" });
                    await waitForHydration(page);
                    const found = await measure(page);
                    // `client` grows with the content on a phone: the browser zooms out.
                    expect.soft(found.client, `${path}: zoomed out to fit`).toBe(width);
                    expect.soft(found.scroll, `${path}: scrolls sideways`).toBeLessThanOrEqual(width);
                    expect.soft(found.documentScrolls, `${path}: scrolls in a box of its own`).toBe(true);
                    if (path.startsWith("/components/")) {
                        expect.soft(found.descriptionWidth ?? 0, `${path}: props descriptions squeezed or missing`).toBeGreaterThan(width * 0.7);
                    }
                    if (!EMPTY_BY_NATURE.has(path.split("/").at(-1) ?? "")) {
                        expect.soft(found.emptyPreviews, `${path}: an example with nothing in it`).toBe(0);
                    }

                    // Text at twice the size, as a person can set it: the page still fits.
                    if (width < 390 && WIDE_WITH_LARGE_TEXT.has(path.split("/").at(-1) ?? "")) continue;
                    const large = await page.evaluate(async () => {
                        document.documentElement.style.fontSize = "200%";
                        // What a component measures itself settles in a later frame: read once it holds still.
                        let last = -1;
                        for (let still = 0, frame = 0; still < 5 && frame < 120; frame++) {
                            await new Promise((resolve) => requestAnimationFrame(resolve));
                            const now = document.documentElement.scrollWidth;
                            still = now === last ? still + 1 : 0;
                            last = now;
                        }
                        return last;
                    });
                    expect.soft(large, `${path}: scrolls sideways with the text at 200%`).toBeLessThanOrEqual(width);
                }
            });
        }
    });
}

test.describe("the home page on a phone of 390px", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("the site's header stays on top of the live examples that are scrolled under it", async ({ page }) => {
        for (const [path, bar] of [
            ["/", '[data-testid="phone-demo"] [role="group"]'],
            ["/components/StickyActionBar", '[data-demo-preview] [data-bar-edge="bottom"]'],
        ]) {
            await page.goto(path, { waitUntil: "load" });
            await waitForHydration(page);
            const covered = await page.locator(bar).first().evaluate((element) => {
                // The bar's own middle, put in the middle of the header.
                const box = element.getBoundingClientRect();
                window.scrollBy({ top: box.top + box.height / 2 - 32, behavior: "instant" });
                const now = element.getBoundingClientRect();
                const top = document.elementFromPoint(now.left + now.width / 2, 32);
                return { under: now.top < 64 && now.bottom > 0, header: !!top?.closest('nav[aria-label="Main navigation"]') };
            });
            expect(covered, path).toEqual({ under: true, header: true });
        }
    });

    test("the pages of the Pagination in a card are on one line, each 44px, and a page is still one tap away", async ({ page }) => {
        await page.goto("/", { waitUntil: "load" });
        await waitForHydration(page);
        const row = page.getByTestId("strings-demo").locator("[data-pagination]");
        await row.scrollIntoViewIfNeeded();
        const controls = row.locator("button").filter({ visible: true });
        // The laid-out width: the card is scaled while it scrolls into view, and where that has come to is the scroll's.
        const read = () => controls.evaluateAll((all) => all.map((one) => (
            { top: Math.round(one.getBoundingClientRect().top), width: (one as HTMLElement).offsetWidth }
        )));
        for (const target of ["1", "5"]) {
            const boxes = await read();
            expect(new Set(boxes.map((box) => box.top)).size).toBe(1);
            expect(Math.min(...boxes.map((box) => box.width))).toBeGreaterThanOrEqual(44);
            await row.locator(`[data-page="${target}"]`).tap();
            await expect(row.locator(`[data-page="${target}"]`)).toHaveAttribute("aria-current", "page");
        }
        // With more room the left-out pages come back.
        await page.setViewportSize({ width: 600, height: 844 });
        await expect(row.locator('[data-page="3"]')).toBeVisible();
        // A page that has focus and is left out again hands focus to the current page.
        await row.locator('[data-page="3"]').focus();
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(row.locator('[data-page="3"]')).toBeHidden();
        await expect(row.locator('[aria-current="page"]')).toBeFocused();
    });
});
