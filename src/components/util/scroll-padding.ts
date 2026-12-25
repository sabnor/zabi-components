/**
 * `scroll-padding-bottom` on a scrolling box, shared between the things that
 * lie over its bottom edge.
 *
 * Each of them saves what was there and puts it back when it leaves. Done one
 * by one that goes wrong as soon as two overlap in time: the second saves the
 * first one's value as "what was there", and if the first leaves first, the
 * second later restores a value nobody owns any more. Here the box's own
 * value is saved once, the largest request is what is set, and the box gets
 * its own value back when the last request is released.
 */

import { typingPossible } from "./short-screen.js";
import { isGecko, isWebKit } from "./webkit.js";

interface Reservation {
    original: string;
    unwatch: () => void;
    requests: Map<symbol, number>;
}

const reservations = new WeakMap<HTMLElement, Reservation>();

function apply(container: HTMLElement, reservation: Reservation): void {
    const largest = Math.max(0, ...reservation.requests.values());
    container.style.scrollPaddingBottom = `${largest}px`;
}

/**
 * WebKit brings the line of the caret into view when a text field takes focus,
 * not the field: its lower edge, and most of a textarea, stay under what lies
 * over the box. This scrolls the rest of the field clear, never past its own
 * top. A field that was pressed is left where it is, as it is elsewhere, and so
 * is one that is wholly covered: whoever gave it focus asked for no scrolling.
 *
 * Firefox scrolls for a control only when none of it can be seen, so the
 * keyboard can stop at any control that is half covered. There this is for
 * every control, and only when the last thing pressed was a key.
 */
function revealWholeField(container: HTMLElement): () => void {
    const gecko = isGecko();
    if (!gecko && !isWebKit()) return () => {};
    let pressed: EventTarget | null = null;
    let keyed = false;
    let frame = 0;
    const onpointerdown = (event: Event) => {
        pressed = event.target;
        keyed = false;
    };
    const onkeydown = () => {
        pressed = null;
        keyed = true;
    };
    const onfocusin = (event: Event) => {
        const field = event.target as HTMLElement;
        cancelAnimationFrame(frame);
        if (gecko ? !keyed : !typingPossible()) return;
        if (pressed instanceof Node && (field.contains(pressed) || (field as HTMLInputElement).labels?.[0]?.contains(pressed))) return;
        const reveal = () => {
            if (document.activeElement !== field) return;
            const page = container === document.documentElement;
            const box = page ? 0 : container.getBoundingClientRect().top + container.clientTop;
            const style = getComputedStyle(container);
            const edge = box + container.clientHeight - (parseFloat(style.scrollPaddingBottom) || 0);
            const { top, bottom } = field.getBoundingClientRect();
            if (top >= edge || bottom <= edge) return;
            const room = top - box - (parseFloat(style.scrollPaddingTop) || 0);
            if (room > 0) container.scrollTop += Math.ceil(Math.min(bottom - edge, room));
        };
        // Firefox does not scroll at all for a control it can see some of.
        if (gecko) return reveal();
        // Its own scrolling comes with the next frame.
        frame = requestAnimationFrame(() => (frame = requestAnimationFrame(reveal)));
    };
    document.addEventListener("pointerdown", onpointerdown, true);
    document.addEventListener("keydown", onkeydown, true);
    container.addEventListener("focusin", onfocusin);
    return () => {
        cancelAnimationFrame(frame);
        document.removeEventListener("pointerdown", onpointerdown, true);
        document.removeEventListener("keydown", onkeydown, true);
        container.removeEventListener("focusin", onfocusin);
    };
}

/**
 * Asks for room at the bottom of `container`. `set` gives or changes the
 * amount in px; `release` withdraws the request. Call it in the browser.
 */
export function reserveScrollPaddingBottom(container: HTMLElement): {
    set: (px: number) => void;
    release: () => void;
} {
    const key = Symbol("scroll-padding");
    let reservation = reservations.get(container);
    if (!reservation) {
        reservation = { original: container.style.scrollPaddingBottom, unwatch: revealWholeField(container), requests: new Map() };
        reservations.set(container, reservation);
    }
    const mine = reservation;
    return {
        set(px) {
            mine.requests.set(key, px);
            apply(container, mine);
        },
        release() {
            mine.requests.delete(key);
            if (mine.requests.size > 0) {
                apply(container, mine);
                return;
            }
            mine.unwatch();
            container.style.scrollPaddingBottom = mine.original;
            reservations.delete(container);
        },
    };
}
