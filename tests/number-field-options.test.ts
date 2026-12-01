import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { formatNumber, numberSymbols, numberToPlain } from "../src/components/util/number-field";
import NumberFieldHarness from "./fixtures/NumberFieldHarness.svelte";

/**
 * A change of `locale`, `currency`, `decimals` or `unit` while the field is on
 * the page. The rule: it never changes `value` and never calls `onchange`.
 * A number is written again from `value` in the new options; text that was not
 * a number stays exactly as it was, and stays invalid until the person edits it,
 * since "1.234" can be a different amount in the new locale and nobody has
 * confirmed that one.
 */

afterEach(cleanup);

const NBSP = " ";
const LOCALES = ["sv", "en", "de", "de-CH", "fr"];
const VALUES = [1234, 1234567, 1234.5, -1234.5, -1234567.25, 0.5, 0];


/**
 * A walk through the locales that takes every ordered pair once (an Euler
 * circuit of the complete directed graph): one field changes locale 20 times
 * instead of 20 fields being made. The text follows the value, never the
 * history, so a walk shows the same as a fresh field per pair would.
 */
function circuit<T>(nodes: T[]): T[] {
    const edges = new Map(nodes.map((node) => [node, nodes.filter((other) => other !== node)]));
    const stack = [nodes[0]];
    const path: T[] = [];
    while (stack.length) {
        const here = stack[stack.length - 1];
        const next = edges.get(here)!.shift();
        if (next === undefined) path.push(stack.pop()!);
        else stack.push(next);
    }
    return path.reverse();
}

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

async function setOptions(harness: Harness, options: Record<string, unknown>) {
    harness.setOptions(options);
    await tick();
}

async function putText(text: string) {
    field().focus();
    await fireEvent.input(field(), { target: { value: text } });
}

/** Everything a person, an app and a server could see of the field. */
function seen() {
    return {
        text: field().value,
        value: out("value"),
        submitted: hidden().value,
        changes: out("changes"),
        valid: field().validity.valid,
        customError: field().validity.customError,
    };
}

describe("an earlier version read the old text with the new options: 1234 with 3 decimals, de to en", () => {
    it("1234 with 3 decimals, de to en: the text is written again, and nothing else moves", async () => {
        const { harness } = await show({ initial: 1234, locale: "de", decimals: 3 });
        expect(seen()).toEqual({ text: "1.234", value: "1234", submitted: "1234", changes: "0", valid: true, customError: false });
        await setOptions(harness, { locale: "en" });
        expect(seen()).toEqual({ text: "1,234", value: "1234", submitted: "1234", changes: "0", valid: true, customError: false });
    });
});

describe("a number is written again from the value", () => {
    for (const focused of [false, true]) {
        it(`between every pair of sv, en, de, de-CH and fr, ${focused ? "focused" : "not focused"}`, async () => {
            const walk = circuit(LOCALES);
            expect(walk.length).toBe(LOCALES.length * (LOCALES.length - 1) + 1);
            for (const value of VALUES) {
                const { harness, unmount } = await show({ initial: value, locale: walk[0], decimals: 2 });
                if (focused) field().focus();
                for (let step = 1; step < walk.length; step += 1) {
                    const from = walk[step - 1];
                    const to = walk[step];
                    await setOptions(harness, { locale: to });
                    const label = `${from} -> ${to}, ${value}`;
                    // With focus: plain digits and the decimal separator, which the next key can go into.
                    const expected = focused
                        ? numberToPlain(value).replace(".", numberSymbols(to).decimal)
                        : formatNumber(value, { locale: to, decimals: 2 });
                    expect(field().value, label).toBe(expected);
                    expect(out("value"), label).toBe(String(value));
                    expect(hidden().value, label).toBe(numberToPlain(value));
                    expect(out("changes"), label).toBe("0");
                    expect(field().validity.valid, label).toBe(true);
                }
                unmount();
                cleanup();
            }
        });
    }

    it("with a currency, and its decimals", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv", currency: "SEK" });
        expect(field().value).toBe(`1${NBSP}234,50`);
        await setOptions(harness, { locale: "en", currency: "USD" });
        expect(seen()).toMatchObject({ text: "1,234.50", value: "1234.5", submitted: "1234.5", changes: "0", valid: true });
    });

    it("to a currency with fewer decimals: the value is shown as it is, and the field says it has too many", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv", currency: "SEK" });
        await setOptions(harness, { currency: "JPY" });
        // Nothing is rounded to fit: the amount is shown whole, and flagged.
        expect(seen()).toMatchObject({ text: `1${NBSP}234,5`, value: "1234.5", submitted: "1234.5", changes: "0", valid: false, customError: true });
        expect(out("issue")).toBe("tooManyDecimals");
    });

    it("to a currency with more decimals: padded, still valid", async () => {
        const { harness } = await show({ initial: 1234, locale: "sv", currency: "JPY" });
        expect(field().value).toBe(`1${NBSP}234`);
        await setOptions(harness, { currency: "SEK" });
        expect(seen()).toMatchObject({ text: `1${NBSP}234,00`, value: "1234", changes: "0", valid: true });
    });

    it("fewer decimals allowed than the value has: shown whole, flagged, the value kept", async () => {
        const { harness } = await show({ initial: 1.5, locale: "en", decimals: 2 });
        await setOptions(harness, { decimals: 0 });
        expect(seen()).toMatchObject({ text: "1.5", value: "1.5", submitted: "1.5", changes: "0", valid: false });
        await setOptions(harness, { decimals: 3 });
        expect(seen()).toMatchObject({ text: "1.5", value: "1.5", changes: "0", valid: true });
    });

    it("a new unit: the text is the number again, not read with the old unit", async () => {
        const { harness } = await show({ initial: 12.5, locale: "sv", unit: "kg" });
        await putText("12,5 kg");
        expect(out("value")).toBe("12.5");
        await setOptions(harness, { unit: "lb" });
        expect(seen()).toMatchObject({ text: "12,5", value: "12.5", valid: true });
    });

    it("a change in the middle of typing writes the number again, and typing goes on from it", async () => {
        const { harness } = await show({ locale: "sv" });
        const user = userEvent.setup();
        await user.click(field());
        await user.keyboard("1234,5");
        const before = out("changes");
        await setOptions(harness, { locale: "en" });
        expect(seen()).toMatchObject({ text: "1234.5", value: "1234.5", submitted: "1234.5", changes: before });
        await user.keyboard("6");
        expect(out("value")).toBe("1234.56");
        expect(hidden().value).toBe("1234.56");
    });

    it("a change before the field is left: blur writes the same number in the new options", async () => {
        const { harness } = await show({ locale: "sv" });
        await putText("1234");
        await setOptions(harness, { locale: "de" });
        expect(field().value).toBe("1234");
        await userEvent.tab();
        expect(field().value).toBe("1.234");
        expect(seen()).toMatchObject({ value: "1234", submitted: "1234", valid: true });
    });

    it("options and value changing in the same update: the new value in the new options", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv", currency: "SEK" });
        harness.setOptions({ locale: "en", currency: "USD" });
        harness.setValue(5000);
        await tick();
        expect(seen()).toMatchObject({ text: "5,000.00", value: "5000", submitted: "5000", changes: "0", valid: true });
        harness.setOptions({ locale: "de" });
        harness.setValue(null);
        await tick();
        expect(seen()).toMatchObject({ text: "", value: "null", submitted: "", changes: "0", valid: true });
    });

    it("a reset after a change goes back to the first number, written in the new options", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv", decimals: 2 });
        await putText("99");
        await setOptions(harness, { locale: "en" });
        (screen.getByTestId("form") as HTMLFormElement).reset();
        await waitFor(() => expect(out("value")).toBe("1234.5"));
        expect(field().value).toBe("1,234.5");
    });
});

