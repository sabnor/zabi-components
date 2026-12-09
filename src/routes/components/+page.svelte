<script lang="ts">
    import Badge from "../../components/atoms/Badge.svelte";
    import Button from "../../components/atoms/Button.svelte";
    import Card from "../../components/atoms/Card.svelte";
    import Heading from "../../components/atoms/Heading.svelte";
    import Input from "../../components/atoms/Input.svelte";
    import Page from "../../components/molecules/Page.svelte";
    import Seo from "$lib/marketing/Seo.svelte";
    import {
        NEW_RELEASE,
        catalogEntries,
        componentCount,
        layers,
        newComponents,
        type CatalogEntry,
    } from "$lib/marketing/content";

    interface Group {
        id: string;
        title: string;
        summary?: string;
        entries: CatalogEntry[];
        /** The heading of the "new" group already says so; its cards carry no badge. */
        badges: boolean;
    }

    const groups: Group[] = [
        ...(newComponents.length
            ? [
                  {
                      id: "new",
                      title: `New in ${NEW_RELEASE}`,
                      entries: newComponents,
                      badges: false,
                  },
              ]
            : []),
        ...layers.map((layer) => ({
            id: layer.id,
            title: layer.title,
            summary: layer.summary,
            entries: catalogEntries.filter((entry) => entry.category === layer.id),
            badges: true,
        })),
    ];

    const FILTER_ID = "catalog-filter";

    let query = $state("");
    const term = $derived(query.trim().toLowerCase());

    function matches(entry: CatalogEntry): boolean {
        return (
            !term ||
            entry.name.toLowerCase().includes(term) ||
            entry.description.toLowerCase().includes(term)
        );
    }

    const visibleGroups = $derived(
        groups
            .map((group) => ({ ...group, shown: group.entries.filter(matches) }))
            // The "new" group repeats cards from the layers. While filtering it
            // is left out, so the cards shown are the count that is announced.
            .filter((group) => group.shown.length > 0 && !(term && group.id === "new")),
    );

    const matchCount = $derived(catalogEntries.filter(matches).length);

    const status = $derived.by(() => {
        if (!term) return "";
        if (matchCount === 0) return `Nothing matches “${query.trim()}”.`;
        return `${matchCount} of ${componentCount} components ${matchCount === 1 ? "matches" : "match"} “${query.trim()}”.`;
    });

    // What the status line says, a moment after typing stops: a screen reader
    // reads every change of a status, and a count per keystroke is noise. The
    // cards themselves follow the field at once.
    let announced = $state("");

    $effect(() => {
        const next = status;
        const timer = setTimeout(() => (announced = next), 400);
        return () => clearTimeout(timer);
    });

    // The field is in the server's markup before its handler is attached.
    // Until then it is disabled, so it never takes text it would ignore.
    let ready = $state(false);

    $effect(() => {
        ready = true;
    });

    // Each card arrives on its own as it scrolls into view, until the filter
    // is first used. From then on the cards are a list of results that
    // change as the reader types: they are shown as they are, without a
    // reveal to scrub through or to replay. Once arrived a card carries no
    // animation, so the 124 cards are not 124 running animations.
    let filtered = $state(false);

    // Before the DOM update, so the first results already render without a reveal.
    $effect.pre(() => {
        if (term) filtered = true;
    });

    function clearFilter(): void {
        query = "";
        document.getElementById(FILTER_ID)?.focus();
    }
</script>

<Seo
    title="Components: all Svelte 5 components | Zabi Components"
    description={`All ${componentCount} Svelte 5 components in Zabi Components, grouped as atoms, molecules and organisms. Each has a live example and a props table.`}
    breadcrumbs={[{ name: "Components" }]}
/>

<svelte:head>
    <!-- The filter needs scripts. Without them every card is listed and the
    field would do nothing, so it is left out. -->
    <noscript>
        <style>
            [data-catalog-filter] {
                display: none;
            }
        </style>
    </noscript>
</svelte:head>

<Page class="catalog max-w-6xl">
    <header class="max-w-3xl space-y-3" data-zabi-entrance="rise">
        <Heading level={1} text="Components" />
        <p class="text-lg leading-8 text-description">
            All {componentCount} components, grouped by layer. Each one opens a page with
            a live example, the import line and a props table.
        </p>
    </header>

    <div data-catalog-filter class="max-w-lg" data-zabi-entrance="rise" style="--zabi-reveal-index: 1">
        <Input
            id={FILTER_ID}
            type="search"
            label="Filter this list"
            placeholder="Name or description"
            autocomplete="off"
            spellcheck={false}
            disabled={!ready}
            bind:value={query}
        />
        <!-- The line keeps its height while empty, so the groups do not move
        when the first character is typed. -->
        <div class="mt-2 flex min-h-6 flex-wrap items-center gap-x-4 gap-y-2">
            <p class="text-sm text-description" role="status">{announced}</p>
            {#if term && matchCount === 0}
                <Button variant="secondary" size="sm" onclick={clearFilter}>
                    Clear filter
                </Button>
            {/if}
        </div>
    </div>

    {#each visibleGroups as group (group.id)}
        <!-- The group's heading fades in, and then each card rises, as they
        scroll into the catalog's own scroll area (the library's reveal). -->
        <section aria-labelledby={`group-${group.id}`}>
            <div data-zabi-reveal={filtered ? undefined : "fade"}>
                <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <Heading level={2} id={`group-${group.id}`} text={group.title} />
                    <p class="text-sm font-semibold text-description">
                        {#if term}
                            {group.shown.length} of {group.entries.length}
                        {:else}
                            {group.entries.length}
                            {group.entries.length === 1 ? "component" : "components"}
                        {/if}
                    </p>
                </div>
                {#if group.summary}
                    <p class="mt-2 max-w-3xl text-base leading-7 text-description">
                        {group.summary}
                    </p>
                {/if}
            </div>
            <ul class="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {#each group.shown as entry, index (entry.name)}
                    <li class="min-w-0">
                        <!-- Named by the component alone; the description is its
                        description, not part of 120 link names. The ids carry
                        the group because the "new" group repeats entries. -->
                        <Card
                            href={`/components/${entry.name}`}
                            size="sm"
                            class="h-full"
                            reveal={filtered ? false : "rise"}
                            revealIndex={index % 3}
                            aria-labelledby={`card-${group.id}-${entry.name}`}
                            aria-describedby={`card-${group.id}-${entry.name}-about`}
                        >
                            <span
                                id={`card-${group.id}-${entry.name}`}
                                class="flex flex-wrap items-center gap-x-2 gap-y-1"
                            >
                                <span
                                    class="min-w-0 text-base font-semibold text-headline [overflow-wrap:anywhere]"
                                >
                                    {entry.name}
                                </span>
                                {#if entry.isNew && group.badges}
                                    <Badge variant="brand" size="sm">
                                        New<span class="sr-only">&nbsp;in {NEW_RELEASE}</span>
                                    </Badge>
                                {/if}
                            </span>
                            <span
                                id={`card-${group.id}-${entry.name}-about`}
                                class="mt-1 block text-sm leading-6 text-description"
                            >
                                {entry.description}
                            </span>
                        </Card>
                    </li>
                {/each}
            </ul>
        </section>
    {/each}
</Page>

<style>
    @media (prefers-reduced-motion: reduce) {
        :global(.catalog *) {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
        }
    }
</style>
