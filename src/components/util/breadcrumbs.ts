/** Types and pure helpers for `Breadcrumbs`. Kept out of the component so they can be tested without a DOM. */

/** One level of the trail. Without `href` it is plain text, whatever its place in the trail. */
export interface BreadcrumbItem {
    /** The text of the level. A long one is cut at the end of the line; the full text stays in the page. */
    label: string;
    /** Where the level goes. The last level is the current page and is not a link unless `linkCurrent` is set. */
    href?: string;
}

/**
 * Every built-in string. Pass a partial object to `strings` to translate.
 */
export interface BreadcrumbsStrings {
    /** Accessible name of the navigation landmark, when no `label` is given. */
    label: string;
    /** Name of the button that stands for the levels that are left out: how many there are. */
    showAll: (hidden: number) => string;
}

export const BREADCRUMBS_STRINGS: BreadcrumbsStrings = {
    label: "Breadcrumb",
    showAll: (hidden) => `Show all levels, ${hidden} hidden`,
};

/** One entry of the trail as drawn: a level, or the button that stands for the levels left out. */
export type BreadcrumbEntry =
    | { type: "item"; index: number }
    | { type: "more"; hidden: number; from: number };

/** The smallest `maxItems`: the first level, the button and the current page. */
export const MIN_MAX_ITEMS = 3;

/**
 * `maxItems` as a whole number of at least 3, or `Infinity` (never collapse)
 * when it is not given, is 0 or below, or is not a number.
 */
export function normalizeMaxItems(maxItems: number | null | undefined): number {
    if (typeof maxItems !== "number" || Number.isNaN(maxItems)) return Infinity;
    if (maxItems === Infinity || maxItems <= 0) return Infinity;
    return Math.max(MIN_MAX_ITEMS, Math.trunc(maxItems));
}

/**
 * What is drawn for `count` levels. With more than `maxItems` of them (and not
 * `expanded`) the trail is the first level, one button, and the last
 * `maxItems - 2` levels: `maxItems` entries in all, so the button takes the
 * place of at least two levels (a button for a single level would save
 * nothing). Otherwise every level.
 */
export function breadcrumbEntries(
    count: number,
    maxItems: number | null | undefined,
    expanded: boolean,
): BreadcrumbEntry[] {
    const total = Math.max(0, Math.trunc(Number.isFinite(count) ? count : 0));
    const limit = normalizeMaxItems(maxItems);
    const all: BreadcrumbEntry[] = Array.from({ length: total }, (_, index) => ({ type: "item", index }));
    if (expanded || total <= limit) return all;
    const tail = limit - 2;
    const hidden = total - 1 - tail;
    return [all[0], { type: "more", hidden, from: 1 }, ...all.slice(total - tail)];
}
