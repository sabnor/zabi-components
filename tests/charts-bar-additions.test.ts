import { cleanup, render } from "@testing-library/svelte";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";

import BarChart from "../src/components/molecules/BarChart.svelte";

/**
 * G5: bars that lie in rows, bars that start at a value the app sets and go
 * either way from it, and a second value per bar drawn as a mark. Each is
 * told by a shape or a word and each is said outside the drawing, which
 * assistive technology does not get.
 *
 * jsdom lays nothing out, so the drawing is the 600 px it has on the server.
 */

afterEach(() => {
    cleanup();
    document.documentElement.removeAttribute("dir");
});

const WIDTH = 600;
const cells = (row: Element) => Array.from(row.children).map((cell) => cell.textContent?.replace(/\s+/g, " ").trim());
const table = (container: HTMLElement) => Array.from(container.querySelectorAll("table tr")).map(cells);
const said = (container: HTMLElement) =>
    Array.from(container.querySelectorAll("figure > ul li")).map((item) => item.textContent?.replace(/\s+/g, " ").trim());
const number = (element: Element, name: string) => Number(element.getAttribute(name));
const texts = (container: HTMLElement, selector: string) =>
    Array.from(container.querySelectorAll(selector)).map((text) => text.textContent?.replace(/\s+/g, " ").trim());

/** A lying bar, read back from its path: it starts at `from`, runs `run` px (below zero: towards x = 0) and is `thick`. */
const lying = (bar: Element) => {
    const d = bar.getAttribute("d")!;
    if (d === "") return null;
    const [, from, top, straight, radius, , flat] = d.match(/^M([\d.-]+) ([\d.-]+)h([\d.-]+)a([\d.]+) [\d.]+ 0 0 [01] ([\d.-]+) [\d.]+v([\d.]+)/)!.map(Number);
    const run = straight + Math.sign(straight) * radius;
    return { from, top, run, to: from + run, thick: flat + 2 * radius };
};
/** An upright bar: it stands on `base` and ends at `end` (y grows downward). */
const upright = (bar: Element) => {
    const [, base, rise, radius] = bar.getAttribute("d")!.match(/^M[\d.-]+ ([\d.-]+)v([\d.-]+)a([\d.]+) /)!.map(Number);
    return { base, end: base + rise + Math.sign(rise) * radius };
};
const bars = (container: HTMLElement) => Array.from(container.querySelectorAll("svg.plot path.bar"));

const budget = [
    { label: "Groceries", value: 3400, compare: 3100 },
    { label: "Transport", value: 2600, compare: 2900 },
    { label: "Fun", value: 3000 },
    { label: "Rent", value: 2800, compare: 3000 },
];
const plain = budget.map(({ label, value }) => ({ label, value }));
const limit = { value: 3000, label: "Limit" };
const props = { label: "Spent this month", categoryTitle: "Post", valueTitle: "Spent", locale: "en" };

