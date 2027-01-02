<script lang="ts">
    import { pushState } from "$app/navigation";
    import { page } from "$app/state";

    import Button from "../../../../components/atoms/Button.svelte";
    import DateField from "../../../../components/atoms/DateField.svelte";
    import Input from "../../../../components/atoms/Input.svelte";
    import Select from "../../../../components/atoms/Select.svelte";
    import BottomSheet from "../../../../components/molecules/BottomSheet.svelte";
    import Dropdown from "../../../../components/molecules/Dropdown.svelte";
    import DropdownItem from "../../../../components/molecules/DropdownItem.svelte";
    import Modal from "../../../../components/molecules/Modal.svelte";
    import { createBackToClose } from "../../../../components/util/back-to-close.js";

    /** For playwright/back-to-close.spec.ts: Back with a list, a date sheet or a menu open inside the overlay. */
    const push = () => pushState("", { ...page.state });
    const sheet = createBackToClose({ push });
    const modal = createBackToClose({ push });
    /** A menu that has an entry of its own. */
    const menu = createBackToClose({ push });
    let menuOpen = $state(false);
    let menuSheetOpen = $state(false);
    let text = $state("");
    let choice = $state("");
    let date = $state("");
</script>

<svelte:head>
    <title>Back to close, a layer inside</title>
</svelte:head>

{#snippet fields()}
    <div class="flex flex-col gap-3">
        <Input label="Text" bind:value={text} />
        <Select label="Kind" bind:value={choice} options={[{ value: "a", label: "Apple" }, { value: "b", label: "Pear" }]} />
        <DateField label="Day" locale="en-GB" bind:value={date} />
        <Dropdown bind:open={menuOpen}>
            {#snippet trigger(props)}
                <Button {...props} variant="secondary" onclick={() => (menuOpen = !menuOpen)}>Menu</Button>
            {/snippet}
            <DropdownItem>Copy</DropdownItem>
        </Dropdown>
        <Dropdown bind:open={menuSheetOpen} presentation="sheet">
            {#snippet trigger(props)}
                <Button {...props} variant="secondary" onclick={() => (menuSheetOpen = !menuSheetOpen)}>Menu in a sheet</Button>
            {/snippet}
            <DropdownItem>Copy</DropdownItem>
        </Dropdown>
        <Dropdown bind:open={menu.open}>
            {#snippet trigger(props)}
                <Button {...props} variant="secondary" onclick={() => (menu.open = !menu.open)}>Menu of its own</Button>
            {/snippet}
            <DropdownItem>Copy</DropdownItem>
        </Dropdown>
    </div>
{/snippet}

<main class="space-y-4 p-4" data-testid="inner-lab">
    <h1 class="text-xl font-semibold text-headline">A layer inside the overlay</h1>
    <Button data-testid="open-sheet" onclick={() => (sheet.open = true)}>Open the sheet</Button>
    <Button data-testid="open-modal" onclick={() => (modal.open = true)}>Open the modal</Button>
    <div class="h-[1200px] rounded-card border border-border p-4 text-body">A long page.</div>
    <BottomSheet bind:open={sheet.open} title="Sheet" snapPoints={["full"]} data-testid="outer">{@render fields()}</BottomSheet>
    <Modal bind:open={modal.open} title="Modal" data-testid="outer">{@render fields()}</Modal>
</main>
