<script lang="ts">
    import Card from "../../../components/atoms/Card.svelte";
    import BarChart from "../../../components/molecules/BarChart.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const rounds = [
        { label: "R1", value: 7 },
        { label: "R2", value: 9 },
        { label: "R3", value: 4 },
        { label: "R4", value: 8 },
    ];
</script>

<div class="w-full">
    {#if exampleIndex === 0}
        <BarChart
            label="Poäng per runda"
            categoryTitle="Runda"
            valueTitle="Poäng"
            data={[
                { label: "R1", value: 7 },
                { label: "R2", value: 9 },
                { label: "R3", value: 4 },
                { label: "R4", value: 8 },
            ]}
            yMax={10}
        />
    {:else if exampleIndex === 2}
        <Card tone="tint">
            <div class="grid gap-6 md:grid-cols-2">
                <BarChart label="Utan glas" data={rounds} yMax={10} height={200} />
                <BarChart glass label="Med glas" data={rounds} yMax={10} height={200} />
            </div>
        </Card>
    {:else if exampleIndex === 3}
        <div class="grid gap-6 md:grid-cols-2">
            <BarChart label="Glas" data={rounds} yMax={10} height={200} />
            <div data-materials="opaque">
                <BarChart label="Platt" data={rounds} yMax={10} height={200} />
            </div>
        </div>
    {:else if exampleIndex === 4}
        <BarChart
            orientation="horizontal"
            label="Utfall mot budget"
            categoryTitle="Post"
            valueTitle="Utfall"
            compareTitle="Förra månaden"
            yFormat="percent"
            baseline={{ value: 100, label: "Budget" }}
            data={[
                { label: "Mat och hushåll", value: 112, compare: 104 },
                { label: "Resor till och från jobbet", value: 86, compare: 95 },
                { label: "Nöjen", value: 100, compare: 120 },
                { label: "El och värme", value: 93, compare: 90 },
            ]}
            showTable
        />
    {:else if exampleIndex === 5}
        <BarChart
            label="Poäng mot snittet"
            categoryTitle="Runda"
            valueTitle="Poäng"
            compareTitle="Mål"
            baseline={{ value: 6, label: "Snitt" }}
            data={[
                { label: "R1", value: 7, compare: 8 },
                { label: "R2", value: 9, compare: 8 },
                { label: "R3", value: 4, compare: 6 },
                { label: "R4", value: 8, compare: 7 },
            ]}
        />
    {:else if exampleIndex === 6}
        <BarChart
            label="Sålda biljetter per dag"
            categoryTitle="Dag"
            valueTitle="Biljetter"
            estimatedTitle="Varav prognos"
            data={[
                { label: "Mån", value: 12 },
                { label: "Tis", value: 18 },
                { label: "Ons", value: 15, estimated: 6 },
                { label: "Tors", value: 22, estimated: 22 },
                { label: "Fre", value: 19, estimated: 19 },
            ]}
            showTable
        />
    {:else}
        <BarChart
            label="Spelade per dag"
            categoryTitle="Dag"
            valueTitle="Spelade"
            data={[
                { label: "Mån", value: 12 },
                { label: "Tis", value: 18 },
                { label: "Ons", value: 9 },
                { label: "Tors", value: 22 },
                { label: "Fre", value: 15 },
            ]}
        />
    {/if}
</div>
