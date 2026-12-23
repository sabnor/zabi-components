import { cleanup, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import CheckboxGroup from "../src/components/molecules/CheckboxGroup.svelte";
import CheckboxGroupHarness from "./fixtures/CheckboxGroupHarness.svelte";

/**
 * CheckboxGroup (G16): a fieldset of Checkboxes that holds the ticked values
 * as an array, the sibling of RadioGroup. Its hint, error and required are in
 * tests/group-field-states.test.ts with the other groups'.
 */

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
    { value: "c", label: "Gamma" },
];

const boxes = () => screen.getAllByRole("checkbox") as HTMLInputElement[];
const box = (name: string) => screen.getByRole("checkbox", { name, exact: true }) as HTMLInputElement;
const state = () => JSON.parse(screen.getByTestId("state").textContent ?? "null");

describe("CheckboxGroup: markup", () => {
    it("is a fieldset named by its legend, with one native checkbox per option", () => {
        const { container } = render(CheckboxGroup, { props: { legend: "Letters", options } });
        const group = screen.getByRole("group", { name: "Letters" });
        expect(group.tagName).toBe("FIELDSET");
        expect(group.querySelector("legend")?.textContent?.trim()).toBe("Letters");
        expect(group.hasAttribute("role")).toBe(false);
        expect(boxes().map((input) => input.value)).toEqual(["a", "b", "c"]);
        expect(boxes().every((input) => input.type === "checkbox" && input.labels?.length === 1)).toBe(true);
        expect(container.querySelectorAll("fieldset")).toHaveLength(1);
    });

    it("takes `label` for the legend, as RadioGroup does, and `legend` wins", () => {
        render(CheckboxGroup, { props: { label: "Letters", options } });
        expect(screen.getByRole("group", { name: "Letters" })).toBeTruthy();
        cleanup();
        render(CheckboxGroup, { props: { label: "Other", legend: "Letters", options } });
        expect(screen.getByRole("group", { name: "Letters" })).toBeTruthy();
    });

    it("is named by aria-label when there is no legend, and draws none", () => {
        const { container } = render(CheckboxGroup, { props: { "aria-label": "Letters", options } });
        expect(screen.getByRole("group", { name: "Letters" })).toBeTruthy();
        expect(container.querySelector("legend")).toBeNull();
    });

    it("hands other attributes and the class to the fieldset", () => {
        render(CheckboxGroup, { props: { legend: "Letters", options, id: "letters", "data-testid": "letters", class: "mt-4" } });
        const group = screen.getByTestId("letters");
        expect(group.tagName).toBe("FIELDSET");
        expect(group.id).toBe("letters");
        expect(group.className.split(/\s+/)).toContain("mt-4");
    });

    it("names a box by its label and describes it by its description", () => {
        render(CheckboxGroup, {
            props: { legend: "Theme", options: [{ value: "a", label: "Follow the phone", description: "Light by day" }, { value: "b", label: "Light" }] },
        });
        const described = box("Follow the phone");
        const description = screen.getByText("Light by day");
        expect(description.getAttribute("aria-hidden")).toBe("true");
        expect(described.getAttribute("aria-describedby")).toBe(description.id);
        expect(box("Light").hasAttribute("aria-describedby")).toBe(false);
    });

    it("reads spoken words for a description in its place", () => {
        render(CheckboxGroup, {
            props: { legend: "Days", options: [{ value: "a", label: "Bar Kaja", description: "tis, ons", descriptionSpoken: "tisdagar och onsdagar" }] },
        });
        const spoken = document.getElementById(box("Bar Kaja").getAttribute("aria-describedby")!)!;
        expect(spoken.textContent).toBe("tisdagar och onsdagar");
        expect(spoken.hidden).toBe(true);
    });

    it("each box is the 44px target on a coarse pointer, as a Checkbox is", () => {
        render(CheckboxGroup, { props: { legend: "Letters", options } });
        for (const input of boxes()) {
            const own = input.className.split(/\s+/);
            expect(own).not.toContain("sr-only");
            expect(own).toEqual(expect.arrayContaining(["pointer-coarse:size-[44px]", "pointer-coarse:top-1/2", "pointer-coarse:left-1/2"]));
            expect(input.closest("label")!.className.split(/\s+/)).toContain("pointer-coarse:min-h-11");
        }
    });
});

