<script lang="ts">
    import Search from "@lucide/svelte/icons/search";
    import Button from "../../components/atoms/Button.svelte";
    import DateField from "../../components/atoms/DateField.svelte";
    import IconButton from "../../components/atoms/IconButton.svelte";
    import Input from "../../components/atoms/Input.svelte";
    import Select from "../../components/atoms/Select.svelte";
    import ZabiSizeProvider from "../../components/atoms/ZabiSizeProvider.svelte";
    import SegmentedControl from "../../components/molecules/SegmentedControl.svelte";
    import type { SizeVariant } from "../../components/types/variants.js";

    interface Props {
        size?: SizeVariant;
        /** A provider of its own around the toolbar. */
        toolbar?: SizeVariant;
    }
    let { size, toolbar }: Props = $props();

    let view = $state("list");
</script>

<ZabiSizeProvider {size}>
    <div class="w-[360px] max-w-full space-y-4">
        <ZabiSizeProvider size={toolbar}>
            <div class="flex items-center gap-2">
                <SegmentedControl label="View" options={[{ value: "list", label: "List" }, { value: "map", label: "Map" }]} bind:value={view} />
                <Button variant="secondary">Filter</Button>
                <IconButton variant="ghost" label="Search"><Search size={20} aria-hidden="true" /></IconButton>
            </div>
        </ZabiSizeProvider>
        <Input label="Name" />
        <Select label="Pub" options={[{ value: "akkurat", label: "Akkurat" }, { value: "kvarnen", label: "Kvarnen" }]} />
        <DateField label="Date" locale="en" />
        <Button>Save</Button>
    </div>
</ZabiSizeProvider>
