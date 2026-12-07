import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import NumberField from "../src/components/atoms/NumberField.svelte";
import { numberToPlain } from "../src/components/util/number-field";
import NumberFieldHarness from "./fixtures/NumberFieldHarness.svelte";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

const field = () => document.querySelector<HTMLInputElement>("input[data-number-field]")!;
const hidden = () => document.querySelector<HTMLInputElement>('input[type="hidden"]');
const out = (name: string) => screen.getByTestId(name).textContent;
const alertText = () => screen.queryByRole("alert")?.textContent?.trim() ?? null;
const form = () => screen.getByTestId("form") as HTMLFormElement;

type Harness = { setOptions(next: Record<string, unknown>): void; setValue(next: number | null): void; clear(): void };

async function putText(text: string) {
    field().focus();
    await fireEvent.input(field(), { target: { value: text } });
}

async function show(props: Record<string, unknown>) {
    const { component, unmount } = render(NumberFieldHarness, props);
    await tick();
    return { harness: component as unknown as Harness, unmount };
}

describe("a value from the app that has more digits than a number holds", () => {
    it("0.1 + 0.2 is shown as it is, stays the value, is what would be submitted, and is flagged", async () => {
        const sum = 0.1 + 0.2;
        await show({ inForm: true, initial: sum, locale: "en", decimals: 2 });
        await waitFor(() => expect(hidden()).not.toBeNull());
        expect(field().value).toBe("0.30000000000000004");
        expect(out("value")).toBe(String(sum));
        expect(hidden()!.value).toBe("0.30000000000000004");
        // Not rounded, so not changed: nobody was asked.
        expect(out("changes")).toBe("0");
        expect(field().validity.customError).toBe(true);
        expect(out("issue")).toBe("tooManyDigits");
        // The message after the field is left says what to do about it.
        await userEvent.click(field());
        await userEvent.tab();
        expect(alertText()).toBe("Use at most 15 digits in all, decimals included. Retype the amount.");
        expect(field().value).toBe("0.30000000000000004");
    });

    it("what is shown, the value and what would be submitted agree for awkward numbers", async () => {
        for (const value of [0.1 + 0.2, 1e-25, 123456789.123456789, 1e21, 2 ** 53, 1.2345678901234567e25, -0.1 - 0.2, 1 / 3]) {
            const { unmount } = await show({ inForm: true, initial: value, locale: "en", decimals: 2 });
            await waitFor(() => expect(hidden()).not.toBeNull());
            const shown = Number(field().value.replace(/,/g, ""));
            expect(shown, String(value)).toBe(value);
            expect(Number(hidden()!.value), String(value)).toBe(value);
            expect(hidden()!.value, String(value)).toBe(numberToPlain(value));
            expect(out("value")).toBe(String(value));
            unmount();
            cleanup();
        }
    });

    it("warns a developer once, and says to round", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        await show({ initial: 0.1 + 0.2, locale: "en", decimals: 2 });
        await tick();
        expect(warn).toHaveBeenCalledTimes(1);
        expect(String(warn.mock.calls[0][0])).toMatch(/NumberField.*round/s);
    });

    it("does not warn for an amount that fits, or for text the person typed", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        await show({ initial: 12.5, locale: "en" });
        await putText("1.234");
        await putText("1234567890123456");
        await tick();
        expect(warn).not.toHaveBeenCalled();
    });
});

describe("required", () => {
    it("says on the page that a number is needed once a submit was stopped, and not before", async () => {
        await show({ inForm: true, required: true });
        expect(alertText()).toBeNull();
        form().reportValidity();
        await tick();
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(alertText()).toBe("Enter a number.");
        expect(field().getAttribute("aria-describedby")).toContain("-message");
        // The browser's own required check is still the one that stops the submit.
        expect(field().validity.valueMissing).toBe(true);
        expect(field().validity.customError).toBe(false);
    });

    it("goes when a number is entered, and a message left over from text that was not one does not block the form", async () => {
        await show({ inForm: true, required: true });
        await putText("abc");
        expect(field().validity.customError).toBe(true);
        form().reportValidity();
        await tick();
        await putText("12");
        await tick();
        expect(field().validity.valid).toBe(true);
        expect(form().checkValidity()).toBe(true);
        expect(alertText()).toBeNull();
        expect(field().getAttribute("aria-invalid")).toBeNull();
    });

    it("comes back if the number is taken out again and the form is submitted again", async () => {
        await show({ inForm: true, required: true });
        form().reportValidity();
        await putText("5");
        await putText("");
        await tick();
        form().reportValidity();
        await tick();
        expect(alertText()).toBe("Enter a number.");
    });

    it("is in the words of the app", async () => {
        await show({ inForm: true, required: true, provider: true });
        form().reportValidity();
        await tick();
        expect(alertText()).toBe("Skriv ett tal.");
    });

    it("is not said for a field that is not required", async () => {
        await show({ inForm: true });
        form().reportValidity();
        await tick();
        expect(alertText()).toBeNull();
    });
});

