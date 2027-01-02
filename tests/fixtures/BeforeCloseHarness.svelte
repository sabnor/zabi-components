<script lang="ts">
    import BottomSheet from "../../src/components/molecules/BottomSheet.svelte";
    import ConfirmDialog from "../../src/components/molecules/ConfirmDialog.svelte";
    import Drawer from "../../src/components/molecules/Drawer.svelte";
    import Modal from "../../src/components/molecules/Modal.svelte";
    import SlideUp from "../../src/components/molecules/SlideUp.svelte";

    /** Every overlay with `onbeforeclose`, one at a time, and a ConfirmDialog a handler can ask with. */
    interface Props {
        kind: "BottomSheet" | "Modal" | "Modal sheet" | "SlideUp" | "Drawer";
        onbeforeclose?: (detail: { reason: string }) => unknown;
        onclose?: (detail: { reason: string }) => void;
        dismissible?: boolean;
        /** The handler asks with the dialog, and answers with what the user chose. */
        confirm?: boolean;
    }

    let { kind, onbeforeclose, onclose, dismissible = true, confirm = false }: Props = $props();

    let open = $state(false);
    let asking = $state(false);
    let answer: (leave: boolean) => void = () => {};

    function ask() {
        asking = true;
        return new Promise<boolean>((resolve) => (answer = resolve));
    }
    const handler = $derived(confirm ? ask : onbeforeclose);
</script>

<button type="button" data-testid="opener" onclick={() => (open = true)}>Open</button>
<button type="button" data-testid="parent-close" onclick={() => (open = false)}>Close from outside</button>
<output data-testid="state">{open ? "open" : "closed"}</output>

{#snippet field()}
    <input data-testid="field" aria-label="Note" />
{/snippet}

{#if kind === "BottomSheet"}
    <BottomSheet bind:open title="Note" {dismissible} onbeforeclose={handler} {onclose}>{@render field()}</BottomSheet>
{:else if kind === "Modal"}
    <Modal bind:open title="Note" {dismissible} onbeforeclose={handler} {onclose}>{@render field()}</Modal>
{:else if kind === "Modal sheet"}
    <Modal bind:open title="Note" presentation="sheet" {dismissible} onbeforeclose={handler} {onclose}>
        {@render field()}
    </Modal>
{:else if kind === "SlideUp"}
    <SlideUp bind:open title="Note" swipeToClose onbeforeclose={handler} {onclose}>{@render field()}</SlideUp>
{:else}
    <Drawer bind:open title="Note" {dismissible} onbeforeclose={handler} {onclose}>{@render field()}</Drawer>
{/if}

<ConfirmDialog
    bind:open={asking}
    title="Leave without saving?"
    confirmLabel="Leave"
    cancelLabel="Keep writing"
    onconfirm={() => answer(true)}
    oncancel={() => answer(false)}
/>
