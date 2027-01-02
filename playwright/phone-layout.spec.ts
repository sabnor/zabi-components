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
                    if (width < 390) continue;
                    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
                    // Polled: what a component measures itself settles in a later frame.
                    await expect
                        .configure({ soft: true })
                        .poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
                            message: `${path}: scrolls sideways with the text at 200%`,
                        })
                        .toBeLessThanOrEqual(width);
                }
            });
        }
    });
}
