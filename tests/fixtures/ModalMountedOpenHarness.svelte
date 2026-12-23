<script lang="ts">
    import Modal from "../../src/components/molecules/Modal.svelte";
    import type { ModalPresentation } from "../../src/components/util/modal.js";
    import MountProbe from "./MountProbe.svelte";

    /** A Modal that is only in the page while it is open, and so mounts open. */
    interface Props {
        presentation?: ModalPresentation;
        /** Called each time the content of the modal mounts, and each time it is destroyed. */
        onchildmount?: () => void;
        onchilddestroy?: () => void;
        /** The modal is opened from inside another dialog that is already open. */
        insideDialog?: boolean;
    }
    let { presentation = undefined, onchildmount, onchilddestroy, insideDialog = false }: Props = $props();

    let show = $state(false);
    let isOpen = $state(true);
</script>

<button
    type="button"
    data-testid="opener"
    onclick={() => {
        isOpen = true;
        show = true;
    }}>Open</button
>

{#if insideDialog}
    <Modal open title="Already open" presentation="dialog" data-testid="already-open">
        <button type="button">In the first dialog</button>
    </Modal>
{/if}

{#if show}
    <Modal bind:open={isOpen} title="Mounted open" {presentation} onclose={() => (show = false)}>
        <button type="button" data-testid="inside">Inside</button>
        <MountProbe onmount={onchildmount} ondestroy={onchilddestroy} />
    </Modal>
{/if}
