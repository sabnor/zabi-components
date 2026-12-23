<script lang="ts">
    import type { ReturnFocusTarget } from "../../components/util/focus-utils.js";
    import { untrack } from 'svelte';
    import Modal from '../../components/molecules/Modal.svelte';
    import Button from '../../components/atoms/Button.svelte';
    import Checkbox from '../../components/atoms/Checkbox.svelte';

    interface Props {
        open?: boolean;
        title?: string;
        size?: 'sm' | 'md' | 'lg';
        portal?: boolean;
        dismissible?: boolean;
        fullScreen?: boolean | 'mobile';
        presentation?: 'auto' | 'dialog' | 'sheet';
        returnFocus?: ReturnFocusTarget;
    }

    let {
        open: initialOpen = true,
        title = 'Dialog title',
        size = 'md',
        portal = true,
        dismissible = true,
        fullScreen = false,
        presentation = 'dialog',
        returnFocus = undefined,
    }: Props = $props();

    // Initial value only; the effect below syncs later prop changes.
    let isOpen = $state(untrack(() => initialOpen));

    $effect(() => {
        isOpen = initialOpen;
    });

    let item1Checked = $state(true);
    let item2Checked = $state(true);
    let item3Checked = $state(true);

    /** What last closed the modal, shown under the reopen button. */
    let lastClose = $state('');

    function handleClose() {
        isOpen = false;
    }
</script>

{#if !isOpen}
    <div class="space-y-2 p-6">
        <Button size="sm" text="Open modal" onclick={() => (isOpen = true)} />
        {#if lastClose}
            <p class="text-sm text-description">Closed by: {lastClose}</p>
        {/if}
        {#if returnFocus}
            <a id="modal-story-target" href="#modal-story-target" class="focus-ring rounded-control text-sm text-body underline">
                Where focus goes on close
            </a>
        {/if}
    </div>
{/if}

<Modal
    bind:open={isOpen}
    {title}
    {size}
    {portal}
    {dismissible}
    {fullScreen}
    {presentation}
    {returnFocus}
    onclose={({ reason }) => (lastClose = reason)}
>
    <p class="mb-4 text-sm leading-5 text-body">
        A dialog is a type of modal window that appears in front of app content
        to provide critical information, or prompt for a decision to be made.
    </p>
    <div class="space-y-0">
        <div class="flex items-center justify-between border-b border-border py-2">
            <div class="flex items-center gap-3">
                <div
                    class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100"
                >
                    <span class="font-medium text-brand-800">A</span>
                </div>
                <span class="text-sm text-body">List item</span>
            </div>
            <div class="flex items-center gap-3">
                <span class="text-sm text-body">100+</span>
                <Checkbox bind:checked={item1Checked} label="" />
            </div>
        </div>
        <div class="flex items-center justify-between border-b border-border py-2">
            <div class="flex items-center gap-3">
                <div
                    class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100"
                >
                    <span class="font-medium text-brand-800">B</span>
                </div>
                <span class="text-sm text-body">List item</span>
            </div>
            <div class="flex items-center gap-3">
                <span class="text-sm text-body">100+</span>
                <Checkbox bind:checked={item2Checked} label="" />
            </div>
        </div>
        <div class="flex items-center justify-between py-2">
            <div class="flex items-center gap-3">
                <div
                    class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100"
                >
                    <span class="font-medium text-brand-800">C</span>
                </div>
                <span class="text-sm text-body">List item</span>
            </div>
            <div class="flex items-center gap-3">
                <span class="text-sm text-body">100+</span>
                <Checkbox bind:checked={item3Checked} label="" />
            </div>
        </div>
    </div>

    {#snippet footer()}
        <Button variant="ghost" size="sm" text="Action 2" onclick={handleClose} />
        <Button variant="ghost" size="sm" text="Action 1" onclick={handleClose} />
    {/snippet}
</Modal>
