import { describe, expect, it } from "vitest";

import {
    NUMBER_FIELD_CACHE_LIMIT,
    clearNumberFieldCaches,
    formatNumber,
    numberFieldCacheSizes,
    numberSymbols,
    parseNumberText,
    resolveNumberLocale,
} from "../src/components/util/number-field";

/**
 * The formatter and symbol caches are bounded: an app that passes something
 * like an Accept-Language header straight in as the locale makes a new locale
 * of every extension it is sent, and an unbounded cache would be a memory leak
 * on a server. When one is full it is emptied; nothing it holds is anything
 * but a copy of what Intl says, so an emptied cache changes no result.
 */

/** Tags that differ only in extensions Intl accepts, so each resolves to a locale of its own. */
function manyLocales(count: number): string[] {
    const calendars = ["gregory", "buddhist", "chinese", "coptic", "dangi", "ethioaa", "ethiopic", "hebrew", "indian", "islamic", "iso8601", "japanese", "persian", "roc"];
    const cycles = ["h11", "h12", "h23", "h24"];
    const collations = ["emoji", "eor", "phonebk", "pinyin", "search", "standard", "trad", "unihan"];
    const tags: string[] = [];
    for (const base of ["de", "sv", "en", "fr"]) {
        for (const calendar of calendars) {
            for (const cycle of cycles) {
                for (const collation of collations) {
                    tags.push(`${base}-u-ca-${calendar}-co-${collation}-hc-${cycle}`);
                }
            }
        }
    }
    return tags.slice(0, count);
}

const PROBES = [
    ["sv", 1234567.891],
    ["en", -0.5],
    ["de-CH", 1e-7],
    ["fr", 12345678901234],
    ["hi", 1234567.5],
] as const;

const answers = () => ({
    written: PROBES.map(([locale, value]) => formatNumber(value, { locale, decimals: 3 })),
    symbols: PROBES.map(([locale]) => numberSymbols(locale)),
    read: PROBES.map(([locale, value]) => parseNumberText(formatNumber(value, { locale, decimals: 3 }), { locale })),
});

describe("the caches stay within their limit", () => {
    it("a thousand different locale tags do not fill them", () => {
        clearNumberFieldCaches();
        const tags = manyLocales(1024);
        const resolved = new Set(tags.map((tag) => resolveNumberLocale(tag)));
        // The flood is a real one: more locales than the limit allows.
        expect(resolved.size).toBeGreaterThan(NUMBER_FIELD_CACHE_LIMIT);
        for (const tag of tags) {
            formatNumber(1234.5, { locale: tag, decimals: 2, currency: "SEK" });
            parseNumberText("1 234,5 kr", { locale: tag, currency: "SEK" });
            const sizes = numberFieldCacheSizes();
            expect(sizes.formatters).toBeLessThanOrEqual(NUMBER_FIELD_CACHE_LIMIT);
            expect(sizes.symbols).toBeLessThanOrEqual(NUMBER_FIELD_CACHE_LIMIT);
        }
        const sizes = numberFieldCacheSizes();
        expect(sizes.formatters).toBeGreaterThan(0);
        expect(sizes.symbols).toBeGreaterThan(0);
    });

    it("the answers are the same before, during and after a flood, and after the caches are emptied", () => {
        clearNumberFieldCaches();
        const before = answers();
        for (const tag of manyLocales(600)) formatNumber(1234.5, { locale: tag, decimals: 2 });
        expect(numberFieldCacheSizes().formatters).toBeLessThanOrEqual(NUMBER_FIELD_CACHE_LIMIT);
        expect(answers()).toEqual(before);
        clearNumberFieldCaches();
        expect(numberFieldCacheSizes()).toEqual({ formatters: 0, symbols: 0 });
        expect(answers()).toEqual(before);
    });

    it("what a locale with extensions writes is the same whether its formatter was cached or just made", () => {
        const tag = "de-u-ca-buddhist-co-phonebk-hc-h23";
        clearNumberFieldCaches();
        const fresh = formatNumber(-1234567.5, { locale: tag, decimals: 2 });
        const cached = formatNumber(-1234567.5, { locale: tag, decimals: 2 });
        for (const other of manyLocales(400)) numberSymbols(other);
        expect(formatNumber(-1234567.5, { locale: tag, decimals: 2 })).toBe(fresh);
        expect(cached).toBe(fresh);
        expect(fresh).toBe("-1.234.567,5");
    });
});
