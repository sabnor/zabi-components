import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** Chip (/chaos-lab/chip): what only a layout can show. */

const LAB = "/chaos-lab/chip";

/** Every wrapped chip: its box, whether all its text is inside it (corners included), and its lines. */
const wrapped = (page: Page) =>
    page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-case]")].map((control) => {
            const chip = control.closest<HTMLElement>(".chip-edge")!;
            const own = chip.getBoundingClientRect();
            const radius = Math.min(parseFloat(getComputedStyle(chip).borderTopLeftRadius), own.height / 2);
            const range = document.createRange();
            range.selectNodeContents(chip);
            const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
            const label = [...chip.querySelectorAll<HTMLElement>("span.min-w-0")].at(-1)!;
            const text = document.createRange();
            text.selectNodeContents(label);
            const lines = new Set([...text.getClientRects()].map((rect) => Math.round(rect.top)));
            /** How far into the corner the ink of the first line may reach: the letters stand 3px inside their line. */
            const corner = (rect: DOMRect) => {
                const down = rect.top + 3 - own.top;
                return down >= radius ? 0 : radius - Math.sqrt(radius * radius - (radius - down) ** 2);
            };
            return {
                name: control.dataset.case!,
                width: own.width,
                height: own.height,
                right: own.right,
                lines: lines.size,
                inside: rects.every((rect) => rect.left >= own.left - 0.5 && rect.right <= own.right + 0.5 && rect.top >= own.top - 0.5 && rect.bottom <= own.bottom + 0.5),
                clearOfCorners: [...text.getClientRects()].every((rect) => rect.left >= own.left + corner(rect) && rect.right <= own.right - corner(rect)),
                cut: [chip, ...chip.querySelectorAll<HTMLElement>("span")].some((element) => getComputedStyle(element).overflow !== "visible" && element.getAttribute("aria-hidden") !== "true"),
            };
        }),
    );

for (const [width, zoom] of [[320, 1], [320, 2], [800, 1]]) {
    test(`wrapLabel: the whole label is shown inside the chip: ${width}px, text at ${zoom * 100}%`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await gotoHydrated(page, LAB);
        await page.evaluate((size) => (document.documentElement.style.fontSize = size), `${16 * zoom}px`);
        for (const chip of await wrapped(page)) {
            expect(chip.inside, `${chip.name} holds its text`).toBe(true);
            expect(chip.clearOfCorners, `${chip.name} clears its corners`).toBe(true);
            expect(chip.cut, `${chip.name} cuts nothing`).toBe(false);
            expect(chip.right, `${chip.name} stays in the page`).toBeLessThanOrEqual(width);
            if (width === 320 && !chip.name.startsWith("word")) expect(chip.lines, chip.name).toBeGreaterThan(1);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
}

test("one line with wrapLabel is the same box as without it", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const heights = { sm: 28, md: 32, lg: 40, xl: 44 };
    for (const [size, height] of Object.entries(heights)) {
        const wraps = (await page.locator(`[data-short="wraps-${size}"]`).boundingBox())!;
        const plain = (await page.locator(`[data-short="default-${size}"]`).boundingBox())!;
        expect(wraps.height).toBe(height);
        expect(wraps.height).toBe(plain.height);
        expect(wraps.width).toBeCloseTo(plain.width, 1);
    }
});

test("without wrapLabel a long label is still one cut line with its title", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await gotoHydrated(page, LAB);
    const chip = page.locator("[data-case-cut]");
    expect((await chip.boundingBox())!.height).toBe(32);
    await expect(chip.locator("span[title]")).toHaveAttribute("title", /^Open late/);
});

test("touch: a wrapped chip takes a press over its whole box, and at least 44px", async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 900 } });
    const page = await context.newPage();
    await gotoHydrated(page, LAB);
    for (const name of ["long-sm", "short"]) {
        const chip = page.locator(name === "short" ? '[data-short="wraps-sm"]' : `[data-case="${name}"]`);
        const { height, layer } = await chip.evaluate((element) => ({
            height: element.getBoundingClientRect().height,
            layer: parseFloat(getComputedStyle(element, "::before").height),
        }));
        expect(layer).toBeGreaterThanOrEqual(Math.max(44, height) - 0.5);
    }
    await context.close();
});
