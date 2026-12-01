import { describe, expect, it } from "vitest";

import {
    DEFAULT_NUMBER_FIELD_STRINGS,
    NUMBER_FIELD_DEFAULT_LOCALE,
    checkNumber,
    currencyCode,
    currencyDecimals,
    formatNumber,
    fractionDigitsOf,
    numberExample,
    numberInputMode,
    numberIssueMessage,
    numberSymbols,
    numberToPlain,
    parseNumberText,
    resolveDecimals,
    resolveNumberLocale,
} from "../src/components/util/number-field";

const NBSP = " ";
const NNBSP = " ";
const THIN = " ";
const MINUS = "−";

/** The value of a text, or its issue. */
function read(text: string, locale?: string, extra: { currency?: string; unit?: string } = {}) {
    const parsed = parseNumberText(text, { locale, ...extra });
    return parsed.ok ? parsed.value : parsed.issue;
}

describe("the locale", () => {
    it("falls back to a fixed English, not to the environment's language", () => {
        expect(resolveNumberLocale(undefined)).toBe(NUMBER_FIELD_DEFAULT_LOCALE);
        expect(resolveNumberLocale("")).toBe("en");
        expect(resolveNumberLocale("not a locale")).toBe("en");
        expect(resolveNumberLocale("xx-unknown")).toBe("en");
        expect(resolveNumberLocale(["xx-unknown", "sv"])).toBe("sv");
        expect(resolveNumberLocale("sv-SE")).toBe("sv-SE");
    });

    it("reads the separators from Intl, not from a table", () => {
        const sv = numberSymbols("sv");
        expect([sv.decimal, sv.decimalKey, sv.groupKey]).toEqual([",", ",", " "]);
        expect(sv.minus).toBe(MINUS);
        const en = numberSymbols("en");
        expect([en.decimal, en.groupKey]).toEqual([".", ","]);
        const de = numberSymbols("de");
        expect([de.decimalKey, de.groupKey]).toEqual([",", "."]);
        const ch = numberSymbols("de-CH");
        expect([ch.decimalKey, ch.groupKey]).toEqual([".", "'"]);
        expect(numberSymbols("hi").indian).toBe(true);
        expect(numberSymbols("en").indian).toBe(false);
        // Latin digits, whatever the locale's default numbering system is.
        expect(numberSymbols("ar").digits.join("")).toBe("0123456789");
    });
});

describe("the environment", () => {
    it("is never asked for its language: every Intl.NumberFormat is made with a locale", () => {
        const original = Intl.NumberFormat;
        const asked: unknown[] = [];
        Intl.NumberFormat = new Proxy(original, {
            construct(target, args) {
                asked.push(args[0]);
                return Reflect.construct(target, args);
            },
        });
        try {
            formatNumber(1234.5, { decimals: 2 });
            formatNumber(1234.5, { locale: "xx-unknown", decimals: 2, currency: "EUR" });
            formatNumber(1234.5, { locale: "sv-FI", decimals: 2, currency: "SEK" });
            parseNumberText("1 234,5 kr", { locale: "da-GL", currency: "SEK", unit: "kg" });
            parseNumberText("abc", {});
            numberIssueMessage("belowMin", "-1", { decimals: 2, min: 0 });
            numberInputMode(0, 2);
            resolveDecimals(undefined, "JPY");
        } finally {
            Intl.NumberFormat = original;
        }
        expect(asked.length).toBeGreaterThan(0);
        expect(asked.filter((locale) => typeof locale !== "string" || locale === "")).toEqual([]);
    });
});

