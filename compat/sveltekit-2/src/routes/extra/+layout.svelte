<script lang="ts">
    import type { Snippet } from "svelte";

    /**
     * The pages under /extra draw the exported components that no live example of the docs site draws
     * (compat/coverage.json names each). They are written by hand, from the example in the component's docs.
     */
    let { children }: { children: Snippet } = $props();
</script>

<main class="mx-auto max-w-3xl space-y-6 p-4" data-testid="extra-page">
    {@render children()}
</main>
