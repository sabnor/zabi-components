<script lang="ts">
    import { flushSync } from "svelte";

    import Drawer from "../../src/components/molecules/Drawer.svelte";
    import Modal from "../../src/components/molecules/Modal.svelte";
    import type { ReturnFocusTarget } from "../../src/components/util/focus-utils.js";

    /**
     * Two dialogs, one opened from the other, and what a save in the upper
     * one may do: close both at once. Each says where focus goes when it
     * closes. `nested` puts the upper dialog inside the lower one; without it
     * they are siblings, and the lower one is torn down first; `upperFirst`
     * puts the upper one before the lower one in the page. `lowerKind` makes
     * the lower one a Drawer, and `three` adds a third dialog, opened from the
     * upper one, that can stay open while the two under it close.
     * "Open upper from outside" is a control that is not in the lower panel,
     * as the action of a toast is.
     */
    interface Props {
        lowerReturnFocus?: ReturnFocusTarget;
        upperReturnFocus?: ReturnFocusTarget;
        nested?: boolean;
        upperFirst?: boolean;
        lowerKind?: "modal" | "drawer";
        three?: boolean;
    }
    let {
        lowerReturnFocus = undefined,
        upperReturnFocus = undefined,
        nested = false,
        upperFirst = false,
        lowerKind = "modal",
        three = false,
    }: Props = $props();

    let lowerOpen = $state(false);
    let upperOpen = $state(false);
    let thirdOpen = $state(false);
    let elsewhere = $state<HTMLButtonElement>();
</script>

<button type="button" data-testid="open-lower" onclick={() => (lowerOpen = true)}>Open lower</button>
<button type="button" data-testid="open-upper-outside" onclick={() => (upperOpen = true)}>Open upper from outside</button>
<button type="button" data-testid="mine">Where the lower dialog sends focus</button>
<button type="button" data-testid="theirs">Where the upper dialog sends focus</button>
<button type="button" data-testid="elsewhere" bind:this={elsewhere}>Where the app puts focus itself</button>

{#snippet upper()}
    <Modal bind:open={upperOpen} title="Upper" returnFocus={upperReturnFocus}>
        <button type="button" data-testid="upper-button">Upper</button>
        <input data-testid="upper-field" aria-label="Field" />
        {#if three}
            <button type="button" data-testid="open-third" onclick={() => (thirdOpen = true)}>Open third</button>
        {/if}
    </Modal>
    {#if three}
        <Modal bind:open={thirdOpen} title="Third">
            <input data-testid="third-field" aria-label="Third field" />
        </Modal>
    {/if}
{/snippet}

{#snippet lowerContent()}
    <button type="button" data-testid="open-upper" onclick={() => (upperOpen = true)}>Open upper</button>
    {#if nested}{@render upper()}{/if}
{/snippet}

{#if !nested && upperFirst}{@render upper()}{/if}
{#if lowerKind === "drawer"}
    <Drawer bind:open={lowerOpen} title="Lower" returnFocus={lowerReturnFocus}>
        {@render lowerContent()}
    </Drawer>
{:else}
    <Modal bind:open={lowerOpen} title="Lower" returnFocus={lowerReturnFocus}>
        {@render lowerContent()}
    </Modal>
{/if}
{#if !nested && !upperFirst}{@render upper()}{/if}

<button
    type="button"
    data-testid="do-close-both"
    onclick={() => {
        lowerOpen = false;
        upperOpen = false;
    }}>close both</button
>
<button type="button" data-testid="do-close-upper" onclick={() => (upperOpen = false)}>close upper</button>
<button type="button" data-testid="do-close-lower" onclick={() => (lowerOpen = false)}>close lower</button>
<button
    type="button"
    data-testid="do-close-both-and-focus"
    onclick={() => {
        lowerOpen = false;
        upperOpen = false;
        // The app puts focus where it wants it, once the dialogs have gone.
        flushSync();
        elsewhere?.focus();
    }}>close both and focus elsewhere</button
>
