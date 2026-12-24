<script lang="ts">
    import { page } from "$app/state";
</script>

<svelte:head>
    <title>After back to close</title>
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-4" data-testid="back-next">
    <h1 class="text-xl font-semibold text-headline">The next page</h1>
    <p>From: <output data-testid="from">{page.url.searchParams.get("from")}</output></p>
    <a class="underline" href="/chaos-lab/back-to-close" data-testid="to-lab">To the lab</a>
</main>
