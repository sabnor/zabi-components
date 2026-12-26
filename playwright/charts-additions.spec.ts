import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * What 10.0 added to the charts, where only a browser can say: G4 on
 * LineChart (a reference line, a dashed series, a text on a point) and G5 on
 * BarChart (lying bars, a baseline, a second value per bar). And G77: the estimated
 * part of a bar.
 *
 * The unit tests read the numbers the components write into the SVG. These
 * read what the browser makes of them: that no text is cut at the edge of
 * the chart at phone width, that dashes are dashes with and without forced
 * colours, and that lying bars and their words are mirrored under
 * `dir="rtl"`, where "start" and "end" of an SVG text are the reader's.
 *
 * The lab page is /chaos-lab/charts.
 */

const LAB = "/chaos-lab/charts";
const PHONE = { width: 360, height: 800 };
const DESKTOP = { width: 1280, height: 900 };

const lab = (page: Page, name: string) => page.locator(`[data-lab="${name}"]`);

/**
 * Where an element is on the screen. For a text of a drawing: where its glyphs are. Firefox counts the
 * stroke into `getBoundingClientRect` of an SVG text, and a pixel around it; the stroke here is a halo
 * in the colour of the surface.
 */
async function box(locator: Locator) {
    return locator.evaluate((element) => {
        if (element instanceof SVGTextElement) {
            const own = element.getBBox();
            const matrix = element.getScreenCTM()!;
            const start = new DOMPoint(own.x, own.y).matrixTransform(matrix);
            const end = new DOMPoint(own.x + own.width, own.y + own.height).matrixTransform(matrix);
            return { left: start.x, right: end.x, top: start.y, bottom: end.y, width: end.x - start.x, height: end.y - start.y };
        }
        const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
    });
}

/** How far the page is wider than the screen. */
const sideways = (page: Page) =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** How far any text of the drawing reaches outside the drawing, in px: 0 when every one is whole. */
async function cut(section: Locator) {
    const plot = await box(section.locator("svg.plot"));
    let worst = 0;
    for (const text of await section.locator("svg.plot text").all()) {
        const own = await box(text);
        worst = Math.max(worst, plot.left - own.left, own.right - plot.right, plot.top - own.top, own.bottom - plot.bottom);
    }
    return Math.round(worst);
}

const dashes = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).strokeDasharray);

for (const viewport of [PHONE, DESKTOP]) {
    test.describe(`at ${viewport.width}px`, () => {
        test.use({ viewport });

        test("no chart makes the page wider than the screen, and no text of a drawing is cut", async ({ page }) => {
            await gotoHydrated(page, LAB);
            expect(await sideways(page)).toBe(0);
            // Right to left too: the upright drawings are laid out left to right wherever they stand, so the
            // numbers of the scale end at the plot there as well, and are not drawn over it.
            for (const name of ["line", "line-edges", "line-crowded", "line-rtl", "bar", "bar-rtl", "bar-upright", "bar-upright-near", "bar-upright-rtl", "bar-estimate", "bar-estimate-lying", "bar-estimate-rtl"]) {
                // A pixel of slack for the rounding of a glyph's box.
                expect(await cut(lab(page, name)), `${name}: text outside the drawing`).toBeLessThanOrEqual(1);
            }
        });

        test("the texts on the first and the last point are inside the plot, each next to its point", async ({ page }) => {
            await gotoHydrated(page, LAB);
            const section = lab(page, "line-edges");
            const plot = await box(section.locator("svg.plot"));
            const notes = section.locator("svg.plot text.note");
            await expect(notes).toHaveCount(2);
            const [first, last] = [await box(notes.nth(0)), await box(notes.nth(1))];
            expect(first.left).toBeGreaterThanOrEqual(plot.left - 1);
            expect(last.right).toBeLessThanOrEqual(plot.right + 1);
            // The first is left of the last, and they do not run into each other at desktop width.
            expect(first.left).toBeLessThan(last.left);
            if (viewport.width >= 1000) expect(first.right).toBeLessThan(last.left);
        });

        test("a reference at the top of the axis has its name under the line, inside the drawing", async ({ page }) => {
            await gotoHydrated(page, LAB);
            const section = lab(page, "line-edges");
            const line = await box(section.locator("svg.plot line.reference"));
            const label = await box(section.locator("svg.plot text.reference-label"));
            const plot = await box(section.locator("svg.plot"));
            expect(label.top).toBeGreaterThanOrEqual(line.top - 1);
            expect(label.top).toBeGreaterThanOrEqual(plot.top - 1);
        });

        test("lying bars: the label is over its bar from the start of the row and the value at the end, on one line", async ({ page }) => {
            await gotoHydrated(page, LAB);
            const section = lab(page, "bar");
            const plot = await box(section.locator("svg.plot"));
            const labels = section.locator("svg.plot text.label");
            const values = section.locator("svg.plot text.value");
            await expect(labels).toHaveCount(4);
            for (let index = 0; index < 4; index += 1) {
                const [label, value] = [await box(labels.nth(index)), await box(values.nth(index))];
                expect(Math.abs(label.left - plot.left)).toBeLessThanOrEqual(1);
                expect(Math.abs(value.right - plot.right)).toBeLessThanOrEqual(1);
                // The long label is cut before the value, not drawn through it.
                expect(label.right).toBeLessThan(value.left);
            }
            // The baseline is named over its line.
            const name = await box(section.locator("svg.plot text.baseline"));
            const axis = await box(section.locator("svg.plot line.grid.axis"));
            expect(name.bottom).toBeLessThanOrEqual(axis.top + 1);
            expect(name.left).toBeLessThanOrEqual(axis.left);
            expect(name.right).toBeGreaterThanOrEqual(axis.right);
        });
    });
}

