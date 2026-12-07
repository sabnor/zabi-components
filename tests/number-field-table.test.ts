import { describe, expect, it } from "vitest";

import {
    checkNumber,
    formatNumber,
    fractionDigitsOf,
    numberToPlain,
    parseNumberText,
    type NumberIssue,
} from "../src/components/util/number-field";

/**
 * A table of unusual input with every expected result written by hand, and
 * round trips over many locales, currencies and sizes. Nothing here asks the
 * parser what the answer should be: an expected value is a literal, or is built
 * from digits chosen below.
 *
 * Rule for a leading zero (the first group of a grouped text starts with 0):
 *   - exactly "0" and one separator and three digits ("0,500", "0 500",
 *     "0.500", "0'500" where that separator is not the decimal one) could be
 *     0.5 or 500: "ambiguous", whose message says how to write the amount;
 *   - any other grouped text with a first group that starts with 0
 *     ("01,234", "00,500", "0,500,000", "0,50,000", "0,500.25"): "notANumber".
 *   - without a group separator a leading zero is part of the number
 *     ("0500", "007" are 500 and 7): there is only one amount it can mean.
 */

type Expected = number | NumberIssue;
type Case = [locale: string, text: string, expected: Expected, extra?: { currency?: string; unit?: string }];

function read(locale: string, text: string, extra: { currency?: string; unit?: string } = {}): Expected {
    const parsed = parseNumberText(text, { locale, ...extra });
    if (!parsed.ok) return parsed.issue;
    if (parsed.value === null) throw new Error(`"${text}" read as empty`);
    return parsed.value;
}

