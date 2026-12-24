<script lang="ts">
    import { beforeNavigate, goto, invalidate, pushState } from "$app/navigation";
    import { page } from "$app/state";

    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";
    import { createBackToClose } from "../../../components/util/back-to-close.js";

    /**
     * For playwright/back-to-close.spec.ts: `createBackToClose` with
     * SvelteKit's own router. A sheet, a dialog opened over it, a second
     * dialog opened in its place, and every way out of the three.
     */
    let { data } = $props();

    const push = () => pushState("", { ...page.state });
    let backs = $state(0);
    const sheet = createBackToClose({ push, onback: () => (backs += 1) });
    const nested = createBackToClose({ push });
    const other = createBackToClose({ push });

    let refuse = $state(false);
    let asked = $state(0);
    let last = $state("none");
    let navigations = $state(0);
    let name = $state("");

    beforeNavigate(() => {
        navigations += 1;
    });

    function mayClose() {
        asked += 1;
        return !refuse;
    }

    /** The order the guide gives: close, then read the data again. */
    async function save() {
        await sheet.close();
        await invalidate("lab:back-to-close");
    }

    // The example of the guide: a sheet that asks before it closes, and Back for both.
    const note = createBackToClose({ push });
    const question = createBackToClose({ push, onback: () => answer(false) });
    let text = $state("");
    let answer: (leave: boolean) => void = () => {};

    function mayLeave() {
        if (!text) return true;
        question.open = true;
        return new Promise<boolean>((resolve) => (answer = resolve));
    }

    async function closeAndGo() {
        await sheet.close();
        await goto("/chaos-lab/back-to-close/next?from=goto");
    }
</script>

<svelte:head>
    <title>Back to close lab</title>
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-4" data-testid="back-lab">
    <h1 class="text-xl font-semibold text-headline">Back closes the overlay</h1>
    <p class="text-sm text-description">
        Read: <output data-testid="read">{data.read}</output>. Last close: <output data-testid="last">{last}</output>. Asked:
        <output data-testid="asked">{asked}</output>. Navigations: <output data-testid="navigations">{navigations}</output>. State:
        <output data-testid="page-state">{JSON.stringify(page.state)}</output>
        Closed by Back: <output data-testid="backs">{backs}</output>
    </p>
    <nav class="flex gap-4" aria-label="Lab">
        <a class="underline" href="?p=1" data-testid="to-p1">Page 1</a>
        <a class="underline" href="?p=2" data-testid="to-p2">Page 2</a>
        <a class="underline" href="/chaos-lab/back-to-close/form" data-testid="to-form">The form</a>
    </nav>
    <div class="h-[900px] rounded-card border border-border p-4 text-body">A long page.</div>
    <Button data-testid="open-sheet" onclick={() => (sheet.open = true)}>Open the sheet</Button>
    <Button data-testid="push-state" variant="secondary" onclick={() => pushState("", { tab: "two" })}>Shallow entry</Button>
    <div id="place" class="h-[900px] rounded-card border border-border p-4 text-body">More of it.</div>

    <BottomSheet
        bind:open={sheet.open}
        title="Sheet"
        snapPoints={["full"]}
        onbeforeclose={mayClose}
        onclose={({ reason }) => (last = reason)}
        data-testid="sheet"
    >
        <div class="flex flex-col items-start gap-3">
            <Input label="Name" bind:value={name} data-testid="name" />
            <Button data-testid="open-nested" onclick={() => (nested.open = true)}>Open a dialog over it</Button>
            <Button
                data-testid="swap"
                onclick={() => {
                    sheet.open = false;
                    other.open = true;
                }}>Open another in its place</Button
            >
            <Button data-testid="close-both" onclick={() => (sheet.open = false)}>Done</Button>
            <Button data-testid="save" onclick={save}>Save</Button>
            <Button data-testid="shallow-inside" onclick={() => pushState("", { step: 2 })}>Shallow entry</Button>
            <Button data-testid="close-and-go" onclick={closeAndGo}>Close, then go to the next page</Button>
            <Button data-testid="refuse" onclick={() => (refuse = true)}>Refuse to close</Button>
            <Button data-testid="invalidate" onclick={() => invalidate("lab:back-to-close")}>Read the data again</Button>
            <a class="underline" href="/chaos-lab/back-to-close/next?from=link" data-testid="link">Next page</a>
            <a class="underline" href="#place" data-testid="link-hash">A place on this page</a>
        </div>
    </BottomSheet>

    <Modal bind:open={nested.open} title="Nested" data-testid="nested">
        <Button
            data-testid="nested-close-both"
            onclick={() => {
                refuse = false;
                nested.open = false;
                sheet.open = false;
            }}>Close both</Button
        >
    </Modal>
    <Button data-testid="open-note" onclick={() => (note.open = true)}>Write a note</Button>
    <BottomSheet
        bind:open={note.open}
        title="Note"
        initialFocus="input"
        onbeforeclose={mayLeave}
        onclose={async ({ reason }) => {
            last = reason;
            text = "";
            await note.close();
            await invalidate("lab:back-to-close");
        }}
        data-testid="note"
    >
        <Input label="Text" bind:value={text} />
    </BottomSheet>
    <ConfirmDialog
        bind:open={question.open}
        title="Leave without saving?"
        message="What you typed is lost."
        confirmLabel="Leave"
        cancelLabel="Keep writing"
        confirmVariant="ghost"
        cancelVariant="primary"
        onconfirm={() => answer(true)}
        oncancel={() => answer(false)}
    />
    <Modal bind:open={other.open} title="Other" data-testid="other">In place of the sheet.</Modal>
</main>
