import { cleanup, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import Rating from "../src/components/atoms/Rating.svelte";
import Toggle from "../src/components/atoms/Toggle.svelte";
import CheckboxGroup from "../src/components/molecules/CheckboxGroup.svelte";
import RadioGroup from "../src/components/molecules/RadioGroup.svelte";
import SegmentedControl from "../src/components/molecules/SegmentedControl.svelte";
import ChipGroupFieldHarness from "./fixtures/ChipGroupFieldHarness.svelte";

/**
 * `hint`, `error` and `required` on the five group and selection controls
 * that had no field state: RadioGroup, SegmentedControl, Rating, Toggle and
 * ChipGroup, and on CheckboxGroup, which came with them. The text is FieldMessages', as under Input and Checkbox, and the
 * element that has the role is the one described by it.
 */

afterEach(cleanup);

const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
];

const ERROR = "Choose one to go on.";
const HINT = "You can change this later.";

/** The ids in an element's `aria-describedby`. */
const describedBy = (element: Element) => (element.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);

/** Nothing of a field state: no text, and nothing said about one on any element. */
function expectNoFieldState(container: HTMLElement) {
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('[role="status"]')).toBeNull();
    expect(container.querySelector('[id$="-hint"]')).toBeNull();
    expect(container.querySelector('[id$="-message"]')).toBeNull();
    expect(container.querySelector("[aria-describedby]")).toBeNull();
    expect(container.querySelector("[aria-invalid]")).toBeNull();
    expect(container.querySelector("[aria-required]")).toBeNull();
    expect(container.querySelector("[required]")).toBeNull();
}

/** The error is one alert with the caller's words, and `owner` is described by it. */
function expectError(container: HTMLElement, owner: Element) {
    const alerts = container.querySelectorAll('[role="alert"]');
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent?.trim()).toBe(ERROR);
    expect(alerts[0].id).toMatch(/-message$/);
    expect(describedBy(owner)).toContain(alerts[0].id);
    return alerts[0] as HTMLElement;
}

/** The hint is one paragraph with the caller's words, not a live region, and `owner` is described by it. */
function expectHint(container: HTMLElement, owner: Element) {
    const hints = container.querySelectorAll('[id$="-hint"]');
    expect(hints).toHaveLength(1);
    expect(hints[0].textContent?.trim()).toBe(HINT);
    expect(hints[0].hasAttribute("role")).toBe(false);
    expect(hints[0].hasAttribute("aria-live")).toBe(false);
    expect(describedBy(owner)).toContain(hints[0].id);
    return hints[0] as HTMLElement;
}

