<script lang="ts">
    import ListItemRow, { type ListItemData } from "./ListItem.svelte";
    import { cn } from "../util/cn.js";

    export type ListItem = ListItemData;

    interface Props {
        items: ListItemData[];
        /** `aria-label` on the list region. */
        "aria-label"?: string;
        /** @deprecated Use `aria-label`. Removed in the next major. */
        ariaLabel?: string;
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
        class?: string;
        /** @deprecated use `class`. */
        className?: string;
        onclick?: (item: ListItem, event: MouseEvent) => void;
    }

    let {
        items,
        ariaLabel: ariaLabelGiven,
        "aria-label": ariaLabelAttr,
        selectedId = "",
        showArrow = true,
        leadingShape,
        pressedIds,
        descriptionLive,
        class: classAttr = "",
        className: legacyClass = "",
        onclick,
        ...restProps
    }: Props = $props();

    // `aria-label` is the name going forward; `ariaLabel` is the older prop the code below reads.
    // An empty name is no name: it falls through to the next, and last to the default.
    const ariaLabel = $derived(ariaLabelAttr || ariaLabelGiven || "List items");

    /** `class` is the public prop; `className` is a deprecated alias.
     * Both are merged here so existing call sites keep working. */
    const className = $derived(cn(`${classAttr} ${legacyClass}`));

    const listClasses = $derived(
        // The same radius as its rows. Not `overflow-hidden`: the rows fill
        // the list edge to edge, so clipping here cut a row's focus ring off
        // on every side but the gap to the next row. `list-dividers` draws the
        // hairline in the gap between rows (app.css).
        cn(`list-dividers space-y-1 rounded-[var(--zabi-list-row-radius,var(--radius-container))] ${className}`),
    );
</script>

<ul class={listClasses} role="list" aria-label={ariaLabel} {...restProps}>
    {#each items as item (item.id)}
        <li>
            <ListItemRow
                {item}
                selected={item.id === selectedId}
                {showArrow}
                {leadingShape}
                pressed={pressedIds ? pressedIds.includes(item.id) : undefined}
                {descriptionLive}
                {onclick}
            />
        </li>
    {/each}
</ul>
