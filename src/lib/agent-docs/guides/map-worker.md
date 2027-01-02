# Setting up the map worker

[MapView](component:MapView) draws with `maplibre-gl`, which your app installs. MapLibre 6 reads map data in a web worker, and the worker is a file of its own. A bundler does not know about that file: the app has to say where it is. This guide does that in SvelteKit with Vite.

It was run with SvelteKit 3, Vite 8 and MapLibre 6.12.0 and 6.23.1 in Chromium, with `vite dev` and with a build served by `adapter-node`. MapLibre 5 was tried too: it carries its worker inside the module, so it needs none of the code below, only its own line under [Content Security Policy](#content-security-policy).

## What goes wrong without it

MapLibre looks for `maplibre-gl-worker.mjs` beside its own module. Vite has moved the module, in dev to `node_modules/.vite/deps` and in a build to `_app/immutable/chunks`, and the worker is in neither. Then:

- `status` is `library-error`, in dev and in the built app,
- the console says `Worker failed to load. Check that the worker URL is correct.`,
- the network panel has a failed request (404, or 504 in dev) for `maplibre-gl-worker.mjs`,
- the background colour of the style may be drawn, with no roads, areas or labels on it.

## The setup

Install the library. It is not a dependency of `zabi-components`.

```bash
npm install maplibre-gl
```

Write one function that loads the library and tells it where the worker is:

`src/lib/load-map.ts`

```ts
/** `load` for MapView: the map library, and the address of its worker as Vite built it. */
export async function loadMap() {
    const [library, worker] = await Promise.all([
        import("maplibre-gl"),
        import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    ]);
    library.setWorkerUrl(worker.default);
    return library;
}
```

Pass it as `load` to every `MapView`:

`src/routes/map/+page.svelte`

```svelte
<script lang="ts">
    import { MapView, type MapPoint, type MapViewStatus } from "zabi-components/map";
    import { loadMap } from "../../lib/load-map";

    const points: MapPoint[] = [
        { id: "crown", label: "The Crown", lng: 18.07, lat: 59.33 },
        { id: "bishops", label: "The Bishops Arms", lng: 18.06, lat: 59.34 },
    ];

    // The polygon is cut into tiles by the worker: no worker, no green.
    const style = {
        version: 8,
        sources: {
            west: {
                type: "geojson",
                data: {
                    type: "Feature",
                    properties: {},
                    geometry: { type: "Polygon", coordinates: [[[17, 59], [18.065, 59], [18.065, 60], [17, 60], [17, 59]]] },
                },
            },
        },
        layers: [
            { id: "background", type: "background", paint: { "background-color": "#dfe7ee" } },
            { id: "west", type: "fill", source: "west", paint: { "fill-color": "#2e7d32" } },
        ],
    };

    let status = $state<MapViewStatus>();
</script>

<div style="height: 20rem">
    <MapView {points} styleLight={style} load={loadMap} bind:status attribution="No tiles" />
</div>
<p>Status: {status}</p>
```

The style here is an object with one shape and no tiles, so the page asks no other server for anything. Put the address of your own style in `styleLight` once this works.

- **Keep `?worker&url` as it is.** With it Vite builds the worker together with what the worker imports, and gives back the address. With `?url` alone Vite copies the one file. Up to MapLibre 6.12 the worker imports a second file, which is then missing: the map works in dev and is `library-error` in the built app.
- **Call `setWorkerUrl` before the first map is made.** The worker is started once and shared by every map on the page. `load` runs before the map is made, so that is the place for it.
- **Leave both imports inside the function.** The library is about a megabyte before compression and the worker half of that. Imported there, they are fetched when a map is on the page and not before.
- The box around `MapView` needs a height: the map fills what it is given.

## Content Security Policy

Without `worker-src` a browser goes by `child-src`, then `script-src`, then `default-src`. With MapLibre 6 and the app's files on its own address, `script-src 'self'` alone lets the worker through. MapLibre 5 starts its worker from a `blob:` address, which `script-src 'self'` blocks: set `worker-src` there. If you set it, it has to allow the worker:

| How the app is served | `worker-src` |
|---|---|
| The app's files come from its own address | `'self'` |
| The files come from another address (`paths.assets`) | `blob:` and that address |
| MapLibre 5 | `blob:` |

In the second case MapLibre starts the worker from a small `blob:` script that imports the file, so the policy has to allow both. That address also has to send `Access-Control-Allow-Origin`.

In SvelteKit 3 the policy is an option of the `sveltekit()` plugin in `vite.config.ts`; in SvelteKit 2 it is `kit.csp` in `svelte.config.js`.

```ts
csp: {
    directives: {
        "script-src": ["self"],
        "worker-src": ["self"],
        "connect-src": ["self", "https://tiles.example.com"],
    },
},
```

`connect-src` is for the map's own data: the style, the tiles and the fonts are fetched, so every host they come from is listed there. Picture tiles are fetched as well, and were drawn with `img-src 'self'`.

A worker that the policy blocks looks like a missing one: `status` is `library-error`, and the console names the directive. With MapLibre 5 `status` stays `loading`.

## Server rendering

There is nothing to switch off. `MapView` calls `load` when it is mounted in the browser, never on the server. The server sends the box with its name and `status` `loading`, and the page can show a skeleton over it until `status` is `ready`.

`mapViewSupported()` from `zabi-components/map/support` says whether the browser can draw a map. Ask it in the browser, not on the server.

## See that it works

Do this in the built app too (`npm run build`, then `npm run preview`): dev and a build find the worker in different places.

1. Open the page above. The left half of the map is green. The worker cuts that shape into tiles, so it is only drawn when the worker runs.
2. The page says `Status: ready`.
3. The network panel shows a request for `maplibre-gl-worker` with status 200, and in dev maybe more than one. In a build it is under `_app/immutable/workers`.

| What you see | What it is |
|---|---|
| `library-error`, and a 404 for `maplibre-gl-worker.mjs` | `load` is not passed, or does not call `setWorkerUrl` |
| `library-error` in the build only, and a 404 for `maplibre-gl-shared.mjs` | `?url` in place of `?worker&url` |
| `library-error`, and a message that names `worker-src` | The policy blocks the worker |
| `tiles-error` | The worker runs. The style or its tiles did not come: look at their addresses and at `connect-src` |

After a `library-error` that came from the network, `retry()` cannot load the same file again: a browser keeps a failed `import()` for as long as the page is open. Offer a reload of the page.
