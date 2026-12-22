import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import LineChart from "../src/components/molecules/LineChart.svelte";

/**
 * G4: a reference line, a dashed series and a text on one point, each in the
 * drawing by more than its colour and each said outside the drawing, which
 * assistive technology does not get.
 *
 * jsdom lays nothing out, so the plot is the 600 px it is drawn at on the
 * server and a text is as wide as the estimate (7 px a character).
 */

afterEach(cleanup);

const cells = (row: Element) => Array.from(row.children).map((cell) => cell.textContent?.replace(/\s+/g, " ").trim());
const said = (container: HTMLElement) =>
    Array.from(container.querySelectorAll("figure > ul li")).map((item) => item.textContent?.replace(/\s+/g, " ").trim());
const number = (element: Element, name: string) => Number(element.getAttribute(name));
const ticks = (container: HTMLElement) =>
    Array.from(container.querySelectorAll("svg.plot text.tick")).map((text) => text.textContent?.trim());

const xLabels = ["Mar", "Apr", "May", "Jun", "Jul"];
const expected = { name: "Expected", points: [82000, 61000, 14200, 38000, 70000] };
const worst = { name: "Worst case", points: [82000, 52000, 30000, 21000, 44000], dashed: true };
const props = { label: "Cash", xTitle: "Month", xLabels, series: [expected, worst], locale: "en" };

describe("LineChart: a dashed series", () => {
    it("draws that line dashed and the others as they were, in the plot and in the key", () => {
        const { container } = render(LineChart, { props });
        const lines = Array.from(container.querySelectorAll("svg.plot g.series path.line"));
        expect(lines.map((line) => line.classList.contains("dashed"))).toEqual([false, true]);
        const key = Array.from(container.querySelectorAll(".key .entry path.line"));
        expect(key.map((line) => line.classList.contains("dashed"))).toEqual([false, true]);
        // The same line through the same points: only how it is stroked differs.
        expect(lines[1].getAttribute("d")!.match(/[ML]/g)).toHaveLength(5);
    });

    it("is dashed by a rule of the component that no colour setting takes away", async () => {
        const { readFileSync } = await import("node:fs");
        const source = readFileSync("src/components/molecules/LineChart.svelte", "utf8");
        expect(source).toMatch(/\.line\.dashed\s*\{[^}]*stroke-dasharray:/);
        const forced = source.slice(source.indexOf("@media (forced-colors: active)"));
        // Forced colours repaint the strokes and leave the dashes: nothing there sets a dash array.
        expect(forced).not.toContain("stroke-dasharray");
        // And nothing in the component moves: there is no motion to reduce.
        expect(source).not.toMatch(/\b(animation|transition)\s*:/);
    });

    it("keeps its marker shape, so a dashed line is still told from another dashed line", () => {
        const { container } = render(LineChart, { props: { ...props, series: [{ ...expected, dashed: true }, worst] } });
        const shape = (group: Element) => group.querySelector("path.marker")!.getAttribute("d")!.replace(/[-\d. ]/g, "");
        const [first, second] = Array.from(container.querySelectorAll("svg.plot g.marks"));
        expect(shape(first)).not.toBe(shape(second));
    });
});

