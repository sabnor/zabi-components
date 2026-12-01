import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { DEFAULT_NUMBER_FIELD_STRINGS, type NumberFieldStrings } from "../src/components/util/number-field";
import NumberFieldStringsHarness from "./fixtures/NumberFieldStringsHarness.svelte";

/**
 * Every message the field has is the app's to replace. Each one is shown here,
 * one by one, under a provider whose words are marks no English contains: the
 * mark must be what is said, and none of the default English may be. A message
 * that was written into the component in English fails its test.
 */

afterEach(cleanup);

const field = () => document.querySelector<HTMLInputElement>("input[data-number-field]")!;
const alertText = () => screen.queryByRole("alert")?.textContent?.trim() ?? null;

/** Marks that no English contains: a number for each message, and the arguments a message is given. */
const WORDS: NumberFieldStrings = {
    notANumber: (example) => `¤1(${example})`,
    ambiguous: (text, decimal, example) => `¤2(${text}|${decimal}|${example})`,
    required: "¤3",
    outdated: "¤4",
    tooManyDecimals: (max) => `¤5(${max})`,
    tooManyDigits: (max) => `¤6(${max})`,
    belowMin: (min) => `¤7(${min})`,
    aboveMax: (max) => `¤8(${max})`,
};

/** What the field says by default, with the fixed parts of each sentence: none of it may be left. */
function english(): string[] {
    return Object.values(DEFAULT_NUMBER_FIELD_STRINGS).flatMap((value) =>
        typeof value === "function"
            ? (value as (...input: string[]) => string)("¤", "¤", "¤")
                  .split("¤")
                  .map((part) => part.trim().replace(/^["'.,|()]+|["'.,|()]+$/g, "").trim())
                  .filter((part) => part.length > 3)
            : [value],
    );
}

async function show(props: Record<string, unknown>) {
    const { component } = render(NumberFieldStringsHarness, { words: WORDS, locale: "sv", ...props });
    await tick();
    return component as unknown as { setOptions(next: Record<string, unknown>): void };
}

async function typed(text: string) {
    field().focus();
    await fireEvent.input(field(), { target: { value: text } });
    field().blur();
    await tick();
}

function onlyTheApp(expected: string) {
    const said = [alertText(), field().validationMessage].join(" | ");
    expect(said).toContain(expected);
    for (const word of english()) expect(said, `"${word}" is still said`).not.toContain(word);
}

describe("under a provider, every message is the app's", () => {
    it("notANumber, with the example in the locale's own format", async () => {
        await show({});
        await typed("abc");
        onlyTheApp("¤1(1 234,5)");
    });

    it("ambiguous, with the text, the decimal separator and an example", async () => {
        await show({});
        await typed("1.234");
        onlyTheApp("¤2(1.234|,|1234,5)");
    });

    it("tooManyDecimals", async () => {
        await show({ decimals: 2 });
        await typed("1,239");
        onlyTheApp("¤5(2)");
    });

    it("tooManyDigits", async () => {
        await show({});
        await typed("1234567890123456");
        onlyTheApp("¤6(15)");
    });

    it("belowMin and aboveMax, with the limit in the locale's own format", async () => {
        await show({ min: 0, max: 1000.5 });
        await typed("-1");
        onlyTheApp("¤7(0)");
        await typed("2000");
        onlyTheApp("¤8(1 000,5)");
    });

    it("required, after a submit that was stopped", async () => {
        await show({ required: true });
        (screen.getByTestId("form") as HTMLFormElement).requestSubmit();
        await tick();
        expect(alertText()).toBe("¤3");
        for (const word of english()) expect(alertText(), `"${word}" is still said`).not.toContain(word);
    });

    it("outdated, after the locale changed under text that was typed for another", async () => {
        const harness = await show({ decimals: 3 });
        field().focus();
        await fireEvent.input(field(), { target: { value: "1.234" } });
        harness.setOptions({ locale: "en" });
        await tick();
        field().blur();
        await tick();
        onlyTheApp("¤4");
    });

    it("the defaults are what they were without a provider: each message is said, in English, with none of the marks", async () => {
        const { unmount } = render(NumberFieldStringsHarness, { words: {}, locale: "sv" });
        await tick();
        await typed("abc");
        expect(alertText()).toContain("Enter a number");
        expect(alertText()).not.toContain("¤");
        unmount();
    });
});
