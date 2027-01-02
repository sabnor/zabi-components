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

for (const control of ["button", "icon", "chip"]) {
    test(`a shadow of the app's own is drawn: ${control}`, async ({ page }) => {
        const shadows = await page
            .locator(`[data-own="${control}"]`)
            .evaluateAll((all) => all.map((one) => getComputedStyle(one).boxShadow));
        expect(shadows).toHaveLength(control === "chip" ? 6 : 3);
        for (const shadow of shadows) expect(shadow).toMatch(/0px 0px 0px (2px inset|3px)/);
    });
}

test("the edge lies over a background layer", async ({ page }) => {
    const button = page.getByTestId("covered");
    const { width, height } = (await button.boundingBox())!;
    const shot = await button.screenshot();
    // The middle of the start edge, one pixel in.
    const pixel = await page.evaluate(
        async ([data, y]) => {
            const image = new Image();
            image.src = `data:image/png;base64,${data}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext("2d")!;
            context.drawImage(image, 0, 0);
            return [...context.getImageData(1, y as number, 1, 1).data.slice(0, 3)];
        },
        [shot.toString("base64"), Math.round(height / 2)] as const,
    );
    expect(width).toBeGreaterThan(20);
    expect(pixel).toEqual([200, 30, 90]);
});

test("in a disabled fieldset no tonal button has an edge, on itself or over its background", async ({ page }) => {
    const shadows = await page
        .getByTestId("fieldset")
        .evaluate((element) => [...element.querySelectorAll("button, button *")].map((one) => getComputedStyle(one).boxShadow));
    expect(shadows.length).toBeGreaterThan(4);
    for (const shadow of shadows) expect(shadow).not.toContain(EDGE);
    // A link is not a form control, and stays as it is.
    expect(await page.getByTestId("fieldset-link").evaluate((one) => getComputedStyle(one).boxShadow)).toContain(EDGE);
});