describe("CheckboxGroup: value", () => {
    it("starts empty, and `undefined` goes back through the binding as an empty array", () => {
        render(CheckboxGroupHarness);
        expect(state()).toEqual([]);
        expect(boxes().some((input) => input.checked)).toBe(false);
    });

    it("ticks what the value holds", () => {
        render(CheckboxGroup, { props: { legend: "Letters", options, value: ["b", "c"] } });
        expect(boxes().map((input) => input.checked)).toEqual([false, true, true]);
    });

    it("starts from defaultValue while the value is undefined, and not otherwise", () => {
        render(CheckboxGroup, { props: { legend: "Letters", options, defaultValue: ["c"] } });
        expect(boxes().map((input) => input.checked)).toEqual([false, false, true]);
        cleanup();
        render(CheckboxGroup, { props: { legend: "Letters", options, defaultValue: ["c"], value: ["a"] } });
        expect(boxes().map((input) => input.checked)).toEqual([true, false, false]);
    });

    it("a press adds and removes the option, in the order ticked, and reports one detail object", async () => {
        const user = userEvent.setup();
        const onchange = vi.fn();
        render(CheckboxGroupHarness, { props: { onchange } });
        await user.click(box("Wednesday"));
        expect(state()).toEqual(["wed"]);
        expect(onchange).toHaveBeenLastCalledWith({ value: ["wed"] });
        await user.click(screen.getByText("Monday"));
        expect(state()).toEqual(["wed", "mon"]);
        expect(onchange).toHaveBeenLastCalledWith({ value: ["wed", "mon"] });
        await user.click(box("Wednesday"));
        expect(state()).toEqual(["mon"]);
        expect(onchange).toHaveBeenCalledTimes(3);
        expect(onchange.mock.calls.every((call) => call.length === 1)).toBe(true);
    });

    it("follows the value when the parent sets it, without reporting a change", async () => {
        const user = userEvent.setup();
        const onchange = vi.fn();
        render(CheckboxGroupHarness, { props: { onchange } });
        await user.click(screen.getByRole("button", { name: "Set Wednesday" }));
        expect(boxes().map((input) => input.checked)).toEqual([false, false, true, false]);
        await user.click(screen.getByRole("button", { name: "Clear" }));
        expect(state()).toEqual([]);
        expect(boxes().some((input) => input.checked)).toBe(false);
        expect(onchange).not.toHaveBeenCalled();
    });

    it("reports nothing when it is only shown", async () => {
        const onchange = vi.fn();
        render(CheckboxGroupHarness, { props: { value: ["mon"], onchange } });
        // Past the moment a Checkbox would report a choice it adopted.
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(onchange).not.toHaveBeenCalled();
        expect(state()).toEqual(["mon"]);
    });

    it("keeps a value that has no option", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness, { props: { value: ["gone"] } });
        await user.click(box("Monday"));
        expect(state()).toEqual(["gone", "mon"]);
    });
});

describe("CheckboxGroup: keyboard", () => {
    it("every box is a Tab stop and Space toggles it: no roving focus", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness);
        expect(boxes().every((input) => input.tabIndex === 0)).toBe(true);
        await user.tab();
        expect(document.activeElement).toBe(box("Monday"));
        await user.keyboard(" ");
        await user.tab();
        expect(document.activeElement).toBe(box("Tuesday"));
        await user.tab();
        await user.keyboard(" ");
        expect(state()).toEqual(["mon", "wed"]);
        // An arrow key is not a way to move or to choose here.
        await user.keyboard("{ArrowUp}");
        expect(document.activeElement).toBe(box("Wednesday"));
        expect(state()).toEqual(["mon", "wed"]);
        // The disabled box is skipped.
        await user.tab();
        expect(document.activeElement).toBe(screen.getByRole("button", { name: "Reset" }));
    });
});

describe("CheckboxGroup: in a form", () => {
    const submitted = () => new FormData(screen.getByTestId("form") as HTMLFormElement).getAll("days");

    it("submits one field per ticked option under the name", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness, { props: { value: ["tue"] } });
        expect(boxes().every((input) => input.name === "days")).toBe(true);
        expect(submitted()).toEqual(["tue"]);
        await user.click(box("Monday"));
        expect(submitted()).toEqual(["mon", "tue"]);
    });

    it("submits nothing without a name", () => {
        render(CheckboxGroupHarness, { props: { value: ["tue"], name: "" } });
        expect([...new FormData(screen.getByTestId("form") as HTMLFormElement).keys()]).toEqual([]);
    });

    it("a form reset empties the value", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness);
        await user.click(box("Monday"));
        expect(state()).toEqual(["mon"]);
        await user.click(screen.getByRole("button", { name: "Reset" }));
        await tick();
        await tick();
        expect(state()).toEqual([]);
        expect(boxes().some((input) => input.checked)).toBe(false);
    });
});

describe("CheckboxGroup: disabled", () => {
    it("disables every box and says so on the group", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness, { props: { disabled: true, value: ["mon"] } });
        expect(screen.getByRole("group", { name: "Days" }).getAttribute("aria-disabled")).toBe("true");
        expect(boxes().every((input) => input.disabled)).toBe(true);
        await user.click(screen.getByText("Wednesday"));
        expect(state()).toEqual(["mon"]);
        expect(new FormData(screen.getByTestId("form") as HTMLFormElement).getAll("days")).toEqual([]);
    });

    it("disables one option and leaves the rest", () => {
        render(CheckboxGroupHarness);
        expect(screen.getByRole("group", { name: "Days" }).hasAttribute("aria-disabled")).toBe(false);
        expect(boxes().map((input) => input.disabled)).toEqual([false, false, false, true]);
    });
});