describe("parseNumberText", () => {
    it.each([
        ["", null],
        ["   ", null],
        ["0", 0],
        ["7", 7],
        ["007", 7],
        ["-0", 0],
        ["1234", 1234],
        ["1 234", 1234],
        [`1${NBSP}234`, 1234],
        [`1${NNBSP}234`, 1234],
        [`1${THIN}234`, 1234],
        ["1 234 567", 1234567],
        ["1 234,5", 1234.5],
        ["1 234,50", 1234.5],
        ["1234,5", 1234.5],
        ["0,5", 0.5],
        [",5", 0.5],
        ["5,", 5],
        ["12.5", 12.5],
        ["12.50", 12.5],
        ["1.5", 1.5],
        ["1.234,50", 1234.5],
        ["1,234.50", 1234.5],
        ["1.234.567,89", 1234567.89],
        [`${MINUS}12,5`, -12.5],
        ["-12,5", -12.5],
        ["+12,5", 12.5],
        [`${MINUS} 12,5`, -12.5],
        ["–12", -12],
        ["  12,5  ", 12.5],
        ["1,234", 1.234],
    ])("Swedish: %j is %j", (text, value) => {
        expect(read(text, "sv")).toBe(value);
    });

    it.each([
        ["1234", 1234],
        ["1,234", 1234],
        ["1,234,567", 1234567],
        ["1,234.50", 1234.5],
        ["1,234,567.89", 1234567.89],
        ["1234.5", 1234.5],
        [".5", 0.5],
        ["5.", 5],
        ["1.234", 1.234],
        ["1 234.5", 1234.5],
        [`${MINUS}1,234.5`, -1234.5],
        ["-1,234.5", -1234.5],
        ["1.234,50", 1234.5],
        ["1 234,5", 1234.5],
        ["12,5", "notANumber"],
        ["1,23", "notANumber"],
        [",5", "notANumber"],
        ["1,2345", "notANumber"],
        ["12,34,567", "notANumber"],
    ])("English: %j is %j", (text, value) => {
        expect(read(text, "en")).toBe(value);
    });

    it.each([
        ["1.234", 1234],
        ["1.234.567", 1234567],
        ["1.234,5", 1234.5],
        ["1,5", 1.5],
        ["1,234", 1.234],
        ["1.5", "notANumber"],
        ["1.23", "notANumber"],
    ])("German: %j is %j", (text, value) => {
        expect(read(text, "de")).toBe(value);
    });

    it.each([
        ["1'234.50", 1234.5],
        ["1’234.50", 1234.5],
        ["1'234'567", 1234567],
        ["12,5", 12.5],
        ["1,234", "ambiguous"],
    ])("Swiss German: %j is %j", (text, value) => {
        expect(read(text, "de-CH")).toBe(value);
    });

    it("Indian grouping, as the locale writes it", () => {
        expect(read("12,34,567.5", "hi")).toBe(1234567.5);
        expect(read("1,234", "hi")).toBe(1234);
        expect(read("12,34,567.5", "en")).toBe("notANumber");
    });

    describe("a separator that could be a decimal point or a thousands separator", () => {
        it("takes the locale's own decimal separator for a decimal one", () => {
            expect(read("1.234", "en")).toBe(1.234);
            expect(read("1,234", "sv")).toBe(1.234);
            expect(read("1,234", "de")).toBe(1.234);
        });

        it("takes the locale's grouping separator for a grouping one, between groups of three", () => {
            expect(read("1,234", "en")).toBe(1234);
            expect(read("1.234", "de")).toBe(1234);
            expect(read("1 234", "sv")).toBe(1234);
        });

        it("refuses the other one when exactly three digits follow, instead of choosing", () => {
            expect(read("1.234", "sv")).toBe("ambiguous");
            expect(read("1.234", "fr")).toBe("ambiguous");
            expect(read("12.345", "sv")).toBe("ambiguous");
            expect(read("123.456", "sv")).toBe("ambiguous");
            expect(read("1,234", "de-CH")).toBe("ambiguous");
        });

        it("reads it as a decimal point where it cannot be a grouping one", () => {
            expect(read("1.5", "sv")).toBe(1.5);
            expect(read("1.50", "sv")).toBe(1.5);
            expect(read("1.2345", "sv")).toBe(1.2345);
            expect(read("1234.567", "sv")).toBe(1234.567);
            expect(read(".5", "sv")).toBe(0.5);
        });

        it("reads the last of two kinds as the decimal separator, in every locale", () => {
            for (const locale of ["sv", "en", "de", "fr", "de-CH"]) {
                expect(read("1.234,5", locale), locale).toBe(1234.5);
                expect(read("1,234.5", locale), locale).toBe(1234.5);
            }
        });

        it("never reads a lone grouping separator out of place as a different amount", () => {
            // "1,23" in English is neither 123 nor 1.23.
            expect(read("1,23", "en")).toBe("notANumber");
            expect(read("1.23", "de")).toBe("notANumber");
            expect(read("1,2,3", "en")).toBe("notANumber");
            expect(read("1.2.3", "sv")).toBe("notANumber");
        });
    });

    it.each([
        "abc",
        "-",
        "+",
        ",",
        ".",
        "1,2,3",
        "1..2",
        "1 ,5",
        "1, 5",
        "12-",
        "(12)",
        "1e3",
        "0x10",
        "1 2",
        "1 23 456",
        "--5",
        "1,5,5",
        "1 234,5 6",
        "12abc",
        "NaN",
        "Infinity",
        "٣",
    ])("does not read %j in Swedish", (text) => {
        const parsed = parseNumberText(text, { locale: "sv" });
        expect(parsed.ok, text).toBe(false);
    });

    it("does not drop anything: an unreadable text is an issue, never a number", () => {
        for (const text of ["12abc", "1 2", "1e3", "(12)", "12-", "--5", "12 kronor"]) {
            expect(read(text, "sv"), text).toBe("notANumber");
        }
    });

    describe("currency and unit", () => {
        it("accepts the field's own currency, as a symbol or a code, before or after", () => {
            for (const text of ["1 234,50 kr", "1 234,50 SEK", "SEK 1 234,50", "kr 1 234,50", "1 234,50kr", "1 234,50 sek"]) {
                expect(read(text, "sv", { currency: "SEK" }), text).toBe(1234.5);
            }
            expect(read("$1,234.50", "en", { currency: "USD" })).toBe(1234.5);
            expect(read("-$1,234.50", "en", { currency: "USD" })).toBe(-1234.5);
            expect(read("$-1,234.50", "en", { currency: "USD" })).toBe(-1234.5);
            expect(read("1,234.50 USD", "en", { currency: "USD" })).toBe(1234.5);
            expect(read("1.234,50 €", "de", { currency: "EUR" })).toBe(1234.5);
            expect(read(`${MINUS}1 234,50 kr`, "sv", { currency: "SEK" })).toBe(-1234.5);
        });

        it("does not read another currency as this one", () => {
            expect(read("100 USD", "sv", { currency: "SEK" })).toBe("notANumber");
            expect(read("$100", "sv", { currency: "SEK" })).toBe("notANumber");
            expect(read("100 kr", "sv")).toBe("notANumber");
        });

        it("accepts the field's own unit", () => {
            expect(read("12,5 kg", "sv", { unit: "kg" })).toBe(12.5);
            expect(read("12,5kg", "sv", { unit: "kg" })).toBe(12.5);
            expect(read("12,5 KG", "sv", { unit: "kg" })).toBe(12.5);
            expect(read("12,5 g", "sv", { unit: "kg" })).toBe("notANumber");
            expect(read("12,5 kg", "sv")).toBe("notANumber");
        });

        it("a text that is only the currency is not a number", () => {
            expect(read("kr", "sv", { currency: "SEK" })).toBe("notANumber");
        });
    });

    describe("digits", () => {
        it("accepts 15 digits and refuses 16 instead of rounding the last away", () => {
            expect(read("123456789012345", "en")).toBe(123456789012345);
            expect(read("1234567890123456", "en")).toBe("tooManyDigits");
            expect(read("1 234 567 890 123,456", "sv")).toBe("tooManyDigits");
            expect(read("0,1234567890123456", "sv")).toBe("tooManyDigits");
            expect(read("0,000000000000001", "sv")).toBe(1e-15);
            expect(read("9007199254740993", "en")).toBe("tooManyDigits");
        });

        it("reads the locale's own digits", () => {
            expect(read("١٢٣٫٥", "ar-EG-u-nu-arab")).toBe(123.5);
            expect(read("123.5", "ar-EG-u-nu-arab")).toBe(123.5);
        });
    });
});