describe("when an error is shown", () => {
    it("is only on leaving the field or a failed submit, and goes as soon as the text is right", async () => {
        await show({ inForm: true, locale: "en", min: 0, max: 100 });
        await putText("150");
        expect(alertText()).toBeNull();
        await userEvent.tab();
        expect(alertText()).toBe("Enter 100 or less.");
        await putText("50");
        expect(alertText()).toBeNull();
        expect(out("issue")).toBe("none");
    });

    it("shows no new error while typing after the first blur, though the value, the issue and the form's check follow every key", async () => {
        await show({ inForm: true, locale: "en", min: 0, max: 100 });
        await putText("150");
        await userEvent.tab();
        await putText("50");
        const user = userEvent.setup();
        await user.click(field());
        await user.clear(field());
        await user.keyboard("1");
        expect(alertText()).toBeNull();
        await user.keyboard("5");
        await user.keyboard("0");
        // 150 again, while typing: no message, but everything else knows.
        expect(alertText()).toBeNull();
        expect(out("issue")).toBe("aboveMax");
        expect(out("value")).toBe("150");
        expect(field().validity.customError).toBe(true);
        expect(form().checkValidity()).toBe(false);
        await user.keyboard("x");
        expect(alertText()).toBeNull();
        expect(out("issue")).toBe("notANumber");
        expect(out("value")).toBe("null");
        await user.tab();
        expect(alertText()).toContain("Enter a number");
    });

    it("when the problem changes under a message that is showing, the message goes rather than saying what is no longer true", async () => {
        await show({ inForm: true, locale: "en", min: 0, max: 100 });
        await putText("150");
        await userEvent.tab();
        expect(alertText()).toBe("Enter 100 or less.");
        await putText("150x");
        expect(alertText()).toBeNull();
        expect(out("issue")).toBe("notANumber");
        await userEvent.tab();
        expect(alertText()).toContain("Enter a number");
    });

    it("with invalid text, Enter before the field was ever left says why", async () => {
        await show({ inForm: true, locale: "sv" });
        await putText("12abc");
        expect(alertText()).toBeNull();
        form().requestSubmit();
        await tick();
        expect(out("submits")).toBe("0");
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(alertText()).toContain("Enter a number");
    });

    it("a submit that is stopped keeps the message through typing in the same problem, and drops it when it is fixed", async () => {
        await show({ inForm: true, locale: "en", max: 100 });
        await putText("150");
        form().requestSubmit();
        await tick();
        expect(alertText()).toBe("Enter 100 or less.");
        await putText("160");
        expect(alertText()).toBe("Enter 100 or less.");
        await putText("60");
        expect(alertText()).toBeNull();
    });
});

describe("an error from the app and the browser's own message", () => {
    it("the browser says the same as the page for the field's own problem", async () => {
        await show({ inForm: true, locale: "sv", error: "Belopp saknas" });
        await putText("12abc");
        expect(field().validationMessage).toBe("Belopp saknas");
        expect(field().validity.customError).toBe(true);
        expect(form().checkValidity()).toBe(false);
        await userEvent.tab();
        expect(alertText()).toBe("Belopp saknas");
    });

    it("does not stop the form for the app's error alone, which it did not before", async () => {
        await show({ inForm: true, locale: "sv", error: "Belopp saknas" });
        expect(field().validity.valid).toBe(true);
        expect(form().checkValidity()).toBe(true);
        await putText("12");
        expect(field().validity.valid).toBe(true);
    });

    it("is not what lets invalid text through: the amount would be missing from the form", async () => {
        await show({ inForm: true, locale: "sv", error: "Fel" });
        await putText("abc");
        expect(out("value")).toBe("null");
        expect(hidden()?.value ?? "").toBe("");
        expect(form().checkValidity()).toBe(false);
    });

    it("the browser's message follows the app's when the error comes later", async () => {
        const { harness } = await show({ inForm: true, locale: "sv" });
        await putText("abc");
        expect(field().validationMessage).toContain("Enter a number");
        harness.setOptions({ error: "Fel" });
        await tick();
        expect(field().validationMessage).toBe("Fel");
        harness.setOptions({ error: "" });
        await tick();
        expect(field().validationMessage).toContain("Enter a number");
    });
});

