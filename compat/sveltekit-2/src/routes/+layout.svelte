<script lang="ts">
    import "../app.css";
    import type { Snippet } from "svelte";

    let { children }: { children: Snippet } = $props();

    // An effect of the root layout runs once the whole tree has hydrated: the tests wait for this before
    // they press anything, as the main suite does with data-zabi-hydrated.
    $effect(() => {
        document.documentElement.dataset.compatHydrated = "true";
    });
</script>

{@render children()}
