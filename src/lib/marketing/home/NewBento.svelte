<script lang="ts">
    import ArrowRight from "@lucide/svelte/icons/arrow-right";
    import type { Component } from "svelte";
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import MonthField from "../../../components/atoms/MonthField.svelte";
    import CheckboxGroup from "../../../components/molecules/CheckboxGroup.svelte";
    import Stepper from "../../../components/molecules/Stepper.svelte";
    import type { CommandPaletteItem } from "../../../components/util/command-palette";
    import type { Addition } from "../content";

    interface Props {
        /** What this release line added, in the order the site lists it. */
        additions: Addition[];
    }

    let { additions }: Props = $props();

    /*
     * What the release added, working. These additions are small enough to
     * try in a tile; the rest are links to their pages. A name that is not
     * in the catalog has no entry in `additions`, and its tile is left out.
     */
    const LIVE = ["CheckboxGroup", "Stepper", "MonthField", "CommandPalette", "Modal"] as const;
    type LiveName = (typeof LIVE)[number];

    const live = $derived(
        LIVE.flatMap((name) => additions.find((addition) => addition.entry.name === name) ?? []),
    );
    const linked = $derived(
        additions.filter((addition) => !(LIVE as readonly string[]).includes(addition.entry.name)),
    );

    /** One line under each live tile's name. */
    const pitch: Record<LiveName, string> = {
        CheckboxGroup: "Checkboxes under one legend. The value is an array, and max sets how many can be ticked.",
        Stepper: 'orientation="vertical" puts the steps under each other. A step with an href is a link once it is reached.',
        Modal: 'presentation="auto" shows the modal as a sheet on a touch screen narrower than 640px, and as a dialog elsewhere.',
        MonthField: "A month and a year, without a day. The value is YYYY-MM.",
        CommandPalette: "A search field over a list of commands, in a dialog. Type to narrow the list, Enter runs a command.",
    };

    /** How wide each live tile is on the 12-column grid from `lg` up. */
    const span: Record<LiveName, string> = {
        CheckboxGroup: "lg:col-span-7",
        Stepper: "lg:col-span-5",
        MonthField: "lg:col-span-4",
        CommandPalette: "lg:col-span-4",
        Modal: "lg:col-span-4",
    };

    const toppings = [
        { value: "cheese", label: "Cheese" },
        { value: "ham", label: "Ham" },
        { value: "olives", label: "Olives" },
        { value: "rocket", label: "Rocket" },
    ];
    let chosenToppings = $state<string[]>(["cheese"]);

    /** Each step links to this tile: the page stays where it is. */
    const STEPPER_TILE = "added-stepper";
    const checkout = [
        { label: "Cart", description: "Three items", href: `#${STEPPER_TILE}` },
        { label: "Delivery", description: "Address and time", href: `#${STEPPER_TILE}` },
        { label: "Payment", description: "Card or invoice", href: `#${STEPPER_TILE}` },
    ];

    let expires = $state("2026-10");

    /*
     * Modal is fetched when its button is first pointed at, focused or
     * pressed: a reader who never opens it does not download it.
     *
     * A fetch that fails is not kept: the promise is dropped, so the next
     * use of the button asks again. Kept, one dropped connection would
     * leave the button doing nothing until the page was reloaded.
     */
    let Modal = $state<Component<Record<string, unknown>> | null>(null);
    let modalOpen = $state(false);
    let tripName = $state("Lisboa");
    let loading: Promise<void> | undefined;
    function loadModal(): Promise<boolean> {
        loading ??= import("../../../components/molecules/Modal.svelte").then((module) => {
            Modal = module.default as unknown as Component<Record<string, unknown>>;
        });
        return loading.then(
            () => true,
            () => {
                loading = undefined;
                return false;
            },
        );
    }
    async function openModal() {
        if (await loadModal()) modalOpen = true;
    }

    /* CommandPalette is fetched the same way. It has no shortcut here: the page keeps every key. */
    let Palette = $state<Component<Record<string, unknown>> | null>(null);
    let paletteOpen = $state(false);
    let lastCommand = $state("none yet");
    let loadingPalette: Promise<void> | undefined;
    const commands: CommandPaletteItem[] = [
        { id: "new-trip", label: "New trip", group: "Trips", keywords: ["create", "add"] },
        { id: "invite", label: "Invite a traveller", group: "Trips", keywords: ["share"] },
        { id: "rename", label: "Rename trip", group: "Trips" },
        { id: "theme", label: "Change theme", group: "Settings", keywords: ["dark", "light"] },
        { id: "sign-out", label: "Sign out" },
    ];
    function loadPalette(): Promise<boolean> {
        loadingPalette ??= import("../../../components/molecules/CommandPalette.svelte").then((module) => {
            Palette = module.default as unknown as Component<Record<string, unknown>>;
        });
        return loadingPalette.then(
            () => true,
            () => {
                loadingPalette = undefined;
                return false;
            },
        );
    }
    async function openPalette() {
        if (await loadPalette()) paletteOpen = true;
    }
</script>

