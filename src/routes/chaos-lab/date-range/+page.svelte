<script lang="ts">
    import DateRangeLab from "./DateRangeLab.svelte";

    /**
     * DateRangeField in real forms, for playwright/date-range-field.spec.ts:
     * the native fields, the library's own picker, a required range, and the
     * read only and disabled states. Each is its own copy with its own state.
     */
</script>

<svelte:head>
    <title>Date range lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-10 p-[16px]">
    <h1 class="text-lg font-semibold text-headline">Date range lab</h1>

    <DateRangeLab id="native" label="Native period" min="2026-01-01" max="2026-12-31" hint="Both days are included." initialStart="2026-10-06" initialEnd="2026-10-20" />
    <DateRangeLab id="library" label="Rapportperiod" locale="sv" swedish initialStart="2026-11-10" initialEnd="2026-11-20" />
    <DateRangeLab id="required" label="Required period" required />
    <DateRangeLab id="libreq" label="Required library period" locale="sv" required />
    <DateRangeLab id="readonly" label="Read only period" readonly initialStart="2026-10-06" initialEnd="2026-10-20" />
    <DateRangeLab id="ordered" label="Ordered period" precededBy initialStart="2026-12-20" initialEnd="2026-12-10" />
    <DateRangeLab id="linked" label="Linked period" external required />
    <DateRangeLab id="disabled" label="Disabled period" disabled initialStart="2026-10-06" initialEnd="2026-10-20" />
</main>
