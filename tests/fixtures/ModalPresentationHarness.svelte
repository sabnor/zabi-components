<script lang="ts">
    import Modal from "../../src/components/molecules/Modal.svelte";
    import type { ModalCloseReason, ModalPresentation } from "../../src/components/util/modal.js";

    /** A short form in a Modal: a dialog on a desktop, a sheet on a phone. */
    interface Props {
        presentation?: ModalPresentation;
        initialOpen?: boolean;
        dismissible?: boolean;
        fullScreen?: boolean | "mobile";
        showClose?: boolean;
        portal?: boolean;
        title?: string;
        role?: "dialog" | "alertdialog";
        withTitleContent?: boolean;
        onclose?: (detail: { reason: ModalCloseReason }) => void;
        onkeydown?: (event: Event) => void;
    }
    let {
        presentation = undefined,
        initialOpen = false,
        dismissible = true,
        fullScreen = false,
        showClose = true,
        portal = undefined,
        title = "Rename trip",
        role = undefined,
        withTitleContent = false,
        onclose,
        onkeydown,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let isOpen = $state(initialOpen);
</script>

<button type="button" data-testid="opener" onclick={() => (isOpen = true)}>Rename</button>
<p data-testid="state">{isOpen ? "open" : "closed"}</p>

{#snippet richTitle()}
    Rename <bdi translate="no">Lisboa</bdi>
{/snippet}

<Modal
    bind:open={isOpen}
    {title}
    titleContent={withTitleContent ? richTitle : undefined}
    description="The new name shows everywhere."
    {presentation}
    {dismissible}
    {fullScreen}
    {showClose}
    {portal}
    {role}
    {onclose}
    {onkeydown}
    class="extra-class"
    data-testid="panel"
    data-kind="rename"
    initialFocus="#trip-name"
>
    <label for="trip-name">Name</label>
    <input id="trip-name" data-testid="name" />
    {#snippet footer()}
        <button type="button" data-testid="cancel" onclick={() => (isOpen = false)}>Cancel</button>
        <button type="button" data-testid="save" onclick={() => (isOpen = false)}>Save</button>
    {/snippet}
</Modal>
