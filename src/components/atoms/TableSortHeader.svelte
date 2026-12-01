<script lang="ts">
    import ArrowDown from "@lucide/svelte/icons/arrow-down";
    import ArrowUp from "@lucide/svelte/icons/arrow-up";
    import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
    import type { HTMLThAttributes } from "svelte/elements";
    import { cn } from "../util/cn.js";
    import type { TableSortDirection } from "../util/table-sort.js";

    /**
     * A column header that sorts: a `<th>` for `Table`'s `<thead>`, holding a
     * button. It sorts nothing itself. The app keeps the column and direction,
     * sorts its rows in `onsort`, and passes `direction` back. Only the sorted
     * column has `aria-sort`, and its arrow shows the order without colour.
     * In a stacked `Table` the sort buttons stay, in a row above the rows.
     */
    type Props = Omit<HTMLThAttributes, "class" | "children" | "align"> & {
        /** The column's name. */
        label: string;
        /** This column's order, or `null` when another column is sorted. */
        direction?: TableSortDirection | null;
        /** Called on press with the next order: `asc`, unless this column is already `asc`. */
        onsort?: (next: TableSortDirection, event: MouseEvent) => void;
        /** Which side the label sits on; `end` for columns of numbers. */
        align?: "start" | "end";
        class?: string;
    };

    let {
        label,
        direction = null,
        onsort,
        align = "start",
        class: className = "",
        ...restProps
    }: Props = $props();

    const ariaSort = $derived(
        direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined,
    );
</script>

<th scope="col" aria-sort={ariaSort} class={cn("p-0 font-medium", align === "end" && "text-end", className)} {...restProps} data-table-sort>
    <button
        type="button"
        class={cn(
            "focus-ring inline-flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control px-4 py-2 text-headline transition-colors hover:bg-surface-hover motion-reduce:transition-none",
            align === "end" && "justify-end",
        )}
        onclick={(event) => onsort?.(direction === "asc" ? "desc" : "asc", event)}
    >
        <span>{label}</span>
        {#if direction === "asc"}
            <ArrowUp size={16} aria-hidden="true" />
        {:else if direction === "desc"}
            <ArrowDown size={16} aria-hidden="true" />
        {:else}
            <ChevronsUpDown size={16} class="text-description" aria-hidden="true" />
        {/if}
    </button>
</th>
