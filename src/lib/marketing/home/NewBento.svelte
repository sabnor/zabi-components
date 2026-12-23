<script lang="ts">
    import ArrowRight from "@lucide/svelte/icons/arrow-right";
    import NumberField from "../../../components/atoms/NumberField.svelte";
    import Breadcrumbs from "../../../components/molecules/Breadcrumbs.svelte";
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";
    import Pagination from "../../../components/molecules/Pagination.svelte";
    import type { CatalogEntry } from "../content";

    interface Props {
        /** The components added in this release line, in the order the site lists them. */
        components: CatalogEntry[];
    }

    let { components }: Props = $props();

    /*
     * The new components, working. Four of them are small enough to try in a
     * tile; the rest are links to their pages. A name that is not in the
     * catalog yet has no entry in `components`, and its tile is left out.
     */
    const LIVE = ["Pagination", "NumberField", "MultiSelect", "Breadcrumbs"] as const;
    type LiveName = (typeof LIVE)[number];

    const live = $derived(
        LIVE.flatMap((name) => components.find((entry) => entry.name === name) ?? []),
    );
    const linked = $derived(
        components.filter((entry) => !(LIVE as readonly string[]).includes(entry.name)),
    );

    /** One line under each live tile's name; the catalog text is a paragraph. */
    const pitch: Record<LiveName, string> = {
        Pagination: "Numbered pages with Previous and Next, as buttons or as real links.",
        NumberField: "Amounts typed the way the locale writes them, held as a number.",
        MultiSelect: "Several choices from a searchable list, shown as removable chips.",
        Breadcrumbs: "Where a page sits. A long trail folds its middle behind a button.",
    };

    /** How wide each live tile is on the 12-column grid from `lg` up. */
    const span: Record<LiveName, string> = {
        Pagination: "lg:col-span-7",
        NumberField: "lg:col-span-5",
        MultiSelect: "lg:col-span-5",
        Breadcrumbs: "lg:col-span-7",
    };

    let page = $state(3);
    let amount = $state<number | null>(1234.5);
    let stack = $state<string[]>(["svelte", "tailwind"]);

    const stackOptions = [
        { value: "svelte", label: "Svelte" },
        { value: "sveltekit", label: "SvelteKit" },
        { value: "tailwind", label: "Tailwind CSS" },
        { value: "typescript", label: "TypeScript" },
        { value: "vite", label: "Vite" },
        { value: "vitest", label: "Vitest" },
        { value: "playwright", label: "Playwright" },
    ];

    const trail = [
        { label: "Home", href: "/" },
        { label: "Components", href: "/components" },
        { label: "Molecules", href: "/components" },
        { label: "Navigation", href: "/components" },
        { label: "Breadcrumbs", href: "/components/Breadcrumbs" },
    ];
</script>

<ul class="grid gap-4 lg:grid-cols-12">
    {#each live as entry, index (entry.name)}
        {@const name = entry.name as LiveName}
        <!-- Opacity only: a transform here would become the containing block
        of anything a component inside opens. -->
        <li
            class="tile flex min-w-0 flex-col rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 {span[name]}"
            data-zabi-reveal="fade"
            style="--zabi-reveal-index: {index % 2}"
        >
            <h3 class="display text-2xl font-bold text-headline">
                <!-- 44px tall: the one link of the tile, pressed with a thumb. -->
                <a href={`/components/${entry.name}`} class="tile-link focus-ring inline-flex min-h-11 items-center rounded-sm">
                    {entry.name}<ArrowRight size={18} class="arrow ml-2 inline-block shrink-0 align-[-0.1em]" aria-hidden="true" />
                </a>
            </h3>
            <p class="mt-2 max-w-lg text-base leading-7 text-description">{pitch[name]}</p>

            <div class="mt-6 flex min-w-0 flex-1 flex-col justify-end">
                {#if name === "Pagination"}
                    <Pagination bind:page pageCount={12} label="Sample pages" />
                    <!-- Not a live region: Pagination announces the page itself. -->
                    <p class="mt-3 text-sm text-description">
                        Showing page {page} of 12
                    </p>
                {:else if name === "NumberField"}
                    <NumberField
                        label="Amount"
                        locale="en"
                        currency="EUR"
                        bind:value={amount}
                        hint="Type 1,234.50 or paste €1,234.50"
                    />
                    <p class="mt-3 text-sm text-description">
                        Held as <code class="rounded bg-background px-2 py-0.5 text-headline">{amount === null ? "null" : amount}</code>
                    </p>
                {:else if name === "MultiSelect"}
                    <MultiSelect
                        label="Your stack"
                        placeholder="Search tools"
                        options={stackOptions}
                        bind:value={stack}
                    />
                {:else}
                    <Breadcrumbs items={trail} maxItems={3} label="Sample breadcrumb" />
                {/if}
            </div>
        </li>
    {/each}
</ul>

{#if linked.length > 0}
    <ul class="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {#each linked as entry, index (entry.name)}
            <li class="flex" data-zabi-reveal="rise" style="--zabi-reveal-index: {index % 3}">
                <a
                    href={`/components/${entry.name}`}
                    class="link-tile m-lift focus-ring flex w-full items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 hover:border-border-strong"
                >
                    <span class="display text-lg font-bold text-headline">{entry.name}</span>
                    <ArrowRight size={18} class="arrow shrink-0 text-description" aria-hidden="true" />
                </a>
            </li>
        {/each}
    </ul>
{/if}

<style>
    /* While it fades in, each tile is a stacking context of its own, so a
       list that MultiSelect opens would be painted under the tiles after it.
       The tile in use is lifted above them. */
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
</style>
