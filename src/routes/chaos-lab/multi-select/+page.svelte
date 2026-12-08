<script lang="ts">
    import MultiSelectLab from "./MultiSelectLab.svelte";

    /**
     * MultiSelect in real forms, for playwright/multi-select.spec.ts: a plain
     * one with a choice to start with, a required one, one limited by `max`,
     * the Swedish words, and the read only and disabled states. Each is its
     * own copy with its own state.
     */
</script>

<svelte:head>
    <title>Multi select lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-10 p-[16px]">
    <h1 class="text-lg font-semibold text-headline">Multi select lab</h1>

    <MultiSelectLab id="plain" label="Cities" hint="Choose the cities you visit." initial={["stockholm", "malmo"]} />
    <MultiSelectLab id="required" label="Required cities" required />
    <MultiSelectLab id="max" label="Two cities at most" max={2} />
    <MultiSelectLab id="swedish" label="Orter" swedish initial={["goteborg"]} />
    <MultiSelectLab id="readonly" label="Read only cities" readonly initial={["uppsala"]} />
    <MultiSelectLab id="disabled" label="Disabled cities" disabled initial={["uppsala"]} />
</main>
