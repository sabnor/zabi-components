<script lang="ts">
    import type { Snippet } from "svelte";

    /**
     * Pages written by hand: the exported components that no live example of the docs site draws
     * (compat/coverage.json names each), and a few whose tests need a page of their own.
     */
    let { children }: { children: Snippet } = $props();
</script>

<main class="mx-auto max-w-3xl space-y-6 p-4" data-testid="extra-page">
    {@render children()}
</main>
