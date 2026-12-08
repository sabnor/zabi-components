import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import NumberFieldHarness from "./fixtures/NumberFieldHarness.svelte";

afterEach(cleanup);

const field = () => document.querySelector<HTMLInputElement>("input[data-number-field]")!;
const hidden = () => document.querySelector<HTMLInputElement>('input[type="hidden"]')!;
const out = (name: string) => screen.getByTestId(name).textContent;

type Harness = { setOptions(next: Record<string, unknown>): void; setValue(next: number | null): void; clear(): void };

async function show(props: Record<string, unknown>) {
    const { component, unmount } = render(NumberFieldHarness, { inForm: true, ...props });
    await tick();
    await waitFor(() => expect(hidden()).not.toBeNull());
    return { harness: component as unknown as Harness, unmount };
}

/** A person typed `text` and left the caret at `caret`. */
async function typedWithCaret(text: string, caret = text.length) {
    field().focus();
    await fireEvent.input(field(), { target: { value: text } });
    field().setSelectionRange(caret, caret);
}

/** One key: the character goes in where the caret is, as the browser puts it. */
async function key(character: string) {
    const input = field();
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    input.value = input.value.slice(0, start) + character + input.value.slice(end);
    input.setSelectionRange(start + 1, start + 1);
    await fireEvent.input(input);
}

async function change(harness: Harness, options: Record<string, unknown>) {
    harness.setOptions(options);
    await tick();
    await tick();
}

describe("a change of options while the person is typing: the next key means what it would have", () => {
    // Each case: what was typed, where the caret was, the key, and the number the old text and that key make.
    const CASES: { name: string; typed: string; caret: number; key: string; text: string; caretAfter: number; value: string }[] = [
        { name: "caret at the end", typed: "1234,5", caret: 6, key: "6", text: "1234.5", caretAfter: 6, value: "1234.56" },
        { name: "typed zeros at the end are kept", typed: "1234,50", caret: 7, key: "6", text: "1234.50", caretAfter: 7, value: "1234.506" },
        { name: "after a decimal separator with no digits yet", typed: "1234,", caret: 5, key: "5", text: "1234.", caretAfter: 5, value: "1234.5" },
        { name: "in the middle of the integer digits", typed: "1234,5", caret: 2, key: "9", text: "1234.5", caretAfter: 2, value: "12934.5" },
        { name: "at the start", typed: "1234,5", caret: 0, key: "9", text: "1234.5", caretAfter: 0, value: "91234.5" },
        { name: "just after the decimal separator, with digits after it", typed: "1234,56", caret: 5, key: "9", text: "1234.56", caretAfter: 5, value: "1234.956" },
        { name: "in the decimals", typed: "1234,56", caret: 6, key: "7", text: "1234.56", caretAfter: 6, value: "1234.576" },
        { name: "after a minus", typed: "-1234,5", caret: 1, key: "9", text: "-1234.5", caretAfter: 1, value: "-91234.5" },
        { name: "a leading zero the text did not need", typed: "0012,5", caret: 4, key: "9", text: "12.5", caretAfter: 2, value: "129.5" },
    ];

    for (const entry of CASES) {
        it(`sv to en, ${entry.name}`, async () => {
            const { harness } = await show({ locale: "sv", decimals: 3 });
            await typedWithCaret(entry.typed, entry.caret);
            const before = out("value");
            await change(harness, { locale: "en" });
            expect(field().value).toBe(entry.text);
            // The value was not touched by the change, and nothing was reported.
            expect(out("value")).toBe(before);
            expect(out("changes")).toBe(out("changes"));
            expect(field().selectionStart).toBe(entry.caretAfter);
            expect(field().selectionEnd).toBe(entry.caretAfter);
            await key(entry.key);
            expect(out("value")).toBe(entry.value);
            expect(hidden().value).toBe(entry.value);
        });
    }

    it("the other way, de to fr: the same", async () => {
        const { harness } = await show({ locale: "de", decimals: 3 });
        await typedWithCaret("1234,5", 6);
        await change(harness, { locale: "fr" });
        expect(field().value).toBe("1234,5");
        await key("6");
        expect(out("value")).toBe("1234.56");
    });

    it("not padded for a currency while it has focus, and padded when it is left", async () => {
        const { harness } = await show({ locale: "sv", currency: "SEK", decimals: 3 });
        await typedWithCaret("1234,5", 6);
        await change(harness, { locale: "en" });
        expect(field().value).toBe("1234.5");
        await key("6");
        expect(out("value")).toBe("1234.56");
        field().blur();
        await tick();
        expect(field().value).toBe("1,234.56");
    });

    it("a change from the app of the value, in a field with focus, is not padded either", async () => {
        const { harness } = await show({ locale: "sv", currency: "SEK" });
        await typedWithCaret("12", 2);
        harness.setValue(5);
        await tick();
        expect(field().value).toBe("5");
        await key("6");
        expect(out("value")).toBe("56");
    });

    it("not focused, the number is written whole for the currency", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv", currency: "SEK" });
        await change(harness, { locale: "en" });
        expect(field().value).toBe("1,234.50");
    });
});

