/**
 * What a `MultiSelect` is given, what it says by itself, and the pure helpers
 * behind it (filtering, toggling, moving through the list). No DOM, no state.
 *
 * An app in another language passes its own words through `strings`, or sets
 * them once for the whole app with
 * `<ZabiStringsProvider strings={{ multiSelect: … }}>`.
 */

/** One choice in the list. */
export interface MultiSelectOption {
    /** What identifies the choice: what `value` holds and what a form submits. */
    value: string;
    /** The text of the choice, in the list, on its chip and for a screen reader. */
    label: string;
    /** Shown, but cannot be chosen (one already chosen can still be removed). */
    disabled?: boolean;
}

/** Every word a `MultiSelect` says by itself, shown or only read out. */
export interface MultiSelectStrings {
    /** Read out (and kept in a live region) as the choice changes: "3 selected". */
    selected: (count: number) => string;
    /** Read out when an option has just been chosen: "Stockholm selected, 3 selected". `summary` is `selected(count)` for the count now chosen. */
    chosen: (label: string, summary: string) => string;
    /** Read out when an option has just been taken off, by its chip, by Backspace or in the list: "Stockholm removed, 2 selected". */
    removed: (label: string, summary: string) => string;
    /** Read out, once typing has paused, how many options match the text: "3 results". */
    results: (count: number) => string;
    /** In the list and read out when the typed text matches no option. */
    noResults: string;
    /** Accessible name of the remove button on a chip: "Remove Stockholm". */
    remove: (label: string) => string;
    /** Accessible name of the list of chips. */
    chosenLabel: string;
    /** The message of a `required` field that has no choice, and the browser's own bubble. */
    required: string;
    /** The message when one more choice than `max` was tried and refused. */
    maxReached: (max: number) => string;
}

export const DEFAULT_MULTI_SELECT_STRINGS: MultiSelectStrings = {
    selected: (count) => (count === 0 ? "None selected" : `${count} selected`),
    chosen: (label, summary) => `${label} selected, ${summary}`,
    removed: (label, summary) => `${label} removed, ${summary}`,
    results: (count) => (count === 1 ? "1 result" : `${count} results`),
    noResults: "No matches",
    remove: (label) => `Remove ${label}`,
    chosenLabel: "Chosen",
    required: "Choose at least one option.",
    maxReached: (max) => `Maximum reached: you can choose up to ${max}.`,
};

/** Lower case, without accents, so "Malmo" finds "Malmö" and "ÅRE" finds "Åre". */
export function normalizeText(text: string): string {
    return text
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .trim();
}

/** The options whose label contains the text, in their own order. No text keeps all of them. */
export function filterOptions<T extends MultiSelectOption>(options: readonly T[], query: string): T[] {
    const needle = normalizeText(query);
    if (needle === "") return [...options];
    return options.filter((option) => normalizeText(option.label).includes(needle));
}

/** The values with `value` added at the end, or taken out if it is there. Always a new array. */
export function toggleValue(values: readonly string[], value: string): string[] {
    return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

/** Whether a choice may be added: below `max` (or no `max`). Removing is always allowed. */
export function canAdd(count: number, max: number | undefined): boolean {
    return max === undefined || max === null || !(max >= 0) || count < max;
}

/**
 * The next option from `from` going `step`, wrapping, that is not disabled
 * (`isOff`); -1 when none can be reached. `from` of -1 going forward starts at
 * the first, going back at the last.
 */
export function nextIndex(count: number, from: number, step: 1 | -1, isOff: (index: number) => boolean): number {
    if (count <= 0) return -1;
    let index = from;
    for (let n = 0; n < count; n++) {
        index = from === -1 && n === 0 ? (step === 1 ? 0 : count - 1) : (((index + step) % count) + count) % count;
        if (!isOff(index)) return index;
    }
    return -1;
}

/** The first (`step` 1) or last (`step` -1) index that is not off; -1 when none. */
export function edgeIndex(count: number, step: 1 | -1, isOff: (index: number) => boolean): number {
    for (let n = 0; n < count; n++) {
        const index = step === 1 ? n : count - 1 - n;
        if (!isOff(index)) return index;
    }
    return -1;
}
