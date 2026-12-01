/**
 * Parsing and formatting for `NumberField`. Pure functions: no DOM, no state,
 * and nothing read from the environment. The separators come from
 * `Intl.NumberFormat(locale).formatToParts`, never from a table in this file.
 *
 * What a JS number can hold: an IEEE double has 15 significant decimal digits
 * that always survive text -> number -> text. A field therefore accepts at most
 * 15 digits (`NUMBER_FIELD_MAX_DIGITS`) and says so, instead of rounding the
 * sixteenth away. It is exact for amounts up to 9 999 999 999 999,99, and the
 * number is still a binary fraction: 0.1 + 0.2 is 0.30000000000000004. Keep
 * money in whole minor units (öre, cents) for arithmetic, and use this field
 * to enter and show it.
 *
 * The one rule for text that can be read two ways, which is the same in every
 * locale (what changes is the separators it is applied to):
 *
 *   - The locale's decimal separator is a decimal separator ("1.234" in
 *     English is 1.234; "1,234" in Swedish is 1.234).
 *   - The locale's grouping separator is a grouping separator, and must stand
 *     between groups of three ("1,234" in English is 1234; "1,5" is not a
 *     number there, and is refused rather than read as 15 or as 1.5).
 *   - A spaced or apostrophe-grouped number is grouped, in any locale.
 *   - The other of "." and "," is taken for a decimal separator only where it
 *     cannot be a grouping one: not when exactly three digits follow it
 *     ("12.5" in Swedish is 12.5; "1.234" in Swedish is refused as ambiguous).
 *   - Both "." and "," in one text: the last is the decimal separator.
 *
 *   - A grouped text whose first group starts with 0 is never read as a
 *     grouped number: "0,500" in English could be 0.5 or 500. Exactly "0", one
 *     separator and three digits is "ambiguous" (its message says how to write
 *     the amount); any other ("01,234", "0,500,000", "0,500.25") is
 *     "notANumber". Where that separator is the locale's decimal one it is
 *     simply a decimal ("0,500" in Swedish is 0.5). A leading zero with no
 *     separator ("0500", "007") is part of the number: it can only be 500 and 7.
 *   - Zeros after the decimal separator are not digits of the amount: 14
 *     integer digits and ".00" are 14 digits, so writing an amount with a
 *     currency's decimals never makes it invalid. Zeros in the integer part
 *     count, whatever they are.
 *
 * Nothing is ever rounded, clamped or dropped: a text that is not read by
 * these rules is an issue, and the text stays as it was typed.
 */

/** Digits a text may have in all: what survives a trip through a JS number. */
export const NUMBER_FIELD_MAX_DIGITS = 15;

/** Used when no locale is given, or the one given is unknown here. A fixed default, never the environment's. */
export const NUMBER_FIELD_DEFAULT_LOCALE = "en";

/** What is wrong with a text. */
export type NumberIssue =
    | "notANumber"
    | "ambiguous"
    | "tooManyDigits"
    | "tooManyDecimals"
    | "belowMin"
    | "aboveMax";

/** Every built-in string. Pass a partial object to `strings`, or a `numberField` entry to ZabiStringsProvider, to translate. */
export interface NumberFieldStrings {
    /** Not a number in this locale's way of writing one. `example` is a number written as the locale writes it. */
    notANumber: (example: string) => string;
    /**
     * A separator that could be a decimal point or a thousands separator, so
     * the text can mean two amounts: `text` is what was typed, `decimal` the
     * locale's decimal separator, `example` an amount written the way to write
     * it (no thousands separator). Must not choose a reading.
     */
    ambiguous: (text: string, decimal: string, example: string) => string;
    /** Said under a required field left empty, once a submit was stopped on it. */
    required: string;
    /**
     * Said under text that was typed before the locale, currency, decimals or unit changed, and is not
     * confirmed: it may mean another amount now. No amount is named: it is to be typed again.
     */
    outdated: string;
    /** More decimals than `decimals` allows; nothing is rounded. */
    tooManyDecimals: (max: number) => string;
    /** More than 15 digits in all. */
    tooManyDigits: (max: number) => string;
    /** Below `min`; `min` is written as the locale writes it. */
    belowMin: (min: string) => string;
    /** Above `max`. */
    aboveMax: (max: string) => string;
}

