/**
 * The second half of a double press, where the first half changed what lies
 * under the finger: a dialog that opened (`ignoreSecondPress`), or a row that
 * took another one's place (`repeatPressGuard`).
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
/** The press each click ended. A click that is not here had none of its own. */
const pressOfClick = new WeakMap<Event, Press>();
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
            if (!last || !event.isTrusted || event.detail === 0) return;
            if (!last.clicked) pressOfClick.set(event, last);
            last.clicked = true;
        },
        options,
    );
}

/** The next frame has been painted: right after its animation frame callbacks. */
function afterPaint(run: () => void): () => void {
    const frame = requestAnimationFrame(() => setTimeout(run));
    return () => cancelAnimationFrame(frame);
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
    const stopWaiting = afterPaint(() => (painted = performance.now()));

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
        stopWaiting();
        layer.removeEventListener("mousedown", ignore, true);
        layer.removeEventListener("click", ignore, true);
    };
}

/**
 * For a press that changes the page under the finger without opening
 * anything. Call it in the handler of the click, once the page has changed.
 * The function it gives back says, for a `mousedown` or a `click` on what lies
 * there now, whether it belongs to the same double press: it began less than
 * `WINDOW` ms after the change was painted, at about the same spot. Each press
 * it says that of starts the time again, so a run of taps is ignored to its
 * end and not up to its fourth tap.
 *
 * `undefined` when the click was not a press of the user's (see above): there
 * is no spot, and nothing to guard. A later one that is not is never a repeat.
 */
export function repeatPressGuard(click: MouseEvent): ((event: MouseEvent) => boolean) | undefined {
    const first = pressOfClick.get(click);
    if (!first) return undefined;
    let until = Infinity;
    afterPaint(() => (until = performance.now() + WINDOW));

    return (event) => {
        if (!event.isTrusted || event.detail === 0) return false;
        const press = event.type === "click" ? pressOfClick.get(event) : last?.clicked ? undefined : last;
        if (!press || press === first) return false;
        if (press.time >= until || Math.hypot(press.x - first.x, press.y - first.y) > SPOT) return false;
        if (until !== Infinity) until = Math.max(until, performance.now() + WINDOW);
        return true;
    };
}