describe("RadioGroup field states", () => {
    const fieldset = (container: HTMLElement) => container.querySelector("fieldset")!;

    it("adds nothing without the props, and stays a plain fieldset", () => {
        const { container } = render(RadioGroup, { props: { options, legend: "Plan", name: "plan" } });
        expectNoFieldState(container);
        expect(fieldset(container).hasAttribute("role")).toBe(false);
    });

    it("shows the error, marks the group invalid and ties the two", () => {
        const { container } = render(RadioGroup, { props: { options, legend: "Plan", error: ERROR } });
        const group = fieldset(container);
        // A fieldset's own role, `group`, does not take `aria-invalid`; `radiogroup` does.
        expect(group.getAttribute("role")).toBe("radiogroup");
        expect(group.getAttribute("aria-invalid")).toBe("true");
        const alert = expectError(container, group);
        expect(group.contains(alert)).toBe(true);
    });

    it("shows the hint and merges it after the caller's own description", () => {
        const { container } = render(RadioGroup, {
            props: { options, legend: "Plan", hint: HINT, error: ERROR, "aria-describedby": "outside" },
        });
        const group = fieldset(container);
        const hint = expectHint(container, group);
        const alert = expectError(container, group);
        expect(describedBy(group)).toEqual(["outside", hint.id, alert.id]);
    });

    it("keeps an option's own description on its radio", () => {
        const { container } = render(RadioGroup, {
            props: { options: [{ value: "a", label: "Alpha", description: "First" }], error: ERROR },
        });
        const radio = container.querySelector('input[type="radio"]')!;
        expect(describedBy(radio)).toHaveLength(1);
        expect(describedBy(radio)[0]).toMatch(/-description$/);
    });

    it("says required on the group, and on the radios when they are in a form", () => {
        const named = render(RadioGroup, { props: { options, legend: "Plan", name: "plan", required: true } });
        const group = fieldset(named.container);
        expect(group.getAttribute("role")).toBe("radiogroup");
        expect(group.getAttribute("aria-required")).toBe("true");
        expect(group.hasAttribute("aria-invalid")).toBe(false);
        const radios = [...named.container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
        expect(radios.map((radio) => radio.required)).toEqual([true, true]);
        cleanup();

        const unnamed = render(RadioGroup, { props: { options, legend: "Plan", required: true } });
        expect(fieldset(unnamed.container).getAttribute("aria-required")).toBe("true");
        expect(unnamed.container.querySelector("input[required]")).toBeNull();
    });

    it("keeps the radios when an error comes and goes", async () => {
        const { container, rerender } = render(RadioGroup, { props: { options, legend: "Plan" } });
        const before = container.querySelector("input")!;
        await rerender({ error: ERROR });
        expect(container.querySelector('[role="alert"]')).not.toBeNull();
        expect(container.querySelector("input")).toBe(before);
        await rerender({ error: "" });
        expectNoFieldState(container);
        expect(fieldset(container).hasAttribute("role")).toBe(false);
    });
});

describe("CheckboxGroup field states", () => {
    const fieldset = (container: HTMLElement) => container.querySelector("fieldset")!;
    const boxes = (container: HTMLElement) => [...container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];

    it("adds nothing without the props, and stays a plain fieldset", () => {
        const { container } = render(CheckboxGroup, { props: { options, legend: "Days", name: "days" } });
        expectNoFieldState(container);
        expect(fieldset(container).hasAttribute("role")).toBe(false);
        expect(container.querySelector("[data-invalid]")).toBeNull();
    });

    it("shows the error, ties it to the group and marks every box invalid", () => {
        const { container } = render(CheckboxGroup, { props: { options, legend: "Days", error: ERROR } });
        const group = fieldset(container);
        // A fieldset is a `group`, which takes no `aria-invalid`, and there is no role for it to
        // become as RadioGroup does: the boxes, whose role takes it, say it.
        expect(group.hasAttribute("role")).toBe(false);
        expect(group.hasAttribute("aria-invalid")).toBe(false);
        expect(group.getAttribute("data-invalid")).toBe("true");
        expect(boxes(container).map((box) => box.getAttribute("aria-invalid"))).toEqual(["true", "true"]);
        const alert = expectError(container, group);
        expect(group.contains(alert)).toBe(true);
    });

    it("shows the hint and merges it after the caller's own description", () => {
        const { container } = render(CheckboxGroup, {
            props: { options, legend: "Days", hint: HINT, error: ERROR, "aria-describedby": "outside" },
        });
        const group = fieldset(container);
        const hint = expectHint(container, group);
        const alert = expectError(container, group);
        expect(describedBy(group)).toEqual(["outside", hint.id, alert.id]);
    });

    it("keeps an option's own description on its box", () => {
        const { container } = render(CheckboxGroup, {
            props: { options: [{ value: "a", label: "Alpha", description: "First" }], error: ERROR },
        });
        const box = boxes(container)[0];
        expect(describedBy(box)).toHaveLength(1);
        expect(describedBy(box)[0]).toMatch(/-description$/);
    });

    it("says required on the boxes while none is ticked: natively in a form, by ARIA outside one", async () => {
        const named = render(CheckboxGroup, { props: { options, legend: "Days", name: "days", required: true } });
        const group = fieldset(named.container);
        // `aria-required` is not an attribute of the `group` role.
        expect(group.hasAttribute("aria-required")).toBe(false);
        expect(group.hasAttribute("role")).toBe(false);
        expect(named.container.querySelector("[aria-invalid]")).toBeNull();
        expect(boxes(named.container).map((box) => box.required)).toEqual([true, true]);
        expect(named.container.querySelector("input[aria-required]")).toBeNull();
        boxes(named.container)[1].click();
        await tick();
        expect(boxes(named.container).map((box) => box.required)).toEqual([false, false]);
        cleanup();

        const unnamed = render(CheckboxGroup, { props: { options, legend: "Days", required: true } });
        expect(fieldset(unnamed.container).hasAttribute("aria-required")).toBe(false);
        expect(unnamed.container.querySelector("input[required]")).toBeNull();
        expect(boxes(unnamed.container).map((box) => box.getAttribute("aria-required"))).toEqual(["true", "true"]);
        boxes(unnamed.container)[0].click();
        await tick();
        expect(unnamed.container.querySelector("input[aria-required]")).toBeNull();
    });

    it("keeps the boxes when an error comes and goes", async () => {
        const { container, rerender } = render(CheckboxGroup, { props: { options, legend: "Days" } });
        const before = container.querySelector("input")!;
        await rerender({ error: ERROR });
        expect(container.querySelector('[role="alert"]')).not.toBeNull();
        expect(container.querySelector("input")).toBe(before);
        await rerender({ error: "" });
        expectNoFieldState(container);
        expect(container.querySelector("[data-invalid]")).toBeNull();
    });
});

describe("SegmentedControl field states", () => {
    const group = (container: HTMLElement) => container.querySelector('[role="radiogroup"]')!;

    it("adds nothing without the props: the control is the only element", () => {
        const { container } = render(SegmentedControl, { props: { options, label: "View", name: "view" } });
        expectNoFieldState(container);
        expect(container.children).toHaveLength(1);
        expect(container.firstElementChild).toBe(group(container));
    });

    it("shows the error under the control, marks the group invalid and ties the two", () => {
        const { container } = render(SegmentedControl, {
            props: { options, label: "View", error: ERROR, class: "mine", id: "view" },
        });
        const control = group(container);
        expect(control.getAttribute("aria-invalid")).toBe("true");
        const alert = expectError(container, control);
        // The text is beside the control in a wrapper, not inside the track.
        expect(control.contains(alert)).toBe(false);
        expect(alert.parentElement).toBe(control.parentElement);
        // `class` and other attributes stay on the control.
        expect(control.classList.contains("mine")).toBe(true);
        expect(control.id).toBe("view");
    });

    it("shows the hint and merges it after the caller's own description", () => {
        const { container } = render(SegmentedControl, {
            props: { options, label: "View", hint: HINT, "aria-describedby": "outside" },
        });
        const control = group(container);
        const hint = expectHint(container, control);
        expect(describedBy(control)).toEqual(["outside", hint.id]);
        expect(control.hasAttribute("aria-invalid")).toBe(false);
        expect(container.querySelector('[role="alert"]')).toBeNull();
    });

    it("says required on the group, and on the radios when they are in a form", () => {
        const named = render(SegmentedControl, { props: { options, label: "View", name: "view", required: true } });
        expect(group(named.container).getAttribute("aria-required")).toBe("true");
        const radios = [...named.container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
        expect(radios.map((radio) => radio.required)).toEqual([true, true]);
        cleanup();

        const unnamed = render(SegmentedControl, { props: { options, label: "View", required: true } });
        expect(group(unnamed.container).getAttribute("aria-required")).toBe("true");
        expect(unnamed.container.querySelector("input[required]")).toBeNull();
    });

    it("leaves an option's own required attribute alone", () => {
        const { container } = render(SegmentedControl, {
            props: { options: [{ value: "a", label: "Alpha", attrs: { required: true } }, options[1]], label: "View" },
        });
        const radios = [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
        expect(radios.map((radio) => radio.required)).toEqual([true, false]);
    });

    it("gives focus back to the segment that had it when the error goes and comes", async () => {
        const { container, rerender } = render(SegmentedControl, {
            props: { options, label: "View", value: "b", error: ERROR },
        });
        container.querySelector<HTMLInputElement>('input[value="b"]')!.focus();
        await rerender({ error: "" });
        await tick();
        expectNoFieldState(container);
        expect(document.activeElement).toBe(container.querySelector('input[value="b"]'));
        expect(container.querySelector<HTMLInputElement>('input[value="b"]')!.checked).toBe(true);

        await rerender({ error: ERROR });
        await tick();
        expect(document.activeElement).toBe(container.querySelector('input[value="b"]'));
        expectError(container, group(container));
    });
});

describe("Rating field states", () => {
    const group = (container: HTMLElement) => container.querySelector('[role="radiogroup"]')!;

    it("adds nothing without the props", () => {
        const { container } = render(Rating, { props: { label: "Quiz", name: "quiz", clearable: true } });
        expectNoFieldState(container);
    });

    it("shows the error, marks the group invalid and ties the two", () => {
        const { container } = render(Rating, { props: { label: "Quiz", error: ERROR } });
        const stars = group(container);
        expect(stars.getAttribute("aria-invalid")).toBe("true");
        const alert = expectError(container, stars);
        // Outside the group, which holds only radios, and inside the rating.
        expect(stars.contains(alert)).toBe(false);
        expect(container.querySelector(".rating")!.contains(alert)).toBe(true);
    });

    it("shows the hint, with and without a clear button and a shown value", () => {
        for (const props of [{}, { clearable: true, showValue: true, value: 3 }]) {
            const { container } = render(Rating, { props: { label: "Quiz", hint: HINT, ...props } });
            const stars = group(container);
            const hint = expectHint(container, stars);
            expect(describedBy(stars)).toEqual([hint.id]);
            expect(stars.hasAttribute("aria-invalid")).toBe(false);
            cleanup();
        }
    });

    it("lists the hint before the error", () => {
        const { container } = render(Rating, { props: { label: "Quiz", hint: HINT, error: ERROR } });
        const stars = group(container);
        expect(describedBy(stars)).toEqual([expectHint(container, stars).id, expectError(container, stars).id]);
    });

    it("says required on the group, and on the radios when they are in a form", () => {
        const named = render(Rating, { props: { label: "Quiz", name: "quiz", required: true } });
        expect(group(named.container).getAttribute("aria-required")).toBe("true");
        const radios = [...named.container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
        expect(radios).toHaveLength(5);
        expect(radios.every((radio) => radio.required)).toBe(true);
        cleanup();

        const unnamed = render(Rating, { props: { label: "Quiz", required: true } });
        expect(group(unnamed.container).getAttribute("aria-required")).toBe("true");
        expect(unnamed.container.querySelector("input[required]")).toBeNull();
    });

    it("keeps the stars when an error comes and goes", async () => {
        const { container, rerender } = render(Rating, { props: { label: "Quiz", clearable: true, value: 2 } });
        const star = container.querySelector<HTMLInputElement>('input[value="2"]')!;
        star.focus();
        await rerender({ error: ERROR });
        expectError(container, group(container));
        expect(container.querySelector('input[value="2"]')).toBe(star);
        expect(document.activeElement).toBe(star);
        await rerender({ error: "" });
        expectNoFieldState(container);
        expect(document.activeElement).toBe(star);
    });

    it("shows no field state on a score, which is not a field", () => {
        for (const props of [{ readonly: true }, { compact: true }]) {
            const { container } = render(Rating, {
                props: { label: "Quiz", value: 3, hint: HINT, error: ERROR, required: true, ...props },
            });
            expectNoFieldState(container);
            expect(container.textContent).not.toContain(ERROR);
            expect(container.textContent).not.toContain(HINT);
            cleanup();
        }
    });
});

describe("Toggle field states", () => {
    const button = (container: HTMLElement) => container.querySelector('[role="switch"]')!;

    it("adds nothing without the props", () => {
        const { container } = render(Toggle, { props: { label: "Notifications", name: "notify" } });
        expectNoFieldState(container);
        expect(container.firstElementChild!.classList.contains("flex")).toBe(true);
        expect(container.firstElementChild!.classList.contains("grid")).toBe(false);
    });

    it("shows the error, marks the switch invalid and ties the two", () => {
        const { container } = render(Toggle, { props: { label: "Terms", error: ERROR, class: "mine" } });
        const control = button(container);
        expect(control.getAttribute("aria-invalid")).toBe("true");
        const alert = expectError(container, control);
        // Still one host element, with the caller's class, and the text inside it.
        expect(container.children).toHaveLength(1);
        expect(container.firstElementChild!.classList.contains("mine")).toBe(true);
        expect(container.firstElementChild!.contains(alert)).toBe(true);
        expect(control.contains(alert)).toBe(false);
        expect(container.querySelector("label")!.contains(alert)).toBe(false);
    });

    it("lists the caller's ids, the description, the hint and the error, in that order", () => {
        const { container } = render(Toggle, {
            props: {
                id: "terms",
                label: "Terms",
                description: "Read them first",
                hint: HINT,
                error: ERROR,
                "aria-describedby": "outside",
            },
        });
        const control = button(container);
        expectHint(container, control);
        expectError(container, control);
        expect(describedBy(control)).toEqual(["outside", "terms-description", "terms-hint", "terms-message"]);
    });

    it("shows a hint alone without marking the switch invalid", () => {
        const { container } = render(Toggle, { props: { hint: HINT } });
        const control = button(container);
        expect(describedBy(control)).toEqual([expectHint(container, control).id]);
        expect(control.hasAttribute("aria-invalid")).toBe(false);
    });

    it("keeps the switch, and its focus, when an error comes and goes", async () => {
        const { container, rerender } = render(Toggle, { props: { label: "Terms" } });
        const control = button(container) as HTMLElement;
        control.focus();
        await rerender({ error: ERROR });
        expect(button(container)).toBe(control);
        expect(document.activeElement).toBe(control);
        expect(control.getAttribute("aria-invalid")).toBe("true");
        await rerender({ error: "" });
        expect(button(container)).toBe(control);
        expect(document.activeElement).toBe(control);
        expectNoFieldState(container);
    });
});

describe("ChipGroup field states", () => {
    const group = (container: HTMLElement, role = "radiogroup") => container.querySelector(`[role="${role}"]`)!;

    it("adds nothing without the props", () => {
        for (const props of [{ type: "radio" as const, name: "plan" }, { type: "checkbox" as const }, { showLabel: true }, {}]) {
            const { container } = render(ChipGroupFieldHarness, { props });
            expectNoFieldState(container);
            cleanup();
        }
    });

    it("shows the error of a radio group, marks it invalid and ties the two", () => {
        const { container } = render(ChipGroupFieldHarness, { props: { type: "radio", error: ERROR } });
        const chips = group(container);
        expect(chips.getAttribute("aria-invalid")).toBe("true");
        const alert = expectError(container, chips);
        // After the group, not in it: the group is the row of chips.
        expect(chips.contains(alert)).toBe(false);
        expect(chips.nextElementSibling!.contains(alert)).toBe(true);
    });

    it("says a checkbox group's error by its description only: `group` takes no aria-invalid", () => {
        const { container } = render(ChipGroupFieldHarness, {
            props: { type: "checkbox", error: ERROR, required: true, name: "areas" },
        });
        const chips = group(container, "group");
        expectError(container, chips);
        expect(chips.hasAttribute("aria-invalid")).toBe(false);
        // Nor can it say "at least one".
        expect(chips.hasAttribute("aria-required")).toBe(false);
        expect(container.querySelector("input[required]")).toBeNull();
    });

    it("shows the hint and merges it after the caller's own description", () => {
        const { container } = render(ChipGroupFieldHarness, {
            props: { type: "radio", hint: HINT, error: ERROR, describedby: "outside" },
        });
        const chips = group(container);
        expect(describedBy(chips)).toEqual([
            "outside",
            expectHint(container, chips).id,
            expectError(container, chips).id,
        ]);
    });

    it("puts the text in the label's column when the label is shown", () => {
        const { container } = render(ChipGroupFieldHarness, {
            props: { type: "radio", showLabel: true, hint: HINT },
        });
        const chips = group(container);
        const hint = expectHint(container, chips);
        expect(container.children).toHaveLength(1);
        expect(chips.parentElement!.contains(hint)).toBe(true);
        expect(chips.getAttribute("aria-labelledby")).toBeTruthy();
    });

    it("says required on a radio group, and on its radios when they are in a form", () => {
        const named = render(ChipGroupFieldHarness, { props: { type: "radio", name: "plan", required: true } });
        expect(group(named.container).getAttribute("aria-required")).toBe("true");
        const radios = [...named.container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
        expect(radios.map((radio) => radio.required)).toEqual([true, true]);
        cleanup();

        const unnamed = render(ChipGroupFieldHarness, { props: { type: "radio", required: true } });
        expect(group(unnamed.container).getAttribute("aria-required")).toBe("true");
        expect(unnamed.container.querySelector("input[required]")).toBeNull();
    });

    it("keeps the group and its chips when an error comes and goes", async () => {
        const { container, rerender } = render(ChipGroupFieldHarness, { props: { type: "radio", name: "plan" } });
        const chips = group(container);
        const radio = container.querySelector<HTMLInputElement>('input[value="pro"]')!;
        radio.focus();
        await rerender({ error: ERROR });
        expectError(container, chips);
        expect(group(container)).toBe(chips);
        expect(container.querySelector('input[value="pro"]')).toBe(radio);
        expect(document.activeElement).toBe(radio);
        await rerender({ error: "" });
        expectNoFieldState(container);
        expect(container.querySelector('input[value="pro"]')).toBe(radio);
    });

    it("shows no text for a group inside a group", () => {
        const { container } = render(ChipGroupFieldHarness, {
            props: { nested: true, type: "radio", hint: HINT, error: ERROR },
        });
        expect(container.textContent).not.toContain(ERROR);
        expect(container.textContent).not.toContain(HINT);
        expect(container.querySelector("[aria-describedby]")).toBeNull();
        expect(container.querySelector("[aria-invalid]")).toBeNull();
    });
});