describe("BarChart: bars that lie", () => {
    const rounds = [
        { label: "R1", value: 7 },
        { label: "R2", value: 9, color: "success" },
        { label: "R3", value: 4 },
    ];

    it("lays one bar per value in rows from the top, each from the zero line, longer for more", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        const drawn = bars(container).map((bar) => lying(bar)!);
        expect(drawn).toHaveLength(3);
        // All start where zero is, at the start of the plot, and run towards its end.
        expect(drawn.map((bar) => bar.from)).toEqual([0, 0, 0]);
        expect(drawn[1].run).toBeGreaterThan(drawn[0].run);
        expect(drawn[0].run).toBeGreaterThan(drawn[2].run);
        expect(drawn[2].run).toBeGreaterThan(0);
        // Rows, one under the other, the same thickness.
        expect(drawn[1].top).toBeGreaterThan(drawn[0].top + drawn[0].thick);
        expect(drawn[2].top - drawn[1].top).toBeCloseTo(drawn[1].top - drawn[0].top);
        expect(new Set(drawn.map((bar) => bar.thick)).size).toBe(1);
        // The colours as when they stand.
        expect((bars(container)[1] as SVGPathElement).style.getPropertyValue("--_c")).toBe("var(--color-success)");
        expect((bars(container)[0] as SVGPathElement).style.getPropertyValue("--_c")).toBe("var(--zabi-chart-1, var(--color-action-primary))");
    });

    it("rounds a bar at its far end and leaves it square where it starts", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        const d = bars(container)[0].getAttribute("d")!;
        // Half the thickness of the rod: the round end of a Progress fill.
        expect(d.match(/a6 6 /g)).toHaveLength(2);
        expect(d.endsWith("Z")).toBe(true);
    });

    it("writes each label at the start of its row over the bar and each value at the end of it", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        const labels = Array.from(container.querySelectorAll("svg.plot text.label"));
        const values = Array.from(container.querySelectorAll("svg.plot text.value"));
        expect(labels.map((text) => text.textContent)).toEqual(["R1", "R2", "R3"]);
        expect(values.map((text) => text.textContent)).toEqual(["7", "9", "4"]);
        const drawn = bars(container).map((bar) => lying(bar)!);
        labels.forEach((label, index) => {
            expect(number(label, "x")).toBe(0);
            expect(label.getAttribute("text-anchor")).toBe("start");
            expect(number(values[index], "x")).toBe(WIDTH);
            expect(values[index].getAttribute("text-anchor")).toBe("end");
            // On one line, over its own bar and under the bar before it.
            expect(number(label, "y")).toBe(number(values[index], "y"));
            expect(number(label, "y")).toBeLessThan(drawn[index].top);
            if (index > 0) expect(number(label, "y") - 12).toBeGreaterThan(drawn[index - 1].top + drawn[index - 1].thick);
        });
        cleanup();
        const bare = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds, showValues: false } });
        expect(bare.container.querySelectorAll("text.value")).toHaveLength(0);
    });

    /**
     * A label that does not fit its line goes on to a second one before any
     * of it is cut: a `<title>` is all a cut label leaves a reader, and a
     * touch screen has no way to show one. Only what two lines cannot hold is
     * cut, and the table has it whole either way.
     */
    it("gives a long label the width of the chart, wraps one longer than that onto a second line, and cuts only what two lines cannot hold", () => {
        const long = "Groceries and everything else the household needs in a month";
        const twice = `${long}, ${long.toLowerCase()}`;
        const thrice = `${twice}, ${long.toLowerCase()}, ${long.toLowerCase()}`;
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", data: [{ label: long, value: 3 }, { label: twice, value: 5 }, { label: thrice, value: 4 }] },
        });
        const labels = Array.from(container.querySelectorAll("svg.plot text.label"));
        const lines = (label: Element) => Array.from(label.querySelectorAll("tspan")).map((line) => line.textContent ?? "");
        // One line: the label as it is.
        expect(labels[0].textContent).toBe(long);
        expect(lines(labels[0])).toHaveLength(1);
        // Two lines, nothing cut: every word is there, broken between words.
        expect(lines(labels[1])).toHaveLength(2);
        expect(labels[1].textContent).toBe(twice);
        expect(labels[1].textContent).not.toContain("…");
        expect(lines(labels[1])[0].endsWith(" ")).toBe(true);
        // The first line ends before the value at the end of the row (7 px a character); the second has the row.
        expect(lines(labels[1])[0].trimEnd().length * 7).toBeLessThanOrEqual(WIDTH - 7 - 12);
        expect(lines(labels[1])[1].length * 7).toBeLessThanOrEqual(WIDTH);
        // More than two lines hold: cut at the end of the second, and only there.
        expect(lines(labels[2])).toHaveLength(2);
        expect(lines(labels[2])[0]).not.toContain("…");
        expect(lines(labels[2])[1].endsWith("…")).toBe(true);
        expect(thrice.startsWith(labels[2].textContent!.slice(0, -1))).toBe(true);
        expect(lines(labels[2])[1].length * 7).toBeLessThanOrEqual(WIDTH);
        expect(table(container)[2][0]).toBe(twice);
        expect(table(container)[3][0]).toBe(thrice);
        expect(container.querySelectorAll("svg.plot path.bar title")[2].textContent).toBe(`${thrice}: 4`);
    });

    it("a row with a second line is a line taller: its bar is under both lines, the rows after it move down, and so does the height", () => {
        const long = "Groceries and everything else the household needs in a month";
        const twice = `${long}, ${long.toLowerCase()}`;
        const height = (container: HTMLElement) => number(container.querySelector("svg.plot")!, "height");
        const short = render(BarChart, {
            props: { ...props, orientation: "horizontal", data: [{ label: "a", value: 3 }, { label: "b", value: 5 }, { label: "c", value: 4 }] },
        });
        const plainHeight = height(short.container);
        const plainTops = bars(short.container).map((bar) => lying(bar)!.top);
        cleanup();
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", data: [{ label: "a", value: 3 }, { label: twice, value: 5 }, { label: "c", value: 4 }] },
        });
        const LINE = 20;
        expect(height(container)).toBe(plainHeight + LINE);
        const tops = bars(container).map((bar) => lying(bar)!.top);
        expect(tops[0]).toBeCloseTo(plainTops[0]);
        expect(tops[1]).toBeCloseTo(plainTops[1] + LINE);
        expect(tops[2]).toBeCloseTo(plainTops[2] + LINE);
        // The second line is a line under the first, at the same start, and over the bar of its row.
        const [first, second] = Array.from(container.querySelectorAll("svg.plot text.label")[1].querySelectorAll("tspan"));
        expect(number(second, "x")).toBe(number(first, "x"));
        expect(number(second, "dy")).toBe(LINE);
        const labelY = number(container.querySelectorAll("svg.plot text.label")[1], "y");
        expect(labelY + LINE).toBeLessThan(tops[1]);
        // The value stays on the first line.
        expect(number(container.querySelectorAll("svg.plot text.value")[1], "y")).toBe(labelY);
    });

    it("with a height of its own that has no room for a second line, a long label is cut on one line as before", () => {
        const long = "Groceries and everything else the household needs in a month";
        const twice = `${long}, ${long.toLowerCase()}`;
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", height: 120, data: [{ label: twice, value: 5 }, { label: twice, value: 4 }, { label: twice, value: 4 }] },
        });
        for (const label of container.querySelectorAll("svg.plot text.label")) {
            expect(label.querySelectorAll("tspan")).toHaveLength(1);
            expect(label.textContent!.endsWith("…")).toBe(true);
        }
        cleanup();
        // And with room, it wraps inside the height that was given.
        const roomy = render(BarChart, {
            props: { ...props, orientation: "horizontal", height: 320, data: [{ label: twice, value: 5 }, { label: "b", value: 4 }] },
        });
        expect(number(roomy.container.querySelector("svg.plot")!, "height")).toBe(320);
        expect(roomy.container.querySelectorAll("svg.plot text.label")[0].querySelectorAll("tspan")).toHaveLength(2);
    });

    it("is as tall as its rows when no height is given, and as tall as the height that is", () => {
        const height = (container: HTMLElement) => number(container.querySelector("svg.plot")!, "height");
        const three = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        const few = height(three.container);
        cleanup();
        const six = render(BarChart, { props: { ...props, orientation: "horizontal", data: [...rounds, ...rounds] } });
        // Three more rows of the same height, and nothing else.
        const row = (height(six.container) - few) / 3;
        expect(row).toBeGreaterThan(12 + 12);
        expect(height(six.container)).toBeGreaterThan(few);
        cleanup();
        const set = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds, height: 320 } });
        expect(height(set.container)).toBe(320);
        expect(set.container.querySelector("svg.plot")!.getAttribute("viewBox")).toBe(`0 0 ${WIDTH} 320`);
        // With room to spare a bar is thicker, up to the widest a bar gets.
        expect(lying(bars(set.container)[0])!.thick).toBe(24);
        cleanup();
        // The upright chart is still 240 px without one.
        const standing = render(BarChart, { props: { ...props, data: rounds } });
        expect(height(standing.container)).toBe(240);
    });

    it("writes the value axis along the bottom, the ticks at either end set inwards", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        const ticks = Array.from(container.querySelectorAll("svg.plot text.tick"));
        expect(ticks.map((tick) => tick.textContent)).toEqual(["0", "2", "4", "6", "8", "10"]);
        expect(ticks[0].getAttribute("text-anchor")).toBe("start");
        expect(number(ticks[0], "x")).toBe(0);
        expect(ticks[5].getAttribute("text-anchor")).toBe("end");
        expect(number(ticks[5], "x")).toBe(WIDTH);
        expect(ticks[2].getAttribute("text-anchor")).toBe("middle");
        const rows = bars(container).map((bar) => lying(bar)!);
        for (const tick of ticks) expect(number(tick, "y")).toBeGreaterThan(rows[2].top + rows[2].thick);
    });

    it("lays each bar in a track up to a yMax that is given, as when it stands", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds, yMax: 10 } });
        const tracks = Array.from(container.querySelectorAll("path.track")).map((track) => lying(track)!);
        expect(tracks).toHaveLength(3);
        for (const track of tracks) expect(track.to).toBeCloseTo(WIDTH);
        cleanup();
        const open = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        expect(open.container.querySelectorAll("path.track")).toHaveLength(0);
    });

    it("says the same numbers in the same table as when the bars stand", () => {
        const lyingChart = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        const rows = table(lyingChart.container);
        expect(lyingChart.container.querySelector("svg.plot")!.getAttribute("aria-hidden")).toBe("true");
        cleanup();
        const standing = render(BarChart, { props: { ...props, data: rounds } });
        expect(table(standing.container)).toEqual(rows);
        expect(rows).toEqual([["Post", "Spent"], ["R1", "7"], ["R2", "9"], ["R3", "4"]]);
    });

    it("lays the glass over the lying bars and takes it off where the materials are opaque, by the rules the upright bars have", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: rounds } });
        const glass = container.querySelector("svg.plot g.glass")!;
        expect(glass.querySelectorAll("path.veil")).toHaveLength(3);
        expect(glass.querySelectorAll("path.rim")).toHaveLength(3);
        expect(glass.getAttribute("clip-path")).toBe(`url(#${container.querySelector("svg.plot clipPath")!.id})`);
        // One rule for both: `.glass` is hidden for reduced transparency, more contrast, forced colours and opaque materials.
        const source = readFileSync("src/components/molecules/BarChart.svelte", "utf8");
        expect(source).toMatch(/@media \(prefers-reduced-transparency: reduce\), \(prefers-contrast: more\), \(forced-colors: active\) \{\s*\.glass \{\s*display: none;/);
        // Nothing in the component moves: there is no motion to reduce.
        expect(source).not.toMatch(/\b(animation|transition)\s*:/);
    });

    it("draws a value below zero from the zero line towards the start", () => {
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", data: [{ label: "a", value: 4 }, { label: "b", value: -4 }] },
        });
        const [more, less] = bars(container).map((bar) => lying(bar)!);
        expect(more.from).toBeCloseTo(WIDTH / 2);
        expect(less.from).toBeCloseTo(WIDTH / 2);
        expect(more.run).toBeGreaterThan(0);
        expect(less.run).toBeCloseTo(-more.run);
        // The line they start at is where they start, and is the strong line of the plot.
        expect(number(container.querySelector("svg.plot line.grid.axis")!, "x1")).toBeCloseTo(WIDTH / 2);
        expect(texts(container, "text.value")).toEqual(["4", "-4"]);
    });

    it("draws nothing for a bar of nothing, and still writes its label and its value", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: [{ label: "a", value: 0 }, { label: "b", value: 2 }] } });
        expect(bars(container)[0].getAttribute("d")).toBe("");
        expect(container.querySelectorAll("g.glass path.veil")).toHaveLength(1);
        expect(texts(container, "text.label")).toEqual(["a", "b"]);
        expect(texts(container, "text.value")).toEqual(["0", "2"]);
    });

    it("renders with one bar and with no data", () => {
        const one = render(BarChart, { props: { ...props, orientation: "horizontal", data: [{ label: "a", value: 5 }] } });
        expect(bars(one.container)).toHaveLength(1);
        expect(lying(bars(one.container)[0])!.run).toBeCloseTo(WIDTH);
        expect(one.container.innerHTML).not.toContain("NaN");
        cleanup();
        const none = render(BarChart, { props: { ...props, orientation: "horizontal", data: [] } });
        expect(bars(none.container)).toHaveLength(0);
        expect(none.container.innerHTML).not.toContain("NaN");
        expect(number(none.container.querySelector("svg.plot")!, "height")).toBeGreaterThan(0);
        expect(table(none.container)).toEqual([["Post", "Spent"]]);
    });

    it("leaves a value that is not a number without a bar and without a text", () => {
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", data: [{ label: "a", value: Number.NaN }, { label: "b", value: 2 }] },
        });
        expect(bars(container)[0].getAttribute("d")).toBe("");
        expect(texts(container, "text.value")).toEqual(["2"]);
        expect(container.innerHTML).not.toContain("NaN");
    });
});

