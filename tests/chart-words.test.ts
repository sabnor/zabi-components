import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import ChartWordsHarness from "./fixtures/ChartWordsHarness.svelte";

/**
 * The words 10.0 gave the charts: the heading over a LineChart's notes and
 * the names of a BarChart's second value and of its estimated part. Common words, as the other
 * chart headings are: English with no provider, the provider's under one,
 * and a prop on the component over both.
 */

afterEach(cleanup);

describe("the words the new parts say", () => {
    const headings = () => [...document.querySelectorAll("th[scope=col]")].map((cell) => cell.textContent?.trim());
    const sv = { common: { chartNote: "Anmärkning", chartCompare: "Jämförelse", chartEstimated: "Varav prognos" } };

    it("are English with no provider", () => {
        render(ChartWordsHarness);
        expect(headings()).toEqual(["Month", "Cash", "Note", "Post", "Spent", "Estimated part", "Comparison"]);
        expect([...document.querySelectorAll(".key .entry")].map((entry) => entry.textContent?.trim())).toEqual(["Estimated part", "Comparison"]);
    });

    it("are the provider's words under one", () => {
        render(ChartWordsHarness, { strings: sv });
        expect(headings()).toEqual(["Month", "Cash", "Anmärkning", "Post", "Spent", "Varav prognos", "Jämförelse"]);
        expect(document.body.textContent).not.toMatch(/Note|Comparison|Estimated/);
    });

    it("a prop on the component wins over the provider", () => {
        render(ChartWordsHarness, { strings: sv, own: true });
        expect(headings()).toEqual(["Month", "Cash", "Own note", "Post", "Spent", "Own estimate", "Own comparison"]);
        expect(document.body.textContent).not.toMatch(/Anmärkning|Jämförelse|prognos/);
    });
});
