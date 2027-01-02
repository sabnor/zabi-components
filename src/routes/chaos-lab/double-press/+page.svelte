<script lang="ts">
    import { page } from "$app/state";

    import Button from "../../../components/atoms/Button.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import type { ConfirmDialogVariant } from "../../../components/util/confirm-dialog.js";

    /** For playwright/confirm-dialog-double-press.spec.ts: an opener where the dialog's confirm button lands, and one elsewhere. */
    const variant = $derived((page.url.searchParams.get("variant") ?? "danger") as ConfirmDialogVariant);
    /** The dialog is there only while it is open. */
    const mounted = $derived(page.url.searchParams.has("if"));

    /** How long the opener waits for something before it opens the dialog. */
    const wait = $derived(Number(page.url.searchParams.get("wait") ?? 0));

    let open = $state(false);
    let confirmed = $state(0);
    let cancelled = $state(0);

    async function ask() {
        if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
        open = true;
    }
</script>

<svelte:head>
    <title>Double press</title>
</svelte:head>

{#snippet dialog()}
    <ConfirmDialog
        bind:open
        {variant}
        title="Delete this note?"
        message="It cannot be brought back."
        confirmLabel="Delete"
        onconfirm={() => {
            confirmed += 1;
        }}
        oncancel={() => (cancelled += 1)}
    />
{/snippet}

<main class="space-y-4 p-4">
    <h1 class="text-xl font-semibold text-headline">A double press on what opens a question</h1>
    <p class="text-sm text-description">
        Confirmed: <output data-testid="confirmed">{confirmed}</output>. Cancelled: <output data-testid="cancelled">{cancelled}</output>
    </p>
    <Button data-testid="elsewhere" onclick={() => (open = true)}>Delete</Button>
    <div class="fixed inset-x-0 bottom-0">
        <Button data-testid="same-spot" fullWidth class="h-[70dvh]" onclick={ask}>Delete this note</Button>
    </div>
</main>

{#if !mounted}
    {@render dialog()}
{:else if open}
    {@render dialog()}
{/if}
