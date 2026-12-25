<script lang="ts">
    import SortableList from "../../src/components/molecules/SortableList.svelte";
    import type { SortableListReorderDetail } from "../../src/components/util/sortable-list.js";

    type Song = { id: string; title: string };

    interface Props {
        onreorder?: (detail: SortableListReorderDetail<Song>) => unknown;
        disabled?: boolean;
        unavailable?: boolean;
        /** False takes the list out of the page; the order stays here. */
        shown?: boolean;
        /** What the buttons in a row pass to `moveTo`. */
        targets?: number[];
    }

    let { onreorder, disabled = false, unavailable = false, shown = true, targets = [0] }: Props = $props();

    let items = $state<Song[]>([
        { id: "a", title: "Alpha" },
        { id: "b", title: "Beta" },
        { id: "c", title: "Gamma" },
        { id: "d", title: "Delta" },
    ]);

    /** Plays the parent. */
    export function replace(next: Song[]) {
        items = next;
    }

    export function rename(id: string, title: string) {
        items = items.map((song) => (song.id === id ? { ...song, title } : song));
    }
</script>

{#if shown}
    <SortableList
        bind:items
        getKey={(song) => song.id}
        getLabel={(song) => song.title}
        aria-label="Queue"
        {onreorder}
        {disabled}
        {unavailable}
    >
        {#snippet item(song, row)}
            <span data-testid="row-{song.id}" data-busy={row.busy} data-held={row.held}>{song.title}</span>
            {#each targets as target, index (index)}
                <button
                    type="button"
                    disabled={target === 0 && row.index === 0}
                    onclick={() => row.moveTo(target)}
                >
                    {song.title} to {target}
                </button>
            {/each}
        {/snippet}
    </SortableList>
{/if}
<button type="button">Outside</button>
<p data-testid="order">{items.map((song) => song.id).join(",")}</p>
<p data-testid="titles">{items.map((song) => song.title).join(",")}</p>
