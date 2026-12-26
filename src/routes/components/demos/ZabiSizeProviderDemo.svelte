<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import ZabiSizeProvider from "../../../components/atoms/ZabiSizeProvider.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const pubs = [
        { value: "akkurat", label: "Akkurat" },
        { value: "kvarnen", label: "Kvarnen" },
    ];
    const views = [
        { value: "list", label: "List" },
        { value: "map", label: "Map" },
    ];
    let pub = $state<string | number | undefined>(undefined);
    let view = $state("list");
</script>

{#if exampleIndex === 0}
    <!-- No control in here has a size. -->
    <ZabiSizeProvider size="lg">
        <div class="w-full max-w-lg space-y-4">
            <Input label="Name" />
            <Select label="Pub" options={pubs} bind:value={pub} />
            <div class="flex flex-wrap gap-2">
                <Button variant="secondary">Cancel</Button>
                <Button>Save</Button>
            </div>
        </div>
    </ZabiSizeProvider>
{:else}
    <ZabiSizeProvider size="lg">
        <div class="w-full max-w-lg space-y-4">
            <Input label="Search" type="search" />
            <ZabiSizeProvider size="sm">
                <div class="flex flex-wrap items-center gap-2">
                    <SegmentedControl label="View" options={views} bind:value={view} />
                    <Button variant="secondary">Filter</Button>
                    <Button size="md">New</Button>
                </div>
            </ZabiSizeProvider>
        </div>
    </ZabiSizeProvider>
{/if}
