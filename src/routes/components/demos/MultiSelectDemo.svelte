<script lang="ts">
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";
    import type { MultiSelectOption } from "../../../components/util/multi-select";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const cities: MultiSelectOption[] = [
        { value: "stockholm", label: "Stockholm" },
        { value: "goteborg", label: "Göteborg" },
        { value: "malmo", label: "Malmö" },
        { value: "uppsala", label: "Uppsala" },
        { value: "vasteras", label: "Västerås" },
        { value: "orebro", label: "Örebro" },
        { value: "linkoping", label: "Linköping" },
        { value: "umea", label: "Umeå" },
        { value: "are", label: "Åre", disabled: true },
    ];

    let chosen = $state<string[]>(["stockholm"]);
    let few = $state<string[]>([]);
    let valda = $state<string[]>(["goteborg", "malmo"]);
</script>

{#if exampleIndex === 0}
    <div class="w-full max-w-xs">
        <MultiSelect
            label="Cities"
            placeholder="Search cities"
            hint="Type to filter, Enter or Space to choose."
            options={cities}
            bind:value={chosen}
            data-testid="multi-select-demo"
        />
        <p class="mt-2 text-sm text-description">
            Chosen: <span data-testid="multi-select-demo-chosen">{chosen.join(", ") || "none"}</span>
        </p>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full max-w-xs">
        <MultiSelect label="Cities (at most 3)" options={cities} max={3} bind:value={few} data-testid="multi-select-demo-max" />
    </div>
{:else if exampleIndex === 2}
    <div class="w-full max-w-xs">
        <MultiSelect
            label="Orter"
            placeholder="Sök orter"
            options={cities}
            bind:value={valda}
            strings={{
                selected: (count) => (count === 0 ? "Inget valt" : count === 1 ? "1 vald" : `${count} valda`),
                chosen: (label, summary) => `${label} vald, ${summary}`,
                removed: (label, summary) => `${label} borttagen, ${summary}`,
                results: (count) => (count === 1 ? "1 träff" : `${count} träffar`),
                noResults: "Inga träffar",
                remove: (label) => `Ta bort ${label}`,
                chosenLabel: "Valda",
                required: "Välj minst ett alternativ.",
                maxReached: (max) => `Maximalt antal nått: du kan välja högst ${max}.`,
            }}
            data-testid="multi-select-demo-sv"
        />
    </div>
{/if}
