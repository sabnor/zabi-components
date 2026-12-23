import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { firstFieldError } from "../src/components/util/field";
import { formFields } from "./fixtures/form-fields";

/**
 * `error` takes one message or a list of them, on every field. A validation
 * library gives a list for each field (every rule that failed); a field
 * shows one message, the first. So `error={["A", "B"]}` is `error="A"`, and
 * `error={[]}` is no error: the same markup, whatever the field marks itself
 * invalid with.
 */

const FIRST = "Enter an email address.";
const SECOND = "Use 80 characters or fewer.";

let mounted: ReturnType<typeof mount> | undefined;

afterEach(() => {
    if (mounted) void unmount(mounted);
    mounted = undefined;
    document.body.innerHTML = "";
});

/** The markup of a field. Its ids are made from `Math.random`, which counts here, so two renders of one field have the same ids. */
function markup(component: Component<any>, props: Record<string, unknown>): string {
    if (mounted) void unmount(mounted);
    document.body.innerHTML = "";
    let calls = 0;
    const random = vi.spyOn(Math, "random").mockImplementation(() => ((calls += 1) % 1000) / 1000 + 0.0001);
    try {
        mounted = mount(component, { target: document.body, props: { ...props } });
        flushSync();
    } finally {
        random.mockRestore();
    }
    return document.body.innerHTML;
}

describe("firstFieldError", () => {
    it.each([
        ["a string", FIRST, FIRST],
        ["a list", [FIRST, SECOND], FIRST],
        ["a list that starts with an empty string", ["", SECOND], SECOND],
        ["an empty list", [], ""],
        ["an empty string", "", ""],
        ["undefined", undefined, ""],
        ["null", null, ""],
    ] as const)("%s", (_name, given, shown) => {
        expect(firstFieldError(given as never)).toBe(shown);
    });
});

describe.each(formFields.filter((field) => field.error).map((field) => [field.name, field] as const))("%s: error as a list", (_name, field) => {
    it("a list shows its first message, exactly as that string does", () => {
        const fromString = markup(field.component, { ...field.props, error: FIRST });
        const fromList = markup(field.component, { ...field.props, error: [FIRST, SECOND] });
        expect(fromString).toContain(FIRST);
        expect(fromList).toBe(fromString);
        expect(fromList).not.toContain(SECOND);
    });

    it("an empty list is no error, exactly as no prop is", () => {
        const none = markup(field.component, { ...field.props });
        const empty = markup(field.component, { ...field.props, error: [] });
        expect(empty).toBe(none);
        expect(document.body.querySelector('[role="alert"]')).toBeNull();
        expect(document.body.querySelector('[aria-invalid="true"], [data-invalid="true"]')).toBeNull();
    });

    it("a hint stays beside the first message", () => {
        const fromString = markup(field.component, { ...field.props, hint: "Help.", description: "Help.", error: FIRST });
        const fromList = markup(field.component, { ...field.props, hint: "Help.", description: "Help.", error: [FIRST, SECOND] });
        expect(fromList).toBe(fromString);
    });
});