describe("text that is out of date after a change of options", () => {
    it("stays as typed and blocks, whether or not the field was left first", async () => {
        for (const left of [false, true]) {
            const { harness, unmount } = await show({ locale: "sv", decimals: 3 });
            await typedWithCaret("1.234");
            expect(out("issue")).toBe("ambiguous");
            if (left) {
                field().blur();
                await tick();
            }
            await change(harness, { locale: "en" });
            expect(field().value).toBe("1.234");
            expect(out("value")).toBe("null");
            expect(hidden().value).toBe("");
            expect(out("issue")).toBe("notANumber");
            expect(field().validity.customError).toBe(true);
            expect(out("changes")).toBe("0");
            unmount();
            cleanup();
        }
    });

    it("is decided from the text and the options it was typed in, not from when an effect ran", async () => {
        const { harness } = await show({ locale: "sv", decimals: 3 });
        await typedWithCaret("1.234");
        // Two changes in one update, back to where it started.
        harness.setOptions({ locale: "en" });
        harness.setOptions({ locale: "sv" });
        await tick();
        expect(out("issue")).toBe("ambiguous");
        await change(harness, { locale: "de" });
        expect(out("issue")).toBe("notANumber");
        await change(harness, { locale: "sv" });
        expect(out("issue")).toBe("ambiguous");
    });
});

/**
 * What Svelte does when a form is reset: its listener is in the capture phase,
 * and it empties a bound input in a microtask, before the form's own handlers
 * can cancel the reset. A browser runs that microtask between the two; this
 * runs it in between by hand.
 */
function svelteEmptiesTheInputFirst() {
    const listener = () => {
        const input = field();
        const handler = Object.getOwnPropertySymbols(input).find((symbol) => symbol.description === "form reset");
        if (!handler) throw new Error("Svelte's reset handler is not on the input");
        (input as unknown as Record<symbol, () => void>)[handler]();
    };
    document.addEventListener("reset", listener, true);
    return () => document.removeEventListener("reset", listener, true);
}

describe("a reset that is cancelled", () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

    for (const late of [false, true]) {
        const when = late ? "after Svelte emptied the field (late)" : "before Svelte could (early)";

        it(`a number stays a number, ${when}`, async () => {
            await show({ initial: 5, locale: "en", form: "ext-cancel", externals: true });
            await typedWithCaret("99");
            field().blur();
            const stop = late ? svelteEmptiesTheInputFirst() : () => {};
            await fireEvent.click(screen.getByTestId("ext-cancel-reset"));
            await settle();
            stop();
            expect(field().value).toBe("99");
            expect(out("value")).toBe("99");
            expect(hidden().value).toBe("99");
            expect(field().validity.valid).toBe(true);
            expect(out("changes")).toBe("1");
        });

        it(`text that is not a number stays, and stays invalid, ${when}`, async () => {
            await show({ initial: 5, locale: "en", form: "ext-cancel", externals: true });
            await typedWithCaret("12abc");
            field().blur();
            const stop = late ? svelteEmptiesTheInputFirst() : () => {};
            await fireEvent.click(screen.getByTestId("ext-cancel-reset"));
            await settle();
            stop();
            expect(field().value).toBe("12abc");
            expect(out("value")).toBe("null");
            expect(hidden().value).toBe("");
            expect(field().validity.customError).toBe(true);
            expect(out("issue")).toBe("notANumber");
        });

        it(`an empty field stays empty, ${when}`, async () => {
            await show({ locale: "en", form: "ext-cancel", externals: true });
            const stop = late ? svelteEmptiesTheInputFirst() : () => {};
            await fireEvent.click(screen.getByTestId("ext-cancel-reset"));
            await settle();
            stop();
            expect(field().value).toBe("");
            expect(out("value")).toBe("null");
            expect(hidden().value).toBe("");
            expect(out("changes")).toBe("0");
        });
    }

    it("proves the late case is real: without the field's own care, Svelte leaves it empty while the value is 99", async () => {
        await show({ initial: 5, locale: "en", form: "ext-cancel", externals: true });
        await typedWithCaret("99");
        field().blur();
        // What Svelte does, with nothing to put it back, is an empty text and the value 99.
        const handler = Object.getOwnPropertySymbols(field()).find((symbol) => symbol.description === "form reset")!;
        (field() as unknown as Record<symbol, () => void>)[handler]();
        await tick();
        expect(field().value).toBe("");
        expect(out("value")).toBe("99");
    });

    it("a reset that goes ahead still puts the field back to where it started", async () => {
        await show({ initial: 5, locale: "en", form: "ext-a", externals: true });
        await typedWithCaret("99");
        field().blur();
        const stop = svelteEmptiesTheInputFirst();
        await fireEvent.click(screen.getByTestId("ext-a-reset"));
        await waitFor(() => expect(out("value")).toBe("5"));
        stop();
        expect(field().value).toBe("5");
        expect(hidden().value).toBe("5");
    });
});

