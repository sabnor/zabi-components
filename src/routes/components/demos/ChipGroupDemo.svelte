<script lang="ts">
    import Chip from "../../../components/atoms/Chip.svelte";
    import ChipGroup from "../../../components/molecules/ChipGroup.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let plan = $state<string | string[] | undefined>("basic");
    let distance = $state<string | string[] | undefined>("5");
    const filters = ["All", "Open", "Quiz tonight", "Outdoor seating", "Live music", "Serves food"];
</script>

<div class="w-full min-w-0">
    {#if exampleIndex === 0}
        <ChipGroup label="Plan" showLabel type="radio" name="chip-demo-plan" bind:value={plan}>
            <Chip value="basic">Basic</Chip>
            <Chip value="pro">Pro</Chip>
        </ChipGroup>
    {:else if exampleIndex === 1}
        <ChipGroup label="Distance" showLabel hint="Choose one at most" type="radio" clearable name="chip-demo-distance" bind:value={distance}>
            <Chip value="1">1 km</Chip>
            <Chip value="5">5 km</Chip>
        </ChipGroup>
    {:else}
        <ChipGroup label="Filter" layout="row">
            {#each filters as filter, index (filter)}
                <Chip href="?filter={index}" selected={index === 1}>{filter}</Chip>
            {/each}
        </ChipGroup>
    {/if}
</div>
