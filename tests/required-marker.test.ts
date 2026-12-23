import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Input from "../src/components/atoms/Input.svelte";
import Select from "../src/components/atoms/Select.svelte";
import Textarea from "../src/components/atoms/Textarea.svelte";
import CheckboxGroup from "../src/components/molecules/CheckboxGroup.svelte";
import RadioGroup from "../src/components/molecules/RadioGroup.svelte";
import Fixture from "./fixtures/RequiredInFormField.svelte";

afterEach(cleanup);

describe.each([
    ["Input", Input],
    ["Textarea", Textarea],
] as const)("%s required marker", (_name, Component) => {
    it("draws the asterisk with the label's ::after, keeping its text and the name", () => {
        const { container } = render(Component as typeof Input, { label: "Email", required: true });
        const label = container.querySelector("label")!;
        expect(label.textContent).toBe("Email");
        expect(label.className).toContain("after:content-['*'_/_'']");
        expect(label.className).toContain("after:text-error");
        expect(screen.getByLabelText("Email")).toBeTruthy();
        expect(screen.getByRole("textbox", { name: "Email" })).toBeTruthy();
        expect((screen.getByRole("textbox") as HTMLInputElement).required).toBe(true);
    });

    it("has none when not required", () => {
        const { container } = render(Component as typeof Input, { label: "Email" });
        expect(container.querySelector("label")!.className).not.toContain("after:content");
    });

    it("has none without a label of its own", () => {
        const { container } = render(Component as typeof Input, { label: "Email", hideLabel: true, required: true });
        expect(container.querySelector("label")).toBeNull();
        expect(container.textContent).not.toContain("*");
    });
});

/**
 * A required Select says so to the eye as a required Input does. Before
 * 10.0.0 its label had no asterisk: in a form of required fields it read as
 * the one that could be left empty.
 */
describe("Select required marker", () => {
    const options = [{ value: "a", label: "A" }];

    it("draws Input's asterisk on its label, keeping its text and the name", () => {
        const { container } = render(Select, { label: "Session", options, required: true });
        const label = container.querySelector("label")!;
        expect(label.textContent).toBe("Session");
        expect(label.className).toContain("after:content-['*'_/_'']");
        expect(label.className).toContain("after:text-error");
        expect(screen.getByRole("combobox", { name: "Session" }).getAttribute("aria-required")).toBe("true");
    });

    it("has none when not required", () => {
        const { container } = render(Select, { label: "Session", options });
        expect(container.querySelector("label")!.className).not.toContain("after:content");
    });
});

describe.each(["input", "textarea"] as const)("a %s inside FormField", (kind) => {
    it("shows only FormField's marker", () => {
        const { container } = render(Fixture, { kind });
        const stars = [...container.querySelectorAll("span")].filter((span) => span.textContent === "*");
        expect(stars).toHaveLength(1);
        expect(screen.getByRole("textbox", { name: /^Email/ })).toBeTruthy();
    });
});

/**
 * A required group says so to the eye as a required field does: the asterisk
 * of Input, drawn by the legend's `::after` with an empty alternative text,
 * so the legend's text and the group's name stay the words alone.
 */
describe.each([
    ["CheckboxGroup", CheckboxGroup, "group"],
    ["RadioGroup", RadioGroup, "radiogroup"],
] as const)("%s required marker", (_name, Component, role) => {
    const options = [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta" },
    ];

    it("draws Input's asterisk on the legend, keeping its text and the name of the group", () => {
        const input = render(Input, { label: "Email", required: true });
        const mark = input.container
            .querySelector("label")!
            .className.split(/\s+/)
            .filter((name) => name.startsWith("after:"))
            .sort();
        cleanup();
        const { container } = render(Component as typeof CheckboxGroup, { legend: "Letters", options, required: true });
        const legend = container.querySelector("legend")!;
        expect(legend.textContent!.trim()).toBe("Letters");
        expect(legend.className.split(/\s+/).filter((name) => name.startsWith("after:")).sort()).toEqual(mark);
        expect(mark).toContain("after:content-['*'_/_'']");
        expect(screen.getByRole(role, { name: "Letters" })).toBeTruthy();
        expect(container.textContent).not.toContain("*");
    });

    it("has none when not required", () => {
        const { container } = render(Component as typeof CheckboxGroup, { legend: "Letters", options });
        expect(container.querySelector("legend")!.className).not.toContain("after:");
    });

    it("has none without a legend", () => {
        const { container } = render(Component as typeof CheckboxGroup, { "aria-label": "Letters", options, required: true });
        expect(container.querySelector("legend")).toBeNull();
        expect(container.textContent).not.toContain("*");
    });
});

describe("CheckboxGroup required marker with min", () => {
    const options = [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta" },
    ];
    it("a min of one or more is required too; a min of zero is not", () => {
        const some = render(CheckboxGroup, { legend: "Letters", options, min: 1 });
        expect(some.container.querySelector("legend")!.className).toContain("after:content-['*'_/_'']");
        cleanup();
        const none = render(CheckboxGroup, { legend: "Letters", options, min: 0 });
        expect(none.container.querySelector("legend")!.className).not.toContain("after:");
    });
});
