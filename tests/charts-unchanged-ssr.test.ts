// @vitest-environment node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { render as renderOnServer } from "svelte/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

import BarChart from "../src/components/molecules/BarChart.svelte";
import LineChart from "../src/components/molecules/LineChart.svelte";
import { BAR_CASES, LINE_CASES } from "./fixtures/chart-cases.js";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

/**
 * The server's half of `charts-unchanged.test.ts`: the HTML each case is
 * sent as, compared with what the 9.x component sent
 * (`fixtures/charts-before-10-ssr.json`). The comments Svelte writes for
 * hydration are left out, as a new block adds one whether it is drawn or
 * not; the elements, attributes and text are compared to the byte.
 */

const FIXTURE = resolve(__dirname, "fixtures/charts-before-10-ssr.json");

const normalise = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "");

const sent = () => {
    const out: Record<string, string> = {};
    for (const [Chart, name, cases] of [
        [LineChart, "LineChart", LINE_CASES],
        [BarChart, "BarChart", BAR_CASES],
    ] as const) {
        for (const [title, props] of Object.entries(cases)) {
            out[`${name}: ${title}`] = normalise(renderOnServer(Chart as typeof LineChart, { props: props as never }).body);
        }
    }
    return out;
};

describe("LineChart and BarChart without the props 10.0 added (server render)", () => {
    if (process.env.RECORD_CHARTS === "1") {
        it("records the fixture", () => {
            writeFileSync(FIXTURE, `${JSON.stringify(sent(), null, 1)}\n`);
        });
        return;
    }

    const recorded = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>) : {};

    it("has a recorded page for every case", () => {
        const expected = [...Object.keys(LINE_CASES).map((title) => `LineChart: ${title}`), ...Object.keys(BAR_CASES).map((title) => `BarChart: ${title}`)];
        expect(Object.keys(recorded).sort()).toEqual(expected.sort());
        for (const html of Object.values(recorded)) expect(html).toContain("<figure");
    });

    /* All the cases are rendered once, before the comparisons, with time of their own: twenty-four charts
       take a while on a machine that is running other suites, and that is not what any one comparison measures. */
    let now: Record<string, string> = {};
    beforeAll(() => {
        now = sent();
    }, 120_000);
    it.each(Object.keys(recorded))("%s is sent as it was", (title) => {
        expect(now[title]).toBe(recorded[title]);
    });
});
