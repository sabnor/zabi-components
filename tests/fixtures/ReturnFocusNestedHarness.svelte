<script lang="ts">
    import Modal from "../../src/components/molecules/Modal.svelte";
    import type { ReturnFocusTarget } from "../../src/components/util/focus-utils.js";

    /** A dialog opened from a dialog; the inner one says where focus goes when it closes. */
    interface Props {
        innerReturnFocus?: ReturnFocusTarget;
    }
    let { innerReturnFocus = undefined }: Props = $props();

    let outerOpen = $state(false);
    let innerOpen = $state(false);
    let innerOpenerThere = $state(true);
</script>

<button type="button" data-testid="open-outer" onclick={() => (outerOpen = true)}>Open outer</button>
<button type="button" data-testid="behind">Behind the dialogs</button>

<Modal bind:open={outerOpen} title="Outer" data-testid="outer">
    <button type="button" data-testid="outer-first">First</button>
    {#if innerOpenerThere}
        <button type="button" data-testid="open-inner" onclick={() => (innerOpen = true)}>Open inner</button>
    {/if}
    <button type="button" data-testid="outer-other">Other</button>
    <Modal bind:open={innerOpen} title="Inner" returnFocus={innerReturnFocus}>
        <button type="button" data-testid="inner-button">Inner</button>
    </Modal>
</Modal>

<button type="button" data-testid="do-close-inner" onclick={() => (innerOpen = false)}>close inner</button>
<button
    type="button"
    data-testid="do-remove-close-inner"
    onclick={() => {
        innerOpenerThere = false;
        innerOpen = false;
    }}>remove the inner opener and close inner</button
>