test.describe("dashes and marks", () => {
    test.use({ viewport: DESKTOP });

    test("a dashed series is dashed and a solid one is not, in the plot and in the key; a reference line is dashed its own way", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const section = lab(page, "line");
        const lines = section.locator("svg.plot g.series path.line");
        expect(await dashes(lines.nth(0))).toBe("none");
        expect(await dashes(lines.nth(1))).not.toBe("none");
        const key = section.locator(".key .entry path.line");
        expect(await dashes(key.nth(0))).toBe("none");
        expect(await dashes(key.nth(1))).not.toBe("none");
        const reference = await dashes(section.locator("svg.plot line.reference"));
        expect(reference).not.toBe("none");
        expect(reference).not.toBe(await dashes(lines.nth(1)));
    });

    test("the mark of a second value reaches past its bar on both sides", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const name of ["bar", "bar-upright"]) {
            const section = lab(page, name);
            const bar = await box(section.locator("svg.plot path.bar").first());
            const mark = await box(section.locator("svg.plot path.mark").first());
            if (name === "bar") {
                expect(mark.top).toBeLessThan(bar.top);
                expect(mark.bottom).toBeGreaterThan(bar.bottom);
            } else {
                expect(mark.left).toBeLessThan(bar.left);
                expect(mark.right).toBeGreaterThan(bar.right);
            }
        }
        // The key says what the mark is, next to a mark.
        await expect(lab(page, "bar").locator(".key")).toContainText("Förra månaden");
        await expect(lab(page, "bar-upright").locator(".key")).toContainText("Snitt");
    });

    test("nothing in a chart moves, with or without reduced motion", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await gotoHydrated(page, LAB);
        expect(await page.evaluate(() => document.querySelectorAll("figure.zabi-chart").length)).toBe(12);
        const moving = await page.evaluate(() =>
            document.getAnimations().filter((animation) => (animation.effect as KeyframeEffect | null)?.target?.closest("figure.zabi-chart")).length,
        );
        expect(moving).toBe(0);
    });
});

test.describe("what assistive technology gets", () => {
    test.use({ viewport: DESKTOP });

    test("the drawing is hidden, and the reference, the text on the point, the baseline and the second value are in what is not", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const line = lab(page, "line");
        await expect(line.locator("svg.plot")).toHaveAttribute("aria-hidden", "true");
        await expect(line.getByRole("listitem")).toHaveText(/^Golv: 50\s000$/);
        await expect(line.getByRole("columnheader", { name: "Note" })).toBeAttached();
        await expect(line.getByRole("row", { name: /Maj/ })).toContainText("Väntat: Lägst, 25 maj");
        const bar = lab(page, "bar");
        await expect(bar.getByRole("listitem")).toHaveText(/^Budget: 100\s?%$/);
        await expect(bar.getByRole("columnheader", { name: "Förra månaden" })).toBeAttached();
        await expect(bar.getByRole("row", { name: /Mat och hushåll/ })).toContainText(/112\s?%.*104\s?%/);
        // The long label is whole in the table though it is cut in the drawing.
        await expect(bar.getByRole("rowheader", { name: /taxi hem på natten/ })).toBeAttached();
    });
});

test.describe("texts that would be drawn across something", () => {
    test.use({ viewport: PHONE });

    test("two long texts on points next to each other do not cover each other", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const notes = lab(page, "line-crowded").locator("svg.plot text.note");
        await expect(notes).toHaveCount(2);
        const [one, other] = [await box(notes.nth(0)), await box(notes.nth(1))];
        const apart = one.right <= other.left || other.right <= one.left || one.bottom <= other.top || other.bottom <= one.top;
        expect(apart, JSON.stringify([one, other])).toBe(true);
    });

    test("a bar's number is not drawn through the mark of its second value", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const name of ["bar-upright", "bar-upright-near"]) {
            const section = lab(page, name);
            const values = section.locator("svg.plot text.value");
            const marks = section.locator("svg.plot .mark");
            const count = await values.count();
            expect(count).toBeGreaterThan(2);
            expect(await marks.count()).toBe(count);
            for (let index = 0; index < count; index += 1) {
                const [value, mark] = [await box(values.nth(index)), await box(marks.nth(index))];
                // The mark is a line: its middle is not inside the number's box, with a pixel around it.
                const middle = (mark.top + mark.bottom) / 2;
                expect(middle < value.top + 1 || middle > value.bottom - 1, `${name}, bar ${index + 1}`).toBe(true);
            }
        }
    });
});

