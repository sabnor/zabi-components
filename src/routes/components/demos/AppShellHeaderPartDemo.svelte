<script lang="ts">
    import Chip from "../../../components/atoms/Chip.svelte";
    import AppBar from "../../../components/molecules/AppBar.svelte";
    import Tabs from "../../../components/molecules/Tabs.svelte";
    import AppShell from "../../../components/organisms/AppShell.svelte";
    import AppShellHeaderPart from "../../../components/organisms/AppShellHeaderPart.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    /** Long enough to scroll in the frame. */
    const rounds = Array.from({ length: 12 }, (_, index) => `Round ${index + 1}`);
    const tabs = [
        { id: "open", label: "Open" },
        { id: "done", label: "Done" },
    ];
    let activeTab = $state("open");
</script>

{#snippet rows()}
    <ul class="m-0 list-none space-y-3 p-4">
        {#each rounds as round (round)}
            <li class="rounded-container border border-border bg-card p-4 text-body">{round}</li>
        {/each}
    </ul>
{/snippet}

<!-- A phone-sized frame: scroll in it. `div`, because this page has its own `<main>`. -->
<div class="mx-auto h-96 w-full overflow-hidden rounded-container border border-border sm:w-96">
    {#if exampleIndex === 0}
        <AppShell class="h-full" contentElement="div">
            {#snippet header()}
                <AppShellHeaderPart sticky={false}>
                    <AppBar title="Quizzes" headingLevel={3} />
                </AppShellHeaderPart>
                <AppShellHeaderPart class="px-4 py-2">
                    <div class="flex gap-2" role="group" aria-label="Filter">
                        <Chip selected>All</Chip>
                        <Chip>Open</Chip>
                        <Chip>Mine</Chip>
                    </div>
                </AppShellHeaderPart>
            {/snippet}
            {@render rows()}
        </AppShell>
    {:else}
        <AppShell class="h-full" contentElement="div">
            {#snippet header()}
                <AppShellHeaderPart><AppBar title="Quizzes" largeTitle headingLevel={3} /></AppShellHeaderPart>
                <AppShellHeaderPart><Tabs {tabs} bind:activeTab fullWidth /></AppShellHeaderPart>
            {/snippet}
            {@render rows()}
        </AppShell>
    {/if}
</div>
