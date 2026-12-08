import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import NumberField from "../src/components/atoms/NumberField.svelte";
import NumberFieldHarness from "./fixtures/NumberFieldHarness.svelte";

afterEach(cleanup);

const NBSP = " ";
const MINUS = "−";

const field = () => document.querySelector<HTMLInputElement>("input[data-number-field]")!;
const hidden = () => document.querySelector<HTMLInputElement>('input[type="hidden"]');
const out = (name: string) => screen.getByTestId(name).textContent;

/** Types as a person does and leaves the field as it is. */
async function typeText(text: string, user = userEvent.setup()) {
    await user.click(field());
    await user.clear(field());
    await user.type(field(), text);
    return user;
}

/** Sets the text in one go, as a paste or an autofill does. */
async function putText(text: string) {
    field().focus();
    await fireEvent.input(field(), { target: { value: text } });
}

const described = (input: HTMLElement) =>
    (input.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim());

describe("the field", () => {
    it("is a labelled text input that asks for a number pad, not a number input", () => {
        render(NumberFieldHarness, { min: 0 });
        const input = screen.getByLabelText("Amount") as HTMLInputElement;
        expect(input.type).toBe("text");
        expect(input.getAttribute("inputmode")).toBe("decimal");
        expect(input.getAttribute("autocomplete")).toBe("off");
        // Aligned to the end, next to the currency; the digits and the minus laid out left to right.
        expect(input.hasAttribute("dir")).toBe(false);
        expect(input.classList.contains("text-end")).toBe(true);
        expect(input.className).toContain("[unicode-bidi:plaintext]");
    });

    it("opens the number pad for whole numbers, and the full keyboard where a minus must be typable", () => {
        const first = render(NumberFieldHarness, { min: 0, decimals: 0 });
        expect(field().getAttribute("inputmode")).toBe("numeric");
        first.unmount();
        render(NumberFieldHarness, {});
        expect(field().getAttribute("inputmode")).toBe("text");
    });

    it("lets the app choose the keyboard", () => {
        render(NumberFieldHarness, { min: 0, "inputmode": "numeric" } as never);
        expect(field().getAttribute("inputmode")).toBe("numeric");
    });

    it("writes the value the way the locale does", () => {
        render(NumberFieldHarness, { initial: 1234.5, locale: "sv", currency: "SEK" });
        expect(field().value).toBe(`1${NBSP}234,50`);
    });

    it("is English, the same everywhere, without a locale", () => {
        render(NumberFieldHarness, { initial: 1234.5 });
        expect(field().value).toBe("1,234.5");
    });

    it("an empty field is null, never 0 or NaN", async () => {
        render(NumberFieldHarness, { initial: null });
        expect(field().value).toBe("");
        expect(out("value")).toBe("null");
        await typeText("5");
        expect(out("value")).toBe("5");
        await fireEvent.input(field(), { target: { value: "" } });
        expect(out("value")).toBe("null");
        await fireEvent.input(field(), { target: { value: "0" } });
        expect(out("value")).toBe("0");
    });

    it("takes a value that is not a number for an empty one", async () => {
        render(NumberFieldHarness, { initial: 5 });
        await fireEvent.click(screen.getByTestId("set-nan"));
        await tick();
        expect(out("value")).toBe("null");
        expect(field().value).toBe("");
    });
});

