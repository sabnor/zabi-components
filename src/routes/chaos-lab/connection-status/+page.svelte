<script lang="ts">
    import ConnectionStatus from "../../../components/molecules/ConnectionStatus.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";

    /**
     * ConnectionStatus under a sticky bar, for
     * playwright/connection-status.spec.ts. The app's own state is a button;
     * "Browser" hands the question back to `navigator.onLine`. `?long` gives
     * it a sentence longer than a phone is wide.
     */
    let online = $state<boolean | undefined>(undefined);
    let open = $state(false);
    let presses = $state(0);
    let long = $state(false);
    $effect(() => {
        long = location.search.includes("long");
    });
</script>

<svelte:head>
    <title>ConnectionStatus lab</title>
</svelte:head>

<div style="--connection-status-top-offset: 3.5rem">
    <ConnectionStatus
        {online}
        delay={500}
        data-testid="line"
        strings={long ? { lost: "The connection to the game is lost, and your answers are kept on this phone until it is back" } : undefined}
    />
    <header class="sticky top-0 z-sticky flex h-14 items-center border-b border-border bg-surface-raised px-4" data-testid="bar">
        <h1 class="font-semibold text-headline">Lab</h1>
    </header>
    <main class="space-y-4 p-4">
        <button type="button" class="h-11 w-full border border-border text-body" data-testid="under" onclick={() => (presses += 1)}>
            Pressed <output data-testid="presses">{presses}</output>
        </button>
        <button type="button" class="block text-body" onclick={() => (online = false)}>Drop</button>
        <button type="button" class="block text-body" onclick={() => (online = true)}>Join</button>
        <button type="button" class="block text-body" onclick={() => (online = undefined)}>Browser</button>
        <button type="button" class="block text-body" onclick={() => (open = true)}>Open dialog</button>
        <div class="h-[200vh]"></div>
    </main>
</div>

<Modal bind:open title="A dialog">
    <button type="button" onclick={() => (online = false)}>Drop in the dialog</button>
    <button type="button" onclick={() => (online = true)}>Join in the dialog</button>
</Modal>
