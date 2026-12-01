/**
 * A range of calendar days, as DateRangeField holds it: two `YYYY-MM-DD`
 * strings, either of which may be `""` while it is not chosen.
 *
 * Like date.ts, nothing here goes through a local `Date`: a day is compared by
 * its numbers and counted with integer arithmetic, so a time zone, or a day on
 * which the clocks change, cannot move a date or change how many days lie
 * between two of them.
 *
 * Years are 1 to 275760, written with at least four digits and no more than
 * the browser's own date input writes: a native date input takes years of five
 * and six digits (`12345-01-01`) and reports them as typed, so a range with one
 * must still be judged. Beyond 275760 (the input's limit) a date is invalid.
 *
 * Nothing here changes a date. A range whose end is before its start is
 * reported as `reversed`; it is never swapped, clamped or cleared.
 */

import { daysInMonth } from "./date.js";

/** What a DateRangeField holds, and what its `onrangechange` is given. `""` is a date not chosen. */
export interface DateRange {
    start: string;
    end: string;
}

/**
 * - `empty`: neither date is chosen.
 * - `start-only` / `end-only`: an open range, one date chosen.
 * - `complete`: both dates, the end on or after the start (a single day included).
 * - `reversed`: both dates, the end before the start.
 * - `invalid`: a date that is filled in but is not a real `YYYY-MM-DD` day (`2026-02-30`, `soon`).
 *   Wins over `reversed`: an order cannot be judged between things that are not both dates.
 */
export type RangeStatus = "empty" | "start-only" | "end-only" | "complete" | "reversed" | "invalid";

const blank = (value: string | null | undefined) => value === undefined || value === null || value === "";

const RANGE_DATE = /^(\d{4,6})-(\d{2})-(\d{2})$/;
const MAX_YEAR = 275760;

/** [year, month, day] of a `YYYY-MM-DD` day (four to six digits of year), or null when it is not a real one. */
function parseRangeDate(value: string | null | undefined): [number, number, number] | null {
    const match = RANGE_DATE.exec(value ?? "");
    if (!match) return null;
    // Five and six digits never start with a zero: `012345` is not how an input writes a year.
    if (match[1].length > 4 && match[1][0] === "0") return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1 || year > MAX_YEAR || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
    return [year, month, day];
}

function before(a: [number, number, number], b: [number, number, number]): boolean {
    return a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2];
}

export function rangeStatus(start: string | null | undefined, end: string | null | undefined): RangeStatus {
    const hasStart = !blank(start);
    const hasEnd = !blank(end);
    const from = hasStart ? parseRangeDate(start) : null;
    const to = hasEnd ? parseRangeDate(end) : null;
    if ((hasStart && !from) || (hasEnd && !to)) return "invalid";
    if (!from && !to) return "empty";
    if (!to) return "start-only";
    if (!from) return "end-only";
    return before(to, from) ? "reversed" : "complete";
}

/** True only when both are real dates and the end is before the start. An open range is never reversed. */
export function isRangeReversed(start: string | null | undefined, end: string | null | undefined): boolean {
    return rangeStatus(start, end) === "reversed";
}

/** Days since 1970-01-01 of a proleptic Gregorian day, by integer arithmetic only. */
function dayNumber(year: number, month: number, day: number): number {
    const y = month <= 2 ? year - 1 : year;
    const era = Math.floor(y / 400);
    const yearOfEra = y - era * 400;
    const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
    const dayOfEra = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
    return era * 146097 + dayOfEra - 719468;
}

/**
 * How many days a range covers, both ends counted: a single day is 1, 28
 * February to 1 March is 2 in a common year and 3 in a leap year. Null unless
 * the range is `complete`.
 */
export function rangeLength(start: string | null | undefined, end: string | null | undefined): number | null {
    if (rangeStatus(start, end) !== "complete") return null;
    const from = parseRangeDate(start)!;
    const to = parseRangeDate(end)!;
    return dayNumber(to[0], to[1], to[2]) - dayNumber(from[0], from[1], from[2]) + 1;
}

/** `start` and `end` as the strings a DateRangeField holds: anything that is not a string becomes `""`. */
export function toDateRange(start: unknown, end: unknown): DateRange {
    return { start: typeof start === "string" ? start : "", end: typeof end === "string" ? end : "" };
}

/** The words DateRangeField says. Replace any of them to translate. */
export interface DateRangeFieldStrings {
    /** The label of the first date. */
    start: string;
    /** The label of the second date. */
    end: string;
    /** The error while the end is before the start: what is wrong, and two ways to fix it. */
    endBeforeStart: string;
    /** The error after a form was sent with both required dates empty. */
    bothRequired: string;
    /** The error after a form was sent with a required start date empty. */
    startRequired: string;
    /** The error after a form was sent with a required end date empty. */
    endRequired: string;
}

export const DATE_RANGE_FIELD_STRINGS: DateRangeFieldStrings = {
    start: "Start date",
    end: "End date",
    endBeforeStart:
        "The end date is before the start date. Choose an end date on or after the start date, or an earlier start date.",
    bothRequired: "Both dates are required. Choose a start date and an end date.",
    startRequired: "The start date is required. Choose a start date.",
    endRequired: "The end date is required. Choose an end date.",
};