describe("typing", () => {
    it("never changes the text or moves the caret, and the number follows as it is typed", async () => {
        render(NumberFieldHarness, { locale: "sv" });
        const user = await typeText("1234,5");
        expect(field().value).toBe("1234,5");
        expect(out("value")).toBe("1234.5");
        // Typed after the 3, in the middle: nothing is regrouped under the caret.
        await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}9");
        expect(field().value).toBe("12394,5");
        expect(field().selectionStart).toBe(4);
        expect(out("value")).toBe("12394.5");
    });

    it("does not reformat a focused field when the value it typed comes back through the binding", async () => {
        render(NumberFieldHarness, { locale: "sv", currency: "SEK" });
        await typeText("1234");
        // Svelte has applied the bound value to the field and to the page by now.
        await tick();
        expect(out("value")).toBe("1234");
        expect(field().value).toBe("1234");
        expect(document.activeElement).toBe(field());
    });

    it("keeps every keystroke of a number as it is typed: a trailing separator, a lone minus, a leading zero", async () => {
        render(NumberFieldHarness, { locale: "sv" });
        const user = userEvent.setup();
        await user.click(field());
        for (const [key, shown] of [
            ["-", "-"],
            ["1", "-1"],
            ["2", "-12"],
            [",", "-12,"],
            ["5", "-12,5"],
        ] as const) {
            await user.keyboard(key);
            expect(field().value).toBe(shown);
        }
        expect(out("value")).toBe("-12.5");
    });

    it("formats when the focus leaves, and not before", async () => {
        render(NumberFieldHarness, { locale: "sv", currency: "SEK" });
        await typeText("1234,5");
        expect(field().value).toBe("1234,5");
        await userEvent.tab();
        expect(field().value).toBe(`1${NBSP}234,50`);
        expect(out("value")).toBe("1234.5");
    });

    it("does not touch the grouping when the field takes focus", async () => {
        render(NumberFieldHarness, { initial: 1234567.5, locale: "sv" });
        const before = field().value;
        await userEvent.click(field());
        expect(field().value).toBe(before);
        expect(before).toBe(`1${NBSP}234${NBSP}567,5`);
    });

    it("reads a pasted text with a currency symbol, no-break spaces and the Unicode minus", async () => {
        render(NumberFieldHarness, { locale: "sv", currency: "SEK" });
        await putText(`${MINUS}1${NBSP}234,50 kr`);
        expect(out("value")).toBe("-1234.5");
        await putText(`SEK 9 876,5`);
        expect(out("value")).toBe("9876.5");
        // The pasted text stays as pasted until the focus leaves.
        expect(field().value).toBe("SEK 9 876,5");
        await userEvent.tab();
        expect(field().value).toBe(`9${NBSP}876,50`);
    });

    it("calls onchange with each new number, and once for a value that did not change", async () => {
        render(NumberFieldHarness, { locale: "sv" });
        await typeText("12");
        expect(out("changes")).toBe("2");
        await putText("12");
        expect(out("changes")).toBe("2");
        await putText("12 ");
        expect(out("changes")).toBe("2");
    });
});

describe("a change from outside", () => {
    it("shows up, even in a focused field", async () => {
        render(NumberFieldHarness, { locale: "sv", currency: "SEK" });
        await typeText("12");
        await fireEvent.click(screen.getByTestId("set-5"));
        await tick();
        expect(field().value).toBe("5");
        expect(out("value")).toBe("5");
    });

    it("is not reported to onchange", async () => {
        render(NumberFieldHarness, { initial: 1 });
        await fireEvent.click(screen.getByTestId("set-5"));
        await tick();
        expect(out("changes")).toBe("0");
        expect(field().value).toBe("5");
    });

    it("clears the text when the value is cleared", async () => {
        render(NumberFieldHarness, { initial: 1234.5 });
        await fireEvent.click(screen.getByTestId("set-null"));
        await tick();
        expect(field().value).toBe("");
    });

    it("leaves a text alone that already says the same number", async () => {
        render(NumberFieldHarness, { initial: 5 });
        await putText("5,0");
        const spy = vi.fn();
        field().addEventListener("input", spy);
        await tick();
        expect(field().value).toBe("5,0");
    });
});

