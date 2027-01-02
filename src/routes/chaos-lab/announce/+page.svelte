<script lang="ts">
    import { announce, Button, Modal } from "../../../components/index.js";

    /**
     * `announce`, for playwright/announce.spec.ts: from the page, from an open
     * Modal, from a native dialog, and from the press that closes a Modal.
     * The boxes space their children the ways an extra child would show in.
     */
    const SPACED = "divide-y-4 space-y-4 divide-border";

    let open = $state(false);
    let native = $state<HTMLDialogElement>();
    let turn = $state(0);

    // Mounts with something to say.
    $effect(() => announce("The game has started"));
</script>

<svelte:head>
    <title>Announce lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="p-4 {SPACED}" data-spaced={SPACED}>
    <h1 class="text-lg font-semibold text-headline">Announce lab</h1>
    <p class="text-body">Turn {turn}</p>
    <div class="flex gap-3">
        <Button onclick={() => { turn += 1; announce("Your turn"); }}>Next turn</Button>
        <Button variant="danger" onclick={() => announce("Connection lost", { assertive: true })}>Lose the connection</Button>
        <Button variant="outline" onclick={() => (open = true)}>Open the modal</Button>
        <Button variant="outline" onclick={() => native?.showModal()}>Open the native dialog</Button>
    </div>
</main>

<Modal bind:open title="A round" class="flex flex-col gap-4 {SPACED}">
    <p>First</p>
    <Button onclick={() => announce("Wrong answer")}>Answer</Button>
    <Button variant="outline" onclick={() => { open = false; announce("Round saved"); }}>Save and close</Button>
</Modal>

<dialog bind:this={native} class="m-auto p-4 {SPACED}" aria-label="Native">
    <p>First</p>
    <button type="button" onclick={() => announce("Heard in here")}>Say it</button>
</dialog>
