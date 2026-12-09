// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import NumberField from "../src/components/atoms/NumberField.svelte";
import { formatNumber } from "../src/components/util/number-field";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const NBSP = " ";
const inputOf = (body: string) => /<input[^>]*data-number-field[^>]*>/.exec(body)?.[0] ?? "";

describe("NumberField (server render)", () => {
    it("is one named text input that shows the number the way the locale writes it", () => {
        const { body } = renderOnServer(NumberField, {
            props: { label: "Belopp", name: "amount", value: 1234.5, locale: "sv", currency: "SEK" },
        });
        const input = inputOf(body);
        expect(input).toMatch(/type="text"/);
        expect(input).toContain(`value="1${NBSP}234,50"`);
        expect(input).toMatch(/inputmode="text"/);
        expect(input).not.toMatch(/\sdir=/);
        expect(input).toContain("text-end");
        expect(input).toMatch(/autocomplete="off"/);
        expect(body).toMatch(/<label[^>]*for="([^"]+)"[^>]*>\s*Belopp/);
    });

    it("does not submit anything before the page has run: no hidden input, and no name on the text", () => {
        const { body } = renderOnServer(NumberField, { props: { name: "amount", value: 5 } });
        expect(body).not.toContain('type="hidden"');
        expect(inputOf(body)).not.toMatch(/\sname="[^"]/);
    });

    it("writes the same text the browser will: from the locale it was given, or a fixed English", () => {
        for (const locale of ["sv", "en", "de-CH", "fr", undefined, "xx-unknown"]) {
            const { body } = renderOnServer(NumberField, { props: { value: -1234567.5, locale, decimals: 2 } });
            const shown = /value="([^"]*)"/.exec(inputOf(body))?.[1];
            expect(shown, String(locale)).toBe(formatNumber(-1234567.5, { locale, decimals: 2 }));
        }
        const none = renderOnServer(NumberField, { props: { value: 1234.5 } }).body;
        expect(inputOf(none)).toContain('value="1,234.5"');
    });

    it("is empty for null", () => {
        const { body } = renderOnServer(NumberField, { props: { value: null, locale: "sv" } });
        expect(inputOf(body)).toMatch(/value=""/);
    });

    it("draws the currency code, and reads the code (the name needs Intl data the browser may have differently)", () => {
        const { body } = renderOnServer(NumberField, { props: { label: "Belopp", value: 5, locale: "sv", currency: "SEK" } });
        expect(body).toContain("data-number-unit");
        expect(body).toMatch(/aria-hidden="true">SEK</);
        expect(body).toMatch(/class="sr-only">SEK</);
        expect(inputOf(body)).toMatch(/aria-describedby="[^"]*-unit"/);
        expect(body).not.toContain("svensk krona");
    });

    it("renders the error, hint and attributes the same as Input", () => {
        const { body } = renderOnServer(NumberField, {
            props: { error: "Fel belopp", hint: "Utan moms", required: true, disabled: true, readonly: true },
        });
        const input = inputOf(body);
        expect(input).toMatch(/aria-invalid="true"/);
        expect(input).toMatch(/aria-required="true"/);
        expect(input).toMatch(/\srequired/);
        expect(input).toMatch(/disabled/);
        expect(input).toMatch(/readonly/);
        expect(body).toContain('role="alert"');
        expect(body).toContain("Fel belopp");
        expect(body).toContain("Utan moms");
    });

    it("shows no error for a number out of range before anything has been left", () => {
        const { body } = renderOnServer(NumberField, { props: { value: 500, max: 100 } });
        expect(body).not.toContain('role="alert"');
        expect(inputOf(body)).not.toMatch(/aria-invalid/);
    });

    it("takes a value that is not a number for an empty field", () => {
        const { body } = renderOnServer(NumberField, { props: { value: Number.NaN } });
        expect(inputOf(body)).toMatch(/value=""/);
        const undefinedValue = renderOnServer(NumberField, { props: {} }).body;
        expect(inputOf(undefinedValue)).toMatch(/value=""/);
    });
});
