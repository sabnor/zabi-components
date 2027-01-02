import { expect, test } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * The looks of the site (src/lib/marketing/brand-inputs.ts) change the shape
 * of the page, not only its colours. Read from the components themselves.
 */
const read = () => {
    const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
    return {
        font: style("main h1").fontFamily.split(",")[0].replaceAll('"', ""),
        button: style('main a[href="/components"]').borderRadius,
        field: style('main input[type="email"]').borderRadius,
        check: getComputedStyle(document.querySelector('main input[type="checkbox"]')!.parentElement!).borderRadius,
        progress: style('main [role="progressbar"]').borderRadius,
        browserBar: document.querySelector('meta[name="theme-color"]')!.getAttribute("content") === getComputedStyle(document.documentElement).backgroundColor,
        badge: style('ul[aria-label="Package facts"] li > *').borderRadius,
        fill: style('main a[href="/components"]').backgroundColor,
    };
};

test("each look chosen on the home page changes font, corners and colour, and the default comes back", async ({ page }) => {
    await gotoHydrated(page, "/");
    const picker = page.getByTestId("look-picker").first();
    const before = await page.evaluate(read);
    expect(before).toMatchObject({ font: "Familjen Grotesk", button: "8px", badge: "12px" });

    const expected = {
        Ledger: { font: "Newsreader", button: "0px", field: "0px", badge: "0px", check: "0px", progress: "0px", browserBar: true },
        Candy: { font: "Nunito", button: "9999px", field: "16px", badge: "12px", check: "4px", progress: "9999px", browserBar: true },
        Terminal: { font: "JetBrains Mono", button: "2px", field: "2px", badge: "2px", check: "2px", progress: "2px", browserBar: true },
    };
    for (const [name, look] of Object.entries(expected)) {
        await picker.getByText(name, { exact: true }).click();
        await expect.poll(() => page.evaluate(read)).toMatchObject(look);
        // Every control on the page that offers the looks agrees.
        await expect(page.getByTestId("look-picker").nth(1).getByRole("radio", { name: new RegExp(`^${name}`) })).toBeChecked();
        await expect(page.getByTestId("look-settings")).toContainText("createTheme({");
    }
    await picker.getByText("Default", { exact: true }).click();
    await expect.poll(() => page.evaluate(read)).toEqual(before);
});

for (const width of [320, 1280]) {
    test(`no look makes the home page or the theming page wider than the screen at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        for (const path of ["/", "/theming"]) {
            for (const look of ["ledger", "candy", "terminal"]) {
                await gotoHydrated(page, `${path}?brand=${look}`);
                await expect(page.locator("html")).toHaveAttribute("data-brand", look);
                await page.evaluate(() => document.fonts.ready);
                expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} ${look}`).toBeLessThanOrEqual(0);
            }
        }
    });
}

test("the default look downloads none of the other looks' fonts", async ({ page }) => {
    const fonts: string[] = [];
    page.on("request", (request) => request.resourceType() === "font" && fonts.push(request.url()));
    await gotoHydrated(page, "/");
    await page.evaluate(() => document.fonts.ready);
    expect(fonts.filter((url) => /newsreader|nunito|jetbrains/.test(url))).toEqual([]);
});
