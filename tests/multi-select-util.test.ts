import { describe, expect, it } from "vitest";

import {
    DEFAULT_MULTI_SELECT_STRINGS as words,
    canAdd,
    edgeIndex,
    filterOptions,
    nextIndex,
    normalizeText,
    toggleValue,
} from "../src/components/util/multi-select";

const OPTIONS = [
    { value: "a", label: "Åre" },
    { value: "b", label: "Malmö" },
    { value: "c", label: "Umeå" },
];

describe("multi-select util", () => {
    it("normalizes case and accents", () => {
        expect(normalizeText("  ÅRE Malmö ")).toBe("are malmo");
    });

    it("filters by a normalized substring and keeps the order; no text keeps all", () => {
        expect(filterOptions(OPTIONS, "")).toEqual(OPTIONS);
        expect(filterOptions(OPTIONS, "  ")).toEqual(OPTIONS);
        expect(filterOptions(OPTIONS, "MALMO").map((o) => o.value)).toEqual(["b"]);
        expect(filterOptions(OPTIONS, "m").map((o) => o.value)).toEqual(["b", "c"]);
        expect(filterOptions(OPTIONS, "x")).toEqual([]);
        // A new array: the options are never reordered or mutated.
        expect(filterOptions(OPTIONS, "")).not.toBe(OPTIONS);
    });

    it("toggles by adding at the end or taking out, never changing the input", () => {
        const before = ["a", "b"];
        expect(toggleValue(before, "c")).toEqual(["a", "b", "c"]);
        expect(toggleValue(before, "a")).toEqual(["b"]);
        expect(before).toEqual(["a", "b"]);
    });

    it("canAdd: no max, or below it", () => {
        expect(canAdd(5, undefined)).toBe(true);
        expect(canAdd(1, 2)).toBe(true);
        expect(canAdd(2, 2)).toBe(false);
        expect(canAdd(3, 2)).toBe(false);
        expect(canAdd(0, 0)).toBe(false);
        expect(canAdd(9, Number.NaN)).toBe(true);
    });

    it("nextIndex wraps, skips what is off, and starts at the ends from -1", () => {
        const off = (index: number) => index === 1;
        expect(nextIndex(4, -1, 1, off)).toBe(0);
        expect(nextIndex(4, -1, -1, off)).toBe(3);
        expect(nextIndex(4, 0, 1, off)).toBe(2);
        expect(nextIndex(4, 3, 1, off)).toBe(0);
        expect(nextIndex(4, 2, -1, off)).toBe(0);
        expect(nextIndex(4, 0, -1, off)).toBe(3);
        expect(nextIndex(0, -1, 1, off)).toBe(-1);
        expect(nextIndex(2, 0, 1, () => true)).toBe(-1);
        // The first is off: going forward from -1 goes on to the next.
        expect(nextIndex(3, -1, 1, (i) => i === 0)).toBe(1);
    });

    it("edgeIndex finds the first and last that are not off", () => {
        expect(edgeIndex(4, 1, (i) => i < 2)).toBe(2);
        expect(edgeIndex(4, -1, (i) => i > 1)).toBe(1);
        expect(edgeIndex(0, 1, () => false)).toBe(-1);
        expect(edgeIndex(3, 1, () => true)).toBe(-1);
    });

    it("says its words in English", () => {
        expect(words.selected(0)).toBe("None selected");
        expect(words.selected(3)).toBe("3 selected");
        expect(words.remove("Stockholm")).toBe("Remove Stockholm");
        expect(words.maxReached(3)).toBe("Maximum reached: you can choose up to 3.");
        expect(words.chosen("Stockholm", words.selected(2))).toBe("Stockholm selected, 2 selected");
        expect(words.removed("Stockholm", words.selected(1))).toBe("Stockholm removed, 1 selected");
        expect(words.results(1)).toBe("1 result");
        expect(words.results(3)).toBe("3 results");
    });
});
