import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import DateField from "../src/components/atoms/DateField.svelte";
import Input from "../src/components/atoms/Input.svelte";
import PickerField from "../src/components/atoms/PickerField.svelte";

/**
 * docs/GAPS.md G2: a form that moves focus to its first wrong field looks for
 * `[aria-invalid="true"]`. A DateField with a `locale` is a button over a
 * hidden native input, and a button cannot be `aria-invalid`, so the search
 * went past it. The button says `data-invalid="true"`, and one selector finds
 * every field.
 */

afterEach(cleanup);

const FIRST_WRONG = '[aria-invalid="true"], [data-invalid="true"]';

describe("a picker with an error can be found", () => {
    it("PickerField marks its button, and only with an error", async () => {
        const view = render(PickerField, { props: { label: "Project", value: "Alpha" } });
        expect(document.querySelector(FIRST_WRONG)).toBeNull();
        await view.rerender({ error: "Choose a project." });
        const found = document.querySelector(FIRST_WRONG) as HTMLElement;
        expect(found.tagName).toBe("BUTTON");
        expect(found.getAttribute("aria-describedby")).toBeTruthy();
        await view.rerender({ error: "" });
        expect(document.querySelector(FIRST_WRONG)).toBeNull();
    });

    it("a DateField with a locale is found, and it is the control a user focuses", () => {
        render(DateField, { props: { label: "Start", locale: "sv", error: "Välj ett datum." } });
        const found = [...document.querySelectorAll<HTMLElement>(FIRST_WRONG)];
        expect(found).toHaveLength(1);
        expect(found[0].getAttribute("aria-haspopup")).toBe("dialog");
        found[0].focus();
        expect(document.activeElement).toBe(found[0]);
    });

    it("the same selector still finds a plain Input", () => {
        render(Input, { props: { label: "Name", error: "Enter a name." } });
        expect(document.querySelector(FIRST_WRONG)?.tagName).toBe("INPUT");
    });
});