describe("BarChart: a baseline", () => {
    it("starts every lying bar at the baseline and runs it towards the end for more and the start for less", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", baseline: limit, data: plain } });
        const [groceries, transport, fun, rent] = bars(container).map(lying);
        // The axis runs from 2,600 to 3,400, so 3,000 is in the middle of it.
        expect(groceries!.from).toBeCloseTo(WIDTH / 2);
        expect(transport!.from).toBeCloseTo(WIDTH / 2);
        expect(groceries!.to).toBeCloseTo(WIDTH);
        expect(transport!.to).toBeCloseTo(0);
        expect(rent!.to).toBeCloseTo(WIDTH / 4);
        // Exactly on the baseline: no bar, and the row still has its label and its value.
        expect(fun).toBeNull();
        expect(texts(container, "text.label")).toEqual(["Groceries", "Transport", "Fun", "Rent"]);
        expect(texts(container, "text.value")).toEqual(["3,400", "2,600", "3,000", "2,800"]);
        // Zero is not on the axis: the bars are measured from the baseline, not from nothing.
        expect(texts(container, "text.tick")).toEqual(["2,600", "2,800", "3,000", "3,200", "3,400"]);
    });

    it("draws the strong line at the baseline and writes its name and value over it", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", baseline: limit, data: plain } });
        const axis = container.querySelector("svg.plot line.grid.axis")!;
        expect(number(axis, "x1")).toBeCloseTo(WIDTH / 2);
        expect(number(axis, "x2")).toBeCloseTo(WIDTH / 2);
        const name = container.querySelector("svg.plot text.baseline")!;
        expect(name.textContent?.replace(/\s+/g, " ").trim()).toBe("Limit 3,000");
        expect(number(name, "x")).toBeCloseTo(WIDTH / 2);
        expect(name.getAttribute("text-anchor")).toBe("middle");
        // Over the first row, in a line of its own, inside the drawing.
        expect(number(name, "y")).toBeLessThan(number(container.querySelector("text.label")!, "y") - 12);
        expect(number(name, "y") - 12).toBeGreaterThanOrEqual(0);
        expect(number(axis, "y1")).toBeGreaterThan(number(name, "y"));
    });

    it("says the baseline as a sentence outside the drawing, off screen with the table and shown with it", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", baseline: limit, data: plain } });
        expect(said(container)).toEqual(["Limit: 3,000"]);
        const list = container.querySelector("figure > ul")!;
        expect(list.closest("[aria-hidden]")).toBeNull();
        expect(list.className).toBe("sr-only");
        expect(list.nextElementSibling!.querySelector("table")).not.toBeNull();
        cleanup();
        const shown = render(BarChart, { props: { ...props, baseline: limit, data: plain, showTable: true } });
        expect(shown.container.querySelector("figure > ul")!.className).not.toContain("sr-only");
        expect(said(shown.container)).toEqual(["Limit: 3,000"]);
    });

    it("grows the axis to hold a baseline outside the data, and then every bar goes one way", () => {
        const high = render(BarChart, { props: { ...props, orientation: "horizontal", baseline: { value: 5000, label: "Limit" }, data: plain } });
        expect(texts(high.container, "text.tick")).toContain("5,000");
        const under = bars(high.container).map((bar) => lying(bar)!);
        for (const bar of under) {
            expect(bar.from).toBeCloseTo(WIDTH);
            expect(bar.run).toBeLessThan(0);
        }
        // At the edge of the plot its name is set inwards.
        const name = high.container.querySelector("text.baseline")!;
        expect(number(name, "x")).toBe(WIDTH);
        expect(name.getAttribute("text-anchor")).toBe("end");
        cleanup();
        const low = render(BarChart, { props: { ...props, orientation: "horizontal", baseline: { value: 1000, label: "Floor" }, data: plain } });
        expect(texts(low.container, "text.tick")).toContain("1,000");
        for (const bar of bars(low.container).map((item) => lying(item)!)) {
            expect(bar.from).toBeCloseTo(0);
            expect(bar.run).toBeGreaterThan(0);
        }
        expect(low.container.querySelector("text.baseline")!.getAttribute("text-anchor")).toBe("start");
    });

    /**
     * A `yMax` under the baseline used to leave the baseline off the axis:
     * every bar then started at the far end and ran backwards, with no line
     * and no name to say why. The axis always holds the baseline now: such a
     * `yMax` is raised to it.
     */
    it("a yMax below the baseline is raised to it: the bars hang from the baseline at the end of the axis, and the line is named", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", yMax: 4000, baseline: { value: 5000, label: "Limit" }, data: plain } });
        // The axis ends at the baseline, not at 4,000.
        expect(texts(container, "text.tick")).toContain("5,000");
        const line = container.querySelector("svg.plot line.grid.axis")!;
        expect(number(line, "x1")).toBeCloseTo(WIDTH);
        for (const bar of bars(container).map((item) => lying(item)!)) {
            expect(bar.from).toBeCloseTo(WIDTH);
            // Each is less than the limit: it runs back from the line, as far as it is short of it.
            expect(bar.run).toBeLessThan(0);
        }
        const lengths = bars(container).map((item) => Math.abs(lying(item)!.run));
        const values = plain.map((datum) => 5000 - datum.value);
        for (let index = 1; index < values.length; index += 1) {
            expect(lengths[index] > lengths[0]).toBe(values[index] > values[0]);
        }
        expect(container.querySelector("text.baseline")!.textContent).toContain("Limit");
        expect(container.querySelector("text.baseline")!.textContent).toContain("5,000");
        expect(said(container)).toEqual(["Limit: 5,000"]);
        expect(container.innerHTML).not.toContain("NaN");
    });

    it("upright too: with a yMax below the baseline no bar is drawn upside down from the top of the plot without its line", () => {
        const { container } = render(BarChart, { props: { ...props, yMax: 4000, baseline: { value: 5000, label: "Limit" }, data: plain } });
        expect(texts(container, "text.tick")).toContain("5,000");
        const base = number(container.querySelector("svg.plot line.grid.axis")!, "y1");
        for (const bar of bars(container).map((item) => upright(item))) {
            expect(bar.base).toBeCloseTo(base);
            expect(bar.end).toBeGreaterThan(bar.base);
        }
        expect(container.querySelector(".key")!.textContent).toContain("Limit");
        expect(said(container)).toEqual(["Limit: 5,000"]);
    });

    it("a yMax above the baseline is kept as it is", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", yMax: 8000, baseline: { value: 3000, label: "Limit" }, data: plain } });
        expect(texts(container, "text.tick")).toContain("8,000");
        expect(container.querySelector("text.baseline")!.textContent).toContain("3,000");
    });

    it("works below zero: a baseline under nothing, bars on both sides of it", () => {
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", baseline: { value: -10, label: "Normal" }, data: [{ label: "a", value: -15 }, { label: "b", value: -5 }, { label: "c", value: 5 }] },
        });
        const [colder, warmer, warmest] = bars(container).map((bar) => lying(bar)!);
        expect(colder.run).toBeLessThan(0);
        expect(warmer.run).toBeGreaterThan(0);
        expect(warmest.run).toBeGreaterThan(warmer.run);
        expect(new Set([colder.from, warmer.from, warmest.from].map((value) => Math.round(value))).size).toBe(1);
        expect(said(container)).toEqual(["Normal: -10"]);
    });

    it("ignores a baseline that has no number: the bars start at zero and nothing is said", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", baseline: { value: Number.NaN, label: "Limit" }, data: plain } });
        for (const bar of bars(container).map((item) => lying(item)!)) expect(bar.from).toBe(0);
        expect(container.querySelector("text.baseline")).toBeNull();
        expect(container.querySelector("figure > ul")).toBeNull();
        expect(container.innerHTML).not.toContain("NaN");
    });

    it("has no tracks: a track is so many of so many from nothing", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", yMax: 4000, baseline: limit, data: plain } });
        expect(container.querySelectorAll("path.track")).toHaveLength(0);
    });

    it("stands upright bars on the baseline too, up for more and down for less, and names the line in the key", () => {
        const { container } = render(BarChart, { props: { ...props, baseline: limit, data: plain } });
        // Fun is exactly on the baseline and has no bar to read.
        expect(bars(container)[2].getAttribute("d")).toBe("");
        const [groceries, transport, rent] = [0, 1, 3].map((index) => upright(bars(container)[index]));
        expect(transport.base).toBeCloseTo(groceries.base);
        expect(groceries.end).toBeLessThan(groceries.base);
        expect(transport.end).toBeGreaterThan(transport.base);
        expect(rent.end).toBeGreaterThan(rent.base);
        expect(number(container.querySelector("svg.plot line.grid.axis")!, "y1")).toBeCloseTo(groceries.base);
        // Between upright bars no text is clear of every bar: the name is under the plot, with the line it names.
        expect(container.querySelector("svg.plot text.baseline")).toBeNull();
        const key = container.querySelector(".key")!;
        expect(key.getAttribute("aria-hidden")).toBe("true");
        expect(key.textContent?.replace(/\s+/g, " ").trim()).toBe("Limit 3,000");
        expect(key.querySelector("svg path.grid.axis")).not.toBeNull();
        expect(said(container)).toEqual(["Limit: 3,000"]);
    });

    it("writes the value of a bar that hangs to the bottom of the plot over the line it hangs from, clear of the labels", () => {
        const { container } = render(BarChart, { props: { ...props, baseline: limit, data: plain } });
        const values = Array.from(container.querySelectorAll("svg.plot text.value"));
        const labels = Array.from(container.querySelectorAll("svg.plot text.label"));
        const line = number(container.querySelector("svg.plot line.grid.axis")!, "y1");
        // Transport goes down to the foot of the axis, where the labels are.
        expect(number(values[1], "y")).toBeLessThan(line);
        // Rent stops short of it: its value is under its end, and over the labels.
        expect(number(values[3], "y")).toBeGreaterThan(upright(bars(container)[3]).end);
        expect(number(values[3], "y")).toBeLessThan(number(labels[3], "y") - 12);
    });
});

