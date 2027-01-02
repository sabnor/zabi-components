<script lang="ts">
    let { data } = $props();
</script>

<svelte:head><title>Link target</title></svelte:head>

<main class="p-4" data-testid="links-target">
    <p>came from <output data-testid="target-from">{data.from}</output></p>
    <a class="underline" href="/kit/links">Back</a>
</main>
