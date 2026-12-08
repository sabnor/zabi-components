<script lang="ts">
    import { tick } from "svelte";
    import type { HTMLTdAttributes } from "svelte/elements";
    import { cn } from "../util/cn.js";
    import { syncNativeBox, TABLE_SELECTION_STRINGS, watchFormReset } from "../util/table-selection.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import Checkbox from "./Checkbox.svelte";

    /**
     * A row's checkbox cell: a `<td>` for the start of a `Table` row. It keeps
     * no selection: the app passes `checked` from its own and applies
     * `onchange`. The box is named from `label`, so a screen reader hears
     * "Select Björk AB" and not the same words for every row. The name is not
     * drawn; the row itself is the visible text.
     *
     * The box always shows `checked`. A press flips the native box first, and
     * if the app does not change `checked` (it refused, or has not answered
     * yet) the box is put back, so a row never looks selected that the app
     * does not hold; a form reset around the table does the same. When the
     * app does answer later, the box follows. The box only goes back: when
     * the app refuses a change, saying why (a message, a toast) is the app's
     * to do. A slow app's box goes back, and changes again when it answers.
     *
     * A selected row gets a tint, and the tick in the box is the mark that
     * does not rest on colour (in forced colours the row is outlined as well).
     * A plain table is not a grid, so the row carries no `aria-selected`; the
     * checkbox says whether it is selected.
     *
     * In a stacked `Table` the box takes the start of the row's block, with
     * no label of its own.
     */
    type Props = Omit<HTMLTdAttributes, "class" | "children" | "onchange"> & {
        /** The row's own name, from your data: what the box is for. Required, so no two boxes share a name. */
        label: string;
        checked?: boolean;
        /** A row that cannot be selected: the box stays, dimmed and out of the tab order. */
        disabled?: boolean;
        /** Submitted with a form, with `value`. */
        name?: string;
        value?: string;
        onchange?: (checked: boolean, event: Event) => void;
        class?: string;
    };

    let {
        label,
        checked = false,
        disabled = false,
        name,
        value,
        onchange,
        class: className = "",
        ...restProps
    }: Props = $props();

    const provided = zabiStringsFor("tableSelection");
    let cell = $state<HTMLTableCellElement>();
    const box = () => cell?.querySelector<HTMLInputElement>("input[type=checkbox]");

    function handleChange(event: Event) {
        const input = event.target as HTMLInputElement;
        onchange?.(input.checked, event);
        // After the app's own update has been applied, whatever it was.
        void tick().then(() => syncNativeBox(input, { checked }));
    }

    $effect(() => watchFormReset(cell, () => syncNativeBox(box(), { checked })));

    const boxName = $derived((provided()?.selectRow ?? TABLE_SELECTION_STRINGS.selectRow)(label));
</script>

<!-- `justify-start!`: a stacked Table packs a cell's contents at the end, where a lone box looks lost. -->
<!--
  The box's row reaches 8px past the box on each side for the hit area (`-m-2 p-2`). Here the whole 16px
  of horizontal reach is on the start side instead (`-ms-4 ps-4`, no end margin or padding): the box is
  where it was, the row is as wide (36px) and as tall, and the cell keeps its own padding (so a `px-*`
  override still works). The start side is the one a scroller cannot scroll to, so a cell at the flush
  edge of a scrolling wrapper adds no sideways scroll.
-->
<td bind:this={cell} class={cn("table-select-cell px-4 py-1 align-middle justify-start!", className)} {...restProps}>
    <!-- Bound to the prop and never written to: the box shows what the app holds. -->
    <Checkbox
        class="[&>label]:-ms-4 [&>label]:ps-4 [&>label]:me-0 [&>label]:pe-0"
        bind:checked={() => checked, () => {}}
        {disabled}
        {name}
        {value}
        onchange={handleChange}
    >
        {#snippet labelContent()}
            <span class="sr-only">{boxName}</span>
        {/snippet}
    </Checkbox>
</td>