describe("BarChart: a second value per bar", () => {
    const withTitle = { ...props, compareTitle: "Last month", data: budget };

    it("draws a mark across each lying bar at its second value, longer than the bar is thick, and none where there is no second value", () => {
        const { container } = render(BarChart, { props: { ...withTitle, orientation: "horizontal", baseline: limit } });
        const marks = Array.from(container.querySelectorAll("svg.plot path.mark"));
        expect(marks).toHaveLength(3);
        const rows = bars(container).map(lying);
        const [, x, from, to] = marks[0].getAttribute("d")!.match(/^M([\d.-]+) ([\d.-]+)V([\d.-]+)$/)!.map(Number);
        // 3,100 on an axis from 2,600 to 3,400.
        expect(x).toBeCloseTo((WIDTH * 500) / 800);
        expect(from).toBeLessThan(rows[0]!.top);
        expect(to).toBeGreaterThan(rows[0]!.top + rows[0]!.thick);
        // Drawn after the bars and their glass, so it lies over them.
        expect(marks[0].compareDocumentPosition(container.querySelector("svg.plot g.glass")!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
        expect(marks[0].querySelector("title")!.textContent).toBe("Groceries, Last month: 3,100");
    });

    it("is a line and not a fill: the shape says it, in the colour of the numbers, and in the text colour of forced colours", () => {
        const source = readFileSync("src/components/molecules/BarChart.svelte", "utf8");
        expect(source).toMatch(/\.mark \{\s*fill: none;\s*stroke: var\(--color-headline\);/);
        const forced = source.slice(source.lastIndexOf("@media (forced-colors: active)"));
        expect(forced).toMatch(/\.mark \{\s*stroke: CanvasText;/);
    });

    it("draws the mark across an upright bar as a level line wider than the bar", () => {
        const { container } = render(BarChart, { props: withTitle });
        const marks = Array.from(container.querySelectorAll("svg.plot path.mark"));
        expect(marks).toHaveLength(3);
        const [, from, y, to] = marks[0].getAttribute("d")!.match(/^M([\d.-]+) ([\d.-]+)H([\d.-]+)$/)!.map(Number);
        const centre = number(container.querySelector("svg.plot text.label")!, "x");
        expect((from + to) / 2).toBeCloseTo(centre);
        expect(to - from).toBeGreaterThan(24);
        const bar = upright(bars(container)[0]);
        // 3,100 of a bar that reaches 3,400: between its foot and its end.
        expect(y).toBeGreaterThan(bar.end);
        expect(y).toBeLessThan(bar.base);
    });

    it("says what the mark is in a key under the plot, with the mark as it is drawn", () => {
        const lyingChart = render(BarChart, { props: { ...withTitle, orientation: "horizontal" } });
        const key = lyingChart.container.querySelector(".key")!;
        expect(key.getAttribute("aria-hidden")).toBe("true");
        expect(key.textContent?.trim()).toBe("Last month");
        expect(key.querySelector("svg path.mark")!.getAttribute("d")).toBe("M6 1V11");
        cleanup();
        const standing = render(BarChart, { props: withTitle });
        expect(standing.container.querySelector(".key svg path.mark")!.getAttribute("d")).toBe("M1 6H11");
        cleanup();
        const none = render(BarChart, { props: { ...props, data: plain } });
        expect(none.container.querySelector(".key")).toBeNull();
        expect(none.container.querySelector("path.mark")).toBeNull();
    });

    it("gives the second value a column of the table, empty where a bar has none", () => {
        const { container } = render(BarChart, { props: { ...withTitle, orientation: "horizontal", baseline: limit } });
        expect(table(container)).toEqual([
            ["Post", "Spent", "Last month"],
            ["Groceries", "3,400", "3,100"],
            ["Transport", "2,600", "2,900"],
            ["Fun", "3,000", ""],
            ["Rent", "2,800", "3,000"],
        ]);
        expect(container.querySelectorAll("table thead th[scope='col']")).toHaveLength(3);
        cleanup();
        const none = render(BarChart, { props: { ...props, data: plain } });
        expect(table(none.container)[0]).toEqual(["Post", "Spent"]);
    });

    it("grows the axis to hold a second value beyond the bars", () => {
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", data: [{ label: "a", value: 4, compare: 18 }] },
        });
        expect(texts(container, "text.tick")).toContain("20");
        const [, x] = container.querySelector("path.mark")!.getAttribute("d")!.match(/^M([\d.-]+) /)!.map(Number);
        expect(x).toBeCloseTo((WIDTH * 18) / 20);
        expect(lying(bars(container)[0])!.to).toBeCloseTo((WIDTH * 4) / 20);
    });

    it("a mark at either end of the axis is drawn whole: half its stroke inside the edge of the drawing", () => {
        const STROKE = 3;
        const at = (container: HTMLElement) => Number(container.querySelector("svg.plot path.mark")!.getAttribute("d")!.match(/^M([\d.-]+) /)![1]);
        const far = render(BarChart, { props: { ...props, orientation: "horizontal", yMax: 20, data: [{ label: "a", value: 4, compare: 20 }] } });
        expect(at(far.container)).toBeCloseTo(WIDTH - STROKE / 2);
        cleanup();
        const near = render(BarChart, { props: { ...props, orientation: "horizontal", yMax: 20, data: [{ label: "a", value: 4, compare: 0 }] } });
        expect(at(near.container)).toBeCloseTo(STROKE / 2);
        cleanup();
        // Anywhere else it is where its value is.
        const mid = render(BarChart, { props: { ...props, orientation: "horizontal", yMax: 20, data: [{ label: "a", value: 4, compare: 10 }] } });
        expect(at(mid.container)).toBeCloseTo(WIDTH / 2);
    });

    it("forced colours: the line the bars start at is the text colour, apart from the grid", async () => {
        const { readFileSync } = await import("node:fs");
        for (const file of ["BarChart", "LineChart"]) {
            const source = readFileSync(`src/components/molecules/${file}.svelte`, "utf8");
            const forced = source.slice(source.lastIndexOf("@media (forced-colors: active)"));
            expect(forced, file).toMatch(/\.grid\.axis \{\s*stroke: CanvasText;/);
            expect(forced, file).toMatch(/\.grid(,\s*\.guide)? \{\s*stroke: GrayText;/);
            expect(forced, file).not.toMatch(/\.grid\.axis,?\s*(\.guide )?\{\s*stroke: GrayText;/);
        }
    });

    it("draws no mark for a second value a yMax leaves off the axis, and the table still has it", () => {
        const { container } = render(BarChart, {
            props: { ...props, compareTitle: "Goal", orientation: "horizontal", yMax: 10, data: [{ label: "a", value: 4, compare: 18 }, { label: "b", value: 6, compare: 8 }] },
        });
        expect(container.querySelectorAll("svg.plot path.mark")).toHaveLength(1);
        expect(table(container)).toEqual([["Post", "Spent", "Goal"], ["a", "4", "18"], ["b", "6", "8"]]);
        expect(container.querySelector(".key")!.textContent?.trim()).toBe("Goal");
    });

    it("keeps the mark of a bar of nothing: the second value is there though the first is not", () => {
        const { container } = render(BarChart, {
            props: { ...props, orientation: "horizontal", data: [{ label: "a", value: 0, compare: 5 }] },
        });
        expect(bars(container)[0].getAttribute("d")).toBe("");
        expect(container.querySelectorAll("svg.plot path.mark")).toHaveLength(1);
    });

    it("takes no second value that is not a number", () => {
        const { container } = render(BarChart, {
            props: { ...props, data: [{ label: "a", value: 4, compare: Number.NaN }, { label: "b", value: 2, compare: null as unknown as number }] },
        });
        expect(container.querySelector("path.mark")).toBeNull();
        expect(container.querySelector(".key")).toBeNull();
        expect(table(container)[0]).toEqual(["Post", "Spent"]);
        expect(container.innerHTML).not.toContain("NaN");
    });
});

describe("BarChart: lying bars follow the reading direction", () => {
    const rtlProps = { ...props, orientation: "horizontal" as const, baseline: limit, compareTitle: "Last month", data: budget };

    const mirrored = (container: HTMLElement) => {
        const [groceries, transport, , rent] = bars(container).map(lying);
        // More than the baseline runs towards the left, less towards the right.
        expect(groceries!.from).toBeCloseTo(WIDTH / 2);
        expect(groceries!.to).toBeCloseTo(0);
        expect(transport!.to).toBeCloseTo(WIDTH);
        expect(rent!.to).toBeCloseTo((WIDTH * 3) / 4);
        // A label starts at the right and a value ends at the left: "start" and "end" are the reader's.
        const label = container.querySelector("svg.plot text.label")!;
        const value = container.querySelector("svg.plot text.value")!;
        expect(number(label, "x")).toBe(WIDTH);
        expect(label.getAttribute("text-anchor")).toBe("start");
        expect(number(value, "x")).toBe(0);
        expect(value.getAttribute("text-anchor")).toBe("end");
        // The axis runs the other way: its lowest tick at the right edge, set inwards from it.
        const ticks = Array.from(container.querySelectorAll("svg.plot text.tick"));
        expect(ticks.map((tick) => tick.textContent)).toEqual(["2,600", "2,800", "3,000", "3,200", "3,400"]);
        expect(number(ticks[0], "x")).toBe(WIDTH);
        expect(ticks[0].getAttribute("text-anchor")).toBe("start");
        expect(number(ticks[4], "x")).toBe(0);
        expect(ticks[4].getAttribute("text-anchor")).toBe("end");
        // The mark is mirrored with its bar: 3,100 is left of the middle.
        const [, x] = container.querySelector("svg.plot path.mark")!.getAttribute("d")!.match(/^M([\d.-]+) /)!.map(Number);
        expect(x).toBeCloseTo((WIDTH * 300) / 800);
    };

    it("mirrors the rows under a dir on the page", () => {
        document.documentElement.setAttribute("dir", "rtl");
        const { container } = render(BarChart, { props: rtlProps });
        mirrored(container);
    });

    it("mirrors them under a dir on the chart itself", () => {
        const { container } = render(BarChart, { props: { ...rtlProps, dir: "rtl" } });
        mirrored(container);
        expect((container.firstElementChild as HTMLElement).dir).toBe("rtl");
    });

    it("takes the nearest dir: a left-to-right chart in a right-to-left page is not mirrored", () => {
        document.documentElement.setAttribute("dir", "rtl");
        const { container } = render(BarChart, { props: { ...rtlProps, dir: "ltr" } });
        expect(lying(bars(container)[0])!.to).toBeCloseTo(WIDTH);
        expect(number(container.querySelector("svg.plot text.label")!, "x")).toBe(0);
    });

    it("follows the page when its direction changes while the chart is up", async () => {
        const { container } = render(BarChart, { props: rtlProps });
        expect(lying(bars(container)[0])!.to).toBeCloseTo(WIDTH);
        document.documentElement.setAttribute("dir", "rtl");
        await new Promise((resolve) => setTimeout(resolve, 0));
        await Promise.resolve();
        mirrored(container);
    });

    it("leaves upright bars as they are: up is up in every direction", () => {
        const standing = render(BarChart, { props: { ...props, data: budget } });
        const html = standing.container.querySelector("svg.plot")!.innerHTML.replace(/\bc\d+-/g, "ID-");
        cleanup();
        document.documentElement.setAttribute("dir", "rtl");
        const turned = render(BarChart, { props: { ...props, data: budget } });
        expect(turned.container.querySelector("svg.plot")!.innerHTML.replace(/\bc\d+-/g, "ID-")).toBe(html);
    });
});