describe("LineChart: reference lines", () => {
    const floor = [{ value: 50000, label: "Floor" }];

    it("draws a level line across the plot at its value, with its name and value at the end of it", () => {
        const { container } = render(LineChart, { props: { ...props, references: floor } });
        const line = container.querySelector("svg.plot line.reference")!;
        const grid = Array.from(container.querySelectorAll("svg.plot line.grid"));
        // Level, the width of the plot, half way between the ticks for 40,000 and 60,000.
        expect(line.getAttribute("y1")).toBe(line.getAttribute("y2"));
        expect(line.getAttribute("x1")).toBe(grid[0].getAttribute("x1"));
        expect(line.getAttribute("x2")).toBe(grid[0].getAttribute("x2"));
        const at = (text: string) => number(grid[ticks(container).indexOf(text)], "y1");
        expect(number(line, "y1")).toBeCloseTo((at("40,000") + at("60,000")) / 2);
        const label = container.querySelector("svg.plot text.reference-label")!;
        expect(label.textContent?.replace(/\s+/g, " ").trim()).toBe("Floor 50,000");
        expect(label.getAttribute("text-anchor")).toBe("end");
        expect(label.getAttribute("x")).toBe(line.getAttribute("x2"));
        // Over the line, clear of it.
        expect(number(label, "y")).toBeLessThan(number(line, "y1"));
        // A level is not a line of the data: it is not in the key and has no marker.
        expect(container.querySelector(".key")!.textContent).not.toContain("Floor");
    });

    it("says each one as a sentence outside the drawing, off screen with the table and shown with it", () => {
        const two = [...floor, { value: 90000, label: "Target" }];
        const { container } = render(LineChart, { props: { ...props, references: two } });
        expect(said(container)).toEqual(["Floor: 50,000", "Target: 90,000"]);
        const list = container.querySelector("figure > ul")!;
        expect(list.closest("[aria-hidden]")).toBeNull();
        expect(list.className).toBe("sr-only");
        // Before the table, so it is read with the numbers it belongs to.
        expect(list.nextElementSibling!.querySelector("table")).not.toBeNull();
        cleanup();
        const shown = render(LineChart, { props: { ...props, references: two, showTable: true } });
        expect(shown.container.querySelector("figure > ul")!.className).not.toContain("sr-only");
    });

    it("writes the value in the chart's own format", () => {
        const { container } = render(LineChart, {
            props: { label: "Share", series: [{ name: "a", points: [40, 60] }], yFormat: "percent", references: [{ value: 50, label: "Half" }], locale: "en" },
        });
        expect(said(container)[0]).toMatch(/^Half: 50\s?%$/);
        expect(container.querySelector("text.reference-label")!.textContent).toMatch(/Half\s+50\s?%/);
    });

    it("grows the axis to hold a reference outside the data, above it or below it", () => {
        const above = render(LineChart, { props: { ...props, references: [{ value: 150000, label: "Cap" }] } });
        // Without it the axis ends at 100,000; with it, at the tick above the reference (steps of 20,000).
        expect(ticks(above.container)).toContain("160,000");
        expect(ticks(above.container)).not.toContain("180,000");
        const high = above.container.querySelector("line.reference")!;
        const levels = Array.from(above.container.querySelectorAll("svg.plot line.grid")).map((line) => number(line, "y1"));
        expect(number(high, "y1")).toBeGreaterThan(Math.min(...levels));
        expect(number(high, "y1")).toBeLessThan(Math.max(...levels));
        cleanup();
        const below = render(LineChart, { props: { ...props, references: [{ value: -20000, label: "Overdraft" }] } });
        expect(ticks(below.container)).toContain("-20,000");
        const line = below.container.querySelector("line.reference")!;
        const axis = below.container.querySelector("line.grid.axis")!;
        expect(number(line, "y1")).toBeCloseTo(number(axis, "y1"));
    });

    it("does not draw a reference that a given yMin or yMax leaves off the axis, and still says it", () => {
        const { container } = render(LineChart, { props: { ...props, yMin: 0, yMax: 100000, references: [{ value: 150000, label: "Cap" }, ...floor] } });
        expect(container.querySelectorAll("line.reference")).toHaveLength(1);
        expect(container.querySelector("text.reference-label")!.textContent).toContain("Floor");
        expect(ticks(container)).not.toContain("150,000");
        expect(said(container)).toEqual(["Cap: 150,000", "Floor: 50,000"]);
    });

    it("writes the name under the line when the line is at the top of the plot, where it would be cut", () => {
        const { container } = render(LineChart, { props: { ...props, yMin: 0, yMax: 100000, references: [{ value: 100000, label: "Cap" }] } });
        const line = container.querySelector("line.reference")!;
        const label = container.querySelector("text.reference-label")!;
        expect(number(label, "y")).toBeGreaterThan(number(line, "y1"));
        // Its top is inside the drawing: the baseline less the height of the text is not above 0.
        expect(number(label, "y") - 12).toBeGreaterThanOrEqual(0);
    });

    it("leaves out a reference that has no number, in the drawing and in the sentence", () => {
        const { container } = render(LineChart, {
            props: { ...props, references: [{ value: Number.NaN, label: "Nothing" }, { value: null as unknown as number, label: "None" }] },
        });
        expect(container.querySelector("line.reference")).toBeNull();
        expect(container.querySelector("figure > ul")).toBeNull();
        expect(container.innerHTML).not.toContain("NaN");
    });

    it("is drawn on a chart of one point and of no points", () => {
        const one = render(LineChart, { props: { label: "One", xLabels: ["a"], series: [{ name: "s", points: [4] }], references: [{ value: 6, label: "Target" }], locale: "en" } });
        expect(one.container.querySelectorAll("line.reference")).toHaveLength(1);
        expect(one.container.innerHTML).not.toContain("NaN");
        cleanup();
        const none = render(LineChart, { props: { label: "None", series: [], references: [{ value: 6, label: "Target" }], locale: "en" } });
        expect(none.container.querySelectorAll("line.reference")).toHaveLength(1);
        expect(said(none.container)).toEqual(["Target: 6"]);
        expect(none.container.innerHTML).not.toContain("NaN");
    });
});

