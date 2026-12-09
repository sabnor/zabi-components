// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import DateRangeHarness from "./fixtures/DateRangeHarness.svelte";

/**
 * Compiled for the server, with no `document`: the markup must say what the
 * browser will agree with on hydration. The shared Vitest config resolves
 * `svelte` with the `browser` condition, so the server runtime is named by path.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

afterEach(() => vi.unstubAllEnvs());

const render = (props: Record<string, unknown> = {}) => renderOnServer(DateRangeHarness, { props }).body;
const inputs = (body: string) => [...body.matchAll(/<input[^>]*>/g)].map((match) => match[0]);

describe("DateRangeField on the server", () => {
    it("renders a fieldset with its legend and two native date inputs, with names, values and limits", () => {
        expect(typeof document).toBe("undefined");
        const body = render({
            initialStart: "2026-10-06",
            initialEnd: "2026-10-20",
            min: "2026-01-01",
            max: "2026-12-31",
            required: true,
        });
        expect(body).toMatch(/<fieldset[^>]*>\s*<legend[^>]*>Report period(?:<!--[^>]*-->)*<\/legend>/);
        const [start, end] = inputs(body);
        for (const input of [start, end]) {
            expect(input).toContain('type="date"');
            expect(input).toContain('min="2026-01-01"');
            expect(input).toContain('max="2026-12-31"');
            expect(input).toContain("required");
        }
        expect(start).toContain('name="from"');
        expect(start).toContain('value="2026-10-06"');
        expect(end).toContain('name="to"');
        expect(end).toContain('value="2026-10-20"');
        const ids = [start, end].map((input) => /\sid="([^"]+)"/.exec(input)?.[1]);
        expect(ids[0]).not.toBe(ids[1]);
        expect(body).toMatch(new RegExp(`<label[^>]*for="${ids[0]}"[^>]*>Start date`));
        expect(body).toMatch(new RegExp(`<label[^>]*for="${ids[1]}"[^>]*>End date`));
    });

    it("renders an open range with an empty string for what is not chosen", () => {
        const [start, end] = inputs(render({ initialStart: "2026-10-06" }));
        expect(start).toContain('value="2026-10-06"');
        expect(end).toContain('value=""');
        expect(end).not.toContain("aria-invalid");
    });

    it("says a reversed range at once: one alert, both fields invalid and described by it", () => {
        const body = render({ initialStart: "2026-10-20", initialEnd: "2026-10-06", hint: "A hint." });
        expect(body.match(/role="alert"/g)).toHaveLength(1);
        expect(body).toContain("The end date is before the start date.");
        const [start, end] = inputs(body);
        expect(start).toContain('aria-invalid="true"');
        expect(end).toContain('aria-invalid="true"');
        const fieldset = /<fieldset[^>]*>/.exec(body)![0];
        const hintId = /<p id="([^"]+)"[^>]*>A hint\./.exec(body)![1];
        const messageId = /<p id="([^"]+)"[^>]*role="alert"/.exec(body)![1];
        // The message to the two fields; the hint, once, to the group.
        expect(fieldset).toContain(`aria-describedby="${hintId}"`);
        expect(start).toContain(`aria-describedby="${hintId} ${messageId}"`);
        expect(end).toContain(`aria-describedby="${messageId}"`);
        // The values are what was entered, in the order they were entered.
        expect(start).toContain('value="2026-10-20"');
        expect(end).toContain('value="2026-10-06"');
    });

    it("draws the required marker on the legend, not on the fields", () => {
        const body = render({ required: true });
        expect(/<legend[^>]*>/.exec(body)![0]).toContain("after:content-");
        expect(/<fieldset[^>]*>/.exec(body)![0]).toContain(":after:hidden");
    });

    it("with a locale is the native inputs until the page has run: they submit without scripts", () => {
        const body = render({ locale: "sv", initialStart: "2026-10-06", initialEnd: "2026-10-20" });
        expect(body).not.toContain('aria-haspopup="dialog"');
        const [start, end] = inputs(body);
        expect(start).not.toContain("aria-hidden");
        expect(start).toContain('name="from"');
        expect(end).toContain('name="to"');
    });

    it("wraps by the width of two dates of 12rem, with no container query, and the box can shrink below its content", () => {
        const body = render();
        expect(body).not.toContain("@container");
        expect(body).toContain("flex-wrap");
        expect(body).toContain("flex-[1_1_12rem]");
        expect(/<fieldset[^>]*>/.exec(body)![0]).toMatch(/\smin-w-0[\s"]/);
    });

    it("is byte for byte the same wherever it is rendered: nothing to mismatch on hydration", () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(Date.UTC(2026, 9, 31, 23, 30)));
        const bodies = ["Europe/Stockholm", "Pacific/Auckland", "America/Los_Angeles", "UTC"].map((zone) => {
            vi.stubEnv("TZ", zone);
            return render({ initialStart: "2026-10-20", initialEnd: "2026-10-06", locale: "sv" });
        });
        const withoutIds = (body: string) => body.replace(/-ssr-\d+/g, "");
        expect(new Set(bodies.map(withoutIds)).size).toBe(1);
        vi.useRealTimers();
    });
});
