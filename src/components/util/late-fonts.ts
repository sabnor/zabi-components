import { isWebKit } from "./webkit.js";

/**
 * Calls `onLoaded` when web fonts have arrived after the text was drawn.
 *
 * `loadingdone` says so, but WebKit often leaves it out: it reports `loading`,
 * and then nothing. There the fonts that are loading are asked one by one.
 * Call it in the browser; the returned function stops it.
 */
export function watchLateFonts(onLoaded: () => void): () => void {
    const fonts = typeof document === "undefined" ? undefined : document.fonts;
    if (!fonts?.addEventListener) return () => {};
    fonts.addEventListener("loadingdone", onLoaded);
    if (!isWebKit()) return () => fonts.removeEventListener("loadingdone", onLoaded);

    let stopped = false;
    const asked = new WeakSet<FontFace>();
    const ask = () => {
        for (const face of fonts) {
            if (face.status !== "loading" || asked.has(face)) continue;
            asked.add(face);
            // One that failed changes nothing. Another may have begun meanwhile, with no event of its own.
            const next = () => !stopped && ask();
            face.loaded.then(() => {
                if (!stopped) onLoaded();
                next();
            }, next);
        }
    };
    const onloading = () => {
        ask();
        // The event comes late: by then a font from a cache is there already.
        if (![...fonts].some((face) => face.status === "loading")) onLoaded();
    };
    fonts.addEventListener("loading", onloading);
    ask();
    return () => {
        stopped = true;
        fonts.removeEventListener("loadingdone", onLoaded);
        fonts.removeEventListener("loading", onloading);
    };
}
