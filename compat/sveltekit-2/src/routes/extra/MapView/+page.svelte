<script lang="ts">
    import { MapView, type MapPoint, type MapViewStatus } from "zabi-components/map";

    /**
     * No tile host: the style is an object with one background layer, so the page asks the network for
     * nothing. MapLibre 6 keeps its worker in a file of its own, which the docs of MapView say to hand to the
     * library; MapLibre 5 has no such file, so it is looked for instead of imported by name.
     */
    const workers = import.meta.glob("/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", { query: "?url", import: "default" });
    const load = async () => {
        const library = await import("maplibre-gl");
        const worker = Object.values(workers)[0];
        if (worker && "setWorkerUrl" in library) (library as { setWorkerUrl(url: string): void }).setWorkerUrl((await worker()) as string);
        return library;
    };

    const style = {
        version: 8,
        sources: {},
        layers: [{ id: "background", type: "background", paint: { "background-color": "#dfe7ee" } }],
    };

    const points: MapPoint[] = [
        { id: "crown", label: "The Crown", lng: 18.07, lat: 59.33 },
        { id: "bishops", label: "The Bishops Arms", lng: 18.06, lat: 59.34, checked: true },
    ];

    let status = $state<MapViewStatus | undefined>(undefined);
    let pressed = $state("");
</script>

<svelte:head><title>MapView</title></svelte:head>

<div class="h-80">
    <MapView
        {points}
        styleLight={style}
        {load}
        bind:status
        attribution="No tiles"
        aria-label="Pubs"
        onpointpress={(point) => (pressed = String(point.id))}
        data-testid="map"
    />
</div>
<p>status <output data-testid="map-status">{status}</output></p>
<p>pressed <output data-testid="map-pressed">{pressed}</output></p>
