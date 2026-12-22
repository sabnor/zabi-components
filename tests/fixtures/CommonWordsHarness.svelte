<script lang="ts">
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import BarChart from "../../src/components/molecules/BarChart.svelte";
    import PieChart from "../../src/components/molecules/PieChart.svelte";
    import SidebarAccountPanel from "../../src/components/organisms/SidebarAccountPanel.svelte";
    import type { ZabiStrings } from "../../src/components/util/zabi-strings.js";

    let { strings, own = false }: { strings?: ZabiStrings; own?: boolean } = $props();
    const data = [
        { label: "A", value: 1 },
        { label: "B", value: 3 },
    ];
</script>

{#snippet all()}
    <BarChart label="Bars" {data} showTable categoryTitle={own ? "Own category" : undefined} />
    <PieChart label="Pie" {data} showTable shareTitle={own ? "Own share" : undefined} />
    <SidebarAccountPanel profileName="Ada" logoutLabel={own ? "Own sign out" : undefined} />
{/snippet}

{#if strings}
    <ZabiStringsProvider {strings}>{@render all()}</ZabiStringsProvider>
{:else}
    {@render all()}
{/if}
