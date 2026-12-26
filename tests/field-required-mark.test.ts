import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { fieldRequiredState } from "../src/components/util/field";
import CodeField from "../src/components/atoms/CodeField.svelte";
import Rating from "../src/components/atoms/Rating.svelte";
import FileUpload from "../src/components/molecules/FileUpload.svelte";
import SegmentedControl from "../src/components/molecules/SegmentedControl.svelte";
import ChipGroupProbe from "./fixtures/ChipGroupProbe.svelte";
import { formFields } from "./fixtures/form-fields";

/**
 * `required="mark"` on every field that takes `required`: the field says it
 * is required (the asterisk where it draws one, and `aria-required`), and
 * nothing checks it. No native `required` attribute, so a form that is not
 * `novalidate` is sent as it is and the app's own validation answers.
 *
 * `required` (true) is as it was: tests/required-marker.test.ts and each
 * field's own tests.
 */

const ASTERISK = "after:content-['*'_/_'']";

let mounted: ReturnType<typeof mount> | undefined;

afterEach(() => {
    if (mounted) void unmount(mounted);
    mounted = undefined;
    document.body.innerHTML = "";
});

function show(component: Component<any>, props: Record<string, unknown>): HTMLFormElement {
    if (mounted) void unmount(mounted);
    document.body.innerHTML = "<form></form>";
    const form = document.body.querySelector("form")!;
    mounted = mount(component, { target: form, props: { ...props } });
    flushSync();
    return form;
}

/** Whether the field draws the asterisk: the `::after` of its label, or FormField's own character. */
const drawsAsterisk = (form: HTMLElement) =>
    [...form.querySelectorAll("[class]")].some((element) => element.getAttribute("class")!.includes(ASTERISK)) ||
    [...form.querySelectorAll('span[aria-hidden="true"]')].some((element) => element.textContent === "*");

describe("fieldRequiredState", () => {
    it.each([
        [true, { marked: true, enforced: true }],
        ["mark", { marked: true, enforced: false }],
        [false, { marked: false, enforced: false }],
        [undefined, { marked: false, enforced: false }],
        [null, { marked: false, enforced: false }],
    ] as const)("%s", (given, state) => {
        expect(fieldRequiredState(given)).toEqual(state);
    });
});

describe.each(formFields.filter((field) => field.required).map((field) => [field.name, field] as const))('%s: required="mark"', (_name, field) => {
    it("has no native required attribute, and the word mark is in no attribute", () => {
        const form = show(field.component, { ...field.props, required: "mark" });
        expect(form.querySelector("[required]")).toBeNull();
        expect(form.innerHTML).not.toMatch(/="mark"/);
    });

    it("does not hold the form: the form is valid with nothing filled in", async () => {
        const form = show(field.component, { ...field.props, required: "mark" });
        // What a field sets after it is mounted (a custom validity, a required of its own).
        await new Promise((resolve) => setTimeout(resolve));
        flushSync();
        expect(form.checkValidity()).toBe(true);
        expect(form.querySelector('[role="alert"]')).toBeNull();
        expect(form.querySelector("[required]")).toBeNull();
    });

    it.runIf(field.nativeRequired)("required (true) still has the native attribute", async () => {
        const form = show(field.component, { ...field.props, required: true });
        await new Promise((resolve) => setTimeout(resolve));
        flushSync();
        expect(form.querySelector("[required]")).not.toBeNull();
    });

    it.runIf(field.ariaRequired)('says aria-required="true"', () => {
        const form = show(field.component, { ...field.props, required: "mark" });
        expect(form.querySelectorAll('[aria-required="true"]').length).toBeGreaterThan(0);
    });

    it("draws the asterisk where required (true) does, and nowhere else", () => {
        const marked = drawsAsterisk(show(field.component, { ...field.props, required: "mark" }));
        const native = drawsAsterisk(show(field.component, { ...field.props, required: true }));
        const neither = drawsAsterisk(show(field.component, { ...field.props }));
        expect(native).toBe(field.asterisk);
        expect(marked).toBe(field.asterisk);
        expect(neither).toBe(false);
    });
});