describe("the message for text that could mean two amounts", () => {
    it("names the decimal separator, says how to write it, and does not choose", async () => {
        await show({ locale: "sv" });
        await putText("1.234");
        await userEvent.tab();
        const said = alertText()!;
        expect(said).toBe(
            '"1.234" can be read two ways. Write the decimal separator as "," and leave out thousands separators, for example 1234,5.',
        );
        expect(said).not.toContain("1,234");
    });

    it("says the separator of the field's own locale, in the app's words", async () => {
        await show({ locale: "fr", provider: true });
        await putText("1.234");
        await userEvent.tab();
        expect(alertText()).toBe(
            '"1.234" kan tolkas på två sätt. Skriv decimaltecknet som "," och utelämna tusentalsavgränsare, till exempel 1234,5.',
        );
    });

    it("in a locale whose decimal separator is a point", async () => {
        await show({ locale: "de-CH" });
        await putText("1,234");
        await userEvent.tab();
        expect(alertText()).toContain('as "."');
        expect(alertText()).toContain("1234.5");
    });
});

describe("a form reset", () => {
    it("finds the form when it happens: a field that is given another form is reset by that one", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv", form: "ext-a", externals: true });
        await putText("99");
        harness.setOptions({ form: "ext-b" });
        await tick();
        await fireEvent.click(screen.getByTestId("ext-a-reset"));
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(out("value")).toBe("99");
        await fireEvent.click(screen.getByTestId("ext-b-reset"));
        await waitFor(() => expect(out("value")).toBe("1234.5"));
        expect(field().value).toBe("1 234,5");
    });

    it("a field in a form of its own element reached by the form attribute is reset by a real reset button", async () => {
        await show({ initial: 5, locale: "en", form: "ext-a", externals: true });
        await putText("99");
        await fireEvent.click(screen.getByTestId("ext-a-reset"));
        await waitFor(() => expect(out("value")).toBe("5"));
        expect(field().value).toBe("5");
    });

    it("a reset that is cancelled changes nothing", async () => {
        await show({ initial: 5, locale: "en", form: "ext-cancel", externals: true });
        await putText("99");
        await fireEvent.click(screen.getByTestId("ext-cancel-reset"));
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(out("value")).toBe("99");
        expect(field().value).toBe("99");
    });

    it("does nothing after the field is gone", async () => {
        const onchange = vi.fn();
        const holder = document.createElement("div");
        holder.innerHTML = '<form id="gone"><button type="reset" data-testid="gone-reset">Reset</button></form>';
        document.body.append(holder);
        const { unmount } = render(NumberField, { label: "A", value: 5, locale: "en", form: "gone", onchange } as never);
        await tick();
        await putText("99");
        expect(onchange).toHaveBeenCalledTimes(1);
        await fireEvent.click(screen.getByTestId("gone-reset"));
        unmount();
        await new Promise((resolve) => setTimeout(resolve, 30));
        expect(onchange).toHaveBeenCalledTimes(1);
        holder.remove();
    });
});

describe("clear()", () => {
    it("empties a field that holds text that is not a number, which `value = null` cannot: nothing changed", async () => {
        const { harness } = await show({ locale: "sv" });
        await putText("12abc");
        expect(out("value")).toBe("null");
        await fireEvent.click(screen.getByTestId("set-null"));
        await tick();
        // The app's null is the value it already has: the field is not told.
        expect(field().value).toBe("12abc");
        harness.clear();
        await tick();
        expect(field().value).toBe("");
        expect(out("value")).toBe("null");
        expect(out("issue")).toBe("none");
        expect(field().validity.customError).toBe(false);
        expect(out("changes")).toBe("0");
    });

    it("empties a number too, as a change from outside: no callback", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv" });
        harness.clear();
        await tick();
        expect(field().value).toBe("");
        expect(out("value")).toBe("null");
        expect(out("changes")).toBe("0");
    });

    it("takes back the message that was showing", async () => {
        const { harness } = await show({ locale: "sv" });
        await putText("abc");
        await userEvent.tab();
        expect(alertText()).not.toBeNull();
        harness.clear();
        await tick();
        expect(alertText()).toBeNull();
    });

    it("the person can type again after it", async () => {
        const { harness } = await show({ locale: "sv" });
        await putText("abc");
        harness.clear();
        await tick();
        await putText("5");
        expect(out("value")).toBe("5");
        expect(out("changes")).toBe("1");
    });
});

describe("the field's hidden input", () => {
  it("is what the form gets whatever the options were changed to", async () => {
        const { harness } = await show({ inForm: true, initial: 1234.5, locale: "sv", currency: "SEK" });
        await waitFor(() => expect(hidden()).not.toBeNull());
        for (const locale of ["en", "de", "fr", "de-CH", "sv"]) {
            harness.setOptions({ locale });
            await tick();
            expect(hidden()!.value).toBe("1234.5");
        }
        await fireEvent.submit(form());
        expect(JSON.parse(out("sent")!)).toEqual({ amount: "1234.5" });
    });
});
