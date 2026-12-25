/**
 * The second half of a double press on what opened a dialog.
 *
 * On a phone a dialog's button can land where the button that opened it was,
 * and the second tap of a double tap then answers a question nobody has read.
 * Until the dialog has been on the screen for `WINDOW` ms, two presses do
 * nothing in it:
 *
 * - One that began before the dialog opened, wherever it is. The opener may
 *   have waited for something, with the second tap already down by then.
 * - One that began after that, at about the same spot as the opener's. The
 *   opener's press is the last one that began before the dialog opened, up
 *   again or not: when it is the second tap that is down, both taps of a
 *   double tap are at one spot, so either will do.
 *
 * A press anywhere else counts at once, and so does what is not a press of
 * the user's: a key and a screen reader (a click with `detail` 0, or with no
 * press of its own), and a script (events that are not trusted; Testing
 * Library's user-event sends those, all at 0,0).
 *
 * Presses are known from listeners on the window, there from when this module
 * loads: a dialog inside an `{#if open}` does not exist yet when its opener is
 * pressed. Code that is loaded only after the press has not seen it, and the
 * first dialog there is not guarded.
 */

/** From one tap of a double tap to the other, the finger moves less than this (CSS px). */
const SPOT = 40;
/** Counted from the paint: on a slow phone the dialog shows late. */
const WINDOW = 500;

interface Press {
    x: number;
    y: number;
    time: number;
    /** Its click has been sent. */
    clicked: boolean;
}

let last: Press | undefined;
if (typeof window !== "undefined") {
    const options = { capture: true, passive: true };
    window.addEventListener(
        "pointerdown",
        (event) => {
            if (event.isTrusted) last = { x: event.clientX, y: event.clientY, time: event.timeStamp, clicked: false };
        },
        options,
    );
    window.addEventListener(
        "click",
        (event) => {
            if (last && event.isTrusted && event.detail > 0) last.clicked = true;
        },
        options,
    );
}

/**
 * Call it as the dialog opens, with the element that holds the panel and the
 * backdrop. Stop it with what it returns.
 */
export function ignoreSecondPress(layer: HTMLElement): () => void {
    const opened = performance.now();
    const before = last;
    const over = !before || before.clicked;
    let painted = Infinity;
    // The frame that has the dialog is painted right after these callbacks.
    const frame = requestAnimationFrame(() => setTimeout(() => (painted = performance.now())));

    function isSecond(event: MouseEvent): boolean {
        if (!event.isTrusted || event.detail === 0 || !before || !last) return false;
        // No press since the opener's own click: a screen reader's.
        if (last === before && over) return false;
        if (last.time <= opened) return event.timeStamp < painted + WINDOW;
        return last.time < painted + WINDOW && Math.hypot(last.x - before.x, last.y - before.y) <= SPOT;
    }

    // Its mousedown too, or focus would move to the button and the next Enter press it.
    const ignore = (event: MouseEvent) => {
        if (!isSecond(event)) return;
        event.preventDefault();
        event.stopPropagation();
    };
    layer.addEventListener("mousedown", ignore, true);
    layer.addEventListener("click", ignore, true);
    return () => {
        cancelAnimationFrame(frame);
        layer.removeEventListener("mousedown", ignore, true);
        layer.removeEventListener("click", ignore, true);
    };
}