describe("checkNumber", () => {
    const limits = { decimals: 2, min: 0, max: 100 };
    const check = (text: string, own = limits) => checkNumber(parseNumberText(text, { locale: "sv" }), own);

    it("is null for an empty text and a good one", () => {
        expect(check("")).toBeNull();
        expect(check("50")).toBeNull();
        expect(check("100")).toBeNull();
        expect(check("0")).toBeNull();
        expect(check("12,34")).toBeNull();
    });

    it("counts the decimals typed, zeros included, and does not round", () => {
        expect(check("1,234")).toBe("tooManyDecimals");
        expect(check("10,000")).toBe("tooManyDecimals");
        expect(check("1,5", { ...limits, decimals: 0 })).toBe("tooManyDecimals");
        expect(check("1", { ...limits, decimals: 0 })).toBeNull();
    });

    it("tells a value out of range from a text that is not a number", () => {
        expect(check("-1")).toBe("belowMin");
        expect(check("100,01")).toBe("aboveMax");
        expect(check("abc")).toBe("notANumber");
        expect(check("1.234")).toBe("ambiguous");
        expect(checkNumber(parseNumberText("1,5", { locale: "en" }), limits)).toBe("notANumber");
    });

    it("has no range without min and max", () => {
        expect(check("-5000000", { decimals: 2 })).toBeNull();
    });
});

