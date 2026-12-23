import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { firstFieldError } from "../src/components/util/field";
import { formFields } from "./fixtures/form-fields";

// The tests run as a dev build. `build.dev` lets one test be a production build.
const build = vi.hoisted(() => ({ dev: true }));
vi.mock("../src/components/util/app-shell", async (original) => ({
    ...(await original<typeof import("../src/components/util/app-shell")>()),
    isDevBuild: () => build.dev,
}));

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

/**
 * What is not a text or a list of texts. Untyped code passes these: the
 * object Superforms gives for a nested field (`{ _errors: [...] }`), `true`
 * from `error={!!problem}`, a number. `for … of` on one of them threw
 * "error is not iterable" while the field rendered, which is a blank page in
 * the browser and a 500 from the server.
 */
describe("firstFieldError: a value that is neither a text nor a list", () => {
    const warn = () => vi.spyOn(console, "warn").mockImplementation(() => {});

    afterEach(() => {
        build.dev = true;
        vi.restoreAllMocks();
    });

    it.each([
        ["the object of a nested field", { _errors: [FIRST] }, "an object"],
        ["an empty object", {}, "an object"],
        ["true", true, "true"],
        ["a number", 3, "a number"],
        ["a function", () => FIRST, "a function"],
        ["a Set, which can be iterated and is not a list", new Set([FIRST]), "an object"],
    ])("%s is no error, and a dev build says what the prop takes", (_name, given, kind) => {
        const spy = warn();
        expect(firstFieldError(given as never)).toBe("");
        expect(spy).toHaveBeenCalledTimes(1);
        const text = String(spy.mock.calls[0][0]);
        expect(text).toContain("[zabi-components]");
        expect(text).toContain('"error"');
        expect(text).toContain(kind);
        expect(text).toContain("a text or a list of texts");
    });

    it.each([
        ["false", false],
        ["0", 0],
        ["NaN", Number.NaN],
    ])("%s is no error and is not warned about: it is what no error looks like in untyped code", (_name, given) => {
        const spy = warn();
        expect(firstFieldError(given as never)).toBe("");
        expect(spy).not.toHaveBeenCalled();
    });

    it.each([
        ["a list with an object in it", [{ message: FIRST }, SECOND], SECOND],
        ["a list with undefined, null and a number first", [undefined, null, 4, FIRST], FIRST],
        ["a list of objects only", [{ message: FIRST }], ""],
        ["a list with true", [true, FIRST], FIRST],
    ])("%s: only its texts count", (_name, given, shown) => {
        const spy = warn();
        expect(firstFieldError(given as never)).toBe(shown);
        expect(spy).not.toHaveBeenCalled();
    });

    it("a production build says nothing", () => {
        build.dev = false;
        const spy = warn();
        expect(firstFieldError({ _errors: [FIRST] } as never)).toBe("");
        expect(firstFieldError(true as never)).toBe("");
        expect(spy).not.toHaveBeenCalled();
    });
});

describe.each(formFields.filter((field) => field.error).map((field) => [field.name, field] as const))("%s: an error that is not a text or a list", (_name, field) => {
    afterEach(() => vi.restoreAllMocks());

    it.each([
        ["an object", { _errors: [FIRST] }],
        ["true", true],
    ])("%s renders as no error", (_kind, given) => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const none = markup(field.component, { ...field.props });
        const odd = markup(field.component, { ...field.props, error: given });
        expect(odd).toBe(none);
        expect(document.body.querySelector('[role="alert"]')).toBeNull();
        expect(document.body.querySelector('[aria-invalid="true"], [data-invalid="true"]')).toBeNull();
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
