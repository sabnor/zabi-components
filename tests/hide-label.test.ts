import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Input from "../src/components/atoms/Input.svelte";
import DateField from "../src/components/atoms/DateField.svelte";
import NumberField from "../src/components/atoms/NumberField.svelte";
import Slider from "../src/components/atoms/Slider.svelte";
import Textarea from "../src/components/atoms/Textarea.svelte";
import DateInFormField from "./fixtures/DateInFormField.svelte";
import RequiredInFormField from "./fixtures/RequiredInFormField.svelte";

/** `hideLabel` hides the label and keeps the name (#29). */
afterEach(cleanup);

describe.each([["Input", Input], ["Textarea", Textarea]] as const)("%s with hideLabel", (_, Field) => {
    it("keeps the label as its name, with and without a placeholder", () => {
        render(Field as typeof Input, { props: { label: "What to do", hideLabel: true, placeholder: "Write here" } });
        expect(screen.getByRole("textbox", { name: "What to do" })).toBeTruthy();
        expect(screen.queryByText("What to do")).toBeNull();
    });

    it("leaves a name the app gives alone", () => {
        render(Field as typeof Input, { props: { label: "What to do", hideLabel: true, "aria-label": "Task" } });
        expect(screen.getByRole("textbox", { name: "Task" })).toBeTruthy();
        cleanup();
        render(Field as typeof Input, { props: { label: "What to do", hideLabel: true, "aria-labelledby": "elsewhere" } });
        expect(screen.getByRole("textbox").hasAttribute("aria-label")).toBe(false);
    });

    it("adds nothing when the label is drawn", () => {
        render(Field as typeof Input, { props: { label: "What to do" } });
        expect(screen.getByRole("textbox").hasAttribute("aria-label")).toBe(false);
    });
});

it.each(["input", "textarea"] as const)("in a FormField the %s is named by the FormField's label alone", (kind) => {
    render(RequiredInFormField, { props: { kind } });
    expect(screen.getByRole("textbox").hasAttribute("aria-label")).toBe(false);
});

it("NumberField keeps its name too", () => {
    render(NumberField, { props: { label: "Price", hideLabel: true } });
    expect(screen.getByRole("textbox", { name: "Price" })).toBeTruthy();
});

it("Slider keeps its name", () => {
    render(Slider, { props: { label: "Volume", hideLabel: true } });
    expect(screen.getByRole("slider", { name: "Volume" })).toBeTruthy();
});

it("DateField with a locale keeps its name, and in a FormField leaves it to the FormField", async () => {
    render(DateField, { props: { label: "Inner", hideLabel: true, locale: "sv" } });
    expect(await screen.findByRole("combobox", { name: "Inner" })).toBeTruthy();
    cleanup();
    render(DateInFormField);
    expect(await screen.findByRole("combobox", { name: "Outer" })).toBeTruthy();
});

it.each([
    ["aria-label", { "aria-label": "When" }],
    ["aria-labelledby", { "aria-labelledby": "when-heading" }],
])("DateField with a locale is named by the app's %s", async (_, name) => {
    const heading = document.createElement("h2");
    heading.id = "when-heading";
    heading.textContent = "When";
    document.body.append(heading);
    render(DateField, { props: { ...name, locale: "sv" } });
    expect(await screen.findByRole("combobox", { name: "When" })).toBeTruthy();
    heading.remove();
});