export const DEFAULT_NUMBER_FIELD_STRINGS: NumberFieldStrings = {
    notANumber: (example) => `Enter a number, for example ${example}.`,
    ambiguous: (text, decimal, example) =>
        `"${text}" can be read two ways. Write the decimal separator as "${decimal}" and leave out thousands separators, for example ${example}.`,
    required: "Enter a number.",
    outdated: "The field's settings changed since this was typed. Type it again.",
    tooManyDecimals: (max) =>
        max === 0 ? "Enter a whole number, without decimals." : `Use at most ${max} ${max === 1 ? "decimal" : "decimals"}.`,
    tooManyDigits: (max) => `Use at most ${max} digits in all, decimals included. Retype the amount.`,
    belowMin: (min) => `Enter ${min} or more.`,
    aboveMax: (max) => `Enter ${max} or less.`,
};

// ---- the locale's symbols ---------------------------------------------------

export interface NumberSymbols {
    /** The locale the symbols are for, after `resolveNumberLocale`. */
    locale: string;
    /** As the locale writes it: may be a character such as "٫". */
    decimal: string;
    group: string;
    minus: string;
    /** `decimal` and `group` as the parser reads them: one of ".", ",", " " or "'". */
    decimalKey: "." | ",";
    groupKey: "." | "," | " " | "'";
    /** The locale's digits 0 to 9. */
    digits: string[];
    /** Groups of two below the last three ("12,34,567"). */
    indian: boolean;
}

const BIDI_MARKS = /[‎‏؜‪-‮⁦-⁩]/g;

/**
 * The locale to use: the first of `locale` that Intl knows, else "en". Intl
 * itself would fall back to the runtime's own language for one it does not
 * know, which differs between a server and a browser; this does not.
 */
export function resolveNumberLocale(locale?: string | string[]): string {
    const tags = (Array.isArray(locale) ? locale : [locale]).filter((tag): tag is string => !!tag);
    for (const tag of tags) {
        try {
            const [known] = Intl.NumberFormat.supportedLocalesOf(tag, { localeMatcher: "lookup" });
            if (known) return known;
        } catch {
            // Not a language tag.
        }
    }
    return NUMBER_FIELD_DEFAULT_LOCALE;
}

/**
 * Latin digits unless the tag asks for others (`ar-EG-u-nu-arab`): a locale's
 * default numbering system is one of the things ICU versions disagree on.
 */
function formatter(locale: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
    // A formatter is slow to make and the field makes several on every key: kept, by locale and options.
    const key = `${locale}|${JSON.stringify(options)}`;
    let made = formatterCache.get(key);
    if (!made) {
        made = new Intl.NumberFormat(locale, /-u-/.test(locale) ? options : { numberingSystem: "latn", ...options });
        // Bounded: a locale taken straight from a request makes a new one of every extension it is sent.
        if (formatterCache.size >= NUMBER_FIELD_CACHE_LIMIT) formatterCache.clear();
        formatterCache.set(key, made);
    }
    return made;
}
const formatterCache = new Map<string, Intl.NumberFormat>();

/**
 * The most each cache holds. When one is full it is emptied and fills again:
 * what it holds is a copy of what Intl says, so no result depends on it.
 */
export const NUMBER_FIELD_CACHE_LIMIT = 200;

const symbolCache = new Map<string, NumberSymbols>();