<ul class="grid gap-4 lg:grid-cols-12">
    {#each live as addition, index (addition.entry.name)}
        {@const entry = addition.entry}
        {@const name = entry.name as LiveName}
        <!-- Opacity only: a transform here would become the containing block
        of anything a component inside opens. -->
        <li
            id={name === "Stepper" ? STEPPER_TILE : undefined}
            class="tile flex min-w-0 scroll-mt-24 flex-col rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 {span[name]}"
            data-zabi-reveal="fade"
            style="--zabi-reveal-index: {index % 2}"
        >
            <h3 class="display text-2xl font-bold text-headline">
                <!-- 44px tall: the one link of the tile, pressed with a thumb. -->
                <a href={`/components/${entry.name}`} class="tile-link focus-ring inline-flex max-w-full wrap-anywhere min-h-11 items-center rounded-sm">
                    {entry.name}<ArrowRight size={18} class="arrow ms-2 inline-block shrink-0 align-[-0.1em]" aria-hidden="true" />
                </a>
            </h3>
            <p class="mt-2 max-w-lg text-base leading-7 text-description">{pitch[name]}</p>

            <div class="mt-6 flex min-w-0 flex-1 flex-col justify-end">
                {#if name === "CheckboxGroup"}
                    <CheckboxGroup
                        legend="Toppings"
                        options={toppings}
                        bind:value={chosenToppings}
                        max={2}
                        hint="Included in the price."
                    />
                    <p class="mt-3 text-sm text-description">
                        Held as <code class="rounded bg-background px-2 py-0.5 text-headline">[{chosenToppings.join(", ")}]</code>
                    </p>
                {:else if name === "Stepper"}
                    <div class="w-full max-w-xs">
                        <Stepper steps={checkout} current={1} orientation="vertical" label="Sample checkout" />
                    </div>
                {:else if name === "Modal"}
                    <div>
                        <Button
                            variant="secondary"
                            onclick={openModal}
                            onpointerenter={loadModal}
                            onfocus={loadModal}
                        >Rename trip</Button>
                    </div>
                    <p class="mt-3 text-sm text-description">
                        Trip name: {tripName}
                    </p>
                    {#if Modal}
                        <Modal bind:open={modalOpen} title="Rename trip" presentation="auto">
                            <Input label="Name" bind:value={tripName} />
                            {#snippet footer()}
                                <Button onclick={() => (modalOpen = false)}>Done</Button>
                            {/snippet}
                        </Modal>
                    {/if}
                {:else if name === "CommandPalette"}
                    <div>
                        <Button
                            variant="secondary"
                            onclick={openPalette}
                            onpointerenter={loadPalette}
                            onfocus={loadPalette}
                        >Open commands</Button>
                    </div>
                    <p class="mt-3 text-sm text-description">
                        Last command: {lastCommand}
                    </p>
                    {#if Palette}
                        <Palette
                            bind:open={paletteOpen}
                            items={commands}
                            onselect={({ item }: { item: CommandPaletteItem }) => (lastCommand = item.label)}
                        />
                    {/if}
                {:else}
                    <div class="w-full max-w-xs">
                        <MonthField label="Expires" locale="en-GB" bind:value={expires} />
                    </div>
                    <p class="mt-3 text-sm text-description">
                        Held as <code class="rounded bg-background px-2 py-0.5 text-headline">{expires === "" ? '""' : expires}</code>
                    </p>
                {/if}
            </div>
        </li>
    {/each}
</ul>

{#if linked.length > 0}
    <ul class="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {#each linked as addition, index (addition.entry.name)}
            <li class="flex" data-zabi-reveal="rise" style="--zabi-reveal-index: {index % 3}">
                <a
                    href={`/components/${addition.entry.name}`}
                    class="link-tile m-lift focus-ring flex w-full items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 hover:border-border-strong"
                >
                    <span class="min-w-0">
                        <span class="display block text-lg font-bold text-headline">{addition.entry.name}</span>
                        <span class="mt-1 block text-sm leading-6 text-description">{addition.added}</span>
                    </span>
                    <ArrowRight size={18} class="arrow shrink-0 text-description" aria-hidden="true" />
                </a>
            </li>
        {/each}
    </ul>
{/if}

<style>
    /* While it fades in, each tile is a stacking context of its own, so what
       a component draws outside its tile would be painted under the tiles
       after it. The tile in use is lifted above them. */
    .tile {
        position: relative;
    }

    .tile:focus-within {
        z-index: 1;
    }

    .tile-link :global(.arrow),
    .link-tile :global(.arrow) {
        opacity: 0.6;
    }

    @media (prefers-reduced-motion: no-preference) {
        .tile-link :global(.arrow),
        .link-tile :global(.arrow) {
            transition:
                translate 180ms ease-out,
                opacity 180ms ease-out;
        }

        .tile-link:hover :global(.arrow),
        .link-tile:hover :global(.arrow) {
            translate: 3px 0;
        }
    }

    .tile-link:hover :global(.arrow),
    .link-tile:hover :global(.arrow) {
        opacity: 1;
    }

    /* An arrow to the right points on in a text that reads to the right. In
       one that reads to the left it is mirrored, and moves on to the left. */
    .tile-link :global(.arrow:dir(rtl)),
    .link-tile :global(.arrow:dir(rtl)) {
        scale: -1 1;
    }

    @media (prefers-reduced-motion: no-preference) {
        .tile-link:hover :global(.arrow:dir(rtl)),
        .link-tile:hover :global(.arrow:dir(rtl)) {
            translate: -3px 0;
        }
    }
</style>
