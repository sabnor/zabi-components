// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Sparkline from "../src/components/atoms/Sparkline.svelte";
import BarChart from "../src/components/molecules/BarChart.svelte";
import LineChart from "../src/components/molecules/LineChart.svelte";
import PieChart from "../src/components/molecules/PieChart.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("charts (server render)", () => {
    it("LineChart is drawn on the server at a width that scales, with its table", () => {
        const { body } = renderOnServer(LineChart, {
            props: { label: "Rätt svar", xLabels: ["a", "b"], series: [{ name: "Lag", points: [1, 2] }] },
        });
        expect(body).toContain('viewBox="0 0 600 240"');
        expect(body).toMatch(/<path[^>]*class="line[^"]*"[^>]*d="M/);
        expect(body).toContain("<table");
        expect(body).toContain("Rätt svar");
        expect(body).not.toContain("NaN");
    });

    it("BarChart, PieChart and Sparkline are drawn on the server", () => {
        const data = [
            { label: "a", value: 3 },
            { label: "b", value: 1 },
        ];
        const bar = renderOnServer(BarChart, { props: { label: "Staplar", data } }).body;
        expect(bar.match(/class="bar/g)).toHaveLength(2);
        const pie = renderOnServer(PieChart, { props: { label: "Delar", data, locale: "en" } }).body;
        expect(pie.match(/class="slice/g)).toHaveLength(2);
        expect(pie).toContain("75%");
        const spark = renderOnServer(Sparkline, { props: { points: [1, 2, 3], label: "Upp" } }).body;
        expect(spark).toContain('role="img"');
        expect(spark).toContain('aria-label="Upp"');
        for (const body of [bar, pie, spark]) expect(body).not.toContain("NaN");
    });

    it("LineChart sends its reference line, its dashed series and its labelled point, and says them outside the drawing", () => {
        const { body } = renderOnServer(LineChart, {
            props: {
                label: "Cash",
                locale: "en",
                xLabels: ["a", "b", "c"],
                series: [{ name: "Expected", points: [5, 1, 4] }, { name: "Worst", points: [5, 0, 2], dashed: true }],
                references: [{ value: 3, label: "Floor" }],
                annotations: [{ series: "Expected", index: 1, label: "Lowest" }],
            },
        });
        expect(body.match(/class="line[^"]*dashed/g)).toHaveLength(2);
        expect(body).toMatch(/<line class="reference/);
        expect(body).toMatch(/<circle class="note-ring/);
        expect(body).toMatch(/<li>Floor: 3<\/li>/);
        expect(body).toMatch(/<th[^>]*scope="col"[^>]*>Note<\/th>/);
        expect(body).toContain("Expected: Lowest");
        expect(body).not.toContain("NaN");
    });

    it("BarChart sends its lying bars, its baseline and its marks, mirrored when the chart itself says rtl", () => {
        const props = {
            label: "Spent",
            locale: "en",
            orientation: "horizontal" as const,
            baseline: { value: 3000, label: "Limit" },
            compareTitle: "Last month",
            data: [{ label: "Groceries", value: 3400, compare: 3100 }, { label: "Rent", value: 2600 }],
        };
        const ltr = renderOnServer(BarChart, { props }).body;
        expect(ltr.match(/class="bar/g)).toHaveLength(2);
        expect(ltr.match(/<path class="mark/g)).toHaveLength(2);
        expect(ltr).toMatch(/<li>Limit: 3,000<\/li>/);
        expect(ltr).toMatch(/<th[^>]*scope="col"[^>]*>Last month<\/th>/);
        // More than the limit runs right of the middle of the 600 px the server draws at.
        expect(ltr).toMatch(/class="bar[^"]*"[^>]*d="M300 \d+h\d/);
        const rtl = renderOnServer(BarChart, { props: { ...props, dir: "rtl" } }).body;
        expect(rtl).toMatch(/class="bar[^"]*"[^>]*d="M300 \d+h-\d/);
        for (const body of [ltr, rtl]) expect(body).not.toContain("NaN");
    });

    it("BarChart sends the estimated part of a bar, and nothing of it without one", () => {
        const data = [{ label: "Mon", value: 8 }, { label: "Tue", value: 10, estimated: 4 }];
        for (const orientation of ["vertical", "horizontal"] as const) {
            const { body } = renderOnServer(BarChart, { props: { label: "Sold", locale: "en", orientation, data } });
            expect(body.match(/<path class="estimate[^"]*"[^>]*><title>/g)).toHaveLength(1);
            expect(body).toContain("<title>Tue: 10, Estimated part: 4</title>");
            expect(body).toMatch(/<th[^>]*scope="col"[^>]*>Estimated part<\/th>/);
            expect(body).not.toContain("NaN");
            const none = renderOnServer(BarChart, { props: { label: "Sold", locale: "en", orientation, data: data.map(({ label, value }) => ({ label, value })) } }).body;
            expect(none).not.toMatch(/estimate|<mask|Estimated/);
        }
    });
});
