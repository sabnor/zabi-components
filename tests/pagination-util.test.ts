import { describe, expect, it } from "vitest";

import {
    MAX_SIBLINGS,
    clampPage,
    normalizePageCount,
    normalizeSiblings,
    paginationRange,
    paginationRow,
    type PaginationItem,
} from "../src/components/util/pagination";

/** The row as text: numbers for pages, `…` for a gap, and `[n]` for the current page. */
const show = (items: PaginationItem[]) =>
    items.map((item) => (item.type === "gap" ? "…" : item.current ? `[${item.page}]` : String(item.page))).join(" ");

const range = (current: number, total: number, siblings?: number) =>
    show(paginationRange({ current, total, siblings }));

describe("normalizePageCount", () => {
    it("is a whole number of at least 0", () => {
        expect(normalizePageCount(10)).toBe(10);
        expect(normalizePageCount(7.9)).toBe(7);
        expect(normalizePageCount(-3)).toBe(0);
    });

    it("is 0 for what is not a finite number", () => {
        expect(normalizePageCount(NaN)).toBe(0);
        expect(normalizePageCount(Infinity)).toBe(0);
        expect(normalizePageCount(-Infinity)).toBe(0);
        expect(normalizePageCount(undefined)).toBe(0);
        expect(normalizePageCount(null)).toBe(0);
        expect(normalizePageCount("12" as unknown as number)).toBe(0);
    });

    it("keeps a very large total a safe integer", () => {
        expect(normalizePageCount(1e300)).toBe(Number.MAX_SAFE_INTEGER);
    });
});

describe("clampPage", () => {
    it("holds the page within 1..total", () => {
        expect(clampPage(3, 10)).toBe(3);
        expect(clampPage(0, 10)).toBe(1);
        expect(clampPage(-4, 10)).toBe(1);
        expect(clampPage(11, 10)).toBe(10);
        expect(clampPage(99999, 10)).toBe(10);
        expect(clampPage(3.7, 10)).toBe(3);
    });

    it("is the first page for what is not a number, and the ends for infinity", () => {
        expect(clampPage(NaN, 10)).toBe(1);
        expect(clampPage(undefined, 10)).toBe(1);
        expect(clampPage(null, 10)).toBe(1);
        expect(clampPage(Infinity, 10)).toBe(10);
        expect(clampPage(-Infinity, 10)).toBe(1);
    });

    it("is 0 when there are no pages", () => {
        expect(clampPage(1, 0)).toBe(0);
        expect(clampPage(1, -5)).toBe(0);
        expect(clampPage(1, NaN)).toBe(0);
    });
});

describe("normalizeSiblings", () => {
    it("is a whole number from 0 to the most", () => {
        expect(normalizeSiblings(2)).toBe(2);
        expect(normalizeSiblings(2.9)).toBe(2);
        expect(normalizeSiblings(-1)).toBe(0);
        expect(normalizeSiblings(100)).toBe(MAX_SIBLINGS);
        expect(normalizeSiblings(Infinity)).toBe(MAX_SIBLINGS);
    });

    it("is 1 when it is not a number", () => {
        expect(normalizeSiblings(NaN)).toBe(1);
        expect(normalizeSiblings(undefined)).toBe(1);
    });
});

