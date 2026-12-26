<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import ColorPicker from "../../../components/atoms/ColorPicker.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import ZabiSizeProvider from "../../../components/atoms/ZabiSizeProvider.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";
    import type { SizeVariant } from "../../../components/types/variants.js";
    import ControlRow from "./ControlRow.svelte";

    /** ZabiSizeProvider for playwright/size-provider.spec.ts: the same controls under each size, and dialogs drawn in body. */
    let live = $state<SizeVariant | undefined>("lg");
    let modalOpen = $state(false);
    let confirmOpen = $state(false);
</script>

<svelte:head>
    <title>Size provider lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-8 p-4">
    <h1 class="text-headline text-lg font-semibold">Size provider lab</h1>

    <div class="grid gap-6 md:grid-cols-2">
        <section data-lab="none"><ControlRow /></section>
        {#each ["sm", "md", "lg"] as const as size (size)}
            <section data-lab={size}><ZabiSizeProvider {size}><ControlRow /></ZabiSizeProvider></section>
        {/each}
    </div>

    <section class="flex flex-wrap items-start gap-4">
        {#each ["sm", "md", "lg"] as const as size (size)}
            <div data-bare={size}><ColorPicker {size} value="#336699" /></div>
        {/each}
    </section>

    <ZabiSizeProvider size={live}>
        <section data-lab="live" class="flex flex-wrap items-center gap-2">
            <Input aria-label="Name" />
            <Button onclick={() => (modalOpen = true)}>Open modal</Button>
            <Button size="sm" onclick={() => (confirmOpen = true)}>Open confirm</Button>
            <ZabiSizeProvider size="sm"><Button>Nested</Button></ZabiSizeProvider>
            <ZabiSizeProvider><Button>Passed on</Button></ZabiSizeProvider>
        </section>
        <Modal bind:open={modalOpen} title="Modal">
            <Button>In the modal</Button>
        </Modal>
        <ConfirmDialog bind:open={confirmOpen} title="Confirm" message="Sure?" onconfirm={() => {}} />
    </ZabiSizeProvider>
    <button type="button" onclick={() => (live = "sm")}>Make it small</button>
    <button type="button" onclick={() => (live = undefined)}>Unset it</button>
</main>
