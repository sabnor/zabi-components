<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Tabs from "../../../components/molecules/Tabs.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const tabs = [
        { id: "overview", label: "Overview" },
        { id: "details", label: "Details" },
        { id: "settings", label: "Settings" },
    ];
    let active = $state("details");
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <Tabs {tabs}>
            {#snippet children({ activeTab })}
                {#if activeTab === "overview"}
                    <p>The overview panel</p>
                {:else if activeTab === "details"}
                    <p>The details panel</p>
                {:else}
                    <p>The settings panel</p>
                {/if}
            {/snippet}
        </Tabs>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full space-y-4">
        <Tabs {tabs} bind:activeTab={active}>
            <p>Open tab: {active}</p>
        </Tabs>
        <Button variant="outline" size="sm" text="Go to Settings" onclick={() => (active = "settings")} />
    </div>
{/if}
