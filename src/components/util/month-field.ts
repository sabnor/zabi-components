/**
 * Public types and pure helpers for `MonthField` and the grid of months its
 * sheet shows. A month is a `YYYY-MM` string, what `<input type="month">`
 * reads and writes; two of them compare as strings.
 */

import { addMonthsToMonth, formatMonth, isIsoDate, isIsoMonth, parseIsoMonth, toIsoMonth } from "./date.js";

/** The words MonthField says. Replace any of them to translate. */
export interface MonthFieldStrings {
    /** The sheet's action that empties the field. Shown while the field has a value and is not `required`. */
    clear: string;
    /** The sheet's name when the field has no label. */
    chooseMonth: string;
    /** Accessible name of the button that goes a year back. */
    previousYear: string;
    /** Accessible name of the button that goes a year forward. */
    nextYear: string;
    /** Added to the name of the month it is now. */
    thisMonth: string;
    /** Added to the name of the chosen month. */
    selected: string;
    /** Added to the name of a month that cannot be chosen. */
    unavailable: string;
}

export const MONTH_FIELD_STRINGS: MonthFieldStrings = {
    clear: "Clear",
    chooseMonth: "Choose month",
    previousYear: "Previous year",
    nextYear: "Next year",
    thisMonth: "this month",
    selected: "selected",
    unavailable: "unavailable",
};

/** Months in a row of the grid: four rows of three, which fit a 320px screen with every name whole. */
export const MONTH_GRID_COLUMNS = 3;

/**
 * A bound as a month: `YYYY-MM`, or the month of a `YYYY-MM-DD` (so a
 * DateField's `min` can be handed on as it is). Null for anything else,
 * a day that does not exist (`2026-02-31`) among them.
 */
export function monthBound(value: string | null | undefined): string | null {
    // Two guards on one variable would leave the second nothing to narrow.
    const month = value;
    if (isIsoMonth(month)) return month;
    return isIsoDate(value) ? value.slice(0, 7) : null;
}

/** A month held between `min` and `max`, either of which may be missing or invalid. */
export function clampMonth(month: string, min?: string | null, max?: string | null): string {
    const lower = monthBound(min);
    const upper = monthBound(max);
    if (lower && month < lower) return lower;
    if (upper && month > upper) return upper;
    return month;
}

/** Whether a month is within `min` and `max`, either of which may be missing or invalid. */
export function monthInRange(month: string, min?: string | null, max?: string | null): boolean {
    return clampMonth(month, min, max) === month;
}

/** The month it is where the user is, as `YYYY-MM`. Call it in the browser: on a server it is the server's month. */
export function thisMonthIso(now: Date = new Date()): string {
    return toIsoMonth(now.getFullYear(), now.getMonth() + 1);
}

/** The month it is in UTC: the same on a server and in a browser at the same moment. */
export function thisMonthIsoUtc(now: Date = new Date()): string {
    return toIsoMonth(now.getUTCFullYear(), now.getUTCMonth() + 1);
}

/** The twelve months of a year, in rows of `MONTH_GRID_COLUMNS`. */
export function yearGrid(year: number): string[][] {
    const rows: string[][] = [];
    for (let first = 1; first <= 12; first += MONTH_GRID_COLUMNS) {
        rows.push(Array.from({ length: MONTH_GRID_COLUMNS }, (_, column) => toIsoMonth(year, first + column)));
    }
    return rows;
}

/**
 * The names of a month in a language: the one the grid shows ("oktober"),
 * the one with its year that is read out ("oktober 2026"), and the short one
 * ("okt."). From `Intl`, so no language is written here.
 *
 * The grid shows the whole name and not the short one because the name that
 * is read out has to hold the words that are shown (WCAG 2.5.3, Label in
 * Name): a person who speaks to the page says what they see. "Jan" is not a
 * word of "January 2026". Where a language writes the month differently
 * beside a year, so that `long` would not hold `name`, `long` is the name
 * and the year.
 */
export function monthNames(month: string, locale?: string | string[]): { name: string; short: string; long: string } {
    const name = formatMonth(month, locale, { month: "long" });
    const withYear = formatMonth(month, locale, { month: "long", year: "numeric" });
    // Japanese and Chinese write "2026年10月", with no space to split at: the
    // name is in it as it stands. Otherwise it has to be one of its words.
    const holds =
        withYear.includes(name) || withYear.toLocaleLowerCase().split(/\s+/).includes(name.toLocaleLowerCase());
    return {
        name,
        short: formatMonth(month, locale, { month: "short" }),
        long: holds || !name ? withYear : `${name} ${formatMonth(month, locale, { year: "numeric" })}`,
    };
}

/**
 * The accessible name of a month in the grid: the month and year, then what
 * is true of it. "October 2026, this month, selected".
 */
export function monthCellName(
    long: string,
    state: { current: boolean; selected: boolean; disabled: boolean },
    strings: Pick<MonthFieldStrings, "thisMonth" | "selected" | "unavailable">,
): string {
    const parts = [long];
    if (state.current) parts.push(strings.thisMonth);
    if (state.selected) parts.push(strings.selected);
    if (state.disabled) parts.push(strings.unavailable);
    return parts.join(", ");
}

/**
 * Where a key takes focus from `month`, by the grid pattern Calendar follows
 * for days: Left and Right by a month, Up and Down by a row (three months),
 * Home and End to the ends of the row, Page Up and Page Down by a year, and
 * by ten years with Shift. With Ctrl, Home and End go to January and
 * December. The arrows run on into the next or the previous year. Left and
 * Right swap in a right-to-left layout, where the next month is on the left.
 *
 * Returns null for a key that does not move, or a move past year 1 or 9999.
 */
export function monthKeyTarget(
    key: string,
    month: string,
    options: { shift?: boolean; ctrl?: boolean; rtl?: boolean } = {},
): string | null {
    const { shift = false, ctrl = false, rtl = false } = options;
    const parts = parseIsoMonth(month);
    if (!parts) return null;
    const column = (parts.month - 1) % MONTH_GRID_COLUMNS;
    switch (key) {
        case "ArrowLeft":
            return addMonthsToMonth(month, rtl ? 1 : -1);
        case "ArrowRight":
            return addMonthsToMonth(month, rtl ? -1 : 1);
        case "ArrowUp":
            return addMonthsToMonth(month, -MONTH_GRID_COLUMNS);
        case "ArrowDown":
            return addMonthsToMonth(month, MONTH_GRID_COLUMNS);
        case "Home":
            return ctrl ? toIsoMonth(parts.year, 1) : addMonthsToMonth(month, -column);
        case "End":
            return ctrl ? toIsoMonth(parts.year, 12) : addMonthsToMonth(month, MONTH_GRID_COLUMNS - 1 - column);
        case "PageUp":
            return addMonthsToMonth(month, shift ? -120 : -12);
        case "PageDown":
            return addMonthsToMonth(month, shift ? 120 : 12);
        default:
            return null;
    }
}