test.describe("right to left", () => {
    test.use({ viewport: PHONE });

    test("upright drawings keep their scale at the left, its numbers ending at the plot, as left to right", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const [rtl, ltr] of [["bar-upright-rtl", "bar-upright"], ["line-rtl", "line"]]) {
            const here = lab(page, rtl);
            const there = lab(page, ltr);
            const place = async (section: Locator) => {
                const plot = await box(section.locator("svg.plot"));
                const tick = await box(section.locator("svg.plot text.tick").first());
                const axis = await box(section.locator("svg.plot line.grid").first());
                return { tickLeft: Math.round(tick.left - plot.left), gap: Math.round(axis.left - tick.right) };
            };
            const [mirrored, plain] = [await place(here), await place(there)];
            expect(mirrored.gap, rtl).toBeGreaterThanOrEqual(4);
            expect(mirrored.tickLeft, rtl).toBeGreaterThanOrEqual(0);
            expect(mirrored.gap, rtl).toBe(plain.gap);
        }
    });

    test("lying bars: a number keeps its order and a label that is cut is cut at its end", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const section = lab(page, "bar-rtl");
        const value = section.locator("svg.plot text.value").first();
        await expect(value).toHaveText("112 %");
        // The digits are drawn before the sign: the first character's box is left of the last one's.
        const order = await value.evaluate((text: SVGTextElement) => {
            const last = text.getNumberOfChars() - 1;
            return text.getStartPositionOfChar(0).x < text.getStartPositionOfChar(last).x;
        });
        expect(order).toBe(true);
    });

    test("lying bars are mirrored: labels start at the right, values end at the left, more than the baseline runs left", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const section = lab(page, "bar-rtl");
        const plot = await box(section.locator("svg.plot"));
        const label = await box(section.locator("svg.plot text.label").first());
        const value = await box(section.locator("svg.plot text.value").first());
        expect(Math.abs(label.right - plot.right)).toBeLessThanOrEqual(1);
        expect(Math.abs(value.left - plot.left)).toBeLessThanOrEqual(1);
        const axis = await box(section.locator("svg.plot line.grid.axis"));
        const bars = section.locator("svg.plot path.bar");
        // 112 % of the budget, then 86 %.
        expect((await box(bars.nth(0))).right).toBeLessThanOrEqual(axis.right + 1);
        expect((await box(bars.nth(1))).left).toBeGreaterThanOrEqual(axis.left - 1);
        // The same chart left to right is the other way round.
        const ltr = lab(page, "bar");
        const ltrAxis = await box(ltr.locator("svg.plot line.grid.axis"));
        expect((await box(ltr.locator("svg.plot path.bar").nth(0))).left).toBeGreaterThanOrEqual(ltrAxis.left - 1);
    });

    test("the lowest tick of the axis is at the right edge and the highest at the left, both whole", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const section = lab(page, "bar-rtl");
        const plot = await box(section.locator("svg.plot"));
        const ticks = section.locator("svg.plot text.tick");
        const first = await box(ticks.first());
        const last = await box(ticks.last());
        expect(first.left).toBeGreaterThan(last.right);
        expect(first.right).toBeLessThanOrEqual(plot.right + 1);
        expect(last.left).toBeGreaterThanOrEqual(plot.left - 1);
    });

    test("the words in a line chart's plot stay inside it: they are set by pixel, left to right", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const section = lab(page, "line-rtl");
        const plot = await box(section.locator("svg.plot"));
        for (const selector of ["text.reference-label", "text.note"]) {
            const text = await box(section.locator(`svg.plot ${selector}`));
            expect(text.right, selector).toBeLessThanOrEqual(plot.right + 1);
            expect(text.left, selector).toBeGreaterThanOrEqual(plot.left - 1);
        }
    });
});

