import { getContext } from "svelte";

/**
 * Types and pure helpers for row selection in a `Table`: `TableSelectAll`,
 * `TableRowSelect` and `TableBulkBar`. The app owns the rows, the selection
 * and the actions; nothing here keeps a selection of its own.
 */

/** Every built-in string. Pass a partial object to `strings`, or set `tableSelection` on a `ZabiStringsProvider`. */
export interface TableSelectionStrings {
    /** Name of the select-all checkbox. Drawn beside the box in a stacked table, hidden from view otherwise. */
    selectAll: string;
    /** Name of a row's checkbox, from the row's own name ("Björk AB"). Never drawn. */
    selectRow: (label: string) => string;
    /**
     * The count in the bulk bar, and what a screen reader hears when it
     * changes. It takes the count, so each language does its own plural
     * ("1 rad vald", "3 rader valda").
     */
    selected: (count: number) => string;
    /** Announced, and never drawn, when the selection goes from some to none. */
    cleared: string;
    /** The bar's button that empties the selection. */
    clear: string;
    /** Name of the bar as a region. */
    actions: string;
    /** Name of the bar while it holds focus with nothing selected (after the last row was deleted, say). Never drawn. Swedish: "Ingenting markerat". */
    nothingSelected: string;
}

export const TABLE_SELECTION_STRINGS: TableSelectionStrings = {
    selectAll: "Select all rows",
    selectRow: (label) => `Select ${label}`,
    selected: (count) => (count === 1 ? "1 row selected" : `${count} rows selected`),
    cleared: "Selection cleared",
    clear: "Clear selection",
    actions: "Actions for selected rows",
    nothingSelected: "Nothing selected",
};

/**
 * How long `TableBulkBar` keeps an eye on the place it returned focus to, in
 * ms. If that element is removed within this time (the app deleted the rows
 * after an await) and focus has fallen to the page, focus is placed again.
 * After it the bar lets go: a delete slower than this is the app's to handle,
 * with `returnFocus` or its own `focus()`.
 */
export const FOCUS_FOLLOW_MS = 5000;

/** What `summarizeSelection` needs of a row. */
export interface SelectableRow<K> {
    id: K;
    /** A disabled row has no checkbox to tick: select-all passes it over and it is not counted. */
    disabled?: boolean;
}

export interface SelectionSummary<K> {
    /** The selected rows that are still there and can be selected, in row order: what a bulk action acts on. */
    ids: K[];
    /** `ids.length`, for `TableBulkBar`'s `count` and `TableSelectAll`'s `selected`. */
    count: number;
    /** Rows that can be selected, for `TableSelectAll`'s `total`. */
    total: number;
    /** Selected ids with no row any more. The app removes these from its own selection; see below. */
    stale: K[];
}

/**
 * What the table says about a selection, counting only what is really there.
 *
 * A selection kept as ids outlives its rows: a reload, a filter or a delete
 * drops a row and leaves its id behind. This counts only the ids of rows that
 * are present and enabled, so the select-all box and the bar never claim more
 * than the table shows, whether or not the app has cleaned up yet. Act on
 * `ids`, not on the raw set. The library never changes the selection: the
 * app removes `stale` ids from its own set when its rows change, which is
 * what keeps the set from growing and from coming back when a row with the
 * same id returns.
 *
 * A selected row that is disabled stays in the app's set and is neither
 * counted nor stale.
 */
export function summarizeSelection<K>(
    selected: Iterable<K>,
    rows: readonly SelectableRow<K>[],
): SelectionSummary<K> {
    const chosen = selected instanceof Set ? (selected as Set<K>) : new Set(selected);
    const present = new Set<K>();
    const ids: K[] = [];
    let total = 0;
    for (const row of rows) {
        present.add(row.id);
        if (row.disabled) continue;
        total += 1;
        if (chosen.has(row.id)) ids.push(row.id);
    }
    const stale = [...chosen].filter((id) => !present.has(id));
    return { ids, count: ids.length, total, stale };
}

/** How a `Table` is stacked, as `TableSelectAll` needs to know it to draw its label. */
export type TableStackedMode = boolean | "sm" | "md" | "lg" | undefined;

/** `Table` sets this for what it renders; a getter, so a change of `stacked` is followed. */
export const TABLE_CONTEXT = Symbol("zabi-table");
export interface TableContext {
    readonly stacked: TableStackedMode;
}

/** For the parts of a table: the table they are in, if any. Call while the component initialises. */
export function getTableContext(): TableContext | undefined {
    return getContext<TableContext | undefined>(TABLE_CONTEXT);
}

/**
 * Puts a checkbox's native state back to what the app holds.
 *
 * A press changes the native `checked` and clears `indeterminate`, whatever
 * the app then does with it. When the app keeps its state as it was (it
 * refused, it took only some of the rows, it has not answered yet) nothing
 * changes in the props, so nothing would set the properties again and the box
 * would show a selection the app does not hold. Setting them is harmless when
 * they already match, and when the app does answer later the props change and
 * the box follows as usual.
 */
export function syncNativeBox(
    input: HTMLInputElement | null | undefined,
    state: { checked: boolean; indeterminate?: boolean },
): void {
    if (!input) return;
    if (input.checked !== state.checked) input.checked = state.checked;
    const indeterminate = state.indeterminate ?? false;
    if (input.indeterminate !== indeterminate) input.indeterminate = indeterminate;
}

/**
 * Calls `resync` once a reset of the form around `scope` is done. A reset puts
 * every box back to its default, which is not the app's selection, and it
 * fires no change for the app to hear. The reset happens after the event, so
 * the resync waits one turn of the event loop (0ms). Returns what stops it.
 */
export function watchFormReset(scope: Element | null | undefined, resync: () => void): () => void {
    const form = scope?.closest("form");
    if (!form) return () => {};
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onReset = () => {
        clearTimeout(timer);
        timer = setTimeout(resync, 0);
    };
    form.addEventListener("reset", onReset);
    return () => {
        clearTimeout(timer);
        form.removeEventListener("reset", onReset);
    };
}