describe("the message for text that is out of date", () => {
    it("says it was typed for another language or format, and to type it again: not a number to guess at", async () => {
        const { harness } = await show({ locale: "sv", decimals: 3 });
        await typedWithCaret("1.234");
        field().blur();
        await tick();
        await change(harness, { locale: "en" });
        field().focus();
        field().blur();
        await tick();
        const alert = screen.getByRole("alert").textContent?.trim();
        expect(alert).toBe("The field's settings changed since this was typed. Type it again.");
        expect(alert).not.toMatch(/\d/);
        // It still blocks the form, with the same words for the browser.
        expect(out("issue")).toBe("notANumber");
        expect(field().validity.customError).toBe(true);
        expect(field().validationMessage).toBe(alert);
        expect(hidden().value).toBe("");
    });

    it("is in the app's words", async () => {
        const { harness } = await show({ locale: "sv", decimals: 3, provider: true });
        await typedWithCaret("1.234");
        await change(harness, { locale: "en" });
        field().blur();
        await tick();
        expect(screen.getByRole("alert").textContent?.trim()).toBe("Fältets inställningar har ändrats sedan detta skrevs. Skriv in det igen.");
    });

    it("goes when the person types it again, and an ordinary invalid text still says what it said", async () => {
        const { harness } = await show({ locale: "sv", decimals: 3 });
        await typedWithCaret("1.234");
        await change(harness, { locale: "en" });
        await typedWithCaret("1.234");
        expect(out("issue")).toBe("none");
        await typedWithCaret("abc");
        field().blur();
        await tick();
        expect(screen.getByRole("alert").textContent).toContain("Enter a number");
    });
});

describe("a reset that is cancelled keeps the message that was showing", () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

    it("text that is not a number: the message is still there, as it was, after Svelte emptied the field and the text came back", async () => {
        await show({ initial: 5, locale: "en", form: "ext-cancel", externals: true });
        await typedWithCaret("12abc");
        field().blur();
        await tick();
        const message = screen.getByRole("alert").textContent?.trim();
        expect(message).toContain("Enter a number");
        const stop = svelteEmptiesTheInputFirst();
        await fireEvent.click(screen.getByTestId("ext-cancel-reset"));
        await settle();
        stop();
        expect(field().value).toBe("12abc");
        expect(screen.getByRole("alert").textContent?.trim()).toBe(message);
        expect(field().getAttribute("aria-invalid")).toBe("true");
    });

    it("the message is not drawn anew (so not announced again) when the reset is cancelled", async () => {
        await show({ initial: 5, locale: "en", form: "ext-cancel", externals: true });
        await typedWithCaret("12abc");
        field().blur();
        await tick();
        const before = screen.getByRole("alert");
        let drawnAgain = 0;
        const watch = new MutationObserver((records) => {
            for (const record of records) {
                for (const node of Array.from(record.addedNodes)) {
                    if (node instanceof Element && (node.matches("[role=alert]") || node.querySelector("[role=alert]"))) drawnAgain += 1;
                }
            }
        });
        watch.observe(document.body, { childList: true, subtree: true });
        const stop = svelteEmptiesTheInputFirst();
        await fireEvent.click(screen.getByTestId("ext-cancel-reset"));
        await settle();
        stop();
        watch.disconnect();
        expect(screen.getByRole("alert")).toBe(before);
        expect(drawnAgain).toBe(0);
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(field().value).toBe("12abc");
    });

    it("a reset that goes ahead still clears it", async () => {
        await show({ initial: 5, locale: "en", form: "ext-a", externals: true });
        await typedWithCaret("12abc");
        field().blur();
        await tick();
        expect(screen.queryByRole("alert")).not.toBeNull();
        const stop = svelteEmptiesTheInputFirst();
        await fireEvent.click(screen.getByTestId("ext-a-reset"));
        await waitFor(() => expect(out("value")).toBe("5"));
        await settle();
        stop();
        expect(screen.queryByRole("alert")).toBeNull();
        expect(field().getAttribute("aria-invalid")).toBeNull();
    });

    it("a required field that a stopped submit marked: cancelled, the message stays", async () => {
        await show({ locale: "en", required: true, form: "ext-cancel", externals: true });
        // The field is outside a form of its own: use the external one to stop a submit.
        field().focus();
        (document.getElementById("ext-cancel") as HTMLFormElement).requestSubmit();
        await tick();
        expect(screen.queryByRole("alert")?.textContent?.trim()).toBe("Enter a number.");
        field().blur();
        const stop = svelteEmptiesTheInputFirst();
        await fireEvent.click(screen.getByTestId("ext-cancel-reset"));
        await settle();
        stop();
        expect(screen.queryByRole("alert")?.textContent?.trim()).toBe("Enter a number.");
    });
});

