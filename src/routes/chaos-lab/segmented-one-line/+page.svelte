<script lang="ts">
    import CalendarDays from "@lucide/svelte/icons/calendar-days";
    import List from "@lucide/svelte/icons/list";
    import { SegmentedControl } from "../../../components/index.js";

    /** Labels that stay on one line, for playwright/segmented-one-line.spec.ts. */
    const make = (labels: string[]) => labels.map((label, index) => ({ value: String(index), label }));
    const minutes = make(["5 min", "10 min", "15 min", "30 min", "60 min"]);
    const long = make(["Every weekday except public holidays", "Donaudampfschifffahrtsgesellschaft", "10 min"]);
    const icons = [
        { value: "0", label: "As a list", icon: List },
        { value: "1", label: "By month", icon: CalendarDays },
    ];
    const SIZES = ["sm", "md", "lg"] as const;
    const TONES = ["neutral", "primary", "text"] as const;
    let chosen = $state<string | undefined>("1");
</script>

<svelte:head>
    <title>Segmented one-line lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-4 p-4">
    <h1 class="text-lg font-semibold text-headline">Segmented one-line lab</h1>
    {#each SIZES as size (size)}
        <div data-case="full-{size}"><SegmentedControl label="Length {size}" options={minutes} {size} wrapLabels={false} bind:value={chosen} /></div>
        <div data-case="content-{size}"><SegmentedControl label="Length, content {size}" options={minutes} {size} fullWidth={false} wrapLabels={false} bind:value={chosen} /></div>
    {/each}
    {#each TONES as tone (tone)}
        <div data-case="tone-{tone}"><SegmentedControl label="Length {tone}" options={minutes} {tone} wrapLabels={false} bind:value={chosen} /></div>
    {/each}
    <div data-case="long"><SegmentedControl label="Long" options={long} wrapLabels={false} value="0" /></div>
    <div data-case="long-content"><SegmentedControl label="Long, content" options={long} fullWidth={false} wrapLabels={false} value="0" /></div>
    <div data-case="icons"><SegmentedControl label="View" options={icons} wrapLabels={false} value="0" /></div>
    <div data-wraps><SegmentedControl label="Wraps" options={minutes} value="0" /></div>
</main>
