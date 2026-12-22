<script lang="ts">
    import BottomSheet from "../../src/components/molecules/BottomSheet.svelte";
    import ConfirmDialog from "../../src/components/molecules/ConfirmDialog.svelte";
    import Drawer from "../../src/components/molecules/Drawer.svelte";
    import Modal from "../../src/components/molecules/Modal.svelte";
    import PhotoViewer from "../../src/components/molecules/PhotoViewer.svelte";
    import SlideUp from "../../src/components/molecules/SlideUp.svelte";
    import type { ReturnFocusTarget } from "../../src/components/util/focus-utils.js";

    /**
     * A page with rows, an overlay opened from one of them, and the things a
     * dialog does to the page as it closes: it adds a row, or removes the one
     * it was opened from. The buttons under "controls" are pressed by the
     * test with a plain click event, which moves no focus: they stand for the
     * code of the dialog, not for a control the user reaches.
     */
    interface Props {
        kind: "modal" | "drawer" | "slide-up" | "bottom-sheet" | "photo-viewer" | "confirm-dialog";
        returnFocus?: ReturnFocusTarget;
        /** The close handler adds a row, as a save does. */
        addOnClose?: boolean;
    }
    let { kind, returnFocus = undefined, addOnClose = false }: Props = $props();

    let isOpen = $state(false);
    let openerThere = $state(true);
    let regionThere = $state(true);
    let rows = $state<string[]>(["one"]);

    const photos = [{ src: "/a.jpg", alt: "A", width: 4, height: 3 }];

    function add() {
        rows.push(`added-${rows.length}`);
    }
    function closed() {
        if (addOnClose) add();
    }
</script>

{#if regionThere}
    <section tabindex="-1" data-testid="region" aria-label="Rows">
        <div data-testid="plain">
            {#if openerThere}
                <button type="button" data-testid="opener" onclick={() => (isOpen = true)}>Open</button>
            {/if}
        </div>
    </section>
{/if}
<button type="button" data-testid="elsewhere">Elsewhere</button>
<button type="button" data-testid="disabled" disabled>Disabled</button>
<div inert><button type="button" data-testid="inert">Inert</button></div>
<div hidden><button type="button" data-testid="hidden">Hidden</button></div>
<button type="button" data-testid="invisible" style="visibility: hidden">Invisible</button>
<div style="display: none"><button type="button" data-testid="undisplayed">Not displayed</button></div>
<p data-testid="text">Text that cannot take focus</p>
{#each rows as row (row)}
    <button type="button" data-testid="row-{row}">{row}</button>
{/each}

<div data-testid="controls">
    <button type="button" data-testid="do-close" onclick={() => (isOpen = false)}>close</button>
    <button
        type="button"
        data-testid="do-add-close"
        onclick={() => {
            add();
            isOpen = false;
        }}>add and close</button
    >
    <button
        type="button"
        data-testid="do-remove-close"
        onclick={() => {
            openerThere = false;
            isOpen = false;
        }}>remove the opener and close</button
    >
    <button
        type="button"
        data-testid="do-remove-all-close"
        onclick={() => {
            regionThere = false;
            isOpen = false;
        }}>remove the region and close</button
    >
</div>

{#snippet content()}
    <button type="button" data-testid="inside">Inside</button>
{/snippet}

{#if kind === "modal"}
    <Modal bind:open={isOpen} title="Overlay" {returnFocus} onclose={closed}>{@render content()}</Modal>
{:else if kind === "drawer"}
    <Drawer bind:open={isOpen} title="Overlay" {returnFocus} onclose={closed}>{@render content()}</Drawer>
{:else if kind === "slide-up"}
    <SlideUp bind:open={isOpen} title="Overlay" {returnFocus} onclick={closed}>{@render content()}</SlideUp>
{:else if kind === "bottom-sheet"}
    <BottomSheet bind:open={isOpen} title="Overlay" {returnFocus} onclose={closed}>{@render content()}</BottomSheet>
{:else if kind === "photo-viewer"}
    <PhotoViewer bind:open={isOpen} {photos} label="Overlay" {returnFocus} onclose={closed} />
{:else}
    <ConfirmDialog bind:open={isOpen} title="Overlay" {returnFocus} oncancel={closed} />
{/if}
