import { cleanup, render } from "@testing-library/svelte";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";

import BarChart from "../src/components/molecules/BarChart.svelte";
import { measuredEnd } from "../src/components/util/chart.js";

/**
 * G77: a bar with an estimated part. The estimate is a part of `value`, so
 * the bar is as long as without it; what changes is how its end is drawn, and
 * that the key, the tooltip and the table say how much it is.
 *
 * jsdom lays nothing out, so the drawing is the 600 px it has on the server.
 */

afterEach(cleanup);

const WIDTH = 600;
const props = { label: "Tickets", categoryTitle: "Day", valueTitle: "Sold", locale: "en" };
const week = [
    { label: "Mon", value: 12 },
    { label: "Tue", value: 20, estimated: 5 },
    { label: "Wed", value: 16, estimated: 16 },
];
const plain = week.map(({ label, value }) => ({ label, value }));

/** From where to where a lying part runs, read off its path: "M<start> <top>h<straight>a<radius> …". */
const lying = (path: Element) => {
    const d = path.getAttribute("d")!;
    if (d === "") return null;
    const [, from, straight, radius] = d.match(/^M([\d.-]+) [\d.-]+h([\d.-]+)a([\d.]+) /)!.map(Number);
    return { from, to: from + straight + (Math.sign(straight) || 1) * radius, radius };
};
const upright = (path: Element) => {
    const d = path.getAttribute("d")!;
    if (d === "") return null;
    const [, from, straight, radius] = d.match(/^M[\d.-]+ ([\d.-]+)v([\d.-]+)a([\d.]+) /)!.map(Number);
    return { from, to: from + straight + (Math.sign(straight) || -1) * radius, radius };
};
const solid = (container: HTMLElement) => Array.from(container.querySelectorAll("svg.plot path.bar"));
const striped = (container: HTMLElement) => Array.from(container.querySelectorAll("svg.plot path.estimate"));
const table = (container: HTMLElement) =>
    Array.from(container.querySelectorAll("table tr")).map((row) => Array.from(row.children).map((cell) => cell.textContent?.trim()));
const texts = (container: HTMLElement, selector: string) => Array.from(container.querySelectorAll(selector)).map((text) => text.textContent?.trim());

describe("measuredEnd: where the measured part of a bar ends", () => {
    it.each([
        ["no estimate", 18, undefined, 0, undefined],
        ["an estimate of nothing", 18, 0, 0, undefined],
        ["an estimate that is not a number", 18, Number.NaN, 0, undefined],
        ["a value that is not a number", Number.NaN, 5, 0, undefined],
        ["a part of the value", 18, 5, 0, 13],
        ["all of it", 18, 18, 0, 0],
        ["more than the value", 18, 30, 0, 0],
        ["below zero, both", -10, -4, 0, -6],
        ["against the value: the bar would be longer without it", -10, 4, 0, 0],
        ["over a baseline, by measure and estimate", 130, 10, 100, 120],
        ["over a baseline by the estimate alone", 120, 40, 100, 100],
        ["under a baseline: less so for the estimate", 80, 30, 100, 100],
    ])("%s", (_name, value, estimated, origin, end) => {
        expect(measuredEnd(value, estimated, origin)).toBe(end);
    });
});

