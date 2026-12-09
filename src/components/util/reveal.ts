/**
 * Reveal and entrance motion: the script half. The CSS half is in the theme
 * (src/app.css, "Reveal and entrance"), so the motion itself needs no script.
 *
 * The markup carries what moves and how:
 *
 *   - `data-zabi-reveal="rise" | "fade" | "scale"`: shown as it scrolls into view,
 *     scrubbed by the scroll position (`animation-timeline: view()`).
 *   - `data-zabi-entrance="rise" | "fade" | "scale"`: shown once, when it is first
 *     drawn: on page load, or when it is inserted later.
 *   - `--zabi-reveal-index` (a number, default 0): its place in a stagger.
 *   - `--zabi-reveal-distance` (a length, default 24px): how far `rise` travels.
 *
 * Rules the CSS keeps, which this file must not break:
 *
 *   - Only `transform` and `opacity` move.
 *   - The base style is the visible one. A hidden state is only the `from`
 *     keyframe of an animation, or `data-zabi-reveal-state="pending"`, which only
 *     this file sets and clears. A page whose scripts or animations do not run
 *     shows everything.
 *   - Under `prefers-reduced-motion: reduce` nothing applies.
 *   - When a reveal or an entrance has finished, nothing of it is left on the
 *     element: no transform, no opacity, no animation. So it is not a
 *     stacking context any more, and a menu that opens inside it is not
 *     trapped under the next block. An entrance gets there on its own. A
 *     scroll-driven reveal needs this script for it: the browser keeps a
 *     finished scroll-driven animation on the element, because scrolling
 *     back would play it again.
 *
 * So `reveal` (an attachment) or `watchReveals` (for a whole page) does two
 * things. Where scroll-driven animations exist, it marks a block `done` once
 * its reveal has ended, which takes the animation off: the block stays shown
 * for good. Where they do not, it hides the blocks that are still below the
 * fold and shows each as it arrives, or as soon as something in it takes
 * focus. Blocks on screen, or already scrolled past, are never hidden, so
 * nothing flashes. Under reduced motion it does nothing.
 */

import type { Attachment } from "svelte/attachments";

/** How a block arrives: moving up into place, fading in, or growing from 94%. */
export type RevealEffect = "rise" | "fade" | "scale";

/** When a block arrives: as it scrolls into view, or once when it is first drawn. */
export type RevealTrigger = "scroll" | "load";

export const REVEAL_EFFECTS: readonly RevealEffect[] = ["rise", "fade", "scale"];

/**
 * The effect a `reveal` prop asks for: `true` is `rise`, an effect name is
 * itself, anything else is no reveal.
 */
export function resolveRevealEffect(value: boolean | RevealEffect | null | undefined): RevealEffect | undefined {
    if (value === true) return "rise";
    return typeof value === "string" && (REVEAL_EFFECTS as readonly string[]).includes(value) ? value : undefined;
}

