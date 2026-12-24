<script lang="ts">
    import { get } from "svelte/store";
    import { goto, invalidateAll, pushState } from "$app/navigation";
    // $app/stores, not $app/state: the lowest SvelteKit 2 this app is built on has no $app/state.
    import { page } from "$app/stores";
    import { BottomSheet, Button, Modal, createBackToClose } from "zabi-components";

    /** createBackToClose with the pushState of SvelteKit 2, which makes its entry at once and has its own popstate handler. */
    const push = () => pushState("", { ...get(page).state });
    const sheet = createBackToClose({ push });
    const nested = createBackToClose({ push });

    async function closeAndGo() {
        await sheet.close();
        await goto("/kit/back/next?from=goto");
    }
</script>

<svelte:head><title>Back closes an overlay</title></svelte:head>

<main class="space-y-4 p-4" data-testid="back-page">
    <h1 class="text-lg font-semibold text-headline">Back closes an overlay</h1>
    <!-- The button is under the fold, so a scroll position that is not kept would show. -->
    <div class="h-[150vh] rounded-card border border-border p-4">A long page.</div>
    <Button data-testid="open-back-sheet" onclick={() => (sheet.open = true)}>Open sheet</Button>
    <div class="h-[100vh] rounded-card border border-border p-4">More of it.</div>
</main>

<BottomSheet bind:open={sheet.open} title="Sheet" snapPoints={["full"]} data-testid="back-sheet">
    <div class="flex flex-col items-start gap-3">
        <Button data-testid="open-back-nested" onclick={() => (nested.open = true)}>Open a dialog over it</Button>
        <Button data-testid="back-goto" onclick={closeAndGo}>Close, then go</Button>
        <Button data-testid="back-invalidate" onclick={() => invalidateAll()}>Read the data again</Button>
        <a class="underline" href="/kit/back/next?from=link" data-testid="back-link">Next page</a>
    </div>
</BottomSheet>
<Modal bind:open={nested.open} title="Nested" data-testid="back-nested">Over the sheet.</Modal>
