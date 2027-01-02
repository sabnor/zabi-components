<script lang="ts">
    import { goto } from "$app/navigation";
    import { BottomSheet, Button, Drawer, Modal, SlideUp } from "zabi-components";

    /**
     * An overlay that is open when the app navigates. Each has a link to the next page and a button that calls
     * goto(). The page it leaves is destroyed with the overlay still open: the scroll lock on <body> has to be
     * released and no panel may stay behind.
     */
    let modal = $state(false);
    let drawer = $state(false);
    let sheet = $state(false);
    let slideUp = $state(false);
</script>

<svelte:head><title>Overlays and navigation</title></svelte:head>

<main class="space-y-4 p-4" data-testid="overlay-page">
    <h1 class="text-lg font-semibold text-headline">Overlays and navigation</h1>
    <div class="flex flex-wrap gap-2">
        <Button data-testid="open-modal" onclick={() => (modal = true)}>Open modal</Button>
        <Button data-testid="open-drawer" onclick={() => (drawer = true)}>Open drawer</Button>
        <Button data-testid="open-sheet" onclick={() => (sheet = true)}>Open sheet</Button>
        <Button data-testid="open-slideup" onclick={() => (slideUp = true)}>Open slide-up</Button>
    </div>
    <!-- Taller than the screen, so a scroll lock that stays would show. -->
    <div class="h-[200vh] rounded-card border border-border p-4">A long page.</div>
</main>

<Modal bind:open={modal} title="Leave from a modal">
    <a class="underline" href="/kit/overlay/next?from=modal" data-testid="modal-link">Next page</a>
    {#snippet footer()}
        <Button data-testid="modal-goto" onclick={() => goto("/kit/overlay/next?from=modal-goto")}>Go</Button>
    {/snippet}
</Modal>

<Drawer bind:open={drawer} title="Leave from a drawer">
    <a class="underline" href="/kit/overlay/next?from=drawer" data-testid="drawer-link">Next page</a>
</Drawer>

<BottomSheet bind:open={sheet} title="Leave from a sheet">
    <a class="underline" href="/kit/overlay/next?from=sheet" data-testid="sheet-link">Next page</a>
</BottomSheet>

<SlideUp bind:open={slideUp} title="Leave from a slide-up">
    <a class="underline" href="/kit/overlay/next?from=slideup" data-testid="slideup-link">Next page</a>
</SlideUp>