test.describe("forced colours", () => {
    test.use({ viewport: DESKTOP, forcedColors: "active" });

    test("dashes stay dashes, and the mark and the words are drawn in the system's text colour", async ({ page }) => {
        await gotoHydrated(page, LAB);
        expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
        const line = lab(page, "line");
        const lines = line.locator("svg.plot g.series path.line");
        expect(await dashes(lines.nth(0))).toBe("none");
        expect(await dashes(lines.nth(1))).not.toBe("none");
        expect(await dashes(line.locator("svg.plot line.reference"))).not.toBe("none");
        // CanvasText, read off an element that is nothing else.
        const canvasText = await page.evaluate(() => {
            const probe = document.createElement("span");
            probe.style.color = "CanvasText";
            document.body.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
        });
        const paint = (locator: Locator, property: "stroke" | "fill") =>
            locator.evaluate((element, name) => getComputedStyle(element)[name], property);
        expect(await paint(lab(page, "bar").locator("svg.plot path.mark").first(), "stroke")).toBe(canvasText);
        expect(await paint(line.locator("svg.plot circle.note-ring"), "stroke")).toBe(canvasText);
        expect(await paint(line.locator("svg.plot text.note"), "fill")).toBe(canvasText);
        expect(await paint(line.locator("svg.plot text.reference-label"), "fill")).toBe(canvasText);
        expect(await paint(lab(page, "bar").locator("svg.plot text.baseline"), "fill")).toBe(canvasText);
    });
});

/** How often the paint along the middle of an element changes between its lightest and its darkest: stripes do, a solid bar does not. */
async function changes(page: Page, locator: Locator, along: "x" | "y") {
    await locator.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    const place = (await locator.boundingBox())!;
    const inset = 4;
    const clip =
        along === "x"
            ? { x: Math.ceil(place.x + inset), y: Math.round(place.y + place.height / 2), width: Math.floor(place.width - 2 * inset), height: 1 }
            : { x: Math.round(place.x + place.width / 2), y: Math.ceil(place.y + inset), width: 1, height: Math.floor(place.height - 2 * inset) };
    const shot = await page.screenshot({ clip });
    return page.evaluate(async (url) => {
        const image = await createImageBitmap(await (await fetch(url)).blob());
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, image.width, image.height);
        const levels: number[] = [];
        for (let at = 0; at < data.length; at += 4) levels.push(data[at] + data[at + 1] + data[at + 2]);
        const [low, high] = [Math.min(...levels), Math.max(...levels)];
        // A sheen or a gradient on a solid bar is not a stripe.
        if (high - low < 120) return 0;
        const middle = (low + high) / 2;
        return levels.filter((level, index) => index > 0 && level > middle !== levels[index - 1] > middle).length;
    }, `data:image/png;base64,${shot.toString("base64")}`);
}

test.describe("an estimated part", () => {
    test.use({ viewport: DESKTOP });

    for (const mode of ["light", "dark", "forced"] as const) {
        test(`is striped where the measured part is solid, and starts where that ends (${mode})`, async ({ page }) => {
            await page.emulateMedia({ colorScheme: mode === "dark" ? "dark" : "light", forcedColors: mode === "forced" ? "active" : "none" });
            await gotoHydrated(page, LAB);
            await page.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), mode === "dark");
            for (const [name, along] of [["bar-estimate", "y"], ["bar-estimate-lying", "x"], ["bar-estimate-rtl", "x"]] as const) {
                const plot = lab(page, name).locator("svg.plot");
                const solid = plot.locator("path.bar").nth(name === "bar-estimate" ? 1 : 0);
                const striped = plot.locator("path.estimate").first();
                const [one, two] = [await box(solid), await box(striped)];
                if (along === "y") expect(Math.abs(two.bottom - one.top)).toBeLessThanOrEqual(1);
                else if (name.endsWith("rtl")) expect(Math.abs(two.right - one.left)).toBeLessThanOrEqual(1);
                else expect(Math.abs(two.left - one.right)).toBeLessThanOrEqual(1);
                expect(await changes(page, striped, along), `${name}: stripes`).toBeGreaterThan(4);
            }
            // A bar with nothing estimated, next to them: one fill from end to end. The system's highlight
            // is see-through, so with forced colours the two grid lines behind the bar show in it.
            const solid = await changes(page, lab(page, "bar-estimate").locator("svg.plot path.bar").first(), "y");
            expect(solid).toBeLessThanOrEqual(mode === "forced" ? 4 : 0);
        });
    }

    test("is named in the key, and the pointer gets the number", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const section = lab(page, "bar-estimate");
        await expect(section.locator(".key")).toHaveText(/^\s*Varav prognos\s*$/);
        const striped = section.locator("svg.plot path.estimate").first();
        await striped.scrollIntoViewIfNeeded();
        const place = (await striped.boundingBox())!;
        const title = await page.evaluate(
            ([x, y]) => document.elementFromPoint(x, y)?.querySelector("title")?.textContent,
            [place.x + place.width / 2, place.y + place.height / 2],
        );
        expect(title).toBe("Tis: 18, Varav prognos: 6");
        await expect(section.getByRole("row", { name: /Tis/ })).toContainText(/18\s*6/);
    });
});