describe("text that is not a number, when the options change", () => {
    it("stays exactly as typed, does not become a number, and stays invalid", async () => {
        const { harness } = await show({ locale: "sv", decimals: 3 });
        await putText("1.234");
        expect(out("issue")).toBe("ambiguous");
        expect(out("value")).toBe("null");
        await setOptions(harness, { locale: "en" });
        // In English "1.234" is 1.234: nobody has said that is what was meant.
        expect(seen()).toMatchObject({ text: "1.234", value: "null", submitted: "", changes: "0", valid: false, customError: true });
        expect(out("issue")).toBe("notANumber");
        await userEvent.tab();
        expect(seen()).toMatchObject({ text: "1.234", value: "null", submitted: "", changes: "0", valid: false });
        expect(screen.getByRole("alert").textContent?.trim()).toBe("The field's settings changed since this was typed. Type it again.");
    });

    it("the person's next edit, even the same text again, is read in the new options", async () => {
        const { harness } = await show({ locale: "sv", decimals: 3 });
        await putText("1.234");
        await setOptions(harness, { locale: "en" });
        await putText("1.234");
        expect(seen()).toMatchObject({ text: "1.234", value: "1.234", submitted: "1.234", valid: true });
        expect(out("issue")).toBe("none");
    });

    it("for every pair of locales, text that was not a number is neither changed nor adopted", async () => {
        const walk = circuit(LOCALES);
        const { harness } = await show({ locale: walk[0], decimals: 2 });
        await putText("1,2,3");
        for (let step = 1; step < walk.length; step += 1) {
            await setOptions(harness, { locale: walk[step] });
            const label = `${walk[step - 1]} -> ${walk[step]}`;
            expect(seen(), label).toMatchObject({ text: "1,2,3", value: "null", submitted: "", changes: "0", valid: false });
        }
    });

    it("too many decimals stays too many, in a locale where it would have been fine", async () => {
        const { harness } = await show({ locale: "sv", decimals: 2 });
        await putText("1,234");
        expect(out("issue")).toBe("tooManyDecimals");
        await setOptions(harness, { decimals: 3 });
        expect(seen()).toMatchObject({ text: "1,234", value: "null", submitted: "", valid: false });
        await putText("1,234");
        expect(seen()).toMatchObject({ value: "1.234", submitted: "1.234", valid: true });
    });

    it("a change of options that leaves an empty field empty has nothing to keep", async () => {
        const { harness } = await show({ locale: "sv", required: true });
        await setOptions(harness, { locale: "en" });
        expect(seen()).toMatchObject({ text: "", value: "null", valid: false, customError: false });
    });

    it("an app that sets the value at the same time takes the text it set", async () => {
        const { harness } = await show({ locale: "sv" });
        await putText("1.234");
        harness.setOptions({ locale: "en" });
        harness.setValue(7);
        await tick();
        expect(seen()).toMatchObject({ text: "7", value: "7", submitted: "7", valid: true, changes: "0" });
    });
});
