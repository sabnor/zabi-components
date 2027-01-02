<script lang="ts">
    import { Chip, ChipGroup } from "../../../components/index.js";

    /** Rows whose choice changes from outside, by a press and by a key, for playwright/chip-group.spec.ts. */
    const names = Array.from({ length: 24 }, (_, index) => `Area ${index + 1}`);

    let link = $state("Area 1");
    let radio = $state<string | undefined>("Area 1");
    let boxes = $state<string[] | undefined>(["Area 1"]);
    let day = $state<string | undefined>("Area 1");
    let still = $state("Area 1");
    let closed = $state<string | undefined>("Area 1");

    let round = $state(0);
    let last = $state(true);
    const shown = $derived(last ? names : names.slice(0, -1));

    function choose(name: string) {
        link = name;
        radio = name;
        boxes = name === "Area 1" ? [name] : ["Area 1", name];
        day = name;
        still = name;
        closed = name;
    }
</script>

<svelte:head>
    <title>ChipGroup lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet links(chosen: string)}
    {#each names as name (name)}
        <Chip
            href="#{name}"
            selected={chosen === name}
            onclick={(event) => {
                event.preventDefault();
                link = name;
            }}>{name}</Chip>
    {/each}
{/snippet}

<main class="space-y-4 p-4">
    <h1 class="text-lg font-semibold text-headline">ChipGroup lab</h1>
    <div class="flex gap-2">
        {#each ["Area 1", "Area 2", "Area 12", "Area 24"] as name (name)}
            <button type="button" onclick={() => choose(name)}>Set {name}</button>
        {/each}
    </div>
    <button type="button" onclick={() => (round += 1)}>Draw again</button>
    <button type="button" onclick={() => ((round += 1), (link = "Area 24"))}>Draw again with Area 24</button>
    <button type="button" onclick={() => (last = !last)}>Take out or put back Area 24</button>
    <ChipGroup label="Own margin" layout="row" class="mt-4">{@render links(still)}</ChipGroup>
    <ChipGroup label="No room" layout="row" class="m-0 p-0">{@render links(still)}</ChipGroup>
    <ChipGroup label="Shorter" layout="row">
        {#each shown as name (name)}<Chip selected={link === name}>{name}</Chip>{/each}
    </ChipGroup>
    <ChipGroup label="Drawn again" layout="row">{#key round}{@render links(link)}{/key}</ChipGroup>
    <ChipGroup label="Links" layout="row">{@render links(link)}</ChipGroup>
    <div dir="rtl"><ChipGroup label="Right to left" layout="row">{@render links(link)}</ChipGroup></div>
    <ChipGroup label="Radios" layout="row" type="radio" name="radio" bind:value={radio}>
        {#each names as name (name)}<Chip value={name}>{name}</Chip>{/each}
    </ChipGroup>
    <ChipGroup label="Boxes" layout="row" type="checkbox" name="boxes" bind:value={boxes}>
        {#each names as name (name)}<Chip value={name}>{name}</Chip>{/each}
    </ChipGroup>
    <ChipGroup label="Groups" layout="row">
        <ChipGroup label="Day" type="radio" name="day" bind:value={day}>
            {#each names as name (name)}<Chip value={name}>{name}</Chip>{/each}
        </ChipGroup>
    </ChipGroup>
    <ChipGroup label="Still" layout="row" scrollSelectedIntoView={false}>{@render links(still)}</ChipGroup>
    <button type="button">Before the closed one</button>
    <ChipGroup label="First is closed" layout="row" type="radio" name="closed" required bind:value={closed}>
        {#each names as name, index (name)}<Chip value={name} disabled={index === 0}>{name}</Chip>{/each}
    </ChipGroup>
    <!-- Room below, so the page itself can scroll. -->
    <div style="height: 150vh"></div>
    <ChipGroup label="Below" layout="row">{@render links(link)}</ChipGroup>
</main>