const TABLE: Case[] = [
    // A first group that starts with zero, one separator, three digits: 0.5 or 500.
    ["en", "0,500", "ambiguous"],
    ["en-IN", "0,500", "ambiguous"],
    ["de", "0.500", "ambiguous"],
    ["es", "0.500", "ambiguous"],
    ["it", "0.500", "ambiguous"],
    ["sv", "0 500", "ambiguous"],
    ["en", "0 500", "ambiguous"],
    ["en", "0 500", "ambiguous"],
    ["fr", "0 500", "ambiguous"],
    ["en", "0 500", "ambiguous"],
    ["en", "0'500", "ambiguous"],
    ["de-CH", "0'500", "ambiguous"],
    ["de-CH", "0’500", "ambiguous"],
    ["hi", "0,500", "ambiguous"],
    ["sv", "0.500", "ambiguous"],
    ["en", "-0,500", "ambiguous"],
    ["en", "−0,500", "ambiguous"],
    ["en", "+0,500", "ambiguous"],
    ["en", "$0,500", "ambiguous", { currency: "USD" }],
    ["en", "0,500 USD", "ambiguous", { currency: "USD" }],
    ["sv", "0 500 kr", "ambiguous", { currency: "SEK" }],
    ["sv", "kr 0 500", "ambiguous", { currency: "SEK" }],
    ["en", "0,500 kg", "ambiguous", { unit: "kg" }],
    ["ar-EG-u-nu-arab", "٠٬٥٠٠", "ambiguous"],
    ["hi-u-nu-deva", "०,५००", "ambiguous"],
    // Any other grouped text whose first group starts with zero.
    ["en", "00,500", "notANumber"],
    ["en", "01,234", "notANumber"],
    ["en", "0,500,000", "notANumber"],
    ["en", "0 500 000", "notANumber"],
    ["sv", "0 500 000", "notANumber"],
    ["de", "0.500.000", "notANumber"],
    ["de-CH", "0'500'000", "notANumber"],
    ["hi", "0,50,000", "notANumber"],
    ["hi", "01,00,000", "notANumber"],
    ["en", "0,500.25", "notANumber"],
    ["de", "0.500,25", "notANumber"],
    ["sv", "0 500,25", "notANumber"],
    ["en", "-01,234", "notANumber"],
    ["en", "$00,500", "notANumber", { currency: "USD" }],
    ["en", "0,5", "notANumber"],
    ["sv", "0 5", "notANumber"],
    ["ar-EG-u-nu-arab", "٠٬٥٠٠٬٠٠٠", "notANumber"],
    // Where that separator IS the decimal one, it is a decimal.
    ["sv", "0,500", 0.5],
    ["de", "0,500", 0.5],
    ["fr", "0,500", 0.5],
    ["es", "0,500", 0.5],
    ["en", "0.500", 0.5],
    ["en-IN", "0.500", 0.5],
    ["de-CH", "0.500", 0.5],
    ["sv", "0,5", 0.5],
    ["en", "0.5", 0.5],
    ["sv", "0,500 kr", 0.5, { currency: "SEK" }],
    ["ar-EG-u-nu-arab", "٠٫٥٠٠", 0.5],
    ["hi-u-nu-deva", "०.५००", 0.5],
    ["sv", ",500", 0.5],
    ["en", ".500", 0.5],
    ["sv", "0.5", 0.5],
    ["de-CH", "0,5", 0.5],
    // A leading zero without a group separator is part of the number: only one amount it can be.
    ["en", "0500", 500],
    ["en", "007", 7],
    ["sv", "0500", 500],
    ["sv", "-007", -7],
    ["en", "00", 0],
    ["en", "0500.5", 500.5],
    ["sv", "0007,25", 7.25],
    ["en", "0", 0],
    ["sv", "0,0", 0],
    // A first group that does not start with zero is a group, by the locale's rule.
    ["en", "1,234", 1234],
    ["en", "10,000", 10000],
    ["en", "100,000", 100000],
    ["en", "999,999", 999999],
    ["en", "1,000", 1000],
    ["en", "1,000,000", 1000000],
    ["en", "1,234.50", 1234.5],
    ["en", "100,000.5", 100000.5],
    ["en", "1,0,000", "notANumber"],
    ["en", "1,00", "notANumber"],
    ["en", "1,0000", "notANumber"],
    ["de", "1.234", 1234],
    ["de", "10.000", 10000],
    ["de", "1.234,50", 1234.5],
    ["sv", "1 234", 1234],
    ["sv", "10 000", 10000],
    ["sv", "1 234", 1234],
    ["sv", "1 234,5", 1234.5],
    ["de-CH", "1'234", 1234],
    ["de-CH", "10’000.5", 10000.5],
    ["hi", "10,00,000", 1000000],
    ["hi", "1,00,000.25", 100000.25],
    ["hi", "12,34,567", 1234567],
    ["hi", "1,234,567", "notANumber"],
    ["en", "12,34,567", "notANumber"],
    // Signs, currency and units around those.
    ["en", "-1,234", -1234],
    ["en", "−1,234.5", -1234.5],
    ["sv", "−1 234,5", -1234.5],
    ["sv", "-1 234,5 kr", -1234.5, { currency: "SEK" }],
    ["en", "-$1,234.5", -1234.5, { currency: "USD" }],
    ["en", "USD 1,234.5", 1234.5, { currency: "USD" }],
    ["sv", "12,5 kg", 12.5, { unit: "kg" }],
    ["sv", "1 234 kg", 1234, { unit: "kg" }],
    ["en", "-0", 0],
    ["en", "−0", 0],
    ["sv", "-0,0", 0],
    ["sv", "−0", 0],
    // Ambiguity that was there already.
    ["sv", "1.234", "ambiguous"],
    ["sv", "123.456", "ambiguous"],
    ["fr", "1.234", "ambiguous"],
    ["de-CH", "1,234", "ambiguous"],
    ["sv", "1.5", 1.5],
    ["sv", "1.2345", 1.2345],
    ["en", "1.234", 1.234],
    ["en", "1,23", "notANumber"],
    // Digits that are too many, and zeros that are not digits of the amount.
    ["en", "123,456,789,012,345", 123456789012345],
    ["en", "1,234,567,890,123,456", "tooManyDigits"],
    ["en", "12,345,678,901,234", 12345678901234],
    ["en", "12,345,678,901,234.00", 12345678901234],
    ["en", "12,345,678,901,234.50", 12345678901234.5],
    ["sv", "12345678901234,50", 12345678901234.5],
    ["sv", "12345678901234,00", 12345678901234],
    ["en", "100000000000000.00", 100000000000000],
    ["en", "999999999999999.00", 999999999999999],
    ["en", "1000000000000000.00", "tooManyDigits"],
    ["en", "1.5000000000000000000", 1.5],
    ["sv", "0,10000000000000000", 0.1],
    ["sv", "0,1234567890123456", "tooManyDigits"],
    ["sv", "0,12345678901234560", "tooManyDigits"],
    ["en", "0.000000000000001", 1e-15],
    ["en", "9007199254740993", "tooManyDigits"],
    // Things that are not numbers.
    ["en", "1e3", "notANumber"],
    ["en", "(1,234)", "notANumber"],
    ["en", "1,234-", "notANumber"],
    ["en", "--1", "notANumber"],
    ["en", "1,,234", "notANumber"],
    ["en", "1, 234", "notANumber"],
    ["en", "1 ,234", "notANumber"],
    ["en", "0x1F", "notANumber"],
    ["en", "Infinity", "notANumber"],
    ["en", "NaN", "notANumber"],
    ["en", "kr 5", "notANumber"],
    ["en", "Rs. 1,234", "notANumber"],
    ["en", "US$ 5", "notANumber", { currency: "USD" }],
    ["sv", "kr. 5", "notANumber", { currency: "SEK" }],
];

