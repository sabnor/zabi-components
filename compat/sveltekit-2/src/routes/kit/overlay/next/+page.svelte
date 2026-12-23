<script lang="ts">
    import { Button } from "zabi-components";

    let { data } = $props();
    let pressed = $state(0);
</script>

<svelte:head><title>After the overlay</title></svelte:head>

<main class="space-y-4 p-4" data-testid="overlay-next">
    <h1 class="text-lg font-semibold text-headline">After the overlay</h1>
    <p>came from <output data-testid="next-from">{data.from}</output></p>
    <Button data-testid="next-button" onclick={() => (pressed += 1)}>Press</Button>
    <p>pressed <output data-testid="next-pressed">{pressed}</output></p>
    <a class="underline" href="/kit/overlay" data-testid="next-back">Back</a>
    <div class="h-[200vh] rounded-card border border-border p-4">A long page.</div>
</main>
