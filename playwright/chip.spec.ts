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

/** Relative luminance contrast between two colours, painted by the browser (so color-mix and oklch count). */
const contrasts = (page: Page) =>
    page.evaluate(() => {
        const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        const paint = (...layers: string[]) => {
            canvas.clearRect(0, 0, 1, 1);
            for (const layer of layers) {
                canvas.fillStyle = layer;
                canvas.fillRect(0, 0, 1, 1);
            }
            return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        const luminance = (rgb: number[]) => {
            const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ratio = (a: number[], b: number[]) => {
            const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
            return (hi + 0.05) / (lo + 0.05);
        };
        const background = (element: Element) => getComputedStyle(element).backgroundColor;
        return [...document.querySelectorAll<HTMLElement>("[data-share]")].map((control) => {
            const chip = control.closest(".chip-edge")!;
            const track = chip.querySelector("[data-chip-progress]")!;
            const chipFill = background(chip);
            const fill = paint(chipFill, background(track), background(track.firstElementChild!));
            return { name: control.dataset.share!, chip: ratio(fill, paint(chipFill)), track: ratio(fill, paint(chipFill, background(track))) };
        });
    });

test.describe("progress", () => {
    test("the line lies on the bottom edge, clear of the corners, and is as long as the share", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const lines = await page.evaluate(() =>
            [...document.querySelectorAll<HTMLElement>("[data-share]")].map((control) => {
                const chip = control.closest(".chip-edge")!.getBoundingClientRect();
                const track = control.querySelector("[data-chip-progress]")!;
                const line = track.getBoundingClientRect();
                const fill = track.firstElementChild!.getBoundingClientRect();
                const label = control.querySelector("span.min-w-0 .min-w-0, span.min-w-0")!.getBoundingClientRect();
                return { name: control.dataset.share!, share: fill.width / line.width, gap: chip.bottom - line.bottom, inset: line.left - chip.left, overText: line.top < label.bottom - 1, fromRight: Math.abs(fill.right - line.right) < 0.5 };
            }),
        );
        for (const line of lines) {
            expect(line.share, line.name).toBeCloseTo(0.4, 1);
            expect(line.gap, line.name).toBeCloseTo(0, 1);
            expect(line.inset, line.name).toBeGreaterThanOrEqual(10);
            expect(line.overText, line.name).toBe(false);
            expect(line.fromRight, line.name).toBe(line.name === "rtl");
        }
    });

    for (const zoom of [1, 2]) {
        test(`the ends stay inside the round corners at every size, text at ${zoom * 100}%`, async ({ page }) => {
            await gotoHydrated(page, LAB);
            await page.evaluate((size) => (document.documentElement.style.fontSize = size), `${16 * zoom}px`);
            const found = await page.evaluate(() =>
                [...document.querySelectorAll<HTMLElement>("[data-share], [data-unknown]")].map((control) => {
                    const chip = control.closest<HTMLElement>(".chip-edge")!;
                    const own = chip.getBoundingClientRect();
                    const line = chip.querySelector("[data-chip-progress]")!.getBoundingClientRect();
                    const radius = Math.min(parseFloat(getComputedStyle(chip).borderTopLeftRadius), own.height / 2, own.width / 2);
                    const end = line.height / 2;
                    /** How far the line's round end reaches outside the circle of the corner. */
                    const out = (inset: number) =>
                        inset + end >= radius ? 0 : Math.hypot(radius - inset - end, radius - (own.bottom - line.bottom) - end) + end - radius;
                    return { name: control.dataset.share ?? control.dataset.unknown!, width: line.width, out: Math.max(out(line.left - own.left), out(own.right - line.right)) };
                }),
            );
            for (const { name, width, out } of found) {
                expect(out, name).toBeLessThan(0.15);
                expect(width, name).toBeGreaterThan(20);
            }
        });
    }

    test("it takes no room: the chip is as large as without it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const [size, height] of Object.entries({ sm: 28, md: 32, lg: 40, xl: 44 })) {
            expect((await page.locator(`[data-share="${size}"]`).boundingBox())!.height).toBe(height);
        }
    });

    for (const dark of [false, true]) {
        test(`the line reads at 3:1 against the chip and the rest of the line, ${dark ? "dark" : "light"}`, async ({ page }) => {
            await gotoHydrated(page, LAB);
            await page.evaluate((on) => document.documentElement.classList.toggle("dark", on), dark);
            await page.waitForTimeout(400);
            for (const { name, chip, track } of await contrasts(page)) {
                expect(chip, `${name}, against the chip`).toBeGreaterThanOrEqual(3);
                expect(track, `${name}, against the rest of the line`).toBeGreaterThanOrEqual(3);
            }
        });
    }

    test("the unknown one moves, and with reduced motion it is the whole line, still", async ({ page }) => {
        const share = () =>
            page.locator('[data-progress] [data-chip-progress="unknown"]').first().evaluate((track) => {
                const line = track.firstElementChild!;
                return { width: line.getBoundingClientRect().width / track.getBoundingClientRect().width, animation: getComputedStyle(line).animationName, left: getComputedStyle(line).insetInlineStart };
            });
        await gotoHydrated(page, LAB);
        const moving = await share();
        expect(moving.animation).toBe("zabi-chip-progress");
        expect(moving.width).toBeCloseTo(0.4, 1);
        await page.emulateMedia({ reducedMotion: "reduce" });
        const still = await share();
        expect(still.animation).toBe("pulse");
        expect(still.width).toBeCloseTo(1, 1);
    });

    test("a press goes through the line, and the description is read by the browser", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const toggle = page.locator("[data-toggle]");
        const box = (await toggle.boundingBox())!;
        await page.mouse.click(box.x + box.width / 2, box.y + box.height - 1.5);
        await expect(toggle).toHaveAttribute("aria-pressed", "true");
        await expect(toggle).toHaveAccessibleName("Toggle");
        await expect(toggle).toHaveAccessibleDescription("Loading");
        await expect(page.locator('[data-share="md"]')).toHaveAccessibleDescription("Loading, 40%");
    });

    test("forced colours: the share is told from the rest of the line", async ({ page }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await gotoHydrated(page, LAB);
        const [track, fill] = await page.locator('[data-share="md"] [data-chip-progress]').evaluate((element) => [
            getComputedStyle(element).backgroundColor,
            getComputedStyle(element.firstElementChild!).backgroundColor,
        ]);
        expect(track).not.toBe(fill);
        expect(fill).not.toBe("rgba(0, 0, 0, 0)");
    });
});

test("wrapLabel in a subgroup of a row: one line, whole, reached by scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await gotoHydrated(page, LAB);
    const row = page.locator("[data-subgroup-row] .chip-row");
    const chip = row.getByRole("button");
    expect((await chip.boundingBox())!.height).toBe(32);
    const seen = await row.evaluate((element) => {
        element.scrollLeft = element.scrollWidth;
        const chip = element.querySelector(".chip-edge")!;
        const label = chip.querySelector<HTMLElement>("span.min-w-0")!;
        return { whole: label.scrollWidth <= label.clientWidth + 1, end: chip.getBoundingClientRect().right <= element.getBoundingClientRect().right + 0.5 };
    });
    expect(seen).toEqual({ whole: true, end: true });
});
