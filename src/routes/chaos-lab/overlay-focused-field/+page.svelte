<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import Drawer from "../../../components/molecules/Drawer.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";
    import StickyActionBar from "../../../components/molecules/StickyActionBar.svelte";
    import SlideUp from "../../../components/molecules/SlideUp.svelte";

    /**
     * For playwright/overlay-focused-field.spec.ts: a form in each overlay with
     * a pinned footer, which grows by an error line when something is typed in
     * the last field.
     */
    let sheetOpen = $state(false);
    let modalOpen = $state(false);
    let fullOpen = $state(false);
    let slideOpen = $state(false);
    let drawerOpen = $state(false);
    let last = $state("");
    /** The four first fields and the footer say what is wrong, as after a press on Save. */
    let problems = $state(false);
    let barOpen = $state(false);
    const fields = Array.from({ length: 12 }, (_, index) => index + 1);
    const start = (open: () => void) => () => {
        last = "";
        problems = false;
        open();
    };
</script>

<svelte:head>
    <title>The focused field in an overlay</title>
</svelte:head>

{#snippet form()}
    <div class="space-y-4">
        {#each fields as number (number)}
            <Input label="Field {number}" name="field-{number}" error={problems && number < 5 ? "Fill this in" : undefined} />
        {/each}
        <Input label="Last field" name="last" bind:value={last} />
    </div>
{/snippet}

{#snippet footer()}
    {#if last || problems}
        <p class="w-full text-start text-sm text-error-body" data-testid="footer-error">
            This is not saved yet. Read the text through once more, correct what is wrong, and press Save again. The
            text is kept in the meantime, and nothing is sent.
        </p>
    {/if}
    <Button data-testid="save" onclick={() => (problems = true)}>Save</Button>
{/snippet}

<main class="mx-auto max-w-lg space-y-4 p-4" data-testid="focused-field-lab">
    <h1 class="text-xl font-semibold text-headline">The focused field stays above the footer</h1>
    <p class="text-sm text-description">
        Open one, go to the last field and type a letter. The footer gets an error line; the field must stay in view.
    </p>
    <div class="flex flex-wrap gap-2">
        <Button data-testid="open-sheet" onclick={start(() => (sheetOpen = true))}>Sheet</Button>
        <Button data-testid="open-modal" onclick={start(() => (modalOpen = true))}>Modal</Button>
        <Button data-testid="open-full" onclick={start(() => (fullOpen = true))}>Full-screen modal</Button>
        <Button data-testid="open-slide" onclick={start(() => (slideOpen = true))}>SlideUp</Button>
        <Button data-testid="open-drawer" onclick={start(() => (drawerOpen = true))}>Drawer</Button>
        <Button data-testid="open-bar" onclick={start(() => (barOpen = true))}>Action bar</Button>
    </div>
</main>

<BottomSheet bind:open={sheetOpen} title="Form" snapPoints={["half", "full"]} snap="full" {footer}>{@render form()}</BottomSheet>
<Modal bind:open={modalOpen} title="Form" {footer}>{@render form()}</Modal>
<Modal bind:open={fullOpen} title="Form" fullScreen {footer}>{@render form()}</Modal>
<SlideUp bind:open={slideOpen} title="Form" {footer}>{@render form()}</SlideUp>
<Drawer bind:open={drawerOpen} title="Form" {footer}>{@render form()}</Drawer>
<Modal bind:open={barOpen} title="Form" fullScreen>
    {@render form()}
    <StickyActionBar><Button data-testid="bar-save">Save</Button></StickyActionBar>
</Modal>