describe('FileUpload: required="mark"', () => {
    it("says required in the name of the input, which takes no aria-required", () => {
        const form = show(FileUpload, { label: "Outline", required: "mark" });
        const input = form.querySelector<HTMLInputElement>('input[type="file"]')!;
        expect(input.hasAttribute("aria-required")).toBe(false);
        const name = input
            .getAttribute("aria-labelledby")!
            .split(" ")
            .map((id) => document.getElementById(id)?.textContent?.trim());
        expect(name).toEqual(["Outline", "(required)"]);
    });

    it("required (true) names the input by its label alone", () => {
        const form = show(FileUpload, { label: "Outline", required: true });
        const input = form.querySelector<HTMLInputElement>('input[type="file"]')!;
        expect(input.getAttribute("aria-labelledby")!.split(" ")).toHaveLength(1);
        expect(form.querySelector("span.sr-only")).toBeNull();
    });

    it("keeps the files that passed, as a required field does", () => {
        const form = show(FileUpload, { label: "Outline", required: "mark" });
        const input = form.querySelector<HTMLInputElement>('input[type="file"]')!;
        Object.defineProperty(input, "files", { configurable: true, value: [new File(["a"], "a.pdf", { type: "application/pdf" })] });
        input.dispatchEvent(new Event("change", { bubbles: true }));
        flushSync();
        expect(form.querySelector("[data-file-upload-names]")?.textContent?.trim()).toBe("a.pdf");
    });
});

describe("Rating and ChipGroup: the asterisk is on the label that is shown", () => {
    it.each(["mark", true] as const)("Rating, required=%s: on its label, with an empty alternative text so the name stays the word", (required) => {
        const form = show(Rating, { label: "Score", name: "score", required });
        const label = [...form.querySelectorAll("span")].find((element) => element.textContent?.trim() === "Score")!;
        expect(label.className).toContain(ASTERISK);
        expect(label.className).toContain("after:text-error");
        expect(label.textContent?.trim()).toBe("Score");
        expect(form.querySelector('[role="radiogroup"]')!.getAttribute("aria-labelledby")).toBe(label.id);
    });

    it("Rating with its label hidden, or read-only, draws none", () => {
        expect(drawsAsterisk(show(Rating, { label: "Score", name: "score", required: "mark", hideLabel: true }))).toBe(false);
        expect(drawsAsterisk(show(Rating, { label: "Score", value: 3, required: "mark", readonly: true }))).toBe(false);
    });

    it.each(["mark", true] as const)("a radio ChipGroup, required=%s: on its shown label", (required) => {
        const form = show(ChipGroupProbe, { type: "radio", name: "plan", required });
        const label = [...form.querySelectorAll("span")].find((element) => element.textContent?.trim() === "Plan")!;
        expect(label.className).toContain(ASTERISK);
        expect(label.textContent?.trim()).toBe("Plan");
        expect(form.querySelector('[role="radiogroup"]')!.getAttribute("aria-required")).toBe("true");
    });

    it("a ChipGroup whose label is not shown draws none, and neither does a checkbox ChipGroup, which cannot be required", () => {
        expect(drawsAsterisk(show(ChipGroupProbe, { type: "radio", name: "plan", required: "mark", showLabel: false }))).toBe(false);
        expect(drawsAsterisk(show(ChipGroupProbe, { type: "checkbox", name: "plan", required: "mark" }))).toBe(false);
    });

    it("SegmentedControl has no label that is shown: aria-required, and no asterisk", () => {
        const form = show(SegmentedControl, { label: "Size", name: "size", options: [{ value: "a", label: "Alpha" }], required: "mark" });
        expect(form.querySelector('[role="radiogroup"]')!.getAttribute("aria-required")).toBe("true");
        expect(drawsAsterisk(form)).toBe(false);
    });
});

describe("CodeField: the asterisk", () => {
    it("is on the label, also when the label is hidden from the screen", () => {
        const form = show(CodeField, { name: "code", required: true, labelHidden: true });
        const label = form.querySelector("label")!;
        expect(label.className).toContain(ASTERISK);
        expect(label.className).toContain("sr-only");
        expect(label.textContent?.trim()).toBe("Verification code");
    });
});
