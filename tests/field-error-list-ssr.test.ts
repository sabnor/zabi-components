// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import { formFields } from "./fixtures/form-fields";

/**
 * `error` as a list, rendered on the server: the first message is in the
 * first byte, with the same marks as for a string, and an empty list is no
 * error. See tests/field-error-list.test.ts.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const FIRST = "Enter an email address.";
const SECOND = "Use 80 characters or fewer.";

/** The body, with the counter in each server id replaced by its order of appearance. */
function body(component: unknown, props: Record<string, unknown>): string {
    const seen = new Map<string, string>();
    return renderOnServer(component as never, { props: props as never }).body.replace(/-ssr-\d+/g, (id) => {
        if (!seen.has(id)) seen.set(id, `-ssr-n${seen.size}`);
        return seen.get(id)!;
    });
}

describe.each(formFields.filter((field) => field.error).map((field) => [field.name, field] as const))("%s on the server: error as a list", (_name, field) => {
    it("a list renders as its first message does", () => {
        expect(typeof document).toBe("undefined");
        const fromString = body(field.component, { ...field.props, error: FIRST });
        const fromList = body(field.component, { ...field.props, error: [FIRST, SECOND] });
        expect(fromString).toContain(FIRST);
        expect(fromList).toBe(fromString);
        expect(fromList).not.toContain(SECOND);
    });

    it("an empty list renders as no error does", () => {
        const none = body(field.component, { ...field.props });
        const empty = body(field.component, { ...field.props, error: [] });
        expect(empty).toBe(none);
        expect(empty).not.toMatch(/role="alert"|aria-invalid="true"|data-invalid="true"/);
    });
});

/**
 * A value that is neither a text nor a list of texts threw "error is not
 * iterable" while the field rendered: a 500 for the whole page. It is no
 * error now. See tests/field-error-list.test.ts for the warning.
 */
describe.each(formFields.filter((field) => field.error).map((field) => [field.name, field] as const))("%s on the server: an error that is not a text or a list", (_name, field) => {
    it.each([
        ["the object of a nested field", { _errors: [FIRST] }],
        ["true", true],
        ["a list of objects", [{ message: FIRST }]],
    ])("%s renders as no error does", (_kind, given) => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        try {
            const none = body(field.component, { ...field.props });
            const odd = body(field.component, { ...field.props, error: given });
            expect(odd).toBe(none);
            expect(odd).not.toContain(FIRST);
            expect(odd).not.toMatch(/role="alert"|aria-invalid="true"|data-invalid="true"/);
        } finally {
            warn.mockRestore();
        }
    });
});
