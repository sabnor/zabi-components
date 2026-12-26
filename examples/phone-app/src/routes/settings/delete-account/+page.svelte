<script lang="ts">
    import { Alert, Button, ConfirmDialog, pushToast } from "zabi-components";
    import { goto } from "$app/navigation";
    import { deleteAccount, forgetAccount, session } from "#lib/account.svelte.ts";

    // As it was when the page opened: it is cleared before the page has gone.
    const account = session.account;

    let asking = $state(false);
    let failed = $state(false);

    async function remove() {
        failed = false;
        // A rejection keeps the dialog open and goes to `onerror`.
        await deleteAccount();
        // Before leaving, so the next page draws nothing of the account.
        forgetAccount();
        await goto("/", { replace: true });
        pushToast({ type: "success", message: "Your account has been deleted" });
    }
</script>

{#if account}
    <div class="flex flex-col gap-3 text-body">
        <p>This deletes the account {account.email} and everything in it:</p>
        <ul class="list-disc space-y-1 ps-5">
            <li>your notes, on every device</li>
            <li>notes you have shared with others</li>
            <li>your name and email address</li>
        </ul>
        <p>The account is deleted at once, and you cannot get it back. We keep receipts for seven years, because the law says so.</p>
    </div>

    {#if account.hasSubscription}
        <Alert
            variant="warning"
            title="Your subscription goes on"
            message="Apple bills it, and deleting the account does not stop it. Cancel it first."
            live={false}
        />
        <Button variant="outline" href="https://apps.apple.com/account/subscriptions">Manage the subscription</Button>
    {/if}

    <Button variant="danger" onclick={() => (asking = true)}>Delete account…</Button>
{:else}
    <p class="text-body">You are not signed in, so there is no account to delete here.</p>
{/if}

<ConfirmDialog
    bind:open={asking}
    variant="danger"
    title="Delete your account?"
    message="Your notes are deleted now, on every device. You cannot get them back."
    confirmLabel="Delete account"
    cancelLabel="Keep account"
    onconfirm={remove}
    oncancel={() => (failed = false)}
    onerror={() => (failed = true)}
>
    {#if failed}
        <Alert variant="error" message="We could not confirm that your account was deleted. Check the connection and try again: it is safe to ask twice." />
    {/if}
</ConfirmDialog>
