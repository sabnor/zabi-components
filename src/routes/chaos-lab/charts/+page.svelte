<script lang="ts">
    import BarChart from "../../../components/molecules/BarChart.svelte";
    import LineChart from "../../../components/molecules/LineChart.svelte";

    /**
     * The charts for playwright/charts-additions.spec.ts: what 10.0 added to
     * LineChart (a reference line, a dashed series, a text on a point) and to
     * BarChart (lying bars, a baseline, a second value, an estimated part), each at the width of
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
    const tickets = [
        { label: "Mån", value: 12 },
        { label: "Tis", value: 18, estimated: 6 },
        { label: "Ons", value: 15, estimated: 15, color: "accent" },
        { label: "Tors", value: -8, estimated: -4, color: "success" },
    ];
    /** Past the budget by measure and estimate, by the estimate alone, and under it. */
    const forecast = [
        { label: "Mat och hushåll", value: 130, estimated: 10, compare: 104 },
        { label: "Nöjen", value: 120, estimated: 40 },
        { label: "El och värme", value: 80, estimated: 30, compare: 90 },
        { label: "Resor", value: 86, compare: 95 },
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

    <!-- A second value a hair over its bar, where the number is: the number goes over the mark. -->
    <section data-lab="bar-upright-near">
        <BarChart
            label="Poäng mot målet"
            compareTitle="Mål"
            data={[
                { label: "R1", value: 70, compare: 73 },
                { label: "R2", value: 90, compare: 60 },
                { label: "R3", value: 40, compare: 42 },
            ]}
            locale="sv"
        />
    </section>

    <section data-lab="bar-upright-rtl" dir="rtl">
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

    <!-- Two long texts on points next to each other, at about the same height. -->
    <section data-lab="line-crowded">
        <LineChart
            label="Kassa, två texter bredvid varandra"
            xLabels={months}
            series={[{ name: "Väntat", points: [60000, 30000, 31000, 60000, 70000] }]}
            yMin={0}
            yMax={100000}
            annotations={[
                { index: 1, label: "Hyran dras den 28 april" },
                { index: 2, label: "Lägst i prognosen, 25 maj" },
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

    <!-- Bars with an estimated part: some, all and none of the bar, over and under zero, and from a baseline. -->
    <section data-lab="bar-estimate">
        <BarChart
            label="Sålda biljetter"
            estimatedTitle="Varav prognos"
            data={tickets}
            locale="sv"
        />
    </section>

    <section data-lab="bar-estimate-lying">
        <BarChart
            orientation="horizontal"
            label="Utfall mot budget, med prognos"
            estimatedTitle="Varav prognos"
            compareTitle="Förra månaden"
            baseline={{ value: 100, label: "Budget" }}
            data={forecast}
            locale="sv"
        />
    </section>

    <section data-lab="bar-estimate-rtl" dir="rtl">
        <BarChart
            orientation="horizontal"
            label="Utfall mot budget, med prognos"
            estimatedTitle="Varav prognos"
            compareTitle="Förra månaden"
            baseline={{ value: 100, label: "Budget" }}
            data={forecast}
            locale="sv"
        />
    </section>
</main>
