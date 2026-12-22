<script lang="ts">
    import Modal from "../../src/components/molecules/Modal.svelte";
    import type { ModalPresentation } from "../../src/components/util/modal.js";

    /** A Modal that is only in the page while it is open, and so mounts open. */
    interface Props {
        presentation?: ModalPresentation;
    }
    let { presentation = undefined }: Props = $props();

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

{#if show}
    <Modal bind:open={isOpen} title="Mounted open" {presentation} onclose={() => (show = false)}>
        <button type="button" data-testid="inside">Inside</button>
    </Modal>
{/if}
