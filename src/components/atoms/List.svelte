<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import ListItemRow, { type ListItemData } from "./ListItem.svelte";
    import { cn } from "../util/cn.js";

    export type ListItem = ListItemData;

    interface Props {
        items: ListItemData[];
        /** `aria-label` on the list region. */
        "aria-label"?: string;
        selectedId?: string;
        showArrow?: boolean;
        /** Shape of every row's leading image or picture. See `ListItem`. */
        leadingShape?: "circle" | "square" | "rounded";
        /**
         * Ids of the rows that are pressed: each gets `ListItem`'s `pressed`
         * (`aria-pressed`, a fill and a check). Only button rows (`onclick`,
         * no `href`) show it.
         */
        pressedIds?: readonly string[];
        /** Makes every row's description an `aria-live="polite"` region. */
        descriptionLive?: boolean;
        /**
         * Every row without padding at the sides and with square corners, so
         * the list lines up with the text of the page. See `ListItem`. Not
         * for a list inside a `list-group`.
         */
        flush?: boolean;
        class?: string;
        onclick?: (item: ListItem, event: MouseEvent) => void;
    }

    let {
        items,
        "aria-label": ariaLabelAttr,
        selectedId = "",
        showArrow = true,
        leadingShape,
        pressedIds,
        descriptionLive,
        flush = false,
        class: className = "",
        onclick,
        ...restProps
    }: Props = $props();

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("List", restProps));

    // An empty name is no name: it falls back to the default.
    const ariaLabel = $derived(ariaLabelAttr || "List items");

    const listClasses = $derived(
        // The same radius as its rows. Not `overflow-hidden`: the rows fill
        // the list edge to edge, so clipping here cut a row's focus ring off
        // on every side but the gap to the next row. `list-dividers` draws the
        // hairline in the gap between rows (app.css).
        cn(
            "list-dividers space-y-1",
            flush ? "rounded-none" : "rounded-[var(--zabi-list-row-radius,var(--radius-container))]",
            className,
        ),
    );
</script>

<ul class={listClasses} role="list" aria-label={ariaLabel} {...domProps}>
    {#each items as item (item.id)}
        <li>
            <ListItemRow
                {item}
                selected={item.id === selectedId}
                {showArrow}
                {leadingShape}
                pressed={pressedIds ? pressedIds.includes(item.id) : undefined}
                {descriptionLive}
                {flush}
                {onclick}
            />
        </li>
    {/each}
</ul>
