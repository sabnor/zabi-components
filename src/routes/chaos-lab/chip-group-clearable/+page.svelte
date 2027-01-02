<script lang="ts">
    import { Chip, ChipGroup } from "../../../components/index.js";

    /** One choice that can be cleared, for playwright/chip-group-clearable.spec.ts: also before the page has hydrated. */
    let distance = $state<string | undefined>("5");
    let calls = $state<string[]>([]);
    let area = $state<string | undefined>();
</script>

<svelte:head>
    <title>ChipGroup clearable lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 p-4">
    <h1 class="text-lg font-semibold text-headline">ChipGroup clearable lab</h1>
    <form data-testid="form">
        <ChipGroup
            label="Distance"
            showLabel
            type="radio"
            clearable
            name="distance"
            bind:value={distance}
            onchange={(value) => (calls = [...calls, String(value)])}
        >
            <Chip value="1">1 km</Chip>
            <Chip value="5">5 km</Chip>
            <Chip value="10">10 km</Chip>
        </ChipGroup>
    </form>
    <p class="text-body">
        <span data-testid="value">{distance ?? "none"}</span>
        <span data-testid="calls">{calls.join(" ")}</span>
    </p>
    <ChipGroup label="Area" layout="row" type="radio" clearable name="area" bind:value={area} style="max-width: 20rem">
        {#each Array.from({ length: 12 }, (_, index) => `Area ${index + 1}`) as name (name)}<Chip value={name}>{name}</Chip>{/each}
    </ChipGroup>
    <button type="button" onclick={() => (area = "Area 12")}>Set Area 12</button>
</main>
