<script lang="ts">
    let { data } = $props();
</script>

<svelte:head><title>Before and after the overlay</title></svelte:head>

<main class="space-y-4 p-4" data-testid="back-next">
    <h1 class="text-lg font-semibold text-headline">Before and after the overlay</h1>
    <p>came from <output data-testid="back-from">{data.from}</output></p>
    <a class="underline" href="/kit/back" data-testid="back-to-page">To the page with the overlay</a>
</main>