describe("LineChart: a text on a point", () => {
    const lowest = [{ series: "Expected", index: 2, label: "Lowest: 14,200, 25 May" }];
    const table = (container: HTMLElement) => Array.from(container.querySelectorAll("table tbody tr")).map(cells);
    const marker = (container: HTMLElement, series: number, point: number) => {
        // A circle marker starts one radius left of its centre: "M{cx - r} {cy}a…".
        const [, x, y] = container.querySelectorAll("svg.plot g.marks")[series].querySelectorAll("path.marker")[point].getAttribute("d")!.match(/^M([\d.-]+) ([\d.-]+)/)!.map(Number);
        return { x: x + 4, y };
    };

    it("rings the point and writes the text over it, in a shape and in words, not in a colour of its own", () => {
        const { container } = render(LineChart, { props: { ...props, annotations: lowest } });
        const rings = container.querySelectorAll<SVGCircleElement>("svg.plot circle.note-ring");
        expect(rings).toHaveLength(1);
        const point = marker(container, 0, 2);
        expect(number(rings[0], "cx")).toBeCloseTo(point.x);
        expect(number(rings[0], "cy")).toBeCloseTo(point.y);
        // Wider than the marker it goes round, and in the colour of its series.
        expect(number(rings[0], "r")).toBeGreaterThan(4);
        expect(rings[0].style.getPropertyValue("--_c")).toBe("var(--zabi-chart-1, var(--color-action-primary))");
        const text = container.querySelector("svg.plot text.note")!;
        expect(text.textContent).toBe("Lowest: 14,200, 25 May");
        expect(number(text, "x")).toBeCloseTo(point.x);
        expect(number(text, "y")).toBeLessThan(point.y - 8);
    });

    it("puts the text in the table on the row of its point, in a column with a heading", () => {
        const { container } = render(LineChart, { props: { ...props, annotations: lowest } });
        expect(cells(container.querySelector("table thead tr")!)).toEqual(["Month", "Expected", "Worst case", "Note"]);
        expect(container.querySelectorAll("table thead th[scope='col']")).toHaveLength(4);
        expect(table(container)).toEqual([
            ["Mar", "82,000", "82,000", ""],
            ["Apr", "61,000", "52,000", ""],
            // With more than one series the note says which one it is about.
            ["May", "14,200", "30,000", "Expected: Lowest: 14,200, 25 May"],
            ["Jun", "38,000", "21,000", ""],
            ["Jul", "70,000", "44,000", ""],
        ]);
    });

    it("names no series in the note of a chart that has one, and takes the first series when none is named", () => {
        const { container } = render(LineChart, { props: { ...props, series: [expected], annotations: [{ index: 2, label: "Lowest" }] } });
        expect(table(container)[2]).toEqual(["May", "14,200", "Lowest"]);
        expect(container.querySelectorAll("circle.note-ring")).toHaveLength(1);
    });

    it("has no note column, and no ring, without a text", () => {
        const { container } = render(LineChart, { props });
        expect(cells(container.querySelector("table thead tr")!)).toEqual(["Month", "Expected", "Worst case"]);
        expect(container.querySelector("circle.note-ring")).toBeNull();
        expect(container.querySelector("text.note")).toBeNull();
    });

    it("moves the text inwards at either side of the plot instead of letting it be cut", () => {
        const long = "The first day of the forecast";
        const { container } = render(LineChart, {
            props: { ...props, annotations: [{ series: "Worst case", index: 0, label: long }, { series: "Expected", index: 4, label: long }] },
        });
        const grid = container.querySelector("svg.plot line.grid")!;
        const [from, to] = [number(grid, "x1"), number(grid, "x2")];
        const half = (long.length * 7) / 2;
        const [first, last] = Array.from(container.querySelectorAll("svg.plot text.note"));
        // Centred as near its point as the edge allows: its whole width is inside the plot.
        expect(number(first, "x") - half).toBeCloseTo(from);
        expect(number(last, "x") + half).toBeCloseTo(to);
        expect(first.getAttribute("text-anchor")).toBe("middle");
        // The ring stays on the point.
        expect(number(container.querySelector("circle.note-ring")!, "cx")).toBeLessThan(number(first, "x"));
    });

    it("stays inside the plot at phone width, and is centred in it when it is wider than the plot", () => {
        const { container } = render(LineChart, {
            props: { ...props, annotations: [{ index: 0, label: "x".repeat(200) }] },
        });
        const grid = container.querySelector("svg.plot line.grid")!;
        const text = container.querySelector("svg.plot text.note")!;
        expect(number(text, "x")).toBeCloseTo((number(grid, "x1") + number(grid, "x2")) / 2);
    });

    it("writes the text under a point at the top of the plot", () => {
        const { container } = render(LineChart, { props: { ...props, yMax: 82000, annotations: [{ index: 0, label: "Start" }] } });
        const ring = container.querySelector("circle.note-ring")!;
        const text = container.querySelector("text.note")!;
        expect(number(text, "y")).toBeGreaterThan(number(ring, "cy") + number(ring, "r"));
    });

    it("keeps the marker of that point when markers are off", () => {
        const { container } = render(LineChart, { props: { ...props, markers: false, annotations: lowest } });
        expect(container.querySelectorAll("svg.plot g.marks path.marker")).toHaveLength(1);
        expect(container.querySelectorAll("svg.plot mask path.ring")).toHaveLength(1);
    });

    it("leaves out a text on a point that is not there: an unknown series, a gap, an index off either end", () => {
        const gap = { name: "Gap", points: [1, null, 3] };
        const { container } = render(LineChart, {
            props: {
                label: "x",
                series: [gap],
                annotations: [
                    { series: "No such", index: 0, label: "a" },
                    { index: 1, label: "b" },
                    { index: 3, label: "c" },
                    { index: -1, label: "d" },
                    { index: 0.5, label: "e" },
                ],
            },
        });
        expect(container.querySelector("circle.note-ring")).toBeNull();
        expect(container.querySelector("text.note")).toBeNull();
        expect(container.querySelectorAll("table thead tr > *")).toHaveLength(2);
        expect(container.innerHTML).not.toContain("NaN");
    });

    it("keeps the text in the table when `visible` leaves its point out of the drawing", () => {
        const { container } = render(LineChart, { props: { ...props, series: [expected], visible: 2, annotations: [{ index: 2, label: "Lowest" }] } });
        expect(container.querySelector("circle.note-ring")).toBeNull();
        expect(table(container)[2]).toEqual(["May", "14,200", "Lowest"]);
        cleanup();
        const drawn = render(LineChart, { props: { ...props, series: [expected], visible: 3, annotations: [{ index: 2, label: "Lowest" }] } });
        // The first of the three points drawn.
        const ring = drawn.container.querySelector("circle.note-ring")!;
        expect(number(ring, "cx")).toBeCloseTo(marker(drawn.container, 0, 0).x);
    });

    it("writes two texts on one row one under the other", () => {
        const { container } = render(LineChart, {
            props: { ...props, annotations: [{ series: "Expected", index: 0, label: "Start" }, { series: "Worst case", index: 0, label: "Same start" }] },
        });
        const cell = container.querySelector("table tbody tr")!.lastElementChild!;
        expect(Array.from(cell.children).map((line) => line.textContent)).toEqual(["Expected: Start", "Worst case: Same start"]);
        expect(container.querySelectorAll("circle.note-ring")).toHaveLength(2);
    });

    it("is drawn on a chart of one point", () => {
        const { container } = render(LineChart, {
            props: { label: "One", xLabels: ["a"], series: [{ name: "s", points: [4] }], annotations: [{ index: 0, label: "Only" }], locale: "en" },
        });
        expect(container.querySelectorAll("circle.note-ring")).toHaveLength(1);
        expect(container.innerHTML).not.toContain("NaN");
    });
});