/** The separators, minus sign and digits of `locale`, from `Intl.NumberFormat.formatToParts`. */
export function numberSymbols(locale?: string | string[]): NumberSymbols {
    const resolved = resolveNumberLocale(locale);
    const cached = symbolCache.get(resolved);
    if (cached) return cached;
    const format = formatter(resolved, { minimumFractionDigits: 1, useGrouping: true });
    const parts = format.formatToParts(-123456789.5);
    const part = (type: string) => parts.find((entry) => entry.type === type)?.value;
    const integers = parts.filter((entry) => entry.type === "integer").map((entry) => entry.value.length);
    const decimal = part("decimal") ?? ".";
    const group = (part("group") ?? ",").replace(BIDI_MARKS, "");
    const key = (symbol: string): string =>
        /^\s$/.test(symbol) ? " " : /^['’ʼ]$/.test(symbol) ? "'" : symbol;
    const decimalKey = decimal === "," ? "," : ".";
    let groupKey = key(group);
    // A locale's own symbol that the parser has no key for ("٬"): the one of "," and "." that the decimal does not use.
    if (![".", ",", " ", "'"].includes(groupKey)) groupKey = decimalKey === "." ? "," : ".";
    const digits = Array.from({ length: 10 }, (_, digit) => formatter(resolved, { useGrouping: false }).format(digit));
    const symbols: NumberSymbols = {
        locale: resolved,
        decimal,
        group,
        minus: (part("minusSign") ?? "-").replace(BIDI_MARKS, ""),
        decimalKey,
        groupKey: groupKey as NumberSymbols["groupKey"],
        digits,
        indian: integers.length > 3 && integers[1] === 2,
    };
    if (symbolCache.size >= NUMBER_FIELD_CACHE_LIMIT) symbolCache.clear();
    symbolCache.set(resolved, symbols);
    return symbols;
}

/** How full the caches are, and a way to empty them: for tests. */
export const numberFieldCacheSizes = () => ({ formatters: formatterCache.size, symbols: symbolCache.size });
export function clearNumberFieldCaches(): void {
    formatterCache.clear();
    symbolCache.clear();
}

// ---- currency and unit -----------------------------------------------------

const CURRENCY_CODE = /^[A-Za-z]{3}$/;

/** The upper-case code if `currency` is a currency Intl knows, else undefined. */
export function currencyCode(currency?: string): string | undefined {
    if (!currency || !CURRENCY_CODE.test(currency)) return undefined;
    try {
        formatter("en", { style: "currency", currency });
        return currency.toUpperCase();
    } catch {
        return undefined;
    }
}

/** How many decimals the currency has (2 for SEK, 0 for JPY, 3 for KWD). */
export function currencyDecimals(currency: string): number {
    return formatter("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

/**
 * The decimals the field takes at most: `decimals` if given, else the
 * currency's own, else 2. A whole number from 0 to 20.
 */
export function resolveDecimals(decimals: number | undefined, currency?: string): number {
    const code = currencyCode(currency);
    const wanted = decimals !== undefined && Number.isFinite(decimals) ? decimals : code ? currencyDecimals(code) : 2;
    return Math.max(0, Math.min(20, Math.floor(wanted)));
}

/** What may stand before or after the number: the field's own currency, as a code or a symbol, or its unit. */
function affixes(locale: string, currency?: string, unit?: string): string[] {
    const found = new Set<string>();
    const code = currencyCode(currency);
    if (code) {
        found.add(code);
        for (const tag of new Set([locale, "en"])) {
            for (const currencyDisplay of ["symbol", "narrowSymbol"] as const) {
                const symbol = formatter(tag, { style: "currency", currency: code, currencyDisplay })
                    .formatToParts(1)
                    .find((entry) => entry.type === "currency")?.value;
                if (symbol) found.add(symbol);
            }
        }
    }
    if (unit?.trim()) found.add(unit.trim());
    return [...found].sort((a, b) => b.length - a.length);
}

// ---- parsing ---------------------------------------------------------------

export type ParsedNumber =
    | {
          ok: true;
          /** `null` for an empty text. */
          value: number | null;
          /** Digits typed after the decimal separator, trailing zeros included: "1,50" has 2. */
          fractionDigits: number;
      }
    | { ok: false; issue: "notANumber" | "ambiguous" | "tooManyDigits" };

export interface ParseOptions {
    locale?: string | string[];
    /** A currency code: its symbol and code may stand before or after the number. */
    currency?: string;
    /** A unit: it may stand before or after the number. */
    unit?: string;
}

const MINUS_SIGNS = /^[-−‐‑‒–﹣－]/;
const EMPTY: ParsedNumber = { ok: true, value: null, fractionDigits: 0 };
const NOT_A_NUMBER: ParsedNumber = { ok: false, issue: "notANumber" };

/** Takes one affix off the start or the end of `text`, with the space between; the text if none is there. */
function withoutAffix(text: string, list: string[]): string {
    const lower = text.toLowerCase();
    for (const affix of list) {
        const needle = affix.toLowerCase();
        if (lower.startsWith(needle)) return text.slice(affix.length).trim();
        if (lower.endsWith(needle)) return text.slice(0, text.length - affix.length).trim();
    }
    return text;
}

/** Whether `runs` (the digit runs between grouping separators) are groups as the locale writes them. */
function groupedRight(runs: string[], indian: boolean): boolean {
    if (runs.length < 2) return true;
    if (!/^\d{1,3}$/.test(runs[0])) return false;
    const last = runs[runs.length - 1];
    const middle = runs.slice(1, -1);
    if (!/^\d{3}$/.test(last)) return false;
    return middle.every((run) => (indian ? /^\d{2}$/ : /^\d{3}$/).test(run));
}

/** Grouped text whose first group starts with 0 ("0,500", "01,234"). */
function leadingZeroGroup(runs: string[]): boolean {
    return runs.length >= 2 && runs[0].startsWith("0");
}

/**
 * Reads what a person typed or pasted. Accepts normal, no-break and narrow
 * no-break spaces as grouping, the Unicode minus sign and its look-alikes, a
 * leading "+", and the field's own currency symbol, code or unit before or
 * after the number. See the top of this file for the separator rule.
 *
 * An empty text is `{ ok: true, value: null }`. Anything else that is not read
 * is an issue; nothing is guessed.
 */
export function parseNumberText(text: string, options: ParseOptions = {}): ParsedNumber {
    const symbols = numberSymbols(options.locale);
    const list = affixes(symbols.locale, options.currency, options.unit);
    let rest = text.replace(BIDI_MARKS, "").trim();
    if (rest === "") return EMPTY;

    // The affix and the sign may come in either order ("kr -5", "-5 kr", "-$5").
    rest = withoutAffix(rest, list);
    let negative = false;
    if (rest.startsWith(symbols.minus) || MINUS_SIGNS.test(rest)) {
        negative = true;
        rest = rest.slice(rest.startsWith(symbols.minus) ? symbols.minus.length : 1).trim();
    } else if (rest.startsWith("+")) {
        rest = rest.slice(1).trim();
    }
    rest = withoutAffix(rest, list);
    if (rest === "") return NOT_A_NUMBER;

    // One alphabet: the locale's digits and separators become ASCII and the four keys the rules work with.
    let body = "";
    for (const char of rest) {
        const digit = symbols.digits.indexOf(char);
        if (digit >= 0) body += String(digit);
        else if (/^[0-9]$/.test(char)) body += char;
        else if (char === symbols.decimal && char !== "." && char !== ",") body += symbols.decimalKey;
        else if (char === symbols.group && char !== "." && char !== "," && !/^\s$/.test(char)) body += symbols.groupKey;
        else if (/^\s$/.test(char)) body += " ";
        else if (/^['’ʼ]$/.test(char)) body += "'";
        else if (char === "." || char === ",") body += char;
        else return NOT_A_NUMBER;
    }
    body = body.replace(/ {2,}/g, " ");
    if (/^[ ']/.test(body) || /[ ']$/.test(body)) return NOT_A_NUMBER;
    if (!/\d/.test(body)) return NOT_A_NUMBER;
    // A separator next to another one: "1,,5", "1 ,5", "1. 5".
    if (/[ .,'][ .,']/.test(body)) return NOT_A_NUMBER;

    const separators = body.match(/[ .,']/g) ?? [];
    const distinct = [...new Set(separators)];
    let integerRuns: string[];
    let fraction = "";

    if (distinct.length === 0) {
        integerRuns = [body];
    } else if (distinct.length > 2) {
        return NOT_A_NUMBER;
    } else {
        let decimalKey: string | undefined;
        if (distinct.length === 2) {
            // The last separator is the decimal one, and it stands once.
            const last = separators[separators.length - 1];
            if (last !== "." && last !== ",") return NOT_A_NUMBER;
            if (separators.filter((separator) => separator === last).length !== 1) return NOT_A_NUMBER;
            decimalKey = last;
        } else {
            const only = distinct[0];
            const count = separators.length;
            if (count > 1 || only === " " || only === "'") {
                decimalKey = undefined;
            } else if (only === symbols.decimalKey) {
                decimalKey = only;
            } else if (only === symbols.groupKey) {
                decimalKey = undefined;
            } else {
                // The other of "." and ",": a decimal separator where it cannot be a grouping one.
                const [before, after] = body.split(only);
                if (/^\d{1,3}$/.test(before) && /^\d{3}$/.test(after)) return { ok: false, issue: "ambiguous" };
                decimalKey = only;
            }
        }
        if (decimalKey) {
            const at = body.lastIndexOf(decimalKey);
            const integerPart = body.slice(0, at);
            fraction = body.slice(at + 1);
            if (/[ .,']/.test(fraction)) return NOT_A_NUMBER;
            if (integerPart === "" && fraction === "") return NOT_A_NUMBER;
            integerRuns = integerPart === "" ? [] : integerPart.split(/[ .,']/);
            if (integerPart !== "" && !groupedRight(integerRuns, symbols.indian)) return NOT_A_NUMBER;
        } else {
            integerRuns = body.split(/[ .,']/);
            if (!groupedRight(integerRuns, symbols.indian)) return NOT_A_NUMBER;
        }
        if (leadingZeroGroup(integerRuns)) {
            const couldBeHalf = separators.length === 1 && integerRuns.length === 2 && integerRuns[0] === "0";
            return { ok: false, issue: couldBeHalf ? "ambiguous" : "notANumber" };
        }
    }

    const integer = integerRuns.join("");
    // Zeros that end the decimals are not digits of the amount; the ones in the integer part are.
    const significant = (integer + fraction.replace(/0+$/, "")).replace(/^0+/, "");
    if (significant.length > NUMBER_FIELD_MAX_DIGITS) return { ok: false, issue: "tooManyDigits" };
    const magnitude = Number(`${integer || "0"}.${fraction || "0"}`);
    return { ok: true, value: negative && magnitude !== 0 ? -magnitude : magnitude, fractionDigits: fraction.length };
}

export interface NumberLimits {
    min?: number;
    max?: number;
    /** From `resolveDecimals`. */
    decimals: number;
}

/**
 * The first thing wrong with a parsed text, or null. Order: the text itself,
 * decimals, then range. A value out of range is a number all the same: only
 * `null` for an empty or an unreadable text.
 */
export function checkNumber(parsed: ParsedNumber, limits: NumberLimits): NumberIssue | null {
    if (!parsed.ok) return parsed.issue;
    if (parsed.value === null) return null;
    if (parsed.fractionDigits > limits.decimals) return "tooManyDecimals";
    if (limits.min !== undefined && parsed.value < limits.min) return "belowMin";
    if (limits.max !== undefined && parsed.value > limits.max) return "aboveMax";
    return null;
}

// ---- writing ---------------------------------------------------------------

/**
 * The number as a plain machine string: "1234.5", "-0.0000001", never "1e+21"
 * and never localised. This is what a form submits.
 */
export function numberToPlain(value: number | null | undefined): string {
    if (value === null || value === undefined || !Number.isFinite(value)) return "";
    const text = String(value === 0 ? 0 : value);
    const match = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(text);
    if (!match) return text;
    const [, sign, first, rest = "", exponent] = match;
    const digits = first + rest;
    const shift = Number(exponent) + 1;
    if (shift <= 0) return `${sign}0.${"0".repeat(-shift)}${digits}`;
    if (shift >= digits.length) return sign + digits + "0".repeat(shift - digits.length);
    return `${sign}${digits.slice(0, shift)}.${digits.slice(shift)}`;
}

/** Decimals `value` needs to be written exactly. */
export function fractionDigitsOf(value: number): number {
    return numberToPlain(value).split(".")[1]?.length ?? 0;
}

export interface FormatOptions {
    locale?: string | string[];
    /** From `resolveDecimals`. */
    decimals: number;
    /** With a currency, the decimals are always shown ("1 234,50"); without, only those needed. */
    currency?: string;
}

/**
 * The number as the locale writes it: its grouping, its decimal separator, its
 * minus sign. Never rounds: a value with more decimals than `decimals` is
 * written with all of them, so what is shown is what is held. Past 20 decimals,
 * which Intl does not write, it is the plain digits with "." as the decimal
 * separator in every locale, which the field flags as too many decimals.
 * Currency symbols and units are not part of the text; the field draws those.
 */
export function formatNumber(value: number | null | undefined, options: FormatOptions): string {
    if (value === null || value === undefined || !Number.isFinite(value)) return "";
    // Minus zero is zero.
    if (value === 0) value = 0;
    // More fraction digits than Intl writes: the plain digits, never a rounded text (1e-25 is not "0").
    if (fractionDigitsOf(value) > 20) return numberToPlain(value);
    const locale = resolveNumberLocale(options.locale);
    const needed = Math.min(20, fractionDigitsOf(value));
    const maximumFractionDigits = Math.max(options.decimals, needed);
    const code = currencyCode(options.currency);
    const minimumFractionDigits = code ? Math.min(options.decimals, currencyDecimals(code)) : 0;
    return formatter(locale, { useGrouping: true, minimumFractionDigits, maximumFractionDigits })
        .format(value)
        .replace(BIDI_MARKS, "");
}

/** A number written as `locale` writes it, for the examples in messages: "1 234,5" or "1,234.5". */
export function numberExample(locale: string | string[] | undefined, decimals: number): string {
    return formatNumber(decimals > 0 ? 1234.5 : 1234, { locale, decimals });
}

/** The keyboard: a decimal pad where nothing negative can be typed, else the full one, since a phone's decimal pad may have no minus key. */
export function numberInputMode(min: number | undefined, decimals: number): "decimal" | "numeric" | "text" {
    if (min !== undefined && min >= 0) return decimals > 0 ? "decimal" : "numeric";
    return "text";
}

/** What to say about `issue`, in the field's words. */
export function numberIssueMessage(
    issue: NumberIssue,
    text: string,
    context: { locale?: string | string[]; decimals: number; min?: number; max?: number },
    strings: NumberFieldStrings = DEFAULT_NUMBER_FIELD_STRINGS,
): string {
    const symbols = numberSymbols(context.locale);
    const written = (value: number) =>
        formatNumber(value, { locale: context.locale, decimals: Math.max(context.decimals, fractionDigitsOf(value)) });
    switch (issue) {
        case "notANumber":
            return strings.notANumber(numberExample(context.locale, context.decimals));
        case "ambiguous":
            return strings.ambiguous(text.trim(), symbols.decimal, context.decimals > 0 ? `1234${symbols.decimal}5` : "1234");
        case "tooManyDigits":
            return strings.tooManyDigits(NUMBER_FIELD_MAX_DIGITS);
        case "tooManyDecimals":
            return strings.tooManyDecimals(context.decimals);
        case "belowMin":
            return strings.belowMin(written(context.min ?? 0));
        case "aboveMax":
            return strings.aboveMax(written(context.max ?? 0));
    }
}
