import { describe, expect, it, vi } from "vitest";

import {
    chartColor,
    chartFormatter,
    chartMarker,
    chartScale,
    labelEvery,
    labelShown,
    linePath,
    niceStep,
    barPath,
    barPathAcross,
    keepInside,
    chartColors,
    CHART_SERIES_COLORS,
    pieSlices,
    slicePath,
} from "../src/components/util/chart";

describe("chart colours", () => {
    it("gives a series the property of its place, falling back to a theme token, and starts again after six", () => {
        expect(chartColor(undefined, 0)).toBe("var(--zabi-chart-1, var(--color-action-primary))");
        expect(chartColor(undefined, 4)).toBe("var(--zabi-chart-5, var(--color-base-500))");
        expect(chartColor(undefined, 6)).toBe(chartColor(undefined, 0));
    });

    it("maps a named colour to its token and passes any other CSS colour through", () => {
        expect(chartColor("success", 0)).toBe("var(--color-success)");
        expect(chartColor("primary", 3)).toBe("var(--color-action-primary)");
        expect(chartColor("#c2410c", 0)).toBe("#c2410c");
        expect(chartColor("neutral", 2)).toBe("var(--color-neutral)");
        expect(chartColor("var(--color-brand-800)", 2)).toBe("var(--color-brand-800)");
    });

    it("has no status colour among the six, so a series is not green or red by its place", () => {
        for (const color of CHART_SERIES_COLORS) {
            expect(color).not.toMatch(/var\(--color-(success|warning|error|info)\)/);
        }
        expect(new Set(CHART_SERIES_COLORS).size).toBe(6);
    });

    it("keeps a place's colour when nothing named sits next to it, and moves on when something does", () => {
        const place = (index: number) => chartColor(undefined, index);
        expect(chartColors([undefined, undefined, undefined])).toEqual([place(0), place(1), place(2)]);
        // Naming one series does not repaint the others.
        expect(chartColors(["#123456", undefined, undefined])).toEqual(["#123456", place(1), place(2)]);
        // `success` sits next to the deep accent in fourth place: that series takes the next colour.
        expect(chartColors(["success", "error", undefined, undefined])).toEqual(["var(--color-success)", "var(--color-error)", place(2), place(4)]);
        // `neutral` sits next to the grey in fifth place.
        expect(chartColors(["neutral", undefined, undefined, undefined, undefined])).toEqual(["var(--color-neutral)", place(1), place(2), place(3), place(5)]);
        // `primary` is the first series colour itself.
        expect(chartColors([undefined, "primary"])).toEqual([place(1), "var(--color-action-primary)"]);
        // The colour moved to is not one another series already has.
        expect(chartColors([undefined, undefined, "primary"])).toEqual([place(2), place(1), "var(--color-action-primary)"]);
        // A name that is only a word, not a theme colour, moves nothing.
        expect(chartColors(["toString", undefined])).toEqual(["toString", place(1)]);
        expect(chartColors([])).toEqual([]);
    });

    it("gives the first four series four different markers", () => {
        expect(new Set([0, 1, 2, 3].map(chartMarker)).size).toBe(4);
        expect(chartMarker(4)).toBe(chartMarker(0));
    });
});

describe("chartFormatter", () => {
    it("reads percent as already a percentage", () => {
        const text = chartFormatter("percent", "en")(72);
        expect(text).toMatch(/^72\s?%$/);
    });

    it("writes a plain number for the locale, and takes a function as it is", () => {
        expect(chartFormatter("number", "en")(1234.5)).toBe("1,234.5");
        expect(chartFormatter(undefined, "en")(3)).toBe("3");
        expect(chartFormatter((value) => `${value} p`)(4)).toBe("4 p");
    });

    it("does not throw on a locale that is not one", () => {
        expect(() => chartFormatter("number", "not a locale")(1)).not.toThrow();
    });
});

