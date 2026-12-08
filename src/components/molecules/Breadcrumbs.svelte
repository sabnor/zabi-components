<script lang="ts">
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import ChevronRight from "@lucide/svelte/icons/chevron-right";
    import { tick, untrack, type Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import { cn } from "../util/cn.js";
    import {
        BREADCRUMBS_STRINGS,
        breadcrumbEntries,
        type BreadcrumbItem,
        type BreadcrumbsStrings,
    } from "../util/breadcrumbs.js";

    /** Other attributes (`data-*`, `id`, `aria-labelledby`, ...) land on the `<nav>`. */
    type Props = Omit<HTMLAttributes<HTMLElement>, "class"> & {
        /** Extra classes for the `<nav>`. */
        class?: string;
        /**
         * The trail, from the top level to the current page, which is the last one. Nothing is rendered for an
         * empty list. A level with an `href` is a plain link (so SvelteKit's own link handling applies, and Cmd-click
         * works); one without is text. The last level is the current page: it has `aria-current="page"` and is not a
         * link, whatever its `href`, unless `linkCurrent` is set.
         */
        items: BreadcrumbItem[];
        /**
         * The most levels drawn at once, from 3. A longer trail shows the first level, a button, and the last
         * `maxItems - 2` levels; the button names how many are hidden, and shows them all when pressed (focus then
         * goes to the first of them). The button always stands for at least two levels: a trail that is only one
         * level over the limit is shown whole. Left out, or 0: never collapsed. Once opened it stays open while levels
         * are only added at the end; any other change of the trail collapses it again.
         *
         * The trail wraps onto more lines on a narrow screen, so there is nothing to scroll sideways.
         */
        maxItems?: number;
        /** Make the last level a link too (when it has an `href`), still marked `aria-current="page"`. */
        linkCurrent?: boolean;
        /**
         * The inside of a level, in place of its label: called with the level and where it is. It is drawn inside
         * the link (or the text, for a level without an `href`), so the level keeps its link, its focus ring and its
         * touch target.
         */
        item?: Snippet<[BreadcrumbItem, { index: number; current: boolean }]>;
        /** Accessible name of the navigation landmark. Default: the `label` string, "Breadcrumb". */
        label?: string;
        /** Overrides for the built-in strings. */
        strings?: Partial<BreadcrumbsStrings>;
    };

    let {
        class: className = "",
        items,
        maxItems,
        linkCurrent = false,
        item: itemSnippet,
        label,
        strings,
        ...restProps
    }: Props = $props();

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("breadcrumbs");
    const text = $derived(mergeStrings(BREADCRUMBS_STRINGS, provided(), strings));

    /** The levels that are objects, each with a text label (a missing one is empty); anything else is skipped. */
    const list = $derived(
        (Array.isArray(items) ? items : [])
            .filter((entry): entry is BreadcrumbItem => !!entry && typeof entry === "object")
            // The rest of the item is kept: the `item` snippet gets what the app put on it.
            .map((entry) => ({ ...entry, label: entry.label == null ? "" : String(entry.label) })),
    );

    /**
     * What each level is, for knowing whether it is the trail that was opened. The button's press is kept as
     * these keys, not as a flag: another trail (the person went somewhere else) is collapsed again without an
     * effect to reset it, and so is the first one when it comes back. Levels only appended at the end are the
     * same trail, grown (a drill-down), and stay open.
     */
    const keys = $derived(list.map((entry) => `${entry.label}\u0000${entry.href ?? ""}`));
    let opened = $state<string[] | null>(null);
    const sameTrail = (was: string[] | null, now: string[]) =>
        !!was && now.length >= was.length && was.every((key, index) => now[index] === key);
    const expanded = $derived(sameTrail(opened, keys));
    $effect.pre(() => {
        const now = keys;
        untrack(() => {
            if (opened && !sameTrail(opened, now)) opened = null;
        });
    });
    const entries = $derived(breadcrumbEntries(list.length, maxItems, expanded));

    /** The `<ol>`. Not state: only read when the button is pressed. */
    // svelte-ignore non_reactive_update
    let listElement: HTMLOListElement | undefined;

    /**
     * Shows every level, and puts focus on the first of the ones that were hidden: the button is gone, and focus
     * left on it would fall to the page. A level without a link is given a tab stop of -1 to take it.
     */
    async function showAll(from: number) {
        opened = keys;
        await tick();
        const target = listElement?.querySelector<HTMLElement>(`[data-breadcrumb-index="${from}"]`);
        if (!target) return;
        if (!target.matches("a[href]")) target.setAttribute("tabindex", "-1");
        target.focus();
    }

    /**
     * The link and the text share the box: at least 24px high (44px on a touch screen) with room either side, so
     * the target is big enough with the gap between levels; on a coarse pointer a link is also 44px wide however
     * short its label (the text stays centred; a fine pointer sees no change). Long text wraps (it is never cut, so it can be read at
     * any zoom, by keyboard and by touch); the box may then be taller.
     */
    const BOX = "inline-flex min-h-6 min-w-0 items-center rounded-control px-1 text-sm pointer-coarse:min-h-11";
    const LINK =
        "focus-ring justify-center text-description underline-offset-4 pointer-coarse:min-w-11 transition-colors underline hover:text-link active:text-link";
    const CURRENT = "font-medium text-headline";
</script>

{#if list.length > 0}
    <nav
        class={cn("breadcrumbs min-w-0", className)}
        data-breadcrumbs
        aria-label={restProps["aria-labelledby"] ? undefined : (label ?? text.label)}
        {...restProps}
    >
        <!-- `role`, because a list without bullets loses its role in Safari. The trail wraps instead of
        overflowing, and a level that is longer than the line wraps within it. -->
        <ol bind:this={listElement} class="m-0 flex min-w-0 list-none flex-wrap items-center gap-x-0 gap-y-0 p-0" role="list">
            {#each entries as entry (entry.type === "item" ? `item-${entry.index}` : "more")}
                {#if entry.type === "item"}
                    {@const level = list[entry.index]}
                    {@const current = entry.index === list.length - 1}
                    <li class="flex min-w-0 items-center" data-breadcrumb>
                        {#if level.href && (!current || linkCurrent)}
                            <a
                                href={level.href}
                                class={cn(BOX, LINK, current && CURRENT)}
                                aria-current={current ? "page" : undefined}
                                data-breadcrumb-index={entry.index}
                            >
                                {#if itemSnippet}
                                    {@render itemSnippet(level, { index: entry.index, current })}
                                {:else}
                                    <span class="min-w-0 wrap-break-word">{level.label}</span>
                                {/if}
                            </a>
                        {:else}
                            <span
                                class={cn(BOX, "focus-ring text-description", current && CURRENT)}
                                aria-current={current ? "page" : undefined}
                                data-breadcrumb-index={entry.index}
                            >
                                {#if itemSnippet}
                                    {@render itemSnippet(level, { index: entry.index, current })}
                                {:else}
                                    <span class="min-w-0 wrap-break-word">{level.label}</span>
                                {/if}
                            </span>
                        {/if}
                        {#if !current}
                            <!-- Decoration: not read, mirrored in a right-to-left page. -->
                            <ChevronRight
                                class="ms-0.5 size-4 shrink-0 text-description rtl:rotate-180"
                                aria-hidden="true"
                                data-breadcrumb-separator
                            />
                        {/if}
                    </li>
                {:else}
                    <li class="flex min-w-0 items-center" data-breadcrumb-more-item>
                        <button
                            type="button"
                            class={cn(
                                BOX,
                                "focus-ring min-w-6 justify-center text-description hover:bg-surface-hover hover:text-link active:bg-surface-active pointer-coarse:min-w-11 forced-colors:border forced-colors:border-[color:ButtonBorder]",
                            )}
                            aria-label={text.showAll(entry.hidden)}
                            data-breadcrumbs-more
                            onclick={() => showAll(entry.from)}
                        >
                            <span aria-hidden="true">&hellip;</span>
                        </button>
                        <ChevronRight
                            class="ms-0.5 size-4 shrink-0 text-description rtl:rotate-180"
                            aria-hidden="true"
                            data-breadcrumb-separator
                        />
                    </li>
                {/if}
            {/each}
        </ol>
    </nav>
{/if}
