import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { formFields } from "./fixtures/form-fields";

/**
 * tests/fixtures/form-fields.ts lists every field, and the tests of what
 * all fields share read it. This reads the sources: a component that takes
 * `error` or `required` as a field does, and is not in the table, fails
 * here, so a new field cannot miss those tests.
 */

const componentsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/components");

/** Not exported from the package: what the fields are built from. Tested through them. */
const INTERNAL = new Set(["SelectionControl", "TemporalField"]);

const sources = ["atoms", "molecules", "organisms"].flatMap((layer) =>
    fs
        .readdirSync(path.join(componentsDir, layer))
        .filter((file) => file.endsWith(".svelte"))
        .map((file) => ({ name: file.slice(0, -7), text: fs.readFileSync(path.join(componentsDir, layer, file), "utf-8") })),
);

const listed = (flag: "error" | "required") => new Set(formFields.filter((field) => field[flag]).map((field) => field.source ?? field.name));

describe("the table of form fields", () => {
    it("has every component whose error prop is a FieldError", () => {
        const taking = sources.filter((source) => /\berror\?: FieldError;/.test(source.text) && !INTERNAL.has(source.name)).map((source) => source.name);
        expect(taking.length).toBeGreaterThan(15);
        expect(taking.filter((name) => !listed("error").has(name))).toEqual([]);
    });

    it("has every component whose required prop is a FieldRequired", () => {
        const taking = sources.filter((source) => /\brequired\?: FieldRequired;/.test(source.text) && !INTERNAL.has(source.name)).map((source) => source.name);
        expect(taking.length).toBeGreaterThan(15);
        expect(taking.filter((name) => !listed("required").has(name))).toEqual([]);
        expect([...listed("required")].filter((name) => !taking.includes(name))).toEqual([]);
    });

    it("no field types error as a plain string, or required as a plain boolean beside an error", () => {
        const plain = sources.filter((source) => /\berror\?: string;/.test(source.text)).map((source) => source.name);
        expect(plain).toEqual([]);
        const boolean = sources
            .filter((source) => /\berror\?: FieldError;/.test(source.text) && /^\s*required\?: boolean;/m.test(source.text))
            .map((source) => source.name);
        // FormField's `required?: boolean` is what it hands its control, which is a native attribute.
        expect(boolean).toEqual(["FormField"]);
    });
});