describe("chartScale with numbers a step of one cannot move", () => {
    // At 2^53 and above, `x + 1 === x`: the axis got no range, the step was 1 and the tick loop never ended.
    it.each([
        ["two equal values", [1e17, 1e17]],
        ["one value", [1e17]],
        ["the largest safe integer and beyond", [2 ** 53, 2 ** 53]],
        ["a huge negative", [-1e20, -1e20]],
        ["the largest number there is", [Number.MAX_VALUE]],
    ])("%s: returns, with a range and a handful of ticks", (_name, values) => {
        const scale = chartScale(values);
        expect(scale.max).toBeGreaterThan(scale.min);
        expect(scale.ticks.length).toBeGreaterThan(1);
        expect(scale.ticks.length).toBeLessThanOrEqual(12);
        for (const value of values) {
            if (!Number.isFinite(value * 2)) continue;
            expect(scale.min).toBeLessThanOrEqual(value);
            expect(scale.max).toBeGreaterThanOrEqual(value);
        }
        expect(new Set(scale.ticks).size).toBe(scale.ticks.length);
    });

    it("a fixed min and max that are the same huge number return too", () => {
        const scale = chartScale([1e17], { min: 1e17, max: 1e17 });
        expect(scale.ticks.length).toBeLessThanOrEqual(12);
    });

    it("never more than a fixed number of ticks, whatever it is given", () => {
        expect(chartScale([0, 1], { min: 0, max: 1e300 }).ticks.length).toBeLessThanOrEqual(12);
        expect(chartScale([1e-300, 2e-300]).ticks.length).toBeLessThanOrEqual(12);
    });

    it("small equal values are as before: a range of one above", () => {
        expect(chartScale([5, 5])).toEqual({ min: 5, max: 6, ticks: [5, 5.2, 5.4, 5.6, 5.8, 6] });
    });
});

describe("chartScale", () => {
    it("steps by 1, 2 or 5 times a power of ten", () => {
        expect(niceStep(100)).toBe(20);
        expect(niceStep(10)).toBe(2);
        expect(niceStep(7)).toBe(2);
        expect(niceStep(0.4)).toBe(0.1);
        expect(niceStep(0)).toBe(1);
    });

    it("rounds an open end outward to a tick", () => {
        const scale = chartScale([62, 68, 71, 66, 78]);
        expect(scale.min).toBe(60);
        expect(scale.max).toBe(80);
        expect(scale.ticks).toEqual([60, 65, 70, 75, 80]);
    });

    it("keeps a given min and max exactly", () => {
        const scale = chartScale([62, 78], { min: 0, max: 100 });
        expect(scale).toEqual({ min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100] });
        const odd = chartScale([3, 9], { min: 1, max: 9.5 });
        expect([odd.min, odd.max]).toEqual([1, 9.5]);
        expect(odd.ticks.every((tick) => tick >= 1 && tick <= 9.5)).toBe(true);
    });

    it("keeps zero on the axis when asked, below and above", () => {
        expect(chartScale([4, 9], { zero: true }).min).toBe(0);
        const mixed = chartScale([3, -4, 5], { zero: true });
        expect(mixed.min).toBeLessThanOrEqual(-4);
        expect(mixed.ticks).toContain(0);
    });

    it("has a real span for no data, one value and equal values, and ignores what is not a number", () => {
        for (const values of [[], [5], [5, 5, 5], [null, undefined, Number.NaN]]) {
            const scale = chartScale(values as number[]);
            expect(scale.max).toBeGreaterThan(scale.min);
            expect(scale.ticks.length).toBeGreaterThan(1);
        }
        expect(chartScale([1, null, 9, Number.NaN]).max).toBe(10);
    });

    it("has ticks without floating-point tails", () => {
        expect(chartScale([0.1, 0.3]).ticks).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    });
});

describe("labelEvery", () => {
    it("shows every label that fits and thins them out when they do not", () => {
        expect(labelEvery(["a", "b", "c"], 300)).toBe(1);
        expect(labelEvery(Array.from({ length: 30 }, (_, index) => `${index + 1} okt`), 300)).toBeGreaterThan(1);
        expect(labelEvery([], 300)).toBe(1);
    });
});

describe("labelShown", () => {
    const shown = (count: number, every: number) =>
        Array.from({ length: count }, (_, index) => index).filter((index) => labelShown(index, count, every));

    it("always keeps the first and the last, and thins the ones between back from the last", () => {
        expect(shown(12, 3)).toEqual([0, 5, 8, 11]);
        expect(shown(6, 2)).toEqual([0, 3, 5]);
        expect(shown(13, 3)).toEqual([0, 3, 6, 9, 12]);
        expect(shown(5, 1)).toEqual([0, 1, 2, 3, 4]);
    });

    it("keeps every drawn label at least `every` apart", () => {
        for (let count = 2; count <= 40; count++) {
            for (let every = 1; every <= 8; every++) {
                const kept = shown(count, every);
                expect(kept.at(-1)).toBe(count - 1);
                for (let at = 1; at < kept.length; at++) expect(kept[at] - kept[at - 1]).toBeGreaterThanOrEqual(every);
            }
        }
    });

    it("keeps only the last when two would not fit", () => {
        expect(shown(3, 4)).toEqual([2]);
        expect(shown(1, 3)).toEqual([0]);
        expect(labelShown(5, 5, 1)).toBe(false);
    });
});