describe("numberToPlain", () => {
    it.each([
        [1234.5, "1234.5"],
        [-1234.5, "-1234.5"],
        [0, "0"],
        [-0, "0"],
        [1e21, "1000000000000000000000"],
        [1.5e-7, "0.00000015"],
        [-1.5e-7, "-0.00000015"],
        [1.2345e-10, "0.00000000012345"],
        [123456789012345, "123456789012345"],
        [null, ""],
        [undefined, ""],
        [NaN, ""],
        [Infinity, ""],
    ])("%s is %j", (value, plain) => {
        expect(numberToPlain(value as number)).toBe(plain);
    });

    it("never writes an exponent or a locale's separators", () => {
        for (const value of [1e-7, 1e-10, 12345678.9, 1e15, 0.000001]) {
            expect(numberToPlain(value)).toMatch(/^-?\d+(\.\d+)?$/);
        }
    });

    it("fractionDigitsOf", () => {
        expect(fractionDigitsOf(5)).toBe(0);
        expect(fractionDigitsOf(5.25)).toBe(2);
        expect(fractionDigitsOf(1.5e-7)).toBe(8);
    });
});

describe("formatNumber", () => {
    it("writes a number as the locale does", () => {
        expect(formatNumber(1234.5, { locale: "sv", decimals: 2 })).toBe(`1${NBSP}234,5`);
        expect(formatNumber(1234.5, { locale: "sv", decimals: 2, currency: "SEK" })).toBe(`1${NBSP}234,50`);
        expect(formatNumber(1234.5, { locale: "en", decimals: 2, currency: "USD" })).toBe("1,234.50");
        expect(formatNumber(-1234.5, { locale: "en", decimals: 2 })).toBe("-1,234.5");
        expect(formatNumber(-1234.5, { locale: "sv", decimals: 2 })).toBe(`${MINUS}1${NBSP}234,5`);
        expect(formatNumber(1234.5, { locale: "de", decimals: 2 })).toBe("1.234,5");
        expect(formatNumber(1234.5, { locale: "fr", decimals: 2, currency: "EUR" })).toBe(`1${NNBSP}234,50`);
        expect(formatNumber(1234567.5, { locale: "hi", decimals: 2 })).toBe("12,34,567.5");
        expect(formatNumber(1234, { locale: "ja", decimals: 0, currency: "JPY" })).toBe("1,234");
        expect(formatNumber(0, { locale: "sv", decimals: 2 })).toBe("0");
    });

    it("is empty for null and what is not a number", () => {
        expect(formatNumber(null, { decimals: 2 })).toBe("");
        expect(formatNumber(undefined, { decimals: 2 })).toBe("");
        expect(formatNumber(NaN, { decimals: 2 })).toBe("");
    });

    it("never rounds: a value with more decimals than allowed is written in full", () => {
        expect(formatNumber(1.23456, { locale: "en", decimals: 2 })).toBe("1.23456");
        expect(formatNumber(0.005, { locale: "en", decimals: 2 })).toBe("0.005");
        expect(formatNumber(1.5e-7, { locale: "en", decimals: 2 })).toBe("0.00000015");
    });

    it("has no bidirectional marks in its text", () => {
        expect(formatNumber(-5, { locale: "he", decimals: 0 })).toBe("-5");
        expect(formatNumber(-5, { locale: "ar-EG", decimals: 0 })).toBe("-5");
    });

    it("the same text for the same arguments, whatever the runtime's own language", () => {
        // The default locale is a constant; nothing here asks the runtime for its own.
        expect(formatNumber(1234.5, { decimals: 2 })).toBe("1,234.5");
        expect(formatNumber(1234.5, { locale: "xx-unknown", decimals: 2 })).toBe("1,234.5");
    });
});

