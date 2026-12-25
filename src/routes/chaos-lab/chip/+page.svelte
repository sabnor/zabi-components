<script lang="ts">
    import MapPin from "@lucide/svelte/icons/map-pin";
    import { Chip, ChipGroup } from "../../../components/index.js";

    let pressed = $state(false);

    /** Chips with `wrapLabel` and `progress`, for playwright/chip.spec.ts. */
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
    <div class="flex flex-wrap items-center gap-2" data-progress>
        {#each SIZES as size (size)}
            <Chip {size} progress={0.4} data-share={size}>Open now</Chip>
            <Chip {size} progress={0.4} selected data-share="selected-{size}">Open now</Chip>
            <Chip {size} progress type="radio" value={size} data-unknown={size}>Near me</Chip>
        {/each}
        <Chip progress={0.4} wrapLabel data-share="long">{LONG}</Chip>
        <Chip progress bind:selected={pressed} data-toggle>Toggle</Chip>
        <Chip type="submit" loading progress={0.4} data-share="busy">Being sent</Chip>
        <Chip disabled progress={0.4}>Disabled</Chip>
    </div>
    <div class="on-brand bg-action-primary p-4"><Chip progress={0.4} data-share="brand">Open now</Chip></div>
    <div dir="rtl"><Chip progress={0.4} data-share="rtl">Open now</Chip></div>
    <div data-subgroup-row><ChipGroup label="Filters" layout="row"><ChipGroup label="Hours"><Chip wrapLabel>{LONG}</Chip></ChipGroup></ChipGroup></div>
    <div data-cut><Chip data-case-cut>{LONG}, {LONG}, {LONG}, {LONG}</Chip></div>
</main>