describe("text that is not a number", () => {
    it("is kept as typed, makes the value null and is flagged after the field is left", async () => {
        render(NumberFieldHarness, { initial: 5, locale: "sv" });
        await putText("12abc");
        expect(out("value")).toBe("null");
        expect(out("issue")).toBe("notANumber");
        // Not nagged while it is typed.
        expect(field().getAttribute("aria-invalid")).toBeNull();
        await userEvent.tab();
        expect(field().value).toBe("12abc");
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(screen.getByRole("alert").textContent).toContain("Enter a number, for example 1");
        expect(described(field())).toContain(screen.getByRole("alert").textContent?.trim());
    });

    it("blocks a native submit: the typed input is invalid with the same message", async () => {
        render(NumberFieldHarness, { inForm: true, locale: "sv" });
        await putText("12abc");
        await tick();
        expect(field().validity.customError).toBe(true);
        expect(field().validity.valid).toBe(false);
        expect(field().validationMessage).toContain("Enter a number");
        const form = screen.getByTestId("form") as HTMLFormElement;
        expect(form.checkValidity()).toBe(false);
        await putText("12");
        await tick();
        expect(field().validity.valid).toBe(true);
        expect(form.checkValidity()).toBe(true);
    });

    it("says why when the browser reports it invalid, without waiting for a blur", async () => {
        render(NumberFieldHarness, { inForm: true, locale: "sv" });
        await putText("12abc");
        await tick();
        expect(field().getAttribute("aria-invalid")).toBeNull();
        (screen.getByTestId("form") as HTMLFormElement).reportValidity();
        await tick();
        expect(field().getAttribute("aria-invalid")).toBe("true");
    });

    it("does not guess at 1.234 in Swedish: it is refused, as typed", async () => {
        render(NumberFieldHarness, { locale: "sv" });
        await putText("1.234");
        expect(out("issue")).toBe("ambiguous");
        expect(out("value")).toBe("null");
        await userEvent.tab();
        expect(field().value).toBe("1.234");
        expect(screen.getByRole("alert").textContent).toContain('"1.234"');
    });

    it("reads 1.234 in English as 1.234, and 1,234 as 1234", async () => {
        render(NumberFieldHarness, { locale: "en", decimals: 3 });
        await putText("1.234");
        expect(out("value")).toBe("1.234");
        await putText("1,234");
        expect(out("value")).toBe("1234");
    });

    it("never rounds: too many decimals is an error and the text stays", async () => {
        render(NumberFieldHarness, { locale: "sv", currency: "SEK" });
        await putText("1,239");
        expect(out("issue")).toBe("tooManyDecimals");
        expect(out("value")).toBe("null");
        await userEvent.tab();
        expect(field().value).toBe("1,239");
        expect(screen.getByRole("alert").textContent?.trim()).toBe("Use at most 2 decimals.");
    });

    it("takes the decimals from the currency, and from `decimals`", async () => {
        const first = render(NumberFieldHarness, { locale: "ja", currency: "JPY" });
        await putText("1,5");
        expect(out("issue")).toBe("notANumber");
        await putText("15");
        expect(out("issue")).toBe("none");
        first.unmount();
        render(NumberFieldHarness, { locale: "sv", decimals: 4 });
        await putText("1,2345");
        expect(out("value")).toBe("1.2345");
    });

    it("refuses more digits than a JS number holds exactly", async () => {
        render(NumberFieldHarness, { locale: "en" });
        await putText("1234567890123456");
        expect(out("issue")).toBe("tooManyDigits");
        expect(out("value")).toBe("null");
        await putText("123456789012345");
        expect(out("value")).toBe("123456789012345");
    });

    it("an error from the app wins over the field's own", async () => {
        render(NumberFieldHarness, { locale: "sv", error: "Belopp saknas" });
        await putText("abc");
        await userEvent.tab();
        expect(screen.getByRole("alert").textContent?.trim()).toBe("Belopp saknas");
    });
});

describe("range", () => {
    it("is checked, not applied: the number stays and the field says so", async () => {
        render(NumberFieldHarness, { locale: "en", min: 0, max: 100 });
        await putText("150");
        expect(out("value")).toBe("150");
        expect(out("issue")).toBe("aboveMax");
        await userEvent.tab();
        expect(field().value).toBe("150");
        expect(screen.getByRole("alert").textContent?.trim()).toBe("Enter 100 or less.");
        expect(field().validity.customError).toBe(true);
    });

    it("is below", async () => {
        render(NumberFieldHarness, { locale: "sv", min: 10 });
        await putText("5");
        expect(out("issue")).toBe("belowMin");
        await userEvent.tab();
        expect(screen.getByRole("alert").textContent?.trim()).toBe("Enter 10 or more.");
        await putText("10");
        expect(out("issue")).toBe("none");
    });

    it("an initial value out of range is flagged without being changed", async () => {
        render(NumberFieldHarness, { initial: 500, max: 100 });
        await waitFor(() => expect(field().validity.customError).toBe(true));
        expect(out("value")).toBe("500");
        expect(out("issue")).toBe("aboveMax");
    });
});

