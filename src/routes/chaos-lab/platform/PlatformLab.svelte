<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import CodeBlock from "../../../components/atoms/CodeBlock.svelte";
    import CopyButton from "../../../components/atoms/CopyButton.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";
    import PullToRefresh from "../../../components/molecules/PullToRefresh.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import SwipeableListItem from "../../../components/molecules/SwipeableListItem.svelte";

    /** Everything a ZabiPlatformProvider reaches, for playwright/platform.spec.ts and tests/platform.test.ts. */
    let on = $state(false);
    let view = $state("list");
    let modalOpen = $state(false);
    let dangerOpen = $state(false);
    let infoOpen = $state(false);
    let ran = $state("nothing");
</script>

<div class="space-y-4">
    <PullToRefresh data-testid="pull" onrefresh={() => {}}>
        <div class="rounded-container border border-border bg-surface-raised">
            <SwipeableListItem
                actions={[
                    { id: "archive", label: "Archive", onselect: () => (ran = "archive") },
                    { id: "delete", label: "Delete", tone: "danger", onselect: () => (ran = "delete") },
                ]}
            >
                <p class="p-4 text-body">Pull here, or swipe the row</p>
            </SwipeableListItem>
        </div>
    </PullToRefresh>
    <p class="text-sm text-description" data-testid="ran">{ran}</p>

    <Toggle label="Reminders" bind:checked={on} />
    <Toggle label="Not available" disabled />
    <SegmentedControl label="View" options={[{ value: "list", label: "List" }, { value: "map", label: "Map" }]} bind:value={view} />
    <div class="flex flex-wrap gap-2">
        <Button variant="secondary" onclick={() => { on = !on; view = view === "list" ? "map" : "list"; }}>Change both from code</Button>
        <CopyButton value="7F3K" copyLabel="Copy the code" showLabel />
    </div>
    <CodeBlock code="npm i" language="bash" />

    <div class="flex flex-wrap gap-2">
        <Button variant="secondary" href="https://outside.example/page?a=1#b" data-testid="outside">Outside</Button>
        <Button variant="secondary" href="https://outside.example/new" target="_blank" data-testid="outside-blank">Outside, new window</Button>
        <a class="text-link underline" href="https://outside.example/plain" data-testid="plain"><span>A link of the app</span></a>
        <a class="text-link underline" href="https://outside.example/refused" data-testid="refused" onclick={(event) => event.preventDefault()}>Refused by the app</a>
        <a class="text-link underline" href="https://outside.example/file" download data-testid="download">Download</a>
        <a class="text-link underline" href="mailto:someone@outside.example" data-testid="mail">Mail</a>
        <a class="text-link underline" href="/chaos-lab/platform/next" data-testid="inside">Inside</a>
    </div>

    <div class="flex flex-wrap gap-2">
        <Button variant="secondary" onclick={() => (modalOpen = true)}>Open a dialog</Button>
        <Button variant="danger" onclick={() => (dangerOpen = true)}>Delete…</Button>
        <Button variant="secondary" onclick={() => (infoOpen = true)}>Ask…</Button>
    </div>
    <Modal bind:open={modalOpen} title="A dialog in body">
        <Toggle label="In the dialog" />
        <a class="text-link underline" href="https://outside.example/dialog" data-testid="dialog-outside">Outside</a>
        <a class="text-link underline" href="https://outside.example/refused" data-testid="dialog-refused" onclick={(event) => event.preventDefault()}>Refused</a>
    </Modal>
    <ConfirmDialog bind:open={dangerOpen} variant="danger" title="Delete the list?" confirmLabel="Delete it" />
    <ConfirmDialog bind:open={infoOpen} title="Send the list?" confirmLabel="Send it" />
</div>
