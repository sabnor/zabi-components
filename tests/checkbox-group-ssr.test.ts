// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import CheckboxGroup from "../src/components/molecules/CheckboxGroup.svelte";

/**
 * CheckboxGroup compiled for the server, with no `document`: what is ticked,
 * required and described has to be right in the markup, before any script.
 * The shared Vitest config resolves `svelte` with the `browser` condition, so
 * the server runtime is named by path.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta", description: "Second" },
    { value: "c", label: "Gamma", disabled: true },
];

const body = (props: Record<string, unknown>) => renderOnServer(CheckboxGroup as never, { props: { options, ...props } as never }).body;
const ids = (markup: string) => [...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
// Up to the tag's own end: the input's classes have a `>` in them.
const inputs = (markup: string) => [...markup.matchAll(/<input\b.*?\/>/gs)].map((match) => match[0]);
const fieldset = (markup: string) => /<fieldset\b[^>]*>/.exec(markup)![0];
const attribute = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const has = (tag: string, name: string) => new RegExp(`\\s${name}(?:=|\\s|>|/)`).test(tag);

describe("CheckboxGroup on the server", () => {
    it("renders a fieldset with its legend and one checkbox per option, none ticked", () => {
        expect(typeof document).toBe("undefined");
        const markup = body({ legend: "Letters", name: "letters" });
        expect(markup).toMatch(/<fieldset[^>]*>.*<legend[^>]*>\s*Letters\s*<\/legend>/s);
        expect(inputs(markup)).toHaveLength(3);
        for (const input of inputs(markup)) {
            expect(attribute(input, "type")).toBe("checkbox");
            expect(attribute(input, "name")).toBe("letters");
            expect(has(input, "checked")).toBe(false);
        }
        expect(inputs(markup).map((input) => attribute(input, "value"))).toEqual(["a", "b", "c"]);
        expect(inputs(markup).map((input) => has(input, "disabled"))).toEqual([false, false, true]);
    });

    it("ticks the value, and the default when there is none, in the first byte", () => {
        expect(inputs(body({ legend: "Letters", value: ["b"] })).map((input) => has(input, "checked"))).toEqual([false, true, false]);
        expect(inputs(body({ legend: "Letters", defaultValue: ["a", "b"] })).map((input) => has(input, "checked"))).toEqual([true, true, false]);
        expect(inputs(body({ legend: "Letters", value: undefined })).some((input) => has(input, "checked"))).toBe(false);
    });

    it("every id in aria-describedby is in the markup, hint before error, and the boxes are invalid", () => {
        const markup = body({ legend: "Letters", hint: "Pick any", error: "Pick at least one" });
        const listed = (attribute(fieldset(markup), "aria-describedby") ?? "").split(" ").filter(Boolean);
        expect(listed).toHaveLength(2);
        expect(listed[0].endsWith("-hint")).toBe(true);
        expect(listed[1].endsWith("-message")).toBe(true);
        for (const id of listed) expect(ids(markup)).toContain(id);
        expect(markup).toMatch(/role="alert"/);
        expect(attribute(fieldset(markup), "data-invalid")).toBe("true");
        expect(inputs(markup).map((input) => attribute(input, "aria-invalid"))).toEqual(["true", "true", "true"]);
        // An option's description stays on its own box.
        const described = attribute(inputs(markup)[1], "aria-describedby")!;
        expect(described).toMatch(/-description$/);
        expect(ids(markup)).toContain(described);
    });

    it("without a hint or an error there is no description and nothing invalid", () => {
        const markup = body({ legend: "Letters" });
        expect(has(fieldset(markup), "aria-describedby")).toBe(false);
        expect(markup).not.toContain("data-invalid");
        expect(markup).not.toContain("aria-invalid");
        expect(markup).not.toContain("required");
    });

    it("required is on the boxes that can be ticked, so a form holds before any script", () => {
        const named = inputs(body({ legend: "Letters", name: "letters", required: true }));
        expect(named.map((input) => has(input, "required"))).toEqual([true, true, false]);
        expect(named.some((input) => has(input, "aria-required"))).toBe(false);
        const met = inputs(body({ legend: "Letters", name: "letters", required: true, value: ["a"] }));
        expect(met.some((input) => has(input, "required"))).toBe(false);
        const unnamed = inputs(body({ legend: "Letters", required: true }));
        expect(unnamed.some((input) => has(input, "required"))).toBe(false);
        expect(unnamed.map((input) => attribute(input, "aria-required"))).toEqual(["true", "true", undefined]);
    });

    it("max disables what is not ticked", () => {
        const markup = inputs(body({ legend: "Letters", max: 1, value: ["b"] }));
        expect(markup.map((input) => has(input, "disabled"))).toEqual([true, false, true]);
    });

    it("is named by aria-label without a legend", () => {
        const markup = body({ "aria-label": "Letters" });
        expect(attribute(fieldset(markup), "aria-label")).toBe("Letters");
        expect(markup).not.toContain("<legend");
    });
});