describe("a table of unusual input, every result written by hand", () => {
    it(`has ${TABLE.length} cases`, () => {
        expect(TABLE.length).toBeGreaterThan(130);
    });

    it.each(TABLE)("%s: %j", (locale, text, expected, extra) => {
        const result = read(locale, text, extra);
        expect(result, `${locale} ${JSON.stringify(text)}`).toBe(expected);
    });
});

/** Values built from digits chosen here, not computed: an integer part, and the fraction digits kept. */
const INTEGERS = ["0", "7", "1234", "1234567", "99999999999", "12345678901234"];
const FRACTION = "123456";
const LOCALES = ["en", "en-GB", "en-IN", "sv", "sv-SE", "nb", "fi", "da", "de", "de-CH", "de-AT", "fr", "fr-CH", "es", "it", "nl", "pt-BR", "pl", "ru", "cs", "tr", "ja", "ko", "zh", "hi", "he", "ar", "ar-EG", "fa", "th", "id"];
const CURRENCIES = [undefined, "SEK", "JPY", "KWD", "USD"] as const;

describe("round trips: written, then read, is the same number", () => {
    it("31 locales, 5 currency settings, 0 to 6 decimals, both signs, 15 digits and under", { timeout: 60_000 }, () => {
        let cases = 0;
        const started = performance.now();
        for (const locale of LOCALES) {
            for (const currency of CURRENCIES) {
                for (let decimals = 0; decimals <= 6; decimals += 1) {
                    for (const integer of INTEGERS) {
                        for (const fractionDigits of new Set([0, Math.min(decimals, 6)])) {
                            for (const sign of ["", "-"]) {
                                if (integer.length + fractionDigits > 15) continue;
                                const digits = fractionDigits ? `${integer}.${FRACTION.slice(0, fractionDigits)}` : integer;
                                const value = Number(`${sign}${digits}`) || 0;
                                const text = formatNumber(value, { locale, decimals, currency });
                                const parsed = parseNumberText(text, { locale, currency });
                                const label = `${locale} ${currency} d${decimals} ${sign}${digits} -> ${JSON.stringify(text)}`;
                                expect(parsed.ok, label).toBe(true);
                                if (parsed.ok) {
                                    expect(parsed.value, label).toBe(value);
                                    expect(checkNumber(parsed, { decimals: Math.max(decimals, fractionDigits) }), label).toBeNull();
                                }
                                cases += 1;
                            }
                        }
                    }
                }
            }
        }
        console.log(`ROUNDTRIP ${cases} cases in ${Math.round(performance.now() - started)}ms`);
        expect(cases).toBeGreaterThan(10000);
    });

    it("15 digits, which a number holds exactly, round trip too; 16 are refused", () => {
        for (const locale of ["en", "sv", "de", "fr", "de-CH", "hi"]) {
            for (const text of ["999999999999999", "123456789012345", "-123456789012345"]) {
                const value = Number(text);
                const written = formatNumber(value, { locale, decimals: 0 });
                const parsed = parseNumberText(written, { locale });
                expect(parsed.ok && parsed.value, `${locale} ${written}`).toBe(value);
            }
            const sixteen = formatNumber(1234567890123456, { locale, decimals: 0 });
            expect(parseNumberText(sixteen, { locale }), locale).toEqual({ ok: false, issue: "tooManyDigits" });
        }
    });
});