describe("CheckboxGroup: min and max", () => {
    const form = () => screen.getByTestId("form") as HTMLFormElement;

    it("required holds the form until one box is ticked, whichever it is", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness, { props: { required: true } });
        expect(form().checkValidity()).toBe(false);
        // The disabled option is not asked for.
        expect(boxes().map((input) => input.required)).toEqual([true, true, true, false]);
        await user.click(box("Wednesday"));
        expect(boxes().some((input) => input.required)).toBe(false);
        expect(form().checkValidity()).toBe(true);
        await user.click(box("Wednesday"));
        expect(form().checkValidity()).toBe(false);
    });

    it("mounted, a named group asks natively and no longer says aria-required; ticked enough, neither", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness, { props: { required: true } });
        await tick();
        expect(boxes().map((input) => input.required)).toEqual([true, true, true, false]);
        expect(boxes().some((input) => input.hasAttribute("aria-required"))).toBe(false);
        await user.click(box("Monday"));
        expect(boxes().some((input) => input.required || input.hasAttribute("aria-required"))).toBe(false);
    });

    it("min asks for that many", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness, { props: { min: 2 } });
        await user.click(box("Monday"));
        expect(form().checkValidity()).toBe(false);
        expect(box("Monday").required).toBe(false);
        expect(box("Tuesday").required).toBe(true);
        await user.click(box("Tuesday"));
        expect(form().checkValidity()).toBe(true);
    });

    it("without a name the boxes say required and hold no form", () => {
        render(CheckboxGroupHarness, { props: { required: true, name: "" } });
        expect(boxes().some((input) => input.required)).toBe(false);
        expect(boxes().map((input) => input.getAttribute("aria-required"))).toEqual(["true", "true", "true", null]);
        expect(form().checkValidity()).toBe(true);
    });

    it("max disables the boxes that are not ticked once it is reached, and frees them again", async () => {
        const user = userEvent.setup();
        render(CheckboxGroupHarness, { props: { max: 2 } });
        await user.click(box("Monday"));
        expect(boxes().map((input) => input.disabled)).toEqual([false, false, false, true]);
        await user.click(box("Tuesday"));
        expect(boxes().map((input) => input.disabled)).toEqual([false, false, true, true]);
        expect(state()).toEqual(["mon", "tue"]);
        await user.click(box("Monday"));
        expect(boxes().map((input) => input.disabled)).toEqual([false, false, false, true]);
    });

    it("neither is there without the props", () => {
        const { container } = render(CheckboxGroupHarness);
        expect(container.querySelector("[required]")).toBeNull();
        expect(container.querySelector("[aria-required]")).toBeNull();
    });
});

describe("CheckboxGroup: two options with one value", () => {
    const twice = [
        { value: "a", label: "Alpha" },
        { value: "a", label: "Alpha again" },
        { value: "b", label: "Beta" },
    ];

    it("renders every option, says so once in a dev build, and does not throw when the options change", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const { rerender } = render(CheckboxGroup, { props: { legend: "Letters", options: twice } });
        expect(boxes()).toHaveLength(3);
        const said = warn.mock.calls.map((call) => String(call[0])).filter((message) => message.includes("CheckboxGroup"));
        expect(said).toHaveLength(1);
        expect(said[0]).toContain('"a"');
        await rerender({ legend: "Letters", options: [...twice].reverse() });
        expect(boxes()).toHaveLength(3);
        await rerender({ legend: "Letters", options: [...twice, { value: "b", label: "Beta again" }] });
        expect(boxes()).toHaveLength(4);
    });

    it("says nothing when every value is its own", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(CheckboxGroup, { props: { legend: "Letters", options } });
        expect(warn.mock.calls.filter((call) => String(call[0]).includes("CheckboxGroup"))).toHaveLength(0);
    });
});

describe("the option types are exported with the component", () => {
    it("from the package entry and from the molecules entry", async () => {
        const read = async (file: string) => (await import("node:fs")).readFileSync(file, "utf-8");
        for (const file of ["src/components/index.ts", "src/components/molecules/index.ts"]) {
            const code = await read(file);
            for (const name of ["CheckboxGroupOption", "CheckboxGroupChangeDetail", "RadioGroupOption", "RadioGroupOptionState"]) {
                expect(code, `${file}: ${name}`).toMatch(new RegExp(`export type \\{[^}]*\\b${name}\\b[^}]*\\}`));
            }
        }
    });
});

