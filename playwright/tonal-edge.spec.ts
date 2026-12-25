import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** The edge of a tonal Button and IconButton, on /chaos-lab/tonal-edge: a shadow only a browser resolves. */

const EDGE = "rgb(200, 30, 90) 0px 0px 0px 2px inset";

test.beforeEach(async ({ page }) => gotoHydrated(page, "/chaos-lab/tonal-edge"));

const looks = (page: Page, scope: string, selector: string) =>
    page.getByTestId(scope).evaluate(
        (element, query) =>
            [...element.querySelectorAll<HTMLElement>(query)].map((one) => ({
                shadow: getComputedStyle(one).boxShadow,
                width: one.offsetWidth,
                height: one.offsetHeight,
            })),
        selector,
    );

test("it is drawn inside the box in the colour and width set, and not at all by default", async ({ page }) => {
    const plain = await looks(page, "default", "[data-edge]");
    const edged = await looks(page, "set", "[data-edge]");
    expect(plain).toHaveLength(5);
    for (const [index, look] of edged.entries()) {
        expect(look.shadow).toContain(EDGE);
        // Nothing has a width, so nothing is drawn.
        expect(plain[index].shadow.replace(/rgba?\([^)]*\)/g, "").match(/[1-9]\d*px/)).toBeNull();
        expect([look.width, look.height]).toEqual([plain[index].width, plain[index].height]);
    }
    for (const look of await looks(page, "set", "[data-flat]")) expect(look.shadow).not.toContain(EDGE);
});

test("with the keyboard's focus it has the edge and the ring of the same button without one", async ({ page }) => {
    const focused = async (scope: string, edge: string) => {
        await page.keyboard.press("Tab");
        const control = page.getByTestId(scope).locator(`[data-edge="${edge}"]`);
        await control.focus();
        return control.evaluate((element) => getComputedStyle(element).boxShadow);
    };
    for (const edge of ["button", "link", "icon", "pressed"]) {
        const plain = await focused("default", edge);
        const edged = await focused("set", edge);
        const ring = /rgba?\([^)]*\) 0px 0px 0px 4px/.exec(plain)?.[0];
        expect(ring, edge).toBeTruthy();
        expect(edged, edge).toContain(ring!);
        expect(edged, edge).toContain(EDGE);
    }
});
