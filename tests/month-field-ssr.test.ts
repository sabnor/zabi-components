// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import MonthField from "../src/components/atoms/MonthField.svelte";
import MonthHarness from "./fixtures/MonthHarness.svelte";

/**
 * Compiled for the server, with no `document` or `navigator`: MonthField
 * leaves the server as a native month input, which works and submits with no
 * script at all, and asks neither for a language nor the clock for a month.
 * The sheet and its grid are not in the markup until the page has run.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
});

const inputOf = (body: string) => /<input[^>]*>/.exec(body)?.[0] ?? "";

describe("MonthField on the server", () => {
    it("renders a native month input with its value, name, limits, label, hint and error", () => {
        expect(typeof document).toBe("undefined");
        const { body } = renderOnServer(MonthHarness, {
            props: { initialValue: "2026-10", hint: "A hint.", error: "An error.", min: "2026-01", max: "2027-12", required: true },
        });
        const input = inputOf(body);
        expect(input).toContain('type="month"');
        expect(input).toContain('value="2026-10"');
        expect(input).toContain('min="2026-01"');
        expect(input).toContain('max="2027-12"');
        expect(input).toContain('name="expires"');
        expect(input).toContain("required");
        expect(input).toContain('aria-invalid="true"');
        const id = /\sid="([^"]+)"/.exec(input)?.[1];
        expect(body).toMatch(new RegExp(`<label[^>]*for="${id}"[^>]*>Expires`));
        expect(input).toContain(`aria-describedby="${id}-hint ${id}-message"`);
        expect(body).toContain("A hint.");
        expect(body).toContain("An error.");
    });

    it("is one input and nothing else: no hidden twin, no sheet, no grid", () => {
        const { body } = renderOnServer(MonthHarness, { props: { initialValue: "2026-10", locale: "sv" } });
        expect(body.match(/<input/g)).toHaveLength(1);
        const input = inputOf(body);
        // In sight and in the tab order: it is the control until the page has run.
        expect(input).not.toContain("aria-hidden");
        expect(input).not.toContain("tabindex");
        expect(input).not.toContain("data-temporal-native");
        expect(body).not.toContain('role="dialog"');
        expect(body).not.toContain('role="grid"');
        expect(body).not.toContain("data-month");
        expect(body).not.toContain("aria-haspopup");
    });

    it("says what may be typed where the browser shows a month input as text", () => {
        const input = inputOf(renderOnServer(MonthField, { props: { label: "Expires" } }).body);
        const pattern = /pattern="([^"]+)"/.exec(input)?.[1];
        expect(pattern).toBeTruthy();
        const typed = new RegExp(`^(?:${pattern})$`);
        expect(typed.test("2026-10")).toBe(true);
        expect(typed.test("2026-01")).toBe(true);
        expect(typed.test("2026-13")).toBe(false);
        expect(typed.test("2026-00")).toBe(false);
        expect(typed.test("2026-1")).toBe(false);
        expect(typed.test("October 2026")).toBe(false);
    });

    it("renders an empty field as empty, in the placeholder colour", () => {
        const input = inputOf(renderOnServer(MonthHarness, { props: {} }).body);
        expect(input).toContain('value=""');
        expect(input).toContain("data-empty");
        expect(input).toMatch(/\stext-input-placeholder[\s"]/);
    });

    it("renders disabled and readonly on the input", () => {
        expect(inputOf(renderOnServer(MonthHarness, { props: { disabled: true } }).body)).toMatch(/\sdisabled/);
        expect(inputOf(renderOnServer(MonthHarness, { props: { readonly: true, initialValue: "2026-10" } }).body)).toMatch(/\sreadonly/);
    });

    it("gives an undefined bound value the empty string", () => {
        const input = inputOf(renderOnServer(MonthField, { props: { label: "Expires", value: undefined } }).body);
        expect(input).toContain('value=""');
    });

    it("is byte for byte the same whatever the server's day, zone and language: nothing to mismatch on hydration", () => {
        const render = () => renderOnServer(MonthHarness, { props: { initialValue: "2026-10", min: "2026-01" } }).body;
        vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-31T23:30:00Z") });
        vi.stubEnv("TZ", "Pacific/Kiritimati");
        vi.stubEnv("LANG", "sv_SE.UTF-8");
        const east = render();
        vi.setSystemTime(new Date("2031-07-01T00:30:00Z"));
        vi.stubEnv("TZ", "Pacific/Pago_Pago");
        vi.stubEnv("LANG", "en_US.UTF-8");
        const west = render();
        // The ids count on from one render to the next; nothing else may differ.
        const withoutIds = (body: string) => body.replace(/-ssr-\d+/g, "");
        expect(withoutIds(west)).toBe(withoutIds(east));
        // And no month is written out as text: the input holds the value, the browser shows it.
        expect(east).not.toMatch(/October|oktober/i);
    });

    it("takes the label from a FormField around it", () => {
        const { body } = renderOnServer(MonthHarness, { props: { inFormField: true, initialValue: "2026-10" } });
        const input = inputOf(body);
        expect(input).toContain('type="month"');
        const id = /\sid="([^"]+)"/.exec(input)?.[1];
        expect(body).toMatch(new RegExp(`<label[^>]*for="${id}"`));
    });
});
