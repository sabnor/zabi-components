import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { formatNumber, numberSymbols, numberToPlain } from "../src/components/util/number-field";
import NumberFieldHarness from "./fixtures/NumberFieldHarness.svelte";

afterEach(cleanup);

const LOCALES = ["sv", "en", "de", "de-CH", "fr"];
const NBSP = " ";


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

async function putText(text: string) {
    field().focus();
    await fireEvent.input(field(), { target: { value: text } });
}

describe("a locale change where the same digits mean another amount (1.234 and 1,234)", () => {
    // 1.234 in de is 1234 and "1,234" is 1.234; in en the other way round.
    for (const value of [1.234, 1234]) {
        for (const focused of [false, true]) {
            it(`${value} with 3 decimals, every pair of locales, ${focused ? "focused" : "not focused"}: shown as the same amount, then left, then edited`, async () => {
                const walk = circuit(LOCALES);
                const { harness, unmount } = await show({ initial: value, locale: walk[0], decimals: 3 });
                for (let step = 1; step < walk.length; step += 1) {
                    const label = `${walk[step - 1]} -> ${walk[step]}, ${value}`;
                    const to = walk[step];
                    if (focused) field().focus();
                    harness.setOptions({ locale: to });
                    await tick();
                    // With focus the text is plain digits and the decimal separator; left, it is written in full.
                    const full = formatNumber(value, { locale: to, decimals: 3 });
                    const expected = focused ? numberToPlain(value).replace(".", numberSymbols(to).decimal) : full;
                    expect(field().value, label).toBe(expected);
                    expect(out("value"), label).toBe(String(value));
                    expect(hidden().value, label).toBe(numberToPlain(value));
                    expect(out("changes"), label).toBe("0");
                    expect(field().validity.valid, label).toBe(true);
                    // Focus, leave: the text is read again, and says the same.
                    field().focus();
                    field().blur();
                    await tick();
                    expect(field().value, label).toBe(full);
                    expect(out("value"), label).toBe(String(value));
                    expect(hidden().value, label).toBe(numberToPlain(value));
                    expect(out("changes"), label).toBe("0");
                }
                unmount();
            });
        }
    }

    it("a focused field never shows one amount while holding another, key by key after the change", async () => {
        const { harness } = await show({ initial: 1.234, locale: "de", decimals: 3 });
        field().focus();
        harness.setOptions({ locale: "en" });
        await tick();
        expect(field().value).toBe("1.234");
        // The person adds a digit at the end: the new text is read in en, and is that amount.
        const user = userEvent.setup();
        await user.keyboard("5");
        expect(field().value).toBe("1.2345");
        expect(out("issue")).toBe("tooManyDecimals");
        expect(out("value")).toBe("null");
        expect(hidden().value).toBe("");
        await user.keyboard("{Backspace}");
        expect(out("value")).toBe("1.234");
        expect(hidden().value).toBe("1.234");
    });

    it("the caret goes to the end of the rewritten text", async () => {
        const { harness } = await show({ initial: 1234.5, locale: "sv", decimals: 2 });
        field().focus();
        field().setSelectionRange(1, 1);
        harness.setOptions({ locale: "en" });
        await tick();
        await tick();
        // The caret was after the "1" of "1 234,5": the same place among the digits.
        expect(field().value).toBe("1234.5");
        expect([field().selectionStart, field().selectionEnd]).toEqual([1, 1]);
    });
});

describe("leaving the field never makes valid text invalid", () => {
    it("12,345,678,901,234 in SEK is the same number, and valid, after blur", async () => {
        await show({ locale: "en", currency: "SEK" });
        await putText("12,345,678,901,234");
        expect(out("value")).toBe("12345678901234");
        expect(out("issue")).toBe("none");
        await userEvent.tab();
        expect(field().value).toBe("12,345,678,901,234.00");
        expect(out("value")).toBe("12345678901234");
        expect(out("issue")).toBe("none");
        expect(field().validity.valid).toBe(true);
        expect(hidden().value).toBe("12345678901234");
    });

    it("for locales, currencies and sizes: valid before blur is valid after, with the same value", async () => {
        const sizes = ["1", "12345", "12345678901", "12345678901234", "123456789012345"];
        for (const locale of LOCALES) {
            for (const currency of ["SEK", "JPY", "KWD"]) {
                const { unmount } = await show({ locale, currency });
                for (const size of sizes) {
                    const typed = formatNumber(Number(size), { locale, decimals: 0 });
                    await putText(typed);
                    const label = `${locale} ${currency} ${typed}`;
                    expect(out("issue"), label).toBe("none");
                    const before = out("value");
                    field().blur();
                    await tick();
                    expect(out("issue"), label).toBe("none");
                    expect(out("value"), label).toBe(before);
                    expect(field().validity.valid, label).toBe(true);
                }
                unmount();
                cleanup();
            }
        }
    });
})

