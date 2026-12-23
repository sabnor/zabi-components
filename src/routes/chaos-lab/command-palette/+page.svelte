<script lang="ts">
    import Plus from "@lucide/svelte/icons/plus";
    import CommandPalette from "../../../components/molecules/CommandPalette.svelte";
    import type { CommandPaletteItem } from "../../../components/util/command-palette.js";

    /**
     * A palette whose rows have more text than a phone is wide, for
     * playwright/command-palette.spec.ts: a 60-character label beside an
     * 80-character hint, a hint that is one unbroken word, and enough rows
     * that the list scrolls.
     */
    const LABEL = "Move every booking of this trip to another traveller account";
    const HINT = "Opens the list of travellers, then asks which bookings to move and where they go.";

    const items: CommandPaletteItem[] = [
        { id: "long", label: LABEL, hint: HINT, icon: Plus },
        { id: "word", label: "Copy the address", hint: "https://example.com/trips/2026/stockholm-to-kiruna-by-night-train/share" },
        { id: "short", label: "New trip", hint: "Trips" },
        { id: "off", label: "Export as PDF", hint: "No trips yet", disabled: true, icon: Plus },
        ...Array.from({ length: 12 }, (_, index) => ({ id: `row-${index}`, label: `Trip ${index + 1}` })),
    ];

    let open = $state(false);
    let last = $state("");
</script>

<svelte:head>
    <title>CommandPalette lab</title>
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-6">
    <h1 class="text-xl font-semibold text-headline">CommandPalette lab</h1>
    <button type="button" class="rounded-control border border-border px-4 py-2 text-body" onclick={() => (open = true)}>
        Open palette
    </button>
    <p>Last: <output data-testid="last">{last}</output></p>
    <CommandPalette bind:open {items} onselect={({ item }) => (last = item.id)} />
</main>