/** `--zabi-reveal-index: n` for a number above zero, else nothing (0 is the default). */
export function revealIndexStyle(index: number | undefined): string | undefined {
    if (typeof index !== "number" || !Number.isFinite(index) || index <= 0) return undefined;
    return `--zabi-reveal-index: ${index}`;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
const STATE = "data-zabi-reveal-state";

function prefersReducedMotion(): boolean {
    return typeof matchMedia === "function" && matchMedia(REDUCED).matches;
}

function supportsScrollTimelines(): boolean {
    return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline: view()");
}

/**
 * Whether the script has anything to do here: in a browser, without reduced
 * motion. Read when a block is attached, so it follows the preference as it
 * is then.
 */
function scriptApplies(): boolean {
    return typeof window !== "undefined" && typeof document !== "undefined" && !prefersReducedMotion();
}

/** Blocks being watched, with how many callers watch each and how to stop. */
const watched = new Map<HTMLElement, { count: number; stop: () => void }>();
/** Blocks whose first report has come in (the fallback). */
let seen = new WeakSet<HTMLElement>();
let observer: IntersectionObserver | undefined;

const isOwnReveal = (event: Event, node: HTMLElement) =>
    event.target === node && String((event as AnimationEvent).animationName ?? "").startsWith("zabi-reveal-");

/**
 * A scroll-driven reveal that has reached its end is finished, but Chrome
 * keeps it on the element (it could scrub back), and an element with a
 * transform animation on it is a containing block and a stacking context.
 * So once it has ended, or has been taken off because something inside took
 * focus, the block is marked `done`, which takes the animation away: the block
 * stays shown and nothing of the motion is left on it.
 */
function ownReveals(node: HTMLElement): Animation[] {
    if (typeof node.getAnimations !== "function") return [];
    return node
        .getAnimations()
        .filter((animation) => String((animation as CSSAnimation).animationName ?? "").startsWith("zabi-reveal-"));
}

function tidy(node: HTMLElement): () => void {
    // `animationend` also comes when the reader scrolls back above the range
    // (active to before), and `animationcancel` when the effect changes or the
    // block is hidden. Only a reveal that has really reached its end, or one
    // taken off because something inside has focus, makes the block `done`.
    const ended = (event: Event) => {
        if (!isOwnReveal(event, node)) return;
        const left = ownReveals(node);
        if (left.length === 0 || left.every((animation) => animation.playState === "finished")) {
            node.setAttribute(STATE, "done");
        }
    };
    const cancelled = (event: Event) => {
        if (isOwnReveal(event, node) && node.contains(document.activeElement)) node.setAttribute(STATE, "done");
    };
    node.addEventListener("animationend", ended);
    node.addEventListener("animationcancel", cancelled);
    // Already past its range when the script arrives (after hydration, say):
    // its end event has gone by.
    if (ownReveals(node).some((animation) => animation.playState === "finished")) node.setAttribute(STATE, "done");
    return () => {
        node.removeEventListener("animationend", ended);
        node.removeEventListener("animationcancel", cancelled);
    };
}

function show(node: HTMLElement, animate: boolean): void {
    if (!animate) {
        node.setAttribute(STATE, "done");
        return;
    }
    node.setAttribute(STATE, "in");
    // The arrival is a one-off animation (`backwards` only); when it ends,
    // `done` takes it away.
    const finish = (event: Event) => {
        if (!isOwnReveal(event, node)) return;
        node.removeEventListener("animationend", finish);
        node.removeEventListener("animationcancel", finish);
        if (node.getAttribute(STATE) === "in") node.setAttribute(STATE, "done");
    };
    node.addEventListener("animationend", finish);
    node.addEventListener("animationcancel", finish);
}

function onReport(entries: IntersectionObserverEntry[]): void {
    for (const entry of entries) {
        const node = entry.target as HTMLElement;
        if (entry.isIntersecting) {
            if (node.getAttribute(STATE) === "pending") show(node, true);
            observer?.unobserve(node);
        } else if (!seen.has(node)) {
            // The first report: below the fold waits, anything else is left as it is.
            // No margin, so "below the fold" is exactly that, and a block is
            // let go with its first visible pixel.
            const fold = entry.rootBounds?.bottom ?? window.innerHeight;
            if (entry.boundingClientRect.top >= fold) node.setAttribute(STATE, "pending");
            else observer?.unobserve(node);
        }
        seen.add(node);
    }
}

/** Whatever takes keyboard focus is shown at once, with every waiting block around it. */
function onFocus(event: FocusEvent): void {
    let node = event.target instanceof Element ? event.target.closest<HTMLElement>(`[${STATE}="pending"]`) : null;
    while (node) {
        show(node, false);
        observer?.unobserve(node);
        node = node.parentElement?.closest<HTMLElement>(`[${STATE}="pending"]`) ?? null;
    }
}

/**
 * The fallback, where there are no scroll-driven animations: hide the block
 * while it is below the fold, show it when it arrives.
 */
function fallback(node: HTMLElement): () => void {
    if (typeof IntersectionObserver === "undefined") return () => {};
    if (!observer) {
        observer = new IntersectionObserver(onReport);
        document.addEventListener("focusin", onFocus);
    }
    observer.observe(node);
    return () => {
        observer?.unobserve(node);
        seen.delete(node);
        // Never leave a block hidden, or half way, once nobody will show it.
        if (node.getAttribute(STATE) !== "done") node.removeAttribute(STATE);
        if (![...watched.values()].some((entry) => entry.count > 0)) {
            observer?.disconnect();
            observer = undefined;
            seen = new WeakSet();
            document.removeEventListener("focusin", onFocus);
        }
    };
}

function watch(node: HTMLElement): () => void {
    if (!node.hasAttribute("data-zabi-reveal") || !scriptApplies()) return () => {};
    const entry = watched.get(node);
    if (entry) {
        entry.count += 1;
    } else if (node.getAttribute(STATE) === "done") {
        // Already shown for good: nothing to do.
        return () => {};
    } else {
        const record = { count: 1, stop: () => {} };
        watched.set(node, record);
        record.stop = supportsScrollTimelines() ? tidy(node) : fallback(node);
    }
    let stopped = false;
    return () => {
        if (stopped) return;
        stopped = true;
        const current = watched.get(node);
        if (!current) return;
        current.count -= 1;
        if (current.count > 0) return;
        watched.delete(node);
        current.stop();
    };
}

/**
 * The script half for one `data-zabi-reveal` block, as an attachment:
 *
 * ```svelte
 * <section data-zabi-reveal="rise" {@attach reveal}>…</section>
 * ```
 *
 * The attribute goes in the markup, so the server renders it and the CSS
 * works before (and without) the script. The attachment adds two things.
 * Once the block has arrived it takes the finished animation off it, so
 * nothing of the motion is left (a block without it stays a stacking context
 * after its reveal). And where there are no scroll-driven animations it hides
 * the block while it is below the fold and shows it when it arrives, or when
 * something in it takes focus. Under reduced motion it does nothing.
 *
 * An attachment on a component goes through to its element (Svelte 5.29+),
 * so `<Section data-zabi-reveal="fade" {@attach reveal}>` works on any component
 * that spreads its other attributes.
 */
export const reveal: Attachment<HTMLElement> = (node) => watch(node);

/**
 * The same for every `[data-zabi-reveal]` block inside `root` (the document by
 * default), for a page that sets the attributes itself. It looks once, when
 * called: call it again after each navigation, in the browser, and stop the
 * previous call after that (in that order, so a block on both pages is not let
 * go and hidden again). A block that is already watched is counted, not
 * watched twice. Returns the function that stops it; a block nothing else
 * watches is then shown if it was still waiting.
 */
export function watchReveals(root?: ParentNode): () => void {
    if (!scriptApplies()) return () => {};
    const stops = [...(root ?? document).querySelectorAll<HTMLElement>("[data-zabi-reveal]")].map(watch);
    return () => {
        for (const stopOne of stops) stopOne();
    };
}