describe("what is shown and what is submitted never disagree", () => {
    it("1e-25 from the app is shown whole, flagged, and submitted as the same digits", async () => {
        await show({ initial: 1e-25, locale: "en", decimals: 2 });
        expect(field().value).toBe("0.0000000000000000000000001");
        expect(hidden().value).toBe("0.0000000000000000000000001");
        expect(out("value")).toBe("1e-25");
        expect(out("issue")).toBe("tooManyDecimals");
        expect(field().validity.valid).toBe(false);
        expect(out("changes")).toBe("0");
    });

    it("very large and very small values: the text is the number, and the form is stopped", async () => {
        for (const value of [1e21, 1e300, -1e300, 5e-324, 1.7976931348623157e308, 2 ** 53]) {
            const { unmount } = await show({ initial: value, locale: "en", decimals: 2 });
            expect(field().value.replace(/,/g, ""), String(value)).toBe(numberToPlain(value));
            expect(hidden().value, String(value)).toBe(numberToPlain(value));
            expect(out("value")).toBe(String(value));
            expect(field().validity.valid, String(value)).toBe(false);
            expect(out("changes")).toBe("0");
            unmount();
            cleanup();
        }
    });

    it("nothing is rounded to fit when the person leaves such a field", async () => {
        await show({ initial: 1e-25, locale: "en", decimals: 2 });
        field().focus();
        await userEvent.tab();
        expect(field().value).toBe("0.0000000000000000000000001");
        expect(out("value")).toBe("1e-25");
    });
});

describe("minus zero", () => {
    it("from the app: shown as 0, held as 0, submitted as 0, no callback", async () => {
        await show({ initial: -0, locale: "sv" });
        expect(field().value).toBe("0");
        expect(hidden().value).toBe("0");
        expect(out("changes")).toBe("0");
    });

    it("set later by the app: the same", async () => {
        await show({ initial: 5, locale: "sv", currency: "SEK" });
        await fireEvent.click(screen.getByTestId("set-negative-zero"));
        await tick();
        expect(field().value).toBe("0,00");
        expect(hidden().value).toBe("0");
        expect(out("changes")).toBe("0");
    });

    it("typing - and -0 on the way to -0,5 works, with one callback for each new number", async () => {
        await show({ locale: "sv" });
        const user = userEvent.setup();
        await user.click(field());
        await user.keyboard("-");
        expect(field().value).toBe("-");
        expect(out("value")).toBe("null");
        expect(out("changes")).toBe("0");
        await user.keyboard("0");
        expect(field().value).toBe("-0");
        expect(out("value")).toBe("0");
        expect(out("negative-zero")).toBe("false");
        expect(hidden().value).toBe("0");
        expect(out("changes")).toBe("1");
        await user.keyboard(",");
        expect(out("changes")).toBe("1");
        await user.keyboard("5");
        expect(field().value).toBe("-0,5");
        expect(out("value")).toBe("-0.5");
        expect(hidden().value).toBe("-0.5");
        expect(out("changes")).toBe("2");
    });

    it("-0 left as it is becomes 0 on blur", async () => {
        await show({ locale: "sv" });
        await putText("-0");
        await userEvent.tab();
        expect(field().value).toBe("0");
        expect(out("value")).toBe("0");
    });
});

describe("a zero group is never read as a different amount", () => {
    it("0,500 in English is unclear, not 500, and stays as typed", async () => {
        await show({ locale: "en", decimals: 3 });
        await putText("0,500");
        expect(out("issue")).toBe("ambiguous");
        expect(out("value")).toBe("null");
        expect(hidden().value).toBe("");
        await userEvent.tab();
        expect(field().value).toBe("0,500");
        expect(screen.getByRole("alert").textContent?.trim()).toBe(
            '"0,500" can be read two ways. Write the decimal separator as "." and leave out thousands separators, for example 1234.5.',
        );
    });

    it("0,500 in Swedish is 0.5 where three decimals are allowed, and too many where two are", async () => {
        const { harness } = await show({ locale: "sv", decimals: 3 });
        await putText("0,500");
        expect(out("value")).toBe("0.5");
        await userEvent.tab();
        expect(field().value).toBe("0,5");
        harness.setOptions({ decimals: 2 });
        await tick();
        await putText("0,500");
        expect(out("issue")).toBe("tooManyDecimals");
        expect(out("value")).toBe("null");
    });

    it("0500 is 500", async () => {
        await show({ locale: "en" });
        await putText("0500");
        expect(out("value")).toBe("500");
    });
});
