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

/** Whether `container` is what scrolls `field`: no other box does, and nothing on the way is fixed over the page or can stick to it. */
function scrollsIn(field: HTMLElement, container: HTMLElement): boolean {
    for (let node: HTMLElement | null = field; node && node !== container; node = node.parentElement) {
        const { position, overflowY } = getComputedStyle(node);
        if (position === "fixed" || position === "sticky") return false;
        if (node !== field && node !== document.body && (overflowY === "auto" || overflowY === "scroll")) return false;
    }
    return true;
}

/**
 * WebKit brings the line of the caret into view when a text field takes focus,
 * not the field: its lower edge stays under what lies over the box. This
 * scrolls the rest of it clear. Only where the browser has scrolled to the
 * field, or Tab went to it: anything else (a press, `preventScroll`) asked for
 * no scrolling. A field taller than half the free space is left alone: what
 * lies over the top of the box is not known here, and the caret could go under it.
 *
 * Firefox scrolls to a control only when none of it can be seen, so Tab can
 * stop at any control that is half covered: there it is for every control, not
 * for text fields alone, within the same limits.
 */
function revealWholeField(container: HTMLElement): () => void {
    const gecko = isGecko();
    if (!gecko && !isWebKit()) return () => {};
    let tabbed = false;
    let frame = 0;
    const onkeydown = (event: KeyboardEvent) => (tabbed = event.key === "Tab");
    const onpointerdown = () => (tabbed = false);
    const onfocusin = (event: Event) => {
        const field = event.target as HTMLElement;
        const byTab = tabbed;
        const from = container.scrollTop;
        tabbed = false;
        cancelAnimationFrame(frame);
        if ((!gecko && !typingPossible()) || !scrollsIn(field, container)) return;
        const reveal = () => {
            if (document.activeElement !== field || (!byTab && container.scrollTop === from)) return;
            const start = container === document.documentElement ? 0 : container.getBoundingClientRect().top + container.clientTop;
            const free = container.clientHeight - (parseFloat(getComputedStyle(container).scrollPaddingBottom) || 0);
            const { top, bottom, height } = field.getBoundingClientRect();
            const edge = start + free;
            if (top < edge && bottom > edge && height <= free / 2) container.scrollTop += Math.ceil(bottom - edge);
        };
        // Firefox does not scroll at all for a control it can see some of.
        if (gecko) return reveal();
        // Its own scrolling comes with the next frame.
        frame = requestAnimationFrame(() => (frame = requestAnimationFrame(reveal)));
    };
    document.addEventListener("keydown", onkeydown, true);
    document.addEventListener("pointerdown", onpointerdown, true);
    container.addEventListener("focusin", onfocusin);
    return () => {
        cancelAnimationFrame(frame);
        document.removeEventListener("keydown", onkeydown, true);
        document.removeEventListener("pointerdown", onpointerdown, true);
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