describe("linePath", () => {
    it("draws through the points and lifts the pen at a gap", () => {
        expect(linePath([{ x: 0, y: 10 }, { x: 5, y: 20 }, null, { x: 15, y: 5 }, { x: 20, y: 0 }])).toBe(
            "M0 10L5 20M15 5L20 0",
        );
        expect(linePath([])).toBe("");
    });
});

describe("barPath", () => {
    it("rounds the far end and stands square on the line it grows from, upward and downward", () => {
        expect(barPath(10, 20, 100, 40, 4)).toBe("M10 100v-56a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4v56Z");
        expect(barPath(10, 20, 100, 130, 4)).toBe("M10 100v26a4 4 0 0 0 4 4h12a4 4 0 0 0 4 -4v-26Z");
    });

    it("has a smaller corner for a bar too short or too thin for it, and nothing for no height", () => {
        expect(barPath(0, 20, 100, 98, 4)).toContain("a2 2 ");
        expect(barPath(0, 4, 100, 50, 4)).toContain("a2 2 ");
        expect(barPath(0, 20, 100, 100, 4)).toBe("");
    });
});

describe("pie slices", () => {
    it("shares a whole turn in the order given, starting at twelve o'clock", () => {
        const slices = pieSlices([
            { label: "a", value: 1 },
            { label: "b", value: 1 },
            { label: "c", value: 2 },
        ]);
        expect(slices.map((slice) => slice.share)).toEqual([0.25, 0.25, 0.5]);
        expect(slices[0].start).toBe(0);
        expect(slices[2].end).toBeCloseTo(Math.PI * 2);
        expect(slices[1].start).toBe(slices[0].end);
    });

    it("gives no room to zero, a negative or what is not a number, and survives an empty total", () => {
        const slices = pieSlices([
            { label: "a", value: 4 },
            { label: "b", value: -3 },
            { label: "c", value: Number.NaN },
        ]);
        expect(slices.map((slice) => slice.share)).toEqual([1, 0, 0]);
        expect(pieSlices([{ label: "a", value: 0 }])[0].share).toBe(0);
        expect(pieSlices([])).toEqual([]);
    });

    it("draws a quarter from the centre, a ring slice without it, and a whole turn as two halves", () => {
        expect(slicePath(50, 50, 50, 0, 0, Math.PI / 2)).toBe("M50 0A50 50 0 0 1 100 50L50 50Z");
        expect(slicePath(50, 50, 50, 30, 0, Math.PI / 2)).toBe("M50 0A50 50 0 0 1 100 50L80 50A30 30 0 0 0 50 20Z");
        const whole = slicePath(50, 50, 50, 0, 0, Math.PI * 2);
        expect(whole.match(/A/g)).toHaveLength(2);
        expect(whole).not.toContain("NaN");
        expect(slicePath(50, 50, 50, 30, 0, Math.PI * 2).match(/A/g)).toHaveLength(4);
        expect(slicePath(50, 50, 50, 0, 1, 1)).toBe("");
    });
});

describe("a bar that lies", () => {
    it("runs from where it starts to its value, round at the far end and square at the near one", () => {
        expect(barPathAcross(10, 12, 100, 300, 6)).toBe("M100 10h194a6 6 0 0 1 6 6v0a6 6 0 0 1 -6 6h-194Z");
    });

    it("runs the other way for a value before where it starts, round at that end", () => {
        expect(barPathAcross(10, 12, 100, 40, 6)).toBe("M100 10h-54a6 6 0 0 0 -6 6v0a6 6 0 0 0 6 6h54Z");
    });

    it("is nothing when it has no length, and never rounder than it is long", () => {
        expect(barPathAcross(10, 12, 100, 100, 6)).toBe("");
        expect(barPathAcross(0, 12, 0, 2, 6)).toBe("M0 0h0a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h0Z");
    });
});

