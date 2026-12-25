<script lang="ts">
    import { goto, invalidate, pushState } from "$app/navigation";
    import { page } from "$app/state";

    import Button from "../../../../components/atoms/Button.svelte";
    import ColorPicker from "../../../../components/atoms/ColorPicker.svelte";
    import DateField from "../../../../components/atoms/DateField.svelte";
    import MonthField from "../../../../components/atoms/MonthField.svelte";
    import Select from "../../../../components/atoms/Select.svelte";
    import TimeField from "../../../../components/atoms/TimeField.svelte";
    import BottomSheet from "../../../../components/molecules/BottomSheet.svelte";
    import Combobox from "../../../../components/molecules/Combobox.svelte";
    import DateRangeField from "../../../../components/molecules/DateRangeField.svelte";
    import Dropdown from "../../../../components/molecules/Dropdown.svelte";
    import DropdownItem from "../../../../components/molecules/DropdownItem.svelte";
    import Modal from "../../../../components/molecules/Modal.svelte";
    import MultiSelect from "../../../../components/molecules/MultiSelect.svelte";
    import { createBackToClose } from "../../../../components/util/back-to-close.js";

    /** For playwright/back-to-close-pickers.spec.ts: `pickersFirst`, with everything that opens a list or a sheet of its own. */
    let { data } = $props();

    const push = () => pushState("", { ...page.state });
    let backs = $state(0);
    const sheet = createBackToClose({
        push,
        pickersFirst: true,
        onback: () => {
            backs += 1;
            // Right away, as an app may: nothing of the helper's may stop it.
            void invalidate("lab:pickers");
        },
    });
    const nested = createBackToClose({ push, pickersFirst: true });
    const plain = createBackToClose({ push });

    const fruit = [
        { value: "a", label: "Apple" },
        { value: "b", label: "Pear" },
    ];
    let kind = $state<string | undefined>("");
    let place = $state<string | undefined>("");
    let inner = $state<string | undefined>("");
    let many = $state<string[]>([]);
    let town = $state("");
    let day = $state("");
    let time = $state("");
    let month = $state("");
    let start = $state("");
    let end = $state("");
    let colour = $state("#336699");
    let menuOpen = $state(false);
    let menuSheetOpen = $state(false);
    /** Handed over one way: only `onclose` tells the page that it has closed. */
    let oneWay = $state(false);
</script>

<svelte:head>
    <title>Back to close, pickers first</title>
</svelte:head>

<main class="space-y-4 p-4" data-testid="pickers-lab">
    <h1 class="text-xl font-semibold text-headline">Back closes the picker first</h1>
    <p>Read: <output data-testid="read">{data.read}</output>. Backs: <output data-testid="backs">{backs}</output></p>
    <Button data-testid="open-sheet" onclick={() => (sheet.open = true)}>Open the sheet</Button>
    <Button
        data-testid="open-by-script"
        onclick={() => {
            sheet.open = true;
            menuOpen = true;
        }}>Open the sheet and its menu</Button
    >

    <BottomSheet bind:open={sheet.open} title="Sheet" snapPoints={["full"]} data-testid="outer">
        <div class="flex flex-col gap-3">
            <Select label="Kind" bind:value={kind} options={fruit} onchange={() => void invalidate("lab:pickers")} />
            <Select
                label="Place"
                bind:value={place}
                options={fruit}
                presentation="sheet"
                onchange={() => void goto("/chaos-lab/back-to-close/next?from=choice")}
            />
            <Dropdown bind:open={menuOpen}>
                {#snippet trigger(props)}
                    <Button {...props} variant="secondary" onclick={() => (menuOpen = !menuOpen)}>Menu</Button>
                {/snippet}
                <DropdownItem onclick={() => (menuOpen = false)}>Copy</DropdownItem>
                <DropdownItem
                    onclick={() => {
                        menuOpen = false;
                        sheet.open = false;
                    }}>Finish</DropdownItem
                >
                <DropdownItem
                    onclick={() => {
                        menuOpen = false;
                        nested.open = true;
                    }}>More</DropdownItem
                >
            </Dropdown>
            <Dropdown bind:open={menuSheetOpen} presentation="sheet">
                {#snippet trigger(props)}
                    <Button {...props} variant="secondary" onclick={() => (menuSheetOpen = !menuSheetOpen)}>Menu in a sheet</Button>
                {/snippet}
                <DropdownItem>Paste</DropdownItem>
            </Dropdown>
            <Dropdown open={oneWay} onclose={() => (oneWay = false)}>
                {#snippet trigger(props)}
                    <Button {...props} variant="secondary" onclick={() => (oneWay = !oneWay)}>One-way menu</Button>
                {/snippet}
                <DropdownItem>Rename</DropdownItem>
            </Dropdown>
            <Button data-testid="save" onclick={async () => { await sheet.close(); await invalidate("lab:pickers"); }}>Save</Button>
            <Button data-testid="shallow" onclick={() => pushState("", { step: 2 })}>Shallow entry</Button>
            <DateField label="Day" locale="en-GB" bind:value={day} />
            <TimeField label="Time" locale="en-GB" bind:value={time} />
            <MonthField label="Month" locale="en-GB" bind:value={month} />
            <DateRangeField label="Period" locale="en-GB" bind:start bind:end />
            <MultiSelect label="Many" bind:value={many} options={fruit} />
            <Combobox label="Town" bind:value={town} debounce={0} search={async () => [{ value: "1", label: "Oslo" }]} />
            <ColorPicker label="Colour" bind:value={colour} />
        </div>
    </BottomSheet>
    <Modal bind:open={nested.open} title="Nested" data-testid="nested">
        <Select label="Inner" bind:value={inner} options={fruit} />
    </Modal>
    <Button data-testid="open-plain" onclick={() => (plain.open = true)}>Open the plain one</Button>
    <Modal bind:open={plain.open} title="Plain" data-testid="plain">
        <Select label="Plain kind" options={fruit} />
    </Modal>
</main>
