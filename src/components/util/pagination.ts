/** Types and pure helpers for `Pagination`. Kept out of the component so they can be tested without a DOM. */

/** One entry of the row: a page, or a gap standing for pages that are not shown. */
export type PaginationItem =
    | { type: "page"; page: number; current: boolean }
    | { type: "gap"; key: "gap-start" | "gap-end" };

/**
 * Every built-in string. Pass a partial object to `strings` to translate.
 * Pages are counted from 1 in all of them.
 */
export interface PaginationStrings {
    /** Accessible name of the navigation landmark, when no `label` is given. */
    label: string;
    /** Name of the control that goes one page back, and its text where there is room for text. */
    previous: string;
    /** Name of the control that goes one page forward, and its text where there is room for text. */
    next: string;
    /** Name of a page's control: "Page 3". The visible text is the number alone. */
    pageLabel: (page: number, total: number) => string;
    /** Read out, politely, when the page changes: "Page 3 of 10". */
    status: (page: number, total: number) => string;
}

export const PAGINATION_STRINGS: PaginationStrings = {
    label: "Pagination",
    previous: "Previous",
    next: "Next",
    pageLabel: (page) => `Page ${page}`,
    status: (page, total) => `Page ${page} of ${total}`,
};

/** The most sibling pages either side of the current one: a row of 15 at most. */
export const MAX_SIBLINGS = 5;

/**
 * The number of pages as a whole number of at least 0. Anything that is not a
 * finite number (including `Infinity`: a total that is not known) is 0 pages.
 */
export function normalizePageCount(total: number | null | undefined): number {
    if (typeof total !== "number" || !Number.isFinite(total)) return 0;
    return Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(total)));
}

/**
 * The page that is shown as current: `page` as a whole number held within
 * `1..total`. Below the first it is the first, past the last it is the last,
 * and something that is not a number is the first. `0` when there are no pages.
 */
export function clampPage(page: number | null | undefined, total: number): number {
    const count = normalizePageCount(total);
    if (count <= 0) return 0;
    if (typeof page !== "number" || Number.isNaN(page)) return 1;
    if (page === Infinity) return count;
    if (page === -Infinity) return 1;
    return Math.max(1, Math.min(count, Math.trunc(page)));
}

/** The number of siblings as a whole number within `0..MAX_SIBLINGS`; 1 when it is not a number. */
export function normalizeSiblings(siblings: number | null | undefined): number {
    if (typeof siblings !== "number" || Number.isNaN(siblings)) return 1;
    return Math.max(0, Math.min(MAX_SIBLINGS, Math.trunc(siblings)));
}

/**
 * The row of pages for `current` out of `total`: the first page, the last
 * page, the current one with `siblings` pages either side of it, and a gap
 * where pages are left out.
 *
 * - A gap never stands for a single page: that page is shown instead.
 * - Past `2 * siblings + 5` pages the row is always that long, so it does not
 *   change length while someone steps through it. Near either end the pages
 *   that would have made the gap are shown, and the gap is on the far side.
 * - `current` is held within the pages, and any number of pages is fine: the
 *   work done depends on `siblings`, not on `total`.
 * - 0 pages is an empty row.
 */
export function paginationRange({
    current,
    total,
    siblings = 1,
}: {
    current: number;
    total: number;
    siblings?: number;
}): PaginationItem[] {
    const count = normalizePageCount(total);
    if (count <= 0) return [];
    const at = clampPage(current, count);
    const s = normalizeSiblings(siblings);

    const pages = (from: number, to: number): PaginationItem[] => {
        const found: PaginationItem[] = [];
        for (let page = from; page <= to; page += 1) {
            found.push({ type: "page", page, current: page === at });
        }
        return found;
    };
    const gapStart: PaginationItem = { type: "gap", key: "gap-start" };
    const gapEnd: PaginationItem = { type: "gap", key: "gap-end" };

    const slots = 2 * s + 5;
    if (count <= slots) return pages(1, count);

    // Close to the first page: the left gap would hide at most one page.
    if (at <= s + 3) return [...pages(1, 2 * s + 3), gapEnd, ...pages(count, count)];
    // Close to the last page, the same from the other side.
    if (at >= count - s - 2) return [...pages(1, 1), gapStart, ...pages(count - 2 * s - 2, count)];
    return [...pages(1, 1), gapStart, ...pages(at - s, at + s), gapEnd, ...pages(count, count)];
}

/**
 * `paginationRange`, with what a narrow touch screen leaves out. Controls are
 * 44px wide under a finger, and a row with siblings is wider than a phone: it
 * wrapped, with Next alone on a second line. There the row shows what it would
 * with no siblings: the first, the current and the last page, the pages next to
 * an end, and the gaps.
 *
 * The markup holds both rows, and CSS chooses: the server does not know the
 * screen. `on` says where an entry shows: everywhere, or only in the `wide` or
 * the `narrow` row. The pages of the narrow row are all in the wide one.
 *
 * Where the narrow row is still too wide, in a padded card for one, the
 * component leaves out every page but the first, the current and the last
 * (`spare` is true on the others). A gap only that row needs is `cramped`:
 * it may stand for a single page.
 */
export function paginationRow(
    options: Parameters<typeof paginationRange>[0],
): (PaginationItem & { on: "all" | "wide" | "narrow" | "cramped"; spare?: true })[] {
    const wide = paginationRange(options);
    const narrow = paginationRange({ ...options, siblings: 0 });
    const keyOf = (item: PaginationItem) => (item.type === "page" ? item.page : item.key);
    const inNarrow = new Set(narrow.map(keyOf));
    const inWide = new Set(wide.map(keyOf));
    const row: ReturnType<typeof paginationRow> = wide.map((item) => ({ ...item, on: inNarrow.has(keyOf(item)) ? "all" : "wide" }));
    // A gap the wide row does not need: after the first page, or before the last.
    for (const item of narrow) {
        if (item.type !== "gap" || inWide.has(item.key)) continue;
        row.splice(item.key === "gap-start" ? 1 : row.length - 1, 0, { ...item, on: "narrow" });
    }
    const count = normalizePageCount(options.total);
    const at = clampPage(options.current, count);
    for (const item of row) {
        if (item.type === "page" && !item.current && item.page !== 1 && item.page !== count) item.spare = true;
    }
    const has = (key: string) => row.some((item) => item.type === "gap" && item.key === key);
    if (at > 2 && !has("gap-start")) row.splice(1, 0, { type: "gap", key: "gap-start", on: "cramped" });
    if (at > 0 && at < count - 1 && !has("gap-end")) row.splice(row.length - 1, 0, { type: "gap", key: "gap-end", on: "cramped" });
    return row;
}