describe("leaving the field never turns a valid text into an invalid one", () => {
    it("text typed in a locale, then written with a currency's decimals: valid before, valid after, the same value", () => {
        let cases = 0;
        for (const locale of LOCALES) {
            for (const currency of CURRENCIES) {
                for (const integer of INTEGERS) {
                    for (const decimals of [0, 2, 3]) {
                        const typed = formatNumber(Number(integer), { locale, decimals: 0 });
                        const before = parseNumberText(typed, { locale, currency });
                        const label = `${locale} ${currency} ${integer} d${decimals} ${JSON.stringify(typed)}`;
                        expect(before.ok, label).toBe(true);
                        if (!before.ok || before.value === null) continue;
                        const after = parseNumberText(formatNumber(before.value, { locale, decimals, currency }), { locale, currency });
                        expect(after.ok, label).toBe(true);
                        if (after.ok) expect(after.value, label).toBe(before.value);
                        cases += 1;
                    }
                }
            }
        }
        expect(cases).toBeGreaterThan(2000);
    });

    it("an earlier version wrote .00 after 12,345,678,901,234 in SEK and then refused it as too many digits", () => {
        const typed = "12,345,678,901,234";
        const before = parseNumberText(typed, { locale: "en", currency: "SEK" });
        expect(before).toEqual({ ok: true, value: 12345678901234, fractionDigits: 0 });
        const blurred = formatNumber(12345678901234, { locale: "en", decimals: 2, currency: "SEK" });
        expect(blurred).toBe("12,345,678,901,234.00");
        expect(parseNumberText(blurred, { locale: "en", currency: "SEK" })).toEqual({ ok: true, value: 12345678901234, fractionDigits: 2 });
    });
});

describe("what is written is the number, never rounded and never a different one", () => {
    it("more fraction digits than Intl writes: the plain digits, not a rounded text", () => {
        expect(formatNumber(1e-25, { locale: "en", decimals: 2 })).toBe("0.0000000000000000000000001");
        expect(formatNumber(1e-25, { locale: "sv", decimals: 2 })).toBe("0.0000000000000000000000001");
        expect(formatNumber(-1.5e-22, { locale: "en", decimals: 2 })).toBe("-0.00000000000000000000015");
        expect(fractionDigitsOf(1e-25)).toBe(25);
    });

    it("what is written, without its separators, is what a form would submit", () => {
        for (const value of [0.1 + 0.2, 1e-25, 123456789.123456789, 1e21, 2 ** 53, 1.2345678901234567e25, -(0.1 + 0.2), 1 / 3, 1e300, -1e300, 5e-324, 1.7976931348623157e308]) {
            const text = formatNumber(value, { locale: "en", decimals: 2 });
            expect(text.replace(/,/g, ""), String(value)).toBe(numberToPlain(value));
        }
    });

    it("a number it cannot hold exactly is an issue that blocks, never one that is rounded away", () => {
        for (const value of [0.1 + 0.2, 1e-25, 1e21, 1e300, 5e-324]) {
            const text = formatNumber(value, { locale: "en", decimals: 2 });
            const parsed = parseNumberText(text, { locale: "en" });
            const issue = checkNumber(parsed, { decimals: 2 });
            expect(issue, String(value)).not.toBeNull();
        }
    });

    it("minus zero is zero", () => {
        expect(formatNumber(-0, { locale: "en", decimals: 2 })).toBe("0");
        expect(formatNumber(-0, { locale: "sv", decimals: 2, currency: "SEK" })).toBe("0,00");
        expect(numberToPlain(-0)).toBe("0");
        const parsed = parseNumberText("-0", { locale: "sv" });
        expect(parsed.ok && Object.is(parsed.value, 0)).toBe(true);
    });
});
