import { cleanup, render } from "@testing-library/svelte";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import BarChart from "../src/components/molecules/BarChart.svelte";
import LineChart from "../src/components/molecules/LineChart.svelte";
import { BAR_CASES, LINE_CASES } from "./fixtures/chart-cases.js";

/**
 * 10.0 added props to LineChart and BarChart. A chart that gives none of
 * them is drawn as it was: every element, attribute and text node of each
 * case here is compared with what the 9.x component rendered, recorded in
 * `fixtures/charts-before-10.json` from the commit before the first change.
 *
 * Two things are left out of the comparison, because neither is something a
 * reader or a style sheet can see: the empty comments Svelte leaves where a
 * block starts (a new `{#if}` adds one, drawn or not), and the number in the
 * ids `$props.id()` makes, which counts the components rendered before it.
 *
 * One difference from 9.x is in the fixture, written into it by hand: the
 * class of the box around the data table. 10.0 gave Table's scrolling box a
 * focus ring, and the charts clip the hidden table (`sr-only overflow-hidden`)
 * so that it is not a box that scrolls and cannot be reached (CHANGELOG, 10.0.0,
 * Fixed). That change is Table's and not one of the chart props; nothing else
 * in the recorded markup was touched.
 *
 * The fixture is not refreshed to make this pass. `RECORD_CHARTS=1` writes
 * it, and is for adding a case, on a checkout of the component as it was.
 */

afterEach(cleanup);

const FIXTURE = resolve(__dirname, "fixtures/charts-before-10.json");

const normalise = (html: string) =>
    html
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\bc\d+-(rings|bars|veil|shine|streak|soft)\b/g, "ID-$1");

const drawn = () => {
    const out: Record<string, string> = {};
    for (const [Chart, name, cases] of [
        [LineChart, "LineChart", LINE_CASES],
        [BarChart, "BarChart", BAR_CASES],
    ] as const) {
        for (const [title, props] of Object.entries(cases)) {
            const { container } = render(Chart as typeof LineChart, { props: props as never });
            out[`${name}: ${title}`] = normalise(container.innerHTML);
            cleanup();
        }
    }
    return out;
};

describe("LineChart and BarChart without the props 10.0 added", () => {
    if (process.env.RECORD_CHARTS === "1") {
        it("records the fixture", () => {
            writeFileSync(FIXTURE, `${JSON.stringify(drawn(), null, 1)}\n`);
        });
        return;
    }

    it("has a recorded drawing for every case", () => {
        expect(existsSync(FIXTURE)).toBe(true);
        const recorded = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
        const expected = [...Object.keys(LINE_CASES).map((title) => `LineChart: ${title}`), ...Object.keys(BAR_CASES).map((title) => `BarChart: ${title}`)];
        expect(Object.keys(recorded).sort()).toEqual(expected.sort());
        for (const html of Object.values(recorded)) expect(html).toContain("<figure");
    });

    const recorded = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>) : {};
    /* All the cases are rendered once, before the comparisons, with time of their own: twenty-four charts
       take a while on a machine that is running other suites, and that is not what any one comparison measures. */
    let now: Record<string, string> = {};
    beforeAll(() => {
        now = drawn();
    }, 120_000);
    it.each(Object.keys(recorded))("%s is drawn as it was", (title) => {
        expect(now[title]).toBe(recorded[title]);
    });
});