describe("a number written and read again is the same number", () => {
    const locales = ["en", "en-GB", "en-IN", "sv", "sv-SE", "nb", "fi", "da", "de", "de-CH", "de-AT", "fr", "fr-CH", "es", "it", "nl", "pt-BR", "pl", "ru", "cs", "tr", "ja", "ko", "zh", "hi", "he", "ar", "ar-EG", "fa", "th", "id"];
    const values = [0, 1, -1, 5, 12.5, -12.5, 999, 1000, 1234, 1234.5, -1234.56, 12345.67, 123456.78, 1234567.89, 0.5, 0.05, 0.01, 99999999.99, 123456789012.34, -999999999999.99, 1e-7];

    it.each(locales)("%s, with and without a currency", (locale) => {
        for (const value of values) {
            for (const currency of [undefined, "SEK"]) {
                const decimals = Math.max(2, fractionDigitsOf(value));
                const text = formatNumber(value, { locale, decimals, currency });
                const parsed = parseNumberText(text, { locale, currency });
                expect(parsed.ok, `${locale} ${value} -> "${text}"`).toBe(true);
                if (parsed.ok) expect(parsed.value, `${locale} ${value} -> "${text}"`).toBe(value);
            }
        }
    });

    it("a currency symbol in the text is read too", () => {
        for (const locale of ["en", "sv", "de", "fr", "ja"]) {
            for (const currency of ["SEK", "USD", "EUR", "JPY"]) {
                const text = new Intl.NumberFormat(locale, { style: "currency", currency, numberingSystem: "latn" }).format(-1234);
                expect(read(text, locale, { currency }), `${locale} ${text}`).toBe(-1234);
            }
        }
    });

    it("the text of the machine string is read by every locale that writes digits the same", () => {
        for (const value of [1234.5, -0.25, 7]) {
            expect(read(numberToPlain(value), "en")).toBe(value);
        }
    });
});

