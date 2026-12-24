/**
 * How much of the bottom of the page the on-screen keyboard covers.
 *
 * Browsers disagree on what a keyboard does. Some shrink the layout viewport,
 * and everything pinned to the bottom moves up by itself. Others (iOS Safari,
 * and Chrome on Android by default) leave the layout alone and only shrink
 * the *visual* viewport, so a bar pinned to the bottom ends up behind the
 * keyboard. The difference between the two viewports is the part to lift a
 * bar by; where the layout has already shrunk, it is 0.
 */

/** The visual viewport while it can say anything about a keyboard, else undefined. */
function usableViewport(): VisualViewport | undefined {
    if (typeof window === "undefined") return undefined;
    const viewport = window.visualViewport;
    // Pinch zoom shrinks the visual viewport too, and is not a keyboard.
    if (!viewport || Math.abs(viewport.scale - 1) > 0.01) return undefined;
    return viewport;
}

/** A pixel of rounding is not a keyboard either. */
const beyondRounding = (px: number) => (px > 1 ? Math.round(px) : 0);

/** The covered height in px, or 0 where it cannot be told (the server, an old browser). */
export function readKeyboardInset(): number {
    const viewport = usableViewport();
    if (!viewport) return 0;
    return beyondRounding(document.documentElement.clientHeight - viewport.height - viewport.offsetTop);
}

/**
 * The keyboard's own height in px over a page it does not shrink, or 0. Not
 * what it covers: iOS pans the visible part down the page to show the caret,
 * and the covered part shrinks by as much. This stays the same until the
 * keyboard itself changes.
 */
export function readKeyboardHeight(): number {
    const viewport = usableViewport();
    if (!viewport) return 0;
    return beyondRounding(document.documentElement.clientHeight - viewport.height);
}

/**
 * Calls `onChange` with the inset now, and again whenever it changes. Call it
 * in the browser; the returned function stops it.
 */
export function watchKeyboardInset(onChange: (inset: number) => void): () => void {
    return watch(readKeyboardInset, onChange);
}

/** `watchKeyboardInset` for the keyboard's own height. */
export function watchKeyboardHeight(onChange: (height: number) => void): () => void {
    return watch(readKeyboardHeight, onChange);
}

function watch(read: () => number, onChange: (px: number) => void): () => void {
    if (typeof window === "undefined") return () => {};
    const viewport = window.visualViewport;
    let last = -1;
    const update = () => {
        const next = read();
        if (next === last) return;
        last = next;
        onChange(next);
    };
    update();
    if (!viewport) return () => {};
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
        viewport.removeEventListener("resize", update);
        viewport.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
    };
}
