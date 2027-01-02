<script lang="ts">
    import { enhance } from "$app/forms";
    import { pushState } from "$app/navigation";
    import { page } from "$app/state";

    import Button from "../../../../components/atoms/Button.svelte";
    import Input from "../../../../components/atoms/Input.svelte";
    import BottomSheet from "../../../../components/molecules/BottomSheet.svelte";
    import { createBackToClose } from "../../../../components/util/back-to-close.js";

    /** For playwright/back-to-close.spec.ts: the form of the guide on overlays, with an action that answers. */
    let { data, form } = $props();

    const sheet = createBackToClose({ push: () => pushState("", { ...page.state }) });
</script>

<svelte:head>
    <title>Back to close, a form</title>
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-4" data-testid="form-lab">
    <h1 class="text-xl font-semibold text-headline">A form in a sheet</h1>
    <p class="text-sm text-description">
        Read: <output data-testid="form-read">{data.read}</output>. Saved: <output data-testid="form-saved">{form?.saved}</output>
    </p>
    <Button data-testid="open-form" onclick={() => (sheet.open = true)}>Write a note</Button>

    <BottomSheet bind:open={sheet.open} title="Note" initialFocus="input" data-testid="form-sheet">
        <form
            method="POST"
            class="space-y-3"
            use:enhance={() =>
                async ({ result, update }) => {
                    if (result.type === "success" || result.type === "redirect") await sheet.close();
                    await update();
                }}
        >
            <Input label="Note" name="note" error={form?.problem} />
            <Button type="submit">Save</Button>
        </form>
    </BottomSheet>
</main>
