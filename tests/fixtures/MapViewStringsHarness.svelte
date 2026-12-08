<script lang="ts">
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import MapView from "../../src/components/molecules/MapView.svelte";
    import type { MapPoint, MapViewStrings } from "../../src/components/util/map-view";
    import type { ZabiStrings } from "../../src/components/util/zabi-strings";

    /** A MapView under an app's words, for map-view.test.ts: `load` is its stand-in for the library. */
    interface Props {
        words?: ZabiStrings;
        strings?: Partial<MapViewStrings>;
        points: MapPoint[];
        viewer?: { lng: number; lat: number };
        load: () => Promise<any>;
    }

    let { words = {}, strings, points, viewer, load }: Props = $props();
</script>

<ZabiStringsProvider strings={words}>
    <MapView {points} {viewer} {strings} styleLight="light.json" {load} data-testid="map" />
</ZabiStringsProvider>
