<script lang="ts">
    import { tick } from "svelte";
    import type { HTMLThAttributes } from "svelte/elements";
    import { cn } from "../util/cn.js";
    import { getTableContext, syncNativeBox, TABLE_SELECTION_STRINGS, watchFormReset } from "../util/table-selection.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import Checkbox from "./Checkbox.svelte";

    /**
     * The select-all header cell: a `<th>` for `Table`'s `<thead>`, holding a
     * checkbox. It selects nothing itself. The app keeps the selection, tells
     * this cell how much of it there is, and applies `onchange` to its own
     * rows. `summarizeSelection` gives `selected` and `total`.
     *
     * The box is ticked when every row that can be selected is, mixed (the
     * native `indeterminate`) when only some are, and empty when none is. A
     * press while it is mixed selects all, as the browser's own toggle does.
     * It is disabled with no row to select. It covers the rows of this table
     * only: there is no selecting across pages.
     *
     * The box always shows `selected` and `total`: a press flips the native box
     * and clears its mixed state, and if the app does not change them (it
     * refused, took only some rows, or has not answered yet) the box is put
     * back to what they say. A form reset around the table does the same. The
     * box only goes back: when the app refuses or trims a change, saying why is
     * the app's to do, and a slow app's box goes back and changes again when it answers.
     *
     * In a stacked `Table` the header row is out of sight, but this cell is
     * not: it stays, with its words drawn beside the box (like the sort
     * buttons of `TableSortHeader`), in a row above the rows.
     */
    type Props = Omit<HTMLThAttributes, "class" | "children" | "onchange"> & {
        /** How many of the rows that can be selected are selected. */
        selected: number;
        /** How many rows can be selected: those that are not disabled. */
        total: number;
        /** The box was pressed: `checked` says whether to select all (true) or clear (false). */
        onchange?: (checked: boolean, event: Event) => void;
        /** The box's name; "Select all rows" unless a provider says otherwise. */
        label?: string;
        /** Disable the box. It is disabled anyway while `total` is 0. */
        disabled?: boolean;
        class?: string;
    };

    let {
        selected,
        total,
        onchange,
        label: labelGiven,
        disabled = false,
        class: className = "",
        ...restProps
    }: Props = $props();

    /** The name: the prop, else the app-wide word from a `ZabiStringsProvider` above this one, else English. */
    const provided = zabiStringsFor("tableSelection");
    const label = $derived(labelGiven ?? provided()?.selectAll ?? TABLE_SELECTION_STRINGS.selectAll);

    const all = $derived(total > 0 && selected >= total);
    const mixed = $derived(selected > 0 && selected < total);

    let cell = $state<HTMLTableCellElement>();
    const box = () => cell?.querySelector<HTMLInputElement>("input[type=checkbox]");
    const resync = (input: HTMLInputElement | null | undefined) =>
        syncNativeBox(input, { checked: all, indeterminate: mixed });

    function handleChange(event: Event) {
        const input = event.target as HTMLInputElement;
        onchange?.(input.checked, event);
        // After the app's own update has been applied, whatever it was.
        void tick().then(() => resync(input));
    }

    $effect(() => watchFormReset(cell, () => resync(box())));

    /**
     * The words are hidden from view in a table that scrolls sideways, where a
     * column of boxes is the usual look, and drawn where the rows are stacked
     * and the box would otherwise stand alone. Whole class names, as in
     * `Table`, so Tailwind can read them.
     */
    const table = getTableContext();
    const labelClass = $derived(
        table?.stacked === true
            ? ""
            : table?.stacked === "sm"
              ? "sm:sr-only"
              : table?.stacked === "md"
                ? "md:sr-only"
                : table?.stacked === "lg"
                  ? "lg:sr-only"
                  : "sr-only",
    );
</script>

<!--
  `data-table-sort` is the mark Table keeps a header cell in view by; this one holds a control too.
  The box's row reaches 16px past it on the start side only (`-ms-4 ps-4`, no end reach), so a flush cell
  adds no sideways scroll and the cell keeps its own padding. See TableRowSelect.
-->
<th bind:this={cell} scope="col" class={cn("px-4 py-1 text-start font-medium", className)} {...restProps} data-table-sort data-table-select-all>
    <div class="flex min-h-11 items-center">
        <!-- Bound to what the counts say and never written to: the box shows what the app holds. -->
        <Checkbox
            class="[&>label]:-ms-4 [&>label]:ps-4 [&>label]:me-0 [&>label]:pe-0"
            bind:checked={() => all, () => {}}
            indeterminate={mixed}
            disabled={disabled || total === 0}
            onchange={handleChange}
        >
            {#snippet labelContent()}
                <span class={labelClass}>{label}</span>
            {/snippet}
        </Checkbox>
    </div>
</th>