describe("a text kept inside the plot", () => {
    it("is centred on its point while it fits", () => {
        expect(keepInside(300, 100, 50, 600)).toBe(300);
    });

    it("is moved inwards by as much as it would cross either edge", () => {
        expect(keepInside(60, 100, 50, 600)).toBe(100);
        expect(keepInside(590, 100, 50, 600)).toBe(550);
    });

    it("is in the middle when it is wider than the room", () => {
        expect(keepInside(60, 800, 50, 600)).toBe(325);
        expect(keepInside(60, 550, 50, 600)).toBe(325);
    });
});

describe("readDirection", () => {
    it("reads again when a class or a style changes on the element or above it, and when dir changes anywhere", async () => {
        const { readDirection } = await import("../src/components/util/chart");
        const wrapper = document.createElement("div");
        const node = document.createElement("div");
        wrapper.append(node);
        document.body.append(wrapper);
        // jsdom applies no style sheet: the direction a class would give is answered here.
        const computed = vi
            .spyOn(window, "getComputedStyle")
            .mockImplementation(() => ({ direction: wrapper.classList.contains("arabic") || node.style.direction === "rtl" ? "rtl" : "ltr" }) as CSSStyleDeclaration);
        const seen: boolean[] = [];
        const action = readDirection(node, (rtl) => seen.push(rtl));
        expect(seen).toEqual([false]);

        wrapper.classList.add("arabic");
        await Promise.resolve();
        expect(seen[seen.length - 1]).toBe(true);

        wrapper.classList.remove("arabic");
        await Promise.resolve();
        expect(seen[seen.length - 1]).toBe(false);

        node.style.direction = "rtl";
        await Promise.resolve();
        expect(seen[seen.length - 1]).toBe(true);
        node.style.direction = "";
        await Promise.resolve();

        document.documentElement.setAttribute("dir", "rtl");
        await Promise.resolve();
        expect(seen[seen.length - 1]).toBe(true);
        document.documentElement.removeAttribute("dir");
        await Promise.resolve();
        expect(seen[seen.length - 1]).toBe(false);

        // A class changing somewhere else in the page is not looked at.
        const count = seen.length;
        const elsewhere = document.createElement("p");
        document.body.append(elsewhere);
        elsewhere.className = "anything";
        await Promise.resolve();
        expect(seen.length).toBe(count);

        action.destroy();
        wrapper.classList.add("arabic");
        await Promise.resolve();
        expect(seen.length).toBe(count);
        computed.mockRestore();
        wrapper.remove();
        elsewhere.remove();
    });
});

describe("a label on at most two lines", () => {
    it("is one line while it fits", async () => {
        const { wrapLabel } = await import("../src/components/util/chart");
        expect(wrapLabel("Rent", 10, 12)).toEqual(["Rent"]);
        expect(wrapLabel("Exactly ten", 11, 12)).toEqual(["Exactly ten"]);
        expect(wrapLabel("", 10, 12)).toEqual([""]);
    });

    it("breaks between words, keeping the space so the two lines read as the label", async () => {
        const { wrapLabel } = await import("../src/components/util/chart");
        expect(wrapLabel("Groceries and food", 12, 20)).toEqual(["Groceries ", "and food"]);
        expect(wrapLabel("Groceries and food", 13, 20).join("")).toBe("Groceries and food");
    });

    it("breaks a word that is longer than a line where the line ends", async () => {
        const { wrapLabel } = await import("../src/components/util/chart");
        expect(wrapLabel("Donaudampfschifffahrt", 10, 20)).toEqual(["Donaudampf", "schifffahrt"]);
    });

    it("cuts the second line with an ellipsis only when two lines do not hold it", async () => {
        const { wrapLabel } = await import("../src/components/util/chart");
        const [first, second] = wrapLabel("one two three four five six seven", 8, 10);
        expect(first).toBe("one two ");
        expect(second).toBe("three fou…");
        expect(second.length).toBeLessThanOrEqual(10);
    });

    it("on one line only, it is cut as it always was", async () => {
        const { wrapLabel } = await import("../src/components/util/chart");
        expect(wrapLabel("one two three four", 8, 10, 1)).toEqual(["one two…"]);
    });

    it("never an empty first line or a room below one character", async () => {
        const { wrapLabel } = await import("../src/components/util/chart");
        expect(wrapLabel("abc def", 0, 0)).toEqual(["a", "…"]);
        expect(wrapLabel(" leading space", 3, 20)[0]).not.toBe("");
    });
});
