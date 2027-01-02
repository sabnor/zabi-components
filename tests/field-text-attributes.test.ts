import { createRawSnippet, flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import ColorPicker from "../src/components/atoms/ColorPicker.svelte";
import Slider from "../src/components/atoms/Slider.svelte";
import ImageUpload from "../src/components/molecules/ImageUpload.svelte";
import { formFields } from "./fixtures/form-fields";

/**
 * `data-field-label`, `data-field-choice` and `data-field-hint` (THEMING.md, "The look of labels
 * and hints"): an app sets the type of every label and hint with one selector
 * each, so every field that draws one has to mark it.
 */

const HINT = "Shown on your profile";
/** Drawn beside a control and not above it: `data-field-choice`. */
const CHOICES = ["Checkbox", "Radio", "Toggle"];
const fields = [
    ...formFields.map(({ name, component, props }) => ({
        name,
        component,
        props: { ...props, ...(name === "FormField" ? { description: HINT } : { hint: HINT }) } as Record<string, unknown>,
    })),
    { name: "Slider", component: Slider, props: { label: "Volume", message: HINT } },
    { name: "Rating, read only", component: formFields.find((field) => field.name === "Rating")!.component, props: { label: "Score", readonly: true, value: 3 } },
    { name: "Rating, compact", component: formFields.find((field) => field.name === "Rating")!.component, props: { label: "Score", readonly: true, compact: true, value: 3 } },
    { name: "ImageUpload", component: ImageUpload, props: { label: "Cover" } },
    { name: "ColorPicker", component: ColorPicker, props: { label: "Colour" } },
] as { name: string; component: (typeof formFields)[number]["component"]; props: Record<string, unknown> }[];

let mounted: ReturnType<typeof mount> | undefined;
afterEach(() => {
    if (mounted) void unmount(mounted);
    mounted = undefined;
    document.body.innerHTML = "";
});

function show(component: (typeof fields)[number]["component"], props: Record<string, unknown>): HTMLElement {
    mounted = mount(component, { target: document.body, props });
    flushSync();
    return document.body;
}

const words = (element: Element) => element.textContent!.trim();

describe("data-field-label and data-field-hint", () => {
    it.each(fields.map((field) => [field.name, field] as const))("%s marks the label and the hint it draws", (name, { component, props }) => {
        const host = show(component, props);
        const labels = [...host.querySelectorAll("[data-field-label]")];
        const own = CHOICES.includes(name) ? [...host.querySelectorAll("[data-field-choice]")] : labels;
        if (CHOICES.includes(name)) expect(labels).toEqual([]);
        // SegmentedControl's `label` is its name and is not drawn.
        if (name === "SegmentedControl") expect(labels).toEqual([]);
        else expect(own.length).toBeGreaterThan(0);
        const label = props.label ?? props.legend;
        if (label && name !== "SegmentedControl") expect(own.map(words)).toContain(label);
        // Every text with a label's look is marked: a new one cannot be missed.
        for (const element of host.querySelectorAll(".text-sm.font-medium.text-label")) {
            expect(element.matches("[data-field-label], [data-field-choice]") || element.querySelector("[data-field-choice]"), element.outerHTML).toBeTruthy();
        }
        const hints = [...host.querySelectorAll("[data-field-hint]")].map(words);
        expect(hints).toEqual(Object.values(props).includes(HINT) ? [HINT] : []);
    });

    it("marks a <legend>, and the options of a group as choices", () => {
        for (const name of ["RadioGroup", "CheckboxGroup"]) {
            const field = formFields.find((entry) => entry.name === name)!;
            const host = show(field.component, field.props);
            expect(host.querySelector("legend")!.hasAttribute("data-field-label"), name).toBe(true);
            expect([...host.querySelectorAll("[data-field-choice]")].map(words), name).toEqual(["Alpha", "Beta"]);
            void unmount(mounted!);
            mounted = undefined;
            document.body.innerHTML = "";
        }
    });

    it("does not mark a description beside a checkbox or a switch, or a message with a status", () => {
        for (const name of ["Checkbox", "Toggle"]) {
            const field = formFields.find((entry) => entry.name === name)!;
            const host = show(field.component, { ...field.props, description: "More words" });
            expect(host.querySelector("[data-field-hint]"), name).toBeNull();
            expect(words(host.querySelector("[data-field-choice]")!), name).toBe(field.props.label);
            void unmount(mounted!);
            mounted = undefined;
            document.body.innerHTML = "";
        }
        const leading = createRawSnippet(() => ({ render: () => "<b>Ny</b>" }));
        const toggle = formFields.find((entry) => entry.name === "Toggle")!;
        expect(words(show(toggle.component, { ...toggle.props, leading }).querySelector("[data-field-choice]")!)).toBe("Notify");
        void unmount(mounted!);
        const host = show(Slider, { label: "Volume", message: "Too loud", variant: "error" });
        expect(host.querySelector("[data-field-hint]")).toBeNull();
    });
});
