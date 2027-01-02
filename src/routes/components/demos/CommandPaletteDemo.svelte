<script lang="ts">
    import FileDown from "@lucide/svelte/icons/file-down";
    import Plus from "@lucide/svelte/icons/plus";
    import UserPlus from "@lucide/svelte/icons/user-plus";
    import Button from "../../../components/atoms/Button.svelte";
    import ZabiStringsProvider from "../../../components/atoms/ZabiStringsProvider.svelte";
    import CommandPalette from "../../../components/molecules/CommandPalette.svelte";
    import type { CommandPaletteItem } from "../../../components/util/command-palette";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let open = $state(false);
    let last = $state("Nothing yet.");

    const items: CommandPaletteItem[] = [
        { id: "new-trip", label: "New trip", group: "Trips", icon: Plus, keywords: ["create", "add"], hint: "Starts empty" },
        { id: "invite", label: "Invite a traveller", group: "Trips", icon: UserPlus, keywords: ["share"] },
        { id: "export", label: "Export as PDF", group: "Trips", icon: FileDown, disabled: true, hint: "No trips yet" },
        { id: "theming", label: "Theming", group: "Go to", href: "/theming" },
        { id: "accessibility", label: "Accessibility", group: "Go to", href: "/accessibility" },
        { id: "sign-out", label: "Sign out" },
    ];

    const places: CommandPaletteItem[] = [
        "Stockholm",
        "Göteborg",
        "Malmö",
        "Uppsala",
        "Västerås",
        "Örebro",
        "Linköping",
        "Helsingborg",
        "Jönköping",
        "Norrköping",
        "Lund",
        "Umeå",
    ].map((label) => ({ id: label, label }));

    const fold = (text: string) =>
        text
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

    let query = $state("");
    let found = $state<CommandPaletteItem[]>([]);
    let loading = $state(false);

    // Stands in for a request: the answer comes a moment after the text.
    $effect(() => {
        if (exampleIndex !== 1 || !open) return;
        const text = fold(query.trim());
        loading = true;
        const timer = setTimeout(() => {
            found = places.filter((place) => fold(place.label).includes(text));
            loading = false;
        }, 400);
        return () => clearTimeout(timer);
    });

    const kommandon: CommandPaletteItem[] = [
        { id: "ny", label: "Ny resa", group: "Resor", icon: Plus },
        { id: "bjud", label: "Bjud in resenär", group: "Resor", icon: UserPlus },
        { id: "ut", label: "Logga ut" },
    ];
</script>

{#if exampleIndex === 0}
    <div class="w-full space-y-3">
        <Button onclick={() => (open = true)}>Open command palette</Button>
        <p class="text-sm text-description">
            Last command: <span data-testid="command-palette-demo-last">{last}</span>
        </p>
        <CommandPalette
            bind:open
            {items}
            shortcut="mod+k"
            onselect={({ item }) => (last = item.label)}
            data-testid="command-palette-demo"
        />
    </div>
{:else if exampleIndex === 1}
    <div class="w-full space-y-3">
        <Button variant="secondary" onclick={() => (open = true)}>Find a place</Button>
        <p class="text-sm text-description">
            Place: <span data-testid="command-palette-demo-place">{last}</span>
        </p>
        <CommandPalette
            bind:open
            bind:query
            items={found}
            {loading}
            filter={() => true}
            strings={{
                label: "Find a place",
                searchLabel: "Search places",
                placeholder: "Search places…",
                listLabel: "Places",
                empty: "No places found",
                loading: "Loading places…",
                results: (count) => (count === 1 ? "1 place" : `${count} places`),
            }}
            onselect={({ item }) => (last = item.label)}
            data-testid="command-palette-demo-places"
        />
    </div>
{:else if exampleIndex === 2}
    <div class="w-full space-y-3" lang="sv">
        <Button variant="secondary" onclick={() => (open = true)}>Öppna kommandon</Button>
        <!-- The palette is drawn in document.body, outside this element: it says its language itself. -->
        <ZabiStringsProvider
            strings={{
                common: { close: "Stäng" },
                commandPalette: {
                    label: "Kommandon",
                    searchLabel: "Sök kommando",
                    placeholder: "Sök kommando…",
                    listLabel: "Kommandon",
                    empty: "Inga kommandon hittades",
                    loading: "Hämtar kommandon…",
                    results: (count) => (count === 1 ? "1 kommando" : `${count} kommandon`),
                },
            }}
        >
            <CommandPalette bind:open items={kommandon} lang="sv" data-testid="command-palette-demo-sv" />
        </ZabiStringsProvider>
    </div>
{/if}