describe("paginationRange", () => {
    it("is empty for no pages and a single page for one", () => {
        expect(range(1, 0)).toBe("");
        expect(range(1, -2)).toBe("");
        expect(range(1, NaN)).toBe("");
        expect(range(1, Infinity)).toBe("");
        expect(range(1, 1)).toBe("[1]");
    });

    it("shows every page while they fit", () => {
        expect(range(1, 2)).toBe("[1] 2");
        expect(range(3, 5)).toBe("1 2 [3] 4 5");
        // 7 is the most that fits with one sibling.
        expect(range(4, 7)).toBe("1 2 3 [4] 5 6 7");
    });

    it("puts a gap on the far side near the first page", () => {
        expect(range(1, 20)).toBe("[1] 2 3 4 5 … 20");
        expect(range(3, 20)).toBe("1 2 [3] 4 5 … 20");
        expect(range(4, 20)).toBe("1 2 3 [4] 5 … 20");
    });

    it("has a gap on both sides in the middle", () => {
        expect(range(5, 20)).toBe("1 … 4 [5] 6 … 20");
        expect(range(10, 20)).toBe("1 … 9 [10] 11 … 20");
        expect(range(15, 20)).toBe("1 … 14 [15] 16 … 20");
    });

    it("puts a gap on the far side near the last page", () => {
        expect(range(17, 20)).toBe("1 … 16 [17] 18 19 20");
        expect(range(20, 20)).toBe("1 … 16 17 18 19 [20]");
        expect(range(18, 20)).toBe("1 … 16 17 [18] 19 20");
    });

    it("never lets a gap stand for a single page: that page is shown", () => {
        // At 5 of 20 the left gap hides 2 and 3; at 4 it would hide only 2, so 2 is shown.
        expect(range(4, 20)).toBe("1 2 3 [4] 5 … 20");
        // The right side, mirrored: at 17 of 20 a right gap would hide only page 19, so 18 and 19 are shown.
        expect(range(17, 20)).toBe("1 … 16 [17] 18 19 20");
        // One page further from the end the gap hides two pages, so it is a gap.
        expect(range(16, 20)).toBe("1 … 15 [16] 17 … 20");
    });

    it("holds the current page within the pages", () => {
        expect(range(0, 20)).toBe(range(1, 20));
        expect(range(-5, 20)).toBe(range(1, 20));
        expect(range(99, 20)).toBe(range(20, 20));
        expect(range(NaN, 20)).toBe(range(1, 20));
        expect(range(Infinity, 20)).toBe(range(20, 20));
        expect(range(7.9, 20)).toBe(range(7, 20));
    });

    it("takes siblings", () => {
        expect(range(10, 100, 0)).toBe("1 … [10] … 100");
        expect(range(50, 100, 2)).toBe("1 … 48 49 [50] 51 52 … 100");
        expect(range(1, 100, 2)).toBe("[1] 2 3 4 5 6 7 … 100");
        expect(range(1, 100, 0)).toBe("[1] 2 3 … 100");
    });

    it("holds siblings within 0..5", () => {
        expect(range(500, 1000, -3)).toBe(range(500, 1000, 0));
        expect(range(500, 1000, 50)).toBe(range(500, 1000, MAX_SIBLINGS));
        expect(range(500, 1000, NaN)).toBe(range(500, 1000, 1));
    });

    it("copes with a very large total, quickly and with a short row", () => {
        const started = Date.now();
        const row = paginationRange({ current: 5_000_000, total: 1e15, siblings: 1 });
        expect(Date.now() - started).toBeLessThan(100);
        expect(show(row)).toBe("1 … 4999999 [5000000] 5000001 … 1000000000000000");
        expect(paginationRange({ current: 1, total: Number.MAX_SAFE_INTEGER, siblings: 5 })).toHaveLength(15);
        // Beyond what a number can count exactly, it is capped rather than looped over.
        expect(paginationRange({ current: 1, total: 1e300 })).toHaveLength(7);
    });

    it("marks exactly one page as current, and names gaps so they can be keyed", () => {
        const row = paginationRange({ current: 10, total: 20 });
        expect(row.filter((item) => item.type === "page" && item.current)).toHaveLength(1);
        const keys = row.filter((item) => item.type === "gap").map((item) => (item as { key: string }).key);
        expect(keys).toEqual(["gap-start", "gap-end"]);
    });

    /**
     * Every shape there is, in a small range: ascending and without repeats, the
     * first, the last and the current page always in, no gap over a single page,
     * and a row that is the same length at every position once there are too
     * many pages to show.
     */
    it("holds its invariants for every total, page and siblings value", () => {
        for (let siblings = 0; siblings <= MAX_SIBLINGS; siblings += 1) {
            const slots = 2 * siblings + 5;
            for (let total = 0; total <= 45; total += 1) {
                const lengths = new Set<number>();
                for (let current = -2; current <= total + 2; current += 1) {
                    const row = paginationRange({ current, total, siblings });
                    const where = `total ${total}, page ${current}, siblings ${siblings}: ${show(row)}`;
                    if (total === 0) {
                        expect(row, where).toEqual([]);
                        continue;
                    }
                    const pages = row.flatMap((item) => (item.type === "page" ? [item.page] : []));
                    const held = Math.max(1, Math.min(total, current));
                    expect(pages[0], where).toBe(1);
                    expect(pages[pages.length - 1], where).toBe(total);
                    expect(pages, where).toContain(held);
                    expect(new Set(pages).size, where).toBe(pages.length);
                    expect([...pages].sort((a, b) => a - b), where).toEqual(pages);
                    expect(row.filter((item) => item.type === "page" && item.current), where).toHaveLength(1);

                    // Between two neighbours the pages differ by 1, or by a gap that hides 2 or more.
                    for (let i = 0; i < row.length; i += 1) {
                        if (row[i].type !== "gap") continue;
                        const before = row[i - 1] as { page: number };
                        const after = row[i + 1] as { page: number };
                        expect(row[i - 1].type, where).toBe("page");
                        expect(row[i + 1].type, where).toBe("page");
                        expect(after.page - before.page - 1, where).toBeGreaterThanOrEqual(2);
                    }
                    // No two pages in a row skip one without a gap.
                    for (let i = 0; i + 1 < row.length; i += 1) {
                        const a = row[i];
                        const b = row[i + 1];
                        if (a.type === "page" && b.type === "page") expect(b.page - a.page, where).toBe(1);
                    }
                    lengths.add(row.length);
                }
                if (total > slots) expect([...lengths], `total ${total}, siblings ${siblings}`).toEqual([slots]);
                else if (total > 0) expect([...lengths], `total ${total}, siblings ${siblings}`).toEqual([total]);
            }
        }
    }, 30_000);
});

describe("paginationRow: the full row and a phone's shorter one in the same markup", () => {
    const plain = (items: PaginationItem[]) => items.map((item) => (item.type === "page" ? item.page : item.key));

    it("each of the two is exactly what paginationRange gives", () => {
        for (const siblings of [0, 1, 2, 5]) {
            for (let total = 0; total <= 24; total += 1) {
                for (let current = 1; current <= Math.max(1, total); current += 1) {
                    const where = `page ${current} of ${total}, siblings ${siblings}`;
                    const row = paginationRow({ current, total, siblings });
                    expect(plain(row.filter((item) => item.on !== "narrow" && item.on !== "cramped")), where).toEqual(
                        plain(paginationRange({ current, total, siblings })),
                    );
                    expect(plain(row.filter((item) => item.on !== "wide" && item.on !== "cramped")), where).toEqual(
                        plain(paginationRange({ current, total, siblings: 0 })),
                    );
                    // In less room still: the first, the current and the last page, and a gap for what is between.
                    const cramped = plain(row.filter((item) => item.on !== "wide" && !item.spare));
                    const expected: (number | string)[] = total ? [1] : [];
                    if (current > 2) expected.push("gap-start");
                    if (current > 1 && current < total) expected.push(current);
                    if (current < total - 1) expected.push("gap-end");
                    if (total > 1) expected.push(total);
                    expect(cramped, where).toEqual(expected);
                    // Keys are unique: the row is a keyed list.
                    expect(new Set(plain(row)).size, where).toBe(row.length);
                }
            }
        }
    });
});
