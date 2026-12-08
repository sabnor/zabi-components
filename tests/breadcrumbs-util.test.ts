import { describe, expect, it } from "vitest";

import { breadcrumbEntries, normalizeMaxItems } from "../src/components/util/breadcrumbs";

const shape = (count: number, max: number | undefined, expanded = false) =>
    breadcrumbEntries(count, max, expanded).map((entry) => (entry.type === "item" ? entry.index : `more(${entry.hidden})`));

describe("normalizeMaxItems", () => {
    it("is never collapsing when left out or not a usable number", () => {
        for (const value of [undefined, null, 0, -1, NaN, Infinity]) {
            expect(normalizeMaxItems(value as number | undefined), String(value)).toBe(Infinity);
        }
    });

    it("is a whole number of at least 3", () => {
        expect(normalizeMaxItems(1)).toBe(3);
        expect(normalizeMaxItems(2)).toBe(3);
        expect(normalizeMaxItems(4.9)).toBe(4);
        expect(normalizeMaxItems(7)).toBe(7);
    });
});

describe("breadcrumbEntries", () => {
    it("draws every level when there is no limit, or when they fit", () => {
        expect(shape(5, undefined)).toEqual([0, 1, 2, 3, 4]);
        expect(shape(4, 4)).toEqual([0, 1, 2, 3]);
        expect(shape(0, 4)).toEqual([]);
    });

    it("keeps the first level, one button and the last levels, maxItems entries in all", () => {
        expect(shape(6, 4)).toEqual([0, "more(3)", 4, 5]);
        expect(shape(10, 3)).toEqual([0, "more(8)", 9]);
        expect(shape(8, 5)).toEqual([0, "more(4)", 5, 6, 7]);
    });

    it("never lets the button stand for a single level", () => {
        // 5 levels and a limit of 4: the button hides the second and the third.
        expect(shape(5, 4)).toEqual([0, "more(2)", 3, 4]);
        for (let count = 1; count < 30; count++) {
            for (let max = 3; max < 12; max++) {
                for (const entry of breadcrumbEntries(count, max, false)) {
                    if (entry.type === "more") expect(entry.hidden).toBeGreaterThanOrEqual(2);
                }
            }
        }
    });

    it("says which level the hidden ones start at, and shows all when expanded", () => {
        expect(breadcrumbEntries(6, 4, false)[1]).toEqual({ type: "more", hidden: 3, from: 1 });
        expect(shape(6, 4, true)).toEqual([0, 1, 2, 3, 4, 5]);
    });
});