describe("what a form submits", () => {
    it("is a plain number under the name, written by script, and not the text", async () => {
        render(NumberFieldHarness, { inForm: true, initial: 1234.5, locale: "sv", currency: "SEK" });
        await waitFor(() => expect(hidden()).not.toBeNull());
        expect(hidden()!.name).toBe("amount");
        expect(hidden()!.value).toBe("1234.5");
        expect(field().name).toBe("");
        expect(field().value).toBe(`1${NBSP}234,50`);
        await fireEvent.submit(screen.getByTestId("form"));
        expect(JSON.parse(out("sent")!)).toEqual({ amount: "1234.5" });
    });

    it("is right before the field is left", async () => {
        render(NumberFieldHarness, { inForm: true, locale: "sv" });
        await typeText("99,5");
        await tick();
        expect(hidden()!.value).toBe("99.5");
        await fireEvent.submit(screen.getByTestId("form"));
        expect(JSON.parse(out("sent")!)).toEqual({ amount: "99.5" });
    });

    it("is empty for an empty field and for text that is not a number, never 0", async () => {
        render(NumberFieldHarness, { inForm: true, locale: "sv" });
        await waitFor(() => expect(hidden()).not.toBeNull());
        expect(hidden()!.value).toBe("");
        await putText("abc");
        await tick();
        expect(hidden()!.value).toBe("");
    });

    it("never writes an exponent", async () => {
        render(NumberFieldHarness, { inForm: true, initial: 1e-7, decimals: 7, locale: "en" });
        await waitFor(() => expect(hidden()).not.toBeNull());
        expect(hidden()!.value).toBe("0.0000001");
    });

    it("has no hidden input without a name", async () => {
        render(NumberFieldHarness, { inForm: true, name: "" });
        await tick();
        expect(hidden()).toBeNull();
    });

    it("is not submitted when disabled, and is when read-only", async () => {
        const first = render(NumberFieldHarness, { inForm: true, initial: 5, disabled: true });
        await waitFor(() => expect(hidden()).not.toBeNull());
        expect(hidden()!.disabled).toBe(true);
        expect(field().disabled).toBe(true);
        first.unmount();
        render(NumberFieldHarness, { inForm: true, initial: 5, readonly: true });
        await waitFor(() => expect(hidden()).not.toBeNull());
        expect(hidden()!.disabled).toBe(false);
        expect(field().readOnly).toBe(true);
    });

    it("required: an empty field is invalid for the browser, a filled one is not", async () => {
        render(NumberFieldHarness, { inForm: true, required: true });
        expect(field().required).toBe(true);
        expect(field().getAttribute("aria-required")).toBe("true");
        expect(field().validity.valueMissing).toBe(true);
        await putText("5");
        expect(field().validity.valid).toBe(true);
    });

    it("required and empty: marked invalid once a submit was stopped on it, and not before; valid again when filled", async () => {
        render(NumberFieldHarness, { inForm: true, required: true });
        expect(field().getAttribute("aria-invalid")).toBeNull();
        (screen.getByTestId("form") as HTMLFormElement).reportValidity();
        await tick();
        expect(field().getAttribute("aria-invalid")).toBe("true");
        await putText("5");
        await tick();
        expect(field().getAttribute("aria-invalid")).toBeNull();
    });

    it("a form reset goes back to the first value and the first text", async () => {
        render(NumberFieldHarness, { inForm: true, initial: 1234.5, locale: "sv", currency: "SEK" });
        await waitFor(() => expect(hidden()).not.toBeNull());
        await putText("99");
        expect(out("value")).toBe("99");
        (screen.getByTestId("form") as HTMLFormElement).reset();
        await waitFor(() => expect(out("value")).toBe("1234.5"));
        expect(field().value).toBe(`1${NBSP}234,50`);
        expect(hidden()!.value).toBe("1234.5");
        expect(out("changes")).toBe("2");
    });

    it("a form reset of an empty field leaves it empty", async () => {
        render(NumberFieldHarness, { inForm: true, locale: "sv" });
        await waitFor(() => expect(hidden()).not.toBeNull());
        await putText("abc");
        await userEvent.tab();
        (screen.getByTestId("form") as HTMLFormElement).reset();
        await waitFor(() => expect(field().value).toBe(""));
        expect(out("value")).toBe("null");
        // The message is held until the task that decides the reset, so a cancelled one is not announced twice.
        await waitFor(() => expect(field().getAttribute("aria-invalid")).toBeNull());
    });
});

