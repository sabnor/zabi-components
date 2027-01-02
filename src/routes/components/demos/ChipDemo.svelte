<script lang="ts">
    import Chip from "../../../components/atoms/Chip.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let filter = $state("open");
    /** The chips are real links; this page has nothing to filter. */
    function choose(event: MouseEvent, value: string) {
        // A press with a modifier opens a new tab, as on any link.
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        filter = value;
    }

    let openNow = $state(true);
    let loadingOpen = $state(true);
    let nearMe = $state(false);
    let late = $state(false);
</script>

<div class="flex w-full flex-wrap gap-2">
    {#if exampleIndex === 0}
        <Chip href="?filter=open" selected={filter === "open"} onclick={(event: MouseEvent) => choose(event, "open")}>Open</Chip>
        <Chip href="?filter=all" selected={filter === "all"} onclick={(event: MouseEvent) => choose(event, "all")}>All</Chip>
    {:else if exampleIndex === 1}
        <Chip bind:selected={openNow}>Open now</Chip>
    {:else if exampleIndex === 2}
        <Chip bind:selected={loadingOpen} progress={0.4}>Open now</Chip>
        <Chip bind:selected={nearMe} progress>Near me</Chip>
    {:else}
        <Chip wrapLabel bind:selected={late}>Open late on public holidays and the day before</Chip>
    {/if}
</div>
