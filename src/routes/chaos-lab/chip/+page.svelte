<script lang="ts">
    import MapPin from "@lucide/svelte/icons/map-pin";
    import { Chip } from "../../../components/index.js";

    /** Chips with `wrapLabel`, for playwright/chip.spec.ts. */
    const LONG = "Open late on public holidays and the day before";
    const WORD = "Donaudampfschifffahrtsgesellschaftskapitänsmütze";
    const SIZES = ["sm", "md", "lg", "xl"] as const;
</script>

<svelte:head>
    <title>Chip lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet pin()}
    <MapPin size={14} aria-hidden="true" />
{/snippet}

<main class="space-y-4 p-4">
    <h1 class="text-lg font-semibold text-headline">Chip lab</h1>
    {#each SIZES as size (size)}
        <div class="flex flex-wrap items-center gap-2" data-size={size}>
            <Chip {size} wrapLabel data-case="long-{size}">{LONG}</Chip>
            <Chip {size} wrapLabel data-case="word-{size}">{WORD}</Chip>
            <Chip {size} wrapLabel selected leading={pin} data-case="selected-{size}">{LONG}</Chip>
            <Chip {size} wrapLabel href="#{size}" data-case="link-{size}">{LONG}</Chip>
            <Chip {size} wrapLabel type="checkbox" value="a" selected data-case="checkbox-{size}">{LONG}</Chip>
            <Chip {size} wrapLabel type="submit" loading data-case="loading-{size}">{LONG}</Chip>
            <Chip {size} wrapLabel data-short="wraps-{size}">Short</Chip>
            <Chip {size} data-short="default-{size}">Short</Chip>
        </div>
    {/each}
    <div data-cut><Chip data-case-cut>{LONG}, {LONG}, {LONG}, {LONG}</Chip></div>
</main>
