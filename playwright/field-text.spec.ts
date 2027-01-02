import { expect, test } from "@playwright/test";

/** The example of THEMING.md, "The look of labels and hints": one rule each reaches every label and hint. */
test("one rule sets the type of every label, a legend too, and one that of every hint", async ({ page }) => {
    await page.goto("/chaos-lab/field-text");
    const looks = (half: string, selector: string) =>
        page.getByTestId(half).evaluate(
            (root, selector) =>
                [...root.querySelectorAll<HTMLElement>(selector)].map((element) => {
                    const { fontSize, letterSpacing, textTransform } = getComputedStyle(element);
                    return `${fontSize} ${letterSpacing} ${textTransform}`;
                }),
            selector,
        );
    const all = (look: string, count: number) => Array.from({ length: count }, () => look);
    // DateField has a second, hidden label for the native input.
    expect(await looks("themed", "[data-field-label]:not(.sr-only)")).toEqual(all("12px 0.72px uppercase", 6));
    expect(await looks("themed", "legend[data-field-label]")).toHaveLength(1);
    expect(await looks("themed", "[data-field-choice]")).toEqual(all("14px normal none", 4));
    expect(await looks("themed", "[data-field-hint]")).toEqual(all("12px normal none", 8));
    expect(await looks("own", "[data-field-label]:not(.sr-only), [data-field-choice]")).toEqual(all("14px normal none", 10));
});

test("written before the library's stylesheet, type needs the attribute alone and colour needs `:root` too", async ({ page }) => {
    await page.goto("/chaos-lab/field-text");
    const label = page.getByTestId("own").locator("[data-field-label]").first();
    const look = () => label.evaluate((element) => [getComputedStyle(element).fontSize, getComputedStyle(element).color]);
    const first = (css: string) =>
        page.evaluate((text) => {
            const style = document.createElement("style");
            style.textContent = text;
            document.head.prepend(style);
        }, css);
    const [, own] = await look();
    await first("[data-field-label] { font-size: 11px; color: rgb(1, 2, 3); }");
    expect(await look()).toEqual(["11px", own]);
    await first(":root [data-field-label] { color: rgb(1, 2, 3); }");
    expect(await look()).toEqual(["11px", "rgb(1, 2, 3)"]);
});