/**
 * At `max` the boxes that are not ticked are disabled. Nothing said why, so
 * the group says it, in words the app can replace (D5): a sentence under the
 * options, part of the group's description, there while the limit holds a
 * box back.
 */
describe("CheckboxGroup: why the rest are disabled at max", () => {
    const hintOf = (group: HTMLElement) =>
        (group.getAttribute("aria-describedby") ?? "")
            .split(" ")
            .filter(Boolean)
            .map((id) => document.getElementById(id)?.textContent?.replace(/\s+/g, " ").trim());

    it("says the limit while it holds a box back, in the description of the group, and stops when one is unticked", async () => {
        const user = userEvent.setup();
        render(CheckboxGroup, { props: { legend: "Letters", options, max: 2 } });
        const group = screen.getByRole("group", { name: "Letters" });
        expect(group.hasAttribute("aria-describedby")).toBe(false);
        expect(group.textContent).not.toContain("You can choose up to");
        await user.click(box("Alpha"));
        expect(group.textContent).not.toContain("You can choose up to");
        await user.click(box("Beta"));
        expect(hintOf(group)).toEqual(["You can choose up to 2."]);
        // Not an alert: it is read with the group, not shouted as a box is ticked.
        expect(group.querySelector('[role="alert"]')).toBeNull();
        await user.click(box("Beta"));
        expect(group.hasAttribute("aria-describedby")).toBe(false);
        expect(group.textContent).not.toContain("You can choose up to");
    });

    it("comes after the hint of the app, in the same description, and beside an error", async () => {
        render(CheckboxGroup, { props: { legend: "Letters", options, max: 1, value: ["a"], hint: "Pick your favourite." } });
        const group = screen.getByRole("group", { name: "Letters" });
        expect(hintOf(group)).toEqual(["Pick your favourite. You can choose up to 1."]);
        cleanup();
        render(CheckboxGroup, { props: { legend: "Letters", options, max: 1, value: ["a"], error: "Too many." } });
        const said = hintOf(screen.getByRole("group", { name: "Letters" }));
        expect(said).toContain("You can choose up to 1.");
        expect(said.join(" ")).toContain("Too many.");
    });

    it("is not said when the limit holds nothing back: every box is ticked, or the rest were disabled anyway", () => {
        const two = options.slice(0, 2);
        render(CheckboxGroup, { props: { legend: "Letters", options: two, max: 2, value: two.map((option) => option.value) } });
        expect(screen.getByRole("group", { name: "Letters" }).textContent).not.toContain("You can choose up to");
        cleanup();
        // Gamma is disabled by the app: the limit of two disables nothing more.
        const lastOff = [...two, { value: "c", label: "Gamma", disabled: true }];
        render(CheckboxGroup, { props: { legend: "Letters", options: lastOff, max: 2, value: ["a", "b"] } });
        expect(screen.getByRole("group", { name: "Letters" }).textContent).not.toContain("You can choose up to");
        cleanup();
        render(CheckboxGroup, { props: { legend: "Letters", options, max: 1, value: ["a"], disabled: true } });
        expect(screen.getByRole("group", { name: "Letters" }).textContent).not.toContain("You can choose up to");
    });

    it("the words are the app's: from strings, as a function of the limit; an empty string says nothing", () => {
        render(CheckboxGroup, {
            props: { legend: "Letters", options, max: 1, value: ["a"], strings: { maxHint: (max: number) => `Högst ${max}.` } },
        });
        const group = screen.getByRole("group", { name: "Letters" });
        expect(hintOf(group)).toEqual(["Högst 1."]);
        expect(group.textContent).not.toContain("You can choose");
        cleanup();
        render(CheckboxGroup, { props: { legend: "Letters", options, max: 1, value: ["a"], strings: { maxHint: () => "" } } });
        expect(screen.getByRole("group", { name: "Letters" }).hasAttribute("aria-describedby")).toBe(false);
    });

    it("a sentence that is not a function (a JSON locale, a JavaScript caller) is shown as it is, and does not throw", () => {
        const withHint = (maxHint: unknown) => {
            cleanup();
            render(CheckboxGroup, {
                props: { legend: "Letters", options, max: 1, value: ["a"], strings: { maxHint } as never },
            });
            return screen.getByRole("group", { name: "Letters" });
        };
        expect(hintOf(withHint("Högst en."))).toEqual(["Högst en."]);
        // Nothing to say: no hint, and nothing for the group to be described by.
        expect(withHint("").hasAttribute("aria-describedby")).toBe(false);
        // `null` is no sentence either. It never reaches the page as "null".
        const withNull = withHint(null);
        expect(withNull.textContent).not.toContain("null");
        // The boxes still work: the limit holds, whatever the words are.
        expect((screen.getByRole("checkbox", { name: "Beta" }) as HTMLInputElement).disabled).toBe(true);
    });
});