describe("BarChart: an estimated part", () => {
    it("is the end of the bar, in its length: the bar, the axis and the number over it are those of the whole value", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", data: week } });
        const [mon, tue, wed] = solid(container).map(lying);
        const [tueRest, wedRest] = striped(container).map(lying);
        // The axis ends at 20.
        expect(mon!.to).toBeCloseTo((WIDTH * 12) / 20);
        expect(tue!.from).toBe(0);
        expect(tue!.to).toBeCloseTo((WIDTH * 15) / 20);
        expect(tueRest!.from).toBeCloseTo(tue!.to);
        expect(tueRest!.to).toBeCloseTo(WIDTH);
        // The solid part is cut square where the striped one goes on, which has the round end.
        expect(tue!.radius).toBe(0);
        expect(tueRest!.radius).toBe(6);
        expect(mon!.radius).toBe(6);
        // All of it an estimate: nothing solid.
        expect(wed).toBeNull();
        expect(wedRest!.from).toBe(0);
        expect(wedRest!.to).toBeCloseTo((WIDTH * 16) / 20);
        const ticks = texts(container, "text.tick");
        expect(texts(container, "text.value")).toEqual(["12", "20", "16"]);
        cleanup();
        expect(texts(render(BarChart, { props: { ...props, orientation: "horizontal", data: plain } }).container, "text.tick")).toEqual(ticks);
    });

    it("stands on the measured part of an upright bar, and hangs under one below zero", () => {
        const { container } = render(BarChart, { props: { ...props, data: [{ label: "a", value: 20, estimated: 5 }, { label: "b", value: -20, estimated: -5 }] } });
        const [up, down] = solid(container).map(upright);
        const [upRest, downRest] = striped(container).map(upright);
        expect(upRest!.from).toBeCloseTo(up!.to);
        expect(upRest!.to).toBeLessThan(upRest!.from);
        expect(downRest!.from).toBeCloseTo(down!.to);
        expect(downRest!.to).toBeGreaterThan(downRest!.from);
        expect((upRest!.from - upRest!.to) * 3).toBeCloseTo(up!.from - up!.to);
    });

    it("from a baseline: only what the measured value passes it by is solid", () => {
        const data = [
            { label: "a", value: 130, estimated: 10 },
            { label: "b", value: 120, estimated: 40 },
            { label: "c", value: 70, estimated: 30 },
        ];
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", baseline: { value: 100, label: "Budget" }, data } });
        const [a, b, c] = solid(container).map(lying);
        expect(a).not.toBeNull();
        expect(b).toBeNull();
        expect(c).toBeNull();
        const rest = striped(container).map(lying);
        expect(rest[0]!.from).toBeCloseTo(a!.to);
        expect(rest[1]!.from).toBeCloseTo(a!.from);
        expect(rest[2]!.from).toBeCloseTo(a!.from);
        expect(rest[2]!.to).toBeLessThan(rest[2]!.from);
        // The table does not depend on the baseline.
        expect(table(container).map((row) => row[2])).toEqual(["Estimated part", "10", "40", "30"]);
    });

    it("a bar the axis cuts off is cut off with it: no stripes for an estimate past the end", () => {
        const { container } = render(BarChart, { props: { ...props, orientation: "horizontal", yMax: 10, data: [{ label: "a", value: 14, estimated: 2 }, { label: "b", value: 14, estimated: 8 }] } });
        const [a, b] = solid(container).map(lying);
        expect(a!.to).toBeCloseTo(WIDTH);
        expect(b!.to).toBeCloseTo((WIDTH * 6) / 10);
        expect(striped(container)).toHaveLength(1);
        expect(lying(striped(container)[0])!.to).toBeCloseTo(WIDTH);
        expect(container.innerHTML).not.toContain("NaN");
    });

    it("runs from the right in a right-to-left chart", () => {
        const { container } = render(BarChart, { props: { ...props, dir: "rtl", orientation: "horizontal", data: week } });
        const tue = lying(solid(container)[1])!;
        const rest = lying(striped(container)[0])!;
        expect(tue.from).toBeCloseTo(WIDTH);
        expect(rest.from).toBeCloseTo(tue.to);
        expect(rest.to).toBeCloseTo(0);
    });

    it("keeps the colour of its bar, and is told apart by stripes and an outline", () => {
        const { container } = render(BarChart, { props: { ...props, data: [{ label: "a", value: 4, estimated: 1, color: "success" }] } });
        const part = striped(container)[0] as SVGPathElement;
        expect(part.style.getPropertyValue("--_c")).toBe("var(--color-success)");
        const mask = container.querySelector("svg.plot mask")!;
        expect(part.parentElement!.getAttribute("mask")).toBe(`url(#${mask.id})`);
        expect(mask.querySelector("rect")!.getAttribute("fill")).toBe(`url(#${container.querySelector("svg.plot pattern")!.id})`);
        expect(container.querySelectorAll("svg.plot path.estimate-edge")).toHaveLength(1);
        // The glass lies over the measured part only.
        expect(container.querySelector("g.glass path.veil")!.getAttribute("d")).toBe(solid(container)[0].getAttribute("d"));
        const source = readFileSync("src/components/molecules/BarChart.svelte", "utf8");
        const forced = source.slice(source.lastIndexOf("@media (forced-colors: active)"));
        expect(forced).toMatch(/\.bar,\s*\.estimate \{\s*fill: Highlight;/);
        expect(forced).toMatch(/\.estimate-edge \{\s*stroke: Highlight;/);
    });

    it("is said in the key, the tooltip and a column of the table, empty where a bar has none", () => {
        for (const orientation of ["vertical", "horizontal"] as const) {
            const { container } = render(BarChart, { props: { ...props, orientation, estimatedTitle: "Forecast", data: week } });
            expect(container.querySelector(".key")!.textContent?.trim()).toBe("Forecast");
            expect(striped(container)[0].querySelector("title")!.textContent).toBe("Tue: 20, Forecast: 5");
            expect(solid(container).map((bar) => bar.querySelector("title")!.textContent)).toEqual(["Mon: 12", "Tue: 20, Forecast: 5", "Wed: 16, Forecast: 16"]);
            expect(table(container)).toEqual([["Day", "Sold", "Forecast"], ["Mon", "12", ""], ["Tue", "20", "5"], ["Wed", "16", "16"]]);
            cleanup();
        }
    });

    it("has its column before the second value's, and its entry in the key too", () => {
        const { container } = render(BarChart, { props: { ...props, compareTitle: "Goal", data: [{ label: "a", value: 4, estimated: 1, compare: 5 }] } });
        expect(table(container)).toEqual([["Day", "Sold", "Estimated part", "Goal"], ["a", "4", "1", "5"]]);
        expect(texts(container, ".key .entry")).toEqual(["Estimated part", "Goal"]);
    });

    it("is not named in the key when no stripes are drawn: an estimate wholly past yMax is in the tooltip and the table", () => {
        for (const orientation of ["vertical", "horizontal"] as const) {
            const { container } = render(BarChart, { props: { ...props, orientation, yMax: 10, data: [{ label: "a", value: 14, estimated: 2 }] } });
            expect(container.querySelector(".key, mask, path.estimate")).toBeNull();
            expect(solid(container)[0].querySelector("title")!.textContent).toBe("a: 14, Estimated part: 2");
            expect(table(container)).toEqual([["Day", "Sold", "Estimated part"], ["a", "14", "2"]]);
            cleanup();
        }
    });

    it("a chart whose estimates are all nothing is a chart without them", () => {
        const { container } = render(BarChart, { props: { ...props, data: [{ label: "a", value: 4, estimated: 0 }] } });
        expect(container.querySelector(".key, mask, path.estimate")).toBeNull();
        expect(table(container)[0]).toEqual(["Day", "Sold"]);
    });
});
