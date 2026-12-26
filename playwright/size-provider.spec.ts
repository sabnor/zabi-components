import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * ZabiSizeProvider, where only a browser can say: that the controls under one
 * provider are one height, so a row of them lines up, that nothing gets wider
 * than its place, and that a dialog drawn in body follows the provider it is
 * written under. The lab page is /chaos-lab/size-provider.
 */

const LAB = "/chaos-lab/size-provider";
const HEIGHT = { none: 40, sm: 32, md: 40, lg: 48 } as const;
/** The box of each control that has one; Textarea is 2px taller than its row of controls, and Slider has no edge. */
const BOXES: Record<string, string> = {
    Button: "button", IconButton: "button", CopyButton: "button", ThemeToggle: "button", Input: "input", Select: "[role=combobox]",
    Combobox: "input", NumberField: "input", DateField: "button", TimeField: "button", MonthField: "button",
    DateRangeField: "button", PickerField: "button", SegmentedControl: ".segmented", ImageUpload: "button",
    ColorPicker: "input",
};

const height = (page: Page, selector: string) => page.locator(selector).first().evaluate((element) => Math.round(element.getBoundingClientRect().height));

test.describe("with a mouse", () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    for (const [lab, expected] of Object.entries(HEIGHT)) {
        test(`${lab}: every control is ${expected}px tall`, async ({ page }) => {
            await gotoHydrated(page, LAB);
            for (const [name, box] of Object.entries(BOXES)) {
                const drawn = await height(page, `[data-lab="${lab}"] [data-control="${name}"] ${box}`);
                expect(drawn, name).toBe(expected);
            }
        });
    }

    test("the swatch of a ColorPicker ends where its field does, and the panel is 4px under it, at every size", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const [lab, side] of [["none", 44], ["sm", 32], ["md", 44], ["lg", 48]] as const) {
            const picker = page.locator(`[data-lab="${lab}"] [data-control="ColorPicker"]`);
            const swatch = picker.locator("[data-color-picker-open]");
            await swatch.evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
            await page.evaluate(() => window.scrollBy({ top: -120, behavior: "instant" }));
            await swatch.click();
            const panel = page.locator("[data-float-layer] > div").filter({ visible: true }).first();
            await expect(panel).toBeVisible();
            const [field, square, open] = [(await picker.locator("input").first().boundingBox())!, (await swatch.boundingBox())!, (await panel.boundingBox())!];
            expect(square.height, lab).toBeCloseTo(side, 0);
            expect(square.width, lab).toBeCloseTo(side, 0);
            expect(Math.abs(square.y + square.height - field.y - field.height), lab).toBeLessThanOrEqual(1);
            expect(Math.abs(open.y - square.y - square.height - 4), lab).toBeLessThanOrEqual(1);
            await page.keyboard.press("Escape");
            await expect(panel).toBeHidden();
        }
    });

    test("without a label the swatch of a ColorPicker ends where its field does too", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const size of ["sm", "md", "lg"]) {
            const picker = page.locator(`[data-bare="${size}"]`);
            const [field, square] = [(await picker.locator("input").first().boundingBox())!, (await picker.locator("[data-color-picker-open]").boundingBox())!];
            expect(Math.abs(square.y + square.height - field.y - field.height), size).toBeLessThanOrEqual(1);
            const row = (await picker.boundingBox())!;
            expect(Math.abs(row.height - field.height), `${size}: no space under it`).toBeLessThanOrEqual(1);
        }
    });

    test("a dialog in body follows, an own size wins, and an inner provider wins", async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (message) => /hydrat/i.test(message.text()) && errors.push(message.text()));
        await gotoHydrated(page, LAB);
        const live = page.locator('[data-lab="live"]');
        const tall = (name: string) => page.getByRole("button", { name, exact: true }).evaluate((element) => Math.round(element.getBoundingClientRect().height));
        expect(await tall("Open modal")).toBe(48);
        expect(await tall("Open confirm")).toBe(32);
        expect(await tall("Nested")).toBe(32);
        expect(await tall("Passed on")).toBe(48);

        await live.getByRole("button", { name: "Open modal" }).click();
        const inside = page.getByRole("dialog").getByRole("button", { name: "In the modal" });
        await expect(inside).toBeVisible();
        expect(await inside.evaluate((element) => (element as HTMLElement).offsetHeight)).toBe(48);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);

        await live.getByRole("button", { name: "Open confirm" }).click();
        const confirm = page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: "Confirm", exact: true });
        await expect(confirm).toBeVisible();
        expect(await confirm.evaluate((element) => (element as HTMLElement).offsetHeight)).toBe(48);
        await page.keyboard.press("Escape");
        await expect(confirm).toHaveCount(0);

        // A change reaches the controls that are there; without a size it is as no provider.
        await page.getByRole("button", { name: "Make it small" }).click();
        await expect.poll(() => tall("Open modal")).toBe(32);
        await page.getByRole("button", { name: "Unset it" }).click();
        await expect.poll(() => tall("Open modal")).toBe(40);
        expect(errors).toEqual([]);
    });
});

test.describe("on a phone", () => {
    test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

    test("the swatch of a ColorPicker ends where its field does, with a label and without", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const where of ['[data-lab="sm"]', '[data-lab="md"]', '[data-lab="lg"]', '[data-bare="sm"]', '[data-bare="md"]', '[data-bare="lg"]']) {
            const picker = page.locator(where.includes("lab") ? `${where} [data-control="ColorPicker"]` : where);
            const [field, square] = [(await picker.locator("input").first().boundingBox())!, (await picker.locator("[data-color-picker-open]").boundingBox())!];
            expect(Math.abs(square.y + square.height - field.y - field.height), where).toBeLessThanOrEqual(1);
        }
    });

    test("sm is still 44px for a finger, lg is 48, and the page is no wider than the screen", async ({ page }) => {
        await gotoHydrated(page, LAB);
        expect(await height(page, '[data-lab="sm"] [data-control="Button"] button')).toBe(44);
        expect(await height(page, '[data-lab="lg"] [data-control="Button"] button')).toBe(48);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
});
