<script lang="ts">
    import Card from "../../../../components/atoms/Card.svelte";

    /**
     * A page too short to scroll, for playwright/reveal.spec.ts: every
     * revealed card is in view from the start and has to be whole, with
     * nothing to scroll that could finish its reveal.
     */
    const cards = ["One", "Two", "Three"];
</script>

<svelte:head>
    <title>Reveal lab, short page</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-3 p-4">
    <h1 class="text-lg font-semibold text-headline">Reveal lab, short page</h1>
    {#each cards as name, index (name)}
        <Card reveal revealIndex={index} size="sm" data-testid="short-{index}">
            <p>{name}</p>
        </Card>
    {/each}
</main>
