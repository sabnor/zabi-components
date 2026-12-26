<script lang="ts">
    import { page } from "$app/state";
    import Button from "../../../components/atoms/Button.svelte";
    import Dropdown from "../../../components/molecules/Dropdown.svelte";
    import DropdownItem from "../../../components/molecules/DropdownItem.svelte";
    import SortableList from "../../../components/molecules/SortableList.svelte";
    import type { SizeVariant } from "../../../components/types/variants.js";

    /**
     * A SortableList whose moves wait for an answer, for
     * playwright/sortable-list-answer.spec.ts. The answer is given with the
     * buttons under the list, so a test decides when it comes. `?now` accepts
     * every move at once and `?wait=100` after 100ms, for
     * playwright/sortable-list-double-press.spec.ts. `?size=lg` sets the size
     * of the controls, and "Hold" holds the list from outside, for
     * playwright/sortable-list-hold.spec.ts.
     */
    let items = $state([
        { id: "alpha", title: "Alpha" },
        { id: "beta", title: "Beta" },
        { id: "gamma", title: "Gamma" },
        { id: "delta", title: "Delta" },
    ]);

    let answer = $state<((accepted: boolean) => void) | null>(null);
    let menuOpen = $state<Record<string, boolean>>({});
    let hydrated = $state(false);
    $effect(() => {
        hydrated = true;
    });

    let unavailable = $state(false);
    let disabled = $state(false);
    let locked = $state(false);
    const controlSize = $derived((page.url.searchParams.get("size") ?? undefined) as SizeVariant | undefined);
    let moves = $state(0);
    const waits = $derived(Number(page.url.searchParams.get("wait")));

    function reorder() {
        moves += 1;
        if (page.url.searchParams.has("now")) return true;
        if (waits) return new Promise<boolean>((resolve) => setTimeout(() => resolve(true), waits));
        return new Promise<boolean>((resolve) => {
            answer = (accepted) => {
                answer = null;
                resolve(accepted);
            };
        });
    }
</script>

<svelte:head>
    <title>Sortable list lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 p-4" data-hydrated={hydrated ? "" : undefined}>
    <h1 class="text-lg font-semibold text-headline">Sortable list lab</h1>

    <SortableList
        bind:items
        getKey={(entry) => entry.id}
        getLabel={(entry) => entry.title}
        onreorder={reorder}
        {unavailable}
        {disabled}
        isItemDisabled={(entry) => locked && entry.id === "alpha"}
        {controlSize}
        aria-label="Queue"
    >
        {#snippet item(entry, row)}
            <div
                class="flex flex-wrap items-center gap-2 rounded-control border border-border bg-surface-raised ps-3 text-sm text-body"
            >
                <span class="min-w-0 flex-1">{entry.title}</span>
                {#if row.busy}<span class="text-description">Saving</span>{/if}
                <Button
                    size="sm"
                    variant="ghost"
                    disabled={row.index === 0}
                    aria-label="Move {entry.title} to first"
                    onclick={() => row.moveTo(0)}
                >
                    To first
                </Button>
                <Dropdown bind:open={menuOpen[entry.id]} aria-label="More for {entry.title}">
                    {#snippet trigger(aria)}
                        <Button
                            size="sm"
                            variant="outline"
                            onclick={() => (menuOpen[entry.id] = !menuOpen[entry.id])}
                            {...aria}
                        >
                            More for {entry.title}
                        </Button>
                    {/snippet}
                    <DropdownItem
                        onclick={() => {
                            menuOpen[entry.id] = false;
                            row.moveTo(items.length - 1);
                        }}
                    >
                        Move to last
                    </DropdownItem>
                </Dropdown>
            </div>
        {/snippet}
    </SortableList>

    <div class="flex gap-2">
        <button type="button" data-testid="accept" onclick={() => answer?.(true)}>Accept</button>
        <button type="button" data-testid="refuse" onclick={() => answer?.(false)}>Refuse</button>
        <button type="button" data-testid="hold" onclick={() => (unavailable = !unavailable)}>Hold</button>
        <button type="button" data-testid="disable" onclick={() => (disabled = !disabled)}>Disable</button>
        <button type="button" data-testid="lock" onclick={() => (locked = !locked)}>Lock Alpha</button>
    </div>
    <p data-testid="order">{items.map((entry) => entry.id).join(",")}</p>
    <p data-testid="moves">{moves}</p>
</main>
