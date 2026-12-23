<script lang="ts">
    import BarChart from "../../../components/molecules/BarChart.svelte";
    import LineChart from "../../../components/molecules/LineChart.svelte";

    /**
     * The charts for playwright/charts-additions.spec.ts: what 10.0 added to
     * LineChart (a reference line, a dashed series, a text on a point) and to
     * BarChart (lying bars, a baseline, a second value), each at the width of
     * the page and once more in a right-to-left block.
     */
    const months = ["Mar", "Apr", "Maj", "Jun", "Jul"];
    const cash = [
        { name: "Väntat", points: [82000, 61000, 14200, 38000, 70000] },
        { name: "Sämsta fall", points: [82000, 52000, 30000, 21000, 44000], dashed: true },
    ];
    const budget = [
        { label: "Mat och hushåll", value: 112, compare: 104 },
        { label: "Resor till och från jobbet, med buss och tåg och ibland taxi hem på natten", value: 86, compare: 95 },
        { label: "Nöjen", value: 100, compare: 120 },
        { label: "El och värme", value: 93, compare: 90 },
    ];
</script>

<svelte:head>
    <title>Charts lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-8 p-4">
    <h1 class="text-headline text-lg font-semibold">Charts lab</h1>

    <section data-lab="line">
        <LineChart
            label="Kassa per månad"
            xTitle="Månad"
            xLabels={months}
            series={cash}
            references={[{ value: 50000, label: "Golv" }]}
            annotations={[{ series: "Väntat", index: 2, label: "Lägst, 25 maj" }]}
            locale="sv"
        />
    </section>

    <!-- Texts on the first and the last point, and a level at the very top of the axis. -->
    <section data-lab="line-edges">
        <LineChart
            label="Kassa, kanterna"
            xLabels={months}
            series={[cash[0]]}
            yMin={0}
            yMax={100000}
            references={[{ value: 100000, label: "Tak" }]}
            annotations={[
                { index: 0, label: "Första dagen i prognosen" },
                { index: 4, label: "Sista dagen i prognosen" },
            ]}
            locale="sv"
        />
    </section>

    <section data-lab="bar">
        <BarChart
            orientation="horizontal"
            label="Utfall mot budget"
            categoryTitle="Post"
            valueTitle="Utfall"
            compareTitle="Förra månaden"
            yFormat="percent"
            baseline={{ value: 100, label: "Budget" }}
            data={budget}
            locale="sv"
        />
    </section>

    <section data-lab="bar-rtl" dir="rtl">
        <BarChart
            orientation="horizontal"
            label="Utfall mot budget"
            compareTitle="Förra månaden"
            yFormat="percent"
            baseline={{ value: 100, label: "Budget" }}
            data={budget}
            locale="sv"
        />
    </section>

    <section data-lab="bar-upright">
        <BarChart
            label="Poäng mot snittet"
            compareTitle="Mål"
            baseline={{ value: 6, label: "Snitt" }}
            data={[
                { label: "R1", value: 7, compare: 8 },
                { label: "R2", value: 9, compare: 8 },
                { label: "R3", value: 4, compare: 6 },
                { label: "R4", value: 8, compare: 7 },
            ]}
            locale="sv"
        />
    </section>

    <section data-lab="line-rtl" dir="rtl">
        <LineChart
            label="Kassa per månad"
            xLabels={months}
            series={[cash[0]]}
            references={[{ value: 50000, label: "Golv" }]}
            annotations={[{ index: 4, label: "Sista dagen i prognosen" }]}
            locale="sv"
        />
    </section>
</main>
