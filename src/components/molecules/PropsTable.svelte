<script lang="ts">
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import type { ComponentProp } from "../types/page.types";
    import Table from "../atoms/Table.svelte";
    import { cn } from "../util/cn.js";
    import {
        DEFAULT_PROPS_TABLE_STRINGS,
        type PropsTableStrings,
    } from "../util/ready-made-strings.js";

    interface Props {
        /** Extra classes for the host element. */
        class?: string;
        props: ComponentProp[];
        caption?: string;
        /** The column headings, Yes and No, and the line for an empty table. */
        strings?: Partial<PropsTableStrings>;
    }

    let { class: className = "", props, caption = "Props / API", strings }: Props = $props();

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("propsTable");
    const text = $derived(mergeStrings(DEFAULT_PROPS_TABLE_STRINGS, provided(), strings));

    /** Stacked: label and value side by side from the start. As columns: a ruled cell. */
    const CELL =
        "px-4 py-3 align-top max-lg:justify-start! max-lg:gap-3! max-lg:text-start! lg:border-b lg:border-border";
    /** The label a stacked cell draws, the same width on each line so the values start together. */
    const LABEL = "max-lg:before:me-0! max-lg:before:min-w-16 max-lg:before:text-xs/5";
</script>

{#if props.length === 0}
    <div class={cn("rounded-control border border-border bg-card px-4 py-4 text-sm text-description", className)}>
        {text.empty}
    </div>
{:else}
    <!-- Below `lg` a row is a block: the name, then the type and the default with
    their labels, then the description across the whole width. Table's stacked cells
    put the value at the far side, which suits a number and not a sentence, so the
    cells here take the start (`!`: Table's rules are the more specific). "Not
    required" and "no default" are the usual case and are left to the reader of the
    table's own structure, out of sight, so each cell stays under its heading. -->
    <Table {caption} stacked="lg" class={className}>
        <thead>
            <tr class="bg-surface-elevated">
                {#each [text.name, text.type, text.required, text.default, text.description] as heading}
                    <th class="border-b border-border px-4 py-3 text-start font-semibold text-headline">
                        {heading}
                    </th>
                {/each}
            </tr>
        </thead>
        <tbody>
            {#each props as prop}
                <tr class="hover:bg-surface-hover max-lg:border-b max-lg:border-border max-lg:py-3! max-lg:last:border-b-0">
                    <td class="{CELL} font-mono font-medium text-headline lg:font-normal lg:text-body">
                        {prop.name}
                    </td>
                    <td data-label={text.type} class="{CELL} {LABEL} text-description">
                        <span class="min-w-0 font-mono text-xs/5 wrap-anywhere">{prop.type}</span>
                    </td>
                    <td
                        data-label={text.required}
                        class="{CELL} {LABEL} text-description {prop.required ? '' : 'max-lg:sr-only!'}"
                    >
                        {prop.required ? text.yes : text.no}
                    </td>
                    <td
                        data-label={text.default}
                        class="{CELL} {LABEL} text-description {prop.defaultValue ? '' : 'max-lg:sr-only!'}"
                    >
                        <span class="min-w-0 wrap-anywhere">{prop.defaultValue || "—"}</span>
                    </td>
                    <td data-prop-description class="{CELL} text-description">
                        <span class="min-w-0 wrap-break-word">{prop.description}</span>
                    </td>
                </tr>
            {/each}
        </tbody>
    </Table>
{/if}
