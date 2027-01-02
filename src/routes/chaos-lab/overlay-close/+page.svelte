<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Textarea from "../../../components/atoms/Textarea.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import type { BottomSheetSnap } from "../../../components/util/bottom-sheet.js";

    /**
     * For playwright/overlay-close.spec.ts: what may close an overlay.
     *
     * A sheet with a text field that asks before it closes once something is
     * typed, and a form that a swipe down does not close.
     */
    let open = $state(false);
    let note = $state("");
    let last = $state("none");
    let asked = $state(0);

    let formOpen = $state(false);
    let formSnap = $state<BottomSheetSnap>("half");

    let asking = $state(false);
    let answer: (leave: boolean) => void = () => {};

    function mayClose() {
        if (!note) return true;
        asked += 1;
        asking = true;
        return new Promise<boolean>((resolve) => (answer = resolve));
    }
</script>

<svelte:head>
    <title>Overlay close lab</title>
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-4">
    <h1 class="text-xl font-semibold text-headline">Closing an overlay</h1>
    <Button data-testid="open-note" onclick={() => (open = true)}>Write a note</Button>
    <p class="text-sm text-description" data-testid="note-state">Last close: {last}. Asked: {asked}.</p>

    <Button data-testid="open-form" onclick={() => (formOpen = true)}>Fill in the form</Button>
    <p class="text-sm text-description" data-testid="form-state">Form: {formOpen ? "open" : "closed"}, {formSnap}.</p>

    <BottomSheet bind:open={formOpen} bind:snap={formSnap} title="Form" swipeToClose={false} data-testid="form-sheet">
        {#each { length: 12 }, index (index)}
            <p class="py-3 text-body">Line {index + 1}</p>
        {/each}
    </BottomSheet>

    <BottomSheet
        bind:open
        title="Note"
        initialFocus="textarea"
        onbeforeclose={mayClose}
        onclose={({ reason }) => {
            last = reason;
            note = "";
        }}
        data-testid="note-sheet"
    >
        <Textarea label="Note" bind:value={note} />
    </BottomSheet>

    <ConfirmDialog
        bind:open={asking}
        title="Leave without saving?"
        message="What you typed is lost."
        confirmLabel="Leave"
        cancelLabel="Keep writing"
        confirmVariant="ghost"
        cancelVariant="primary"
        onconfirm={() => answer(true)}
        oncancel={() => answer(false)}
    />
</main>
