<script lang="ts">
    import Modal from "../../src/components/molecules/Modal.svelte";
    import type { ReturnFocusTarget } from "../../src/components/util/focus-utils.js";

    /**
     * Two dialogs, one opened from the other, and what a save in the upper
     * one may do: close both at once. Each says where focus goes when it
     * closes. `nested` puts the upper dialog inside the lower one; without it
     * they are siblings, and the lower one is torn down first.
     */
    interface Props {
        lowerReturnFocus?: ReturnFocusTarget;
        upperReturnFocus?: ReturnFocusTarget;
        nested?: boolean;
    }
    let { lowerReturnFocus = undefined, upperReturnFocus = undefined, nested = false }: Props = $props();

    let lowerOpen = $state(false);
    let upperOpen = $state(false);
</script>

<button type="button" data-testid="open-lower" onclick={() => (lowerOpen = true)}>Open lower</button>
<button type="button" data-testid="mine">Where the lower dialog sends focus</button>
<button type="button" data-testid="theirs">Where the upper dialog sends focus</button>

{#snippet upper()}
    <Modal bind:open={upperOpen} title="Upper" returnFocus={upperReturnFocus}>
        <button type="button" data-testid="upper-button">Upper</button>
        <input data-testid="upper-field" aria-label="Field" />
    </Modal>
{/snippet}

<Modal bind:open={lowerOpen} title="Lower" returnFocus={lowerReturnFocus}>
    <button type="button" data-testid="open-upper" onclick={() => (upperOpen = true)}>Open upper</button>
    {#if nested}{@render upper()}{/if}
</Modal>
{#if !nested}{@render upper()}{/if}

<button
    type="button"
    data-testid="do-close-both"
    onclick={() => {
        lowerOpen = false;
        upperOpen = false;
    }}>close both</button
>
<button type="button" data-testid="do-close-lower" onclick={() => (lowerOpen = false)}>close lower</button>
