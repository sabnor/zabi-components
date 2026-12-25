/**
 * The second half of a double press on what opened a dialog.
 *
 * On a phone a dialog's button can land where the button that opened it was,
 * and the second tap of a double tap then answers a question nobody has read.
 * A press is taken for that second half when it is at about the same spot as
 * the last press before the dialog opened AND comes before the dialog has been
 * on the screen for `WINDOW` ms. A press anywhere else counts at once.
 *
 * The press before is known from one listener on the window, there from when
 * this module loads: a dialog inside an `{#if open}` does not exist yet when
 * its opener is pressed. Code that is loaded only after the press has not seen
 * it, and the first dialog there is not guarded.
 */

/** From one tap of a double tap to the other, the finger moves less than this (CSS px). */
const SPOT = 40;
/** Counted from the paint: on a slow phone the dialog shows late. */
const WINDOW = 500;

let last: PointerEvent | undefined;
if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", (event) => (last = event), { capture: true, passive: true });
}

/**
 * Call it as the dialog opens. What it returns says whether the press going on
 * is the second half. It knows only presses: a click from the keyboard, a
 * script or a screen reader has `detail` 0, and the caller lets it through.
 */
export function watchSecondPress(): () => boolean {
    const before = last;
    let painted = Infinity;
    // The frame that has the dialog is painted right after these callbacks.
    requestAnimationFrame(() => setTimeout(() => (painted = performance.now())));

    return () => {
        if (!before || !last || last === before) return false;
        // Without a layout (jsdom) every press is at 0,0, which says nothing.
        if (!document.documentElement.getBoundingClientRect().width) return false;
        const near = Math.hypot(last.clientX - before.clientX, last.clientY - before.clientY) <= SPOT;
        return near && last.timeStamp < painted + WINDOW;
    };
}
