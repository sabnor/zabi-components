<script lang="ts">
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import BarChart from "../../src/components/molecules/BarChart.svelte";
    import LineChart from "../../src/components/molecules/LineChart.svelte";
    import type { ZabiStrings } from "../../src/components/util/zabi-strings.js";

    let { strings, own = false }: { strings?: ZabiStrings; own?: boolean } = $props();
</script>

{#snippet all()}
    <LineChart
        label="Line"
        xTitle="Month"
        series={[{ name: "Cash", points: [3, 1, 2] }]}
        annotations={[{ index: 1, label: "Lowest" }]}
        noteTitle={own ? "Own note" : undefined}
        showTable
    />
    <BarChart
        label="Bars"
        categoryTitle="Post"
        valueTitle="Spent"
        data={[{ label: "A", value: 3, compare: 2, estimated: 1 }]}
        estimatedTitle={own ? "Own estimate" : undefined}
        compareTitle={own ? "Own comparison" : undefined}
        showTable
    />
{/snippet}

{#if strings}
    <ZabiStringsProvider {strings}>{@render all()}</ZabiStringsProvider>
{:else}
    {@render all()}
{/if}
