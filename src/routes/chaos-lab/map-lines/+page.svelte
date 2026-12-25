<script lang="ts">
    import MapView from "../../../components/molecules/MapView.svelte";
    import type { MapLine, MapPoint } from "../../../components/util/map-view.js";

    /** As the "Setting up the map worker" guide does it. */
    async function load() {
        const [library, worker] = await Promise.all([
            import("maplibre-gl"),
            import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
        ]);
        library.setWorkerUrl(worker.default);
        return library;
    }

    /** A style of one plain colour: nothing is fetched. */
    const style = { version: 8 as const, sources: {}, layers: [{ id: "ground", type: "background" as const, paint: { "background-color": "#e5e7eb" } }] };
    const line = (id: string, coordinates: [number, number][]): MapLine => ({ id, coordinates, color: "#b91c1c", width: 6 });
    const point = (id: string, lng: number, lat: number): MapPoint => ({ id, lng, lat, label: id });

    const route = line("route", [[18, 59.3], [18.05, 59.32], [18.1, 59.35]]);
    const cases: { name: string; points: MapPoint[]; lines: MapLine[] }[] = [
        { name: "lines", points: [], lines: [route] },
        { name: "both", points: [point("Harbour", 18.3, 59.3)], lines: [route] },
        { name: "past-180", points: [], lines: [line("sea", [[178, -18], [182, -15]])] },
        { name: "split-at-180", points: [], lines: [line("west", [[178, -18], [180, -16.5]]), line("east", [[-180, -16.5], [-178, -15]])] },
        { name: "point-at-180", points: [point("Island", -179, -17)], lines: [line("sea", [[176, -18], [181, -15]])] },
        { name: "one-point", points: [], lines: [line("start", [[18, 59.3]]), line("none", [])] },
        { name: "nothing", points: [], lines: [] },
        { name: "long-way", points: [], lines: [line("sea", [[178, -18], [-178, -15]])] },
    ];
    let shown = $state(cases.map((entry) => entry.lines));
    let zooms = $state<Record<string, number>>({});
    let places = $state<Record<string, string>>({});
    const later = line("later", [[10, 50], [11, 51]]);
</script>

<svelte:head><title>MapView: the fit counts lines</title></svelte:head>

<main class="grid gap-4 p-4">
    <h1 class="text-xl">MapView: the fit counts lines</h1>
    {#each cases as entry, index (entry.name)}
        <section>
            <h2>{entry.name}</h2>
            <button type="button" data-testid="change-{entry.name}" onclick={() => (shown[index] = [later])}>Other lines</button>
            <output data-testid="at-{entry.name}">{places[entry.name]}</output>
            <div class="h-64 w-96">
                <MapView
                    points={entry.points}
                    lines={shown[index]}
                    {load}
                    styleLight={style}
                    data-testid="map-{entry.name}"
                    onmove={({ center, zoom }) => (places[entry.name] = `${center.lng.toFixed(2)} ${center.lat.toFixed(2)} ${zoom.toFixed(2)}`)}
                />
            </div>
        </section>
    {/each}
</main>