describe("currency and unit", () => {
    it("shows the code after the number and describes the field by the currency's name, not its name", async () => {
        render(NumberFieldHarness, { locale: "sv", currency: "SEK", hint: "Inklusive moms" });
        const input = screen.getByLabelText("Amount") as HTMLInputElement;
        const unit = document.querySelector("[data-number-unit]")!;
        expect(unit.querySelector('[aria-hidden="true"]')!.textContent).toBe("SEK");
        await waitFor(() => expect(described(input)[0]).toBe("svensk krona"));
        expect(described(input)[1]).toBe("Inklusive moms");
        expect(input.getAttribute("aria-label")).toBeNull();
    });

    it("says the code before the page has run, which is all the server can say the same way", () => {
        // `mounted` is false in this first synchronous render only on the server; here, the code is what is read before mount.
        render(NumberFieldHarness, { locale: "sv", currency: "SEK" });
        expect(document.querySelector("[data-number-unit]")!.textContent).toContain("SEK");
    });

    it("shows a plain unit as it is given and reads it out", () => {
        render(NumberFieldHarness, { unit: "kg", locale: "sv" });
        const input = field();
        expect(document.querySelector("[data-number-unit]")!.textContent).toContain("kg");
        expect(described(input)).toEqual(["kg"]);
    });

    it("keeps the app's own description first", () => {
        render(NumberFieldHarness, { unit: "kg", describedBy: "elsewhere" });
        expect(field().getAttribute("aria-describedby")!.split(" ")[0]).toBe("elsewhere");
    });

    it("reads the unit when it is pasted, and not another", async () => {
        render(NumberFieldHarness, { unit: "kg", locale: "sv" });
        await putText("12,5 kg");
        expect(out("value")).toBe("12.5");
        await putText("12,5 lb");
        expect(out("issue")).toBe("notANumber");
    });

    it("draws nothing without either", () => {
        render(NumberFieldHarness, {});
        expect(document.querySelector("[data-number-unit]")).toBeNull();
        expect(field().getAttribute("aria-describedby")).toBeNull();
    });
});

describe("what Input has", () => {
    it("label, hint, size, disabled, id and aria-describedby", () => {
        render(NumberField, {
            id: "mine",
            label: "Belopp",
            hint: "Utan moms",
            size: "lg",
            disabled: true,
            "aria-describedby": "extra",
            locale: "sv",
        } as never);
        const input = screen.getByLabelText("Belopp") as HTMLInputElement;
        expect(input.id).toBe("mine");
        expect(input.disabled).toBe(true);
        expect(input.className).toContain("h-12");
        expect(input.getAttribute("aria-describedby")).toBe("extra mine-hint");
        expect(document.getElementById("mine-hint")!.textContent).toBe("Utan moms");
    });

    it("an error from the app marks the field invalid and is announced", () => {
        render(NumberField, { label: "Belopp", error: "Saknas" } as never);
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(screen.getByRole("alert").textContent?.trim()).toBe("Saknas");
    });

    it("a message with a variant is shown", () => {
        render(NumberField, { label: "Belopp", message: "Sparat", variant: "success" } as never);
        expect(screen.getByRole("status").textContent?.trim()).toBe("Sparat");
    });

    it("passes other attributes to the input", () => {
        render(NumberField, { label: "Belopp", "data-x": "1", enterkeyhint: "done" } as never);
        expect(field().getAttribute("data-x")).toBe("1");
        expect(field().getAttribute("enterkeyhint")).toBe("done");
    });
});

describe("words", () => {
    it("come from a provider, and every one works in Swedish", async () => {
        render(NumberFieldHarness, { provider: true, locale: "sv", min: 0, max: 10, decimals: 1 });
        const said = async (text: string) => {
            await putText(text);
            await userEvent.tab();
            return screen.getByRole("alert").textContent?.trim();
        };
        expect(await said("abc")).toBe(`Skriv ett tal, till exempel 1${NBSP}234,5.`);
        expect(await said("1.234")).toBe(`"1.234" kan tolkas på två sätt. Skriv decimaltecknet som "," och utelämna tusentalsavgränsare, till exempel 1234,5.`);
        expect(await said("1,25")).toBe("Högst 1 decimaler.");
        expect(await said("1234567890123456")).toBe("Högst 15 siffror.");
        expect(await said("-1")).toBe("Minst 0.");
        expect(await said("11")).toBe("Högst 10.");
    });

    it("come from `strings` too, which win", async () => {
        render(NumberFieldHarness, {
            provider: true,
            locale: "sv",
            strings: { notANumber: () => "Eget" },
        });
        await putText("abc");
        await userEvent.tab();
        expect(screen.getByRole("alert").textContent?.trim()).toBe("Eget");
    });
});

describe("the locale", () => {
    it("follows a change of locale when the field is not being typed in", async () => {
        const { rerender } = render(NumberField, { label: "A", value: 1234.5, locale: "sv" } as never);
        expect(field().value).toBe(`1${NBSP}234,5`);
        await rerender({ label: "A", value: 1234.5, locale: "en" } as never);
        await tick();
        expect(field().value).toBe("1,234.5");
    });

    it("does not read the language of the environment for one it does not know", () => {
        render(NumberField, { label: "A", value: 1234.5, locale: "xx-nowhere" } as never);
        expect(field().value).toBe("1,234.5");
    });
});