describe("decimals and currency", () => {
    it("knows a currency's decimals", () => {
        expect(currencyCode("sek")).toBe("SEK");
        expect(currencyCode("SEKK")).toBeUndefined();
        expect(currencyCode("XXXX")).toBeUndefined();
        expect(currencyCode(undefined)).toBeUndefined();
        expect(currencyDecimals("SEK")).toBe(2);
        expect(currencyDecimals("JPY")).toBe(0);
        expect(currencyDecimals("KWD")).toBe(3);
    });

    it("resolves the decimals: given, else the currency's, else two", () => {
        expect(resolveDecimals(undefined)).toBe(2);
        expect(resolveDecimals(undefined, "SEK")).toBe(2);
        expect(resolveDecimals(undefined, "JPY")).toBe(0);
        expect(resolveDecimals(undefined, "KWD")).toBe(3);
        expect(resolveDecimals(4, "SEK")).toBe(4);
        expect(resolveDecimals(0)).toBe(0);
        expect(resolveDecimals(-3)).toBe(0);
        expect(resolveDecimals(2.9)).toBe(2);
        expect(resolveDecimals(100)).toBe(20);
        expect(resolveDecimals(NaN)).toBe(2);
    });

    it("a currency pads to its decimals, never past the decimals allowed", () => {
        expect(formatNumber(5, { locale: "en", decimals: 2, currency: "SEK" })).toBe("5.00");
        expect(formatNumber(5, { locale: "en", decimals: 0, currency: "SEK" })).toBe("5");
        expect(formatNumber(5, { locale: "en", decimals: 3, currency: "SEK" })).toBe("5.00");
        expect(formatNumber(5, { locale: "en", decimals: 2 })).toBe("5");
    });
});

describe("the keyboard", () => {
    it("a field that cannot be negative has a number pad; one that can has the full keyboard, since a phone's decimal pad may have no minus key", () => {
        expect(numberInputMode(0, 2)).toBe("decimal");
        expect(numberInputMode(10, 2)).toBe("decimal");
        expect(numberInputMode(0, 0)).toBe("numeric");
        expect(numberInputMode(undefined, 2)).toBe("text");
        expect(numberInputMode(-5, 2)).toBe("text");
    });
});

describe("messages", () => {
    const context = { locale: "sv", decimals: 2, min: 0, max: 1000.5 };

    it("say how to fix each issue, with numbers as the locale writes them", () => {
        expect(numberIssueMessage("notANumber", "abc", context)).toBe(`Enter a number, for example 1${NBSP}234,5.`);
        expect(numberIssueMessage("tooManyDecimals", "1,234", context)).toBe("Use at most 2 decimals.");
        expect(numberIssueMessage("tooManyDecimals", "1,5", { ...context, decimals: 0 })).toBe("Enter a whole number, without decimals.");
        expect(numberIssueMessage("tooManyDecimals", "1,5", { ...context, decimals: 1 })).toBe("Use at most 1 decimal.");
        expect(numberIssueMessage("tooManyDigits", "", context)).toBe("Use at most 15 digits in all, decimals included. Retype the amount.");
        expect(numberIssueMessage("belowMin", "-1", context)).toBe("Enter 0 or more.");
        expect(numberIssueMessage("aboveMax", "2000", context)).toBe(`Enter 1${NBSP}000,5 or less.`);
        expect(numberIssueMessage("ambiguous", " 1.234 ", context)).toBe(
            '"1.234" can be read two ways. Write the decimal separator as "," and leave out thousands separators, for example 1234,5.',
        );
        expect(numberIssueMessage("ambiguous", "1,234", { ...context, locale: "de-CH", decimals: 0 })).toContain('as "." and');
        expect(numberIssueMessage("ambiguous", "1,234", { ...context, locale: "de-CH", decimals: 0 })).toContain("for example 1234.");
    });

    it("use the words it is given", () => {
        const words = { ...DEFAULT_NUMBER_FIELD_STRINGS, belowMin: (min: string) => `Minst ${min}.` };
        expect(numberIssueMessage("belowMin", "-1", context, words)).toBe("Minst 0.");
    });

    it("an example is a number as the locale writes it", () => {
        expect(numberExample("sv", 2)).toBe(`1${NBSP}234,5`);
        expect(numberExample("en", 0)).toBe("1,234");
    });
});
