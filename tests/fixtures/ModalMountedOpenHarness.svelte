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
        /** The page has a dialog that is not the library's overlay: the app's cookie banner, a panel with the dialog role. */
        foreignDialog?: "dialog" | "alertdialog";
        /** A second modal mounts open in the same update, with its own probe. */
        two?: boolean;
        onsecondmount?: () => void;
        onseconddestroy?: () => void;
    }
    let {
        presentation = undefined,
        onchildmount,
        onchilddestroy,
        insideDialog = false,
        foreignDialog = undefined,
        two = false,
        onsecondmount,
        onseconddestroy,
    }: Props = $props();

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

{#if foreignDialog}
    <div role={foreignDialog} aria-label="Cookies" data-testid="foreign">
        <button type="button">Accept</button>
    </div>
{/if}

{#if show}
    <Modal bind:open={isOpen} title="Mounted open" {presentation} onclose={() => (show = false)}>
        <button type="button" data-testid="inside">Inside</button>
        <MountProbe onmount={onchildmount} ondestroy={onchilddestroy} />
    </Modal>
{/if}

{#if show && two}
    <Modal open title="Second, mounted open" {presentation}>
        <button type="button">Inside the second</button>
        <MountProbe onmount={onsecondmount} ondestroy={onseconddestroy} />
    </Modal>
{/if}
