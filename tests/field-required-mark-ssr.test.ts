// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import { formFields } from "./fixtures/form-fields";

/**
 * `required="mark"` rendered on the server: no native `required` in the
 * first byte, so a page without scripts posts the form to the action too.
 * See tests/field-required-mark.test.ts.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const body = (component: unknown, props: Record<string, unknown>) => renderOnServer(component as never, { props: props as never }).body;

describe.each(formFields.filter((field) => field.required).map((field) => [field.name, field] as const))('%s on the server: required="mark"', (_name, field) => {
    it("has no native required attribute", () => {
        expect(typeof document).toBe("undefined");
        const markup = body(field.component, { ...field.props, required: "mark" });
        expect(markup).not.toMatch(/\srequired(=|\s|>)/);
        expect(markup).not.toMatch(/="mark"/);
    });

    it.runIf(field.ariaRequired)('says aria-required="true"', () => {
        expect(body(field.component, { ...field.props, required: "mark" })).toContain('aria-required="true"');
    });

    it.runIf(field.asterisk)("draws the asterisk", () => {
        const markup = body(field.component, { ...field.props, required: "mark" });
        expect(markup.includes("after:content-[&#39;*&#39;_/_&#39;&#39;]") || markup.includes("after:content-['*'_/_'']") || markup.includes('aria-hidden="true">*<')).toBe(true);
    });
});
