import { isLeavingOverlay, topOverlayPanel } from "./focus-utils.js";

/**
 * `announce`: a message for a screen reader that is not drawn.
 *
 * The live region is made when there is something to say and removed after.
 * It is empty at first and filled a moment later, since a region that comes
 * into the page together with its words is often not read. Each message is an
 * element of its own, and the region asks for what is added to it
 * (`aria-relevant="additions"`, not atomic), so the same words twice are two
 * additions and one message does not replace another. That is what the markup
 * asks for; it has not been tried with a screen reader.
 *
 * It goes in `<body>`, or in the modal that is open: with `aria-modal` a
 * screen reader may leave out everything outside the dialog, and the browser
 * makes everything outside a `<dialog>` opened with `showModal()` inert.
 *
 * In both it comes first and is out of the flow. A flex or grid gap is not
 * counted for it, and `space-y-*` and `divide-y` put their margin or border
 * on every child but the last: on the region itself, whose own style wins,
 * and on no neighbour. A rule for the first child, or for a child after
 * another (`* + *`), does see it.
 */

/** From the call to the words: the region is in the page, and a dialog the same handler opened or closed has come or gone. */
const DELAY = 100;
/** How long the words stay. They are read as they arrive; after that they would only be found by reading on through the page. */
const KEEP = 10_000;

/** Inline, so it holds without a stylesheet and against the classes of the element it is in. */
const HIDDEN =
    "position:fixed;top:0;left:0;width:1px;height:1px;margin:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none";

type Politeness = "polite" | "assertive";

function matching(selector: string): HTMLElement[] {
    try {
        return [...document.querySelectorAll<HTMLElement>(selector)];
    } catch {
        // A browser that does not know `:modal`.
        return [];
    }
}

/** Where a message is heard now: the modal that is open, the one on top if there are more, or the page. */
function hearingPlace(): HTMLElement {
    const modals = [...matching('[aria-modal="true"]'), ...matching("dialog:modal")].filter(
        (modal) =>
            !isLeavingOverlay(modal) &&
            // One an app keeps in the page while it is closed.
            (typeof modal.checkVisibility !== "function" || modal.checkVisibility({ visibilityProperty: true })),
    );
    if (modals.length === 0) return document.body;
    const active = document.activeElement;
    const holding = modals.filter((modal) => modal.contains(active));
    // The innermost, where one is inside another.
    if (holding.length > 0) return holding.reduce((inner, modal) => (inner.contains(modal) ? modal : inner));
    const top = topOverlayPanel();
    return top && modals.includes(top) ? top : modals[modals.length - 1];
}

function regionIn(place: HTMLElement, politeness: Politeness): HTMLElement {
    for (const child of place.children) {
        if (child instanceof HTMLElement && child.dataset.zabiAnnounce === politeness) return child;
    }
    const region = document.createElement("div");
    region.setAttribute("role", "log");
    region.setAttribute("aria-live", politeness);
    region.setAttribute("aria-atomic", "false");
    region.setAttribute("aria-relevant", "additions");
    region.dataset.zabiAnnounce = politeness;
    region.style.cssText = HIDDEN;
    place.prepend(region);
    // Nothing came: the message went to a dialog that opened, or to the page after one that closed.
    setTimeout(() => region.childElementCount === 0 && region.remove(), 3 * DELAY);
    return region;
}

function say(region: HTMLElement, message: string): void {
    const words = document.createElement("div");
    words.textContent = message;
    region.append(words);
    setTimeout(() => {
        words.remove();
        if (region.childElementCount === 0) region.remove();
    }, KEEP);
}

interface Waiting {
    message: string;
    politeness: Politeness;
    /** When its timer has long fired, or never will. */
    until: number;
}
/** What has not been said yet, in the order it was asked for. */
let waiting: Waiting[] = [];

/**
 * Whether the timer of `entry` is still to come. Told by the clock and not by
 * a flag: a test that takes its fake timers away drops the timer, and that
 * message must not hold up the next one. The clock can jump then too, so a
 * time further off than a wait can be counts as past.
 */
function isWaiting(entry: Waiting): boolean {
    const left = entry.until - performance.now();
    return left > 0 && left <= 2 * DELAY;
}

function sayLater(entry: Waiting): void {
    const region = regionIn(hearingPlace(), entry.politeness);
    entry.until = performance.now() + 2 * DELAY;
    setTimeout(() => {
        // A test that ended, and took its page with it.
        if (typeof document === "undefined") return;
        const earlier = waiting.slice(0, Math.max(0, waiting.indexOf(entry)));
        // The same region is still the one that is heard, and was empty in the page first.
        const isHeard = region.isConnected && region.parentElement === hearingPlace();
        if (!isHeard || earlier.some(isWaiting)) {
            sayLater(entry);
            return;
        }
        // Those before it that are left were dropped.
        waiting = waiting.filter((other) => other !== entry && !earlier.includes(other));
        say(region, entry.message);
    }, DELAY);
}

/**
 * Asks a screen reader to read `message` out, and draws nothing.
 *
 * For news that is on the screen already in another form: whose turn it is, a
 * count that changed, a row that moved. What everybody has to be told is an
 * `Alert` or a toast, which are drawn too.
 *
 * ```ts
 * announce("Your turn");
 * announce("Connection lost", { assertive: true });
 * ```
 *
 * Call it from an event handler or an effect, also while a modal is open: the
 * message goes in a live region inside that modal. The region adds no flex or
 * grid gap and no `space-y-*` or `divide-y` step, and is removed after ten
 * seconds. On the server it does nothing.
 *
 * The same words again are added again, for a screen reader to read as new.
 * `assertive` sets `aria-live="assertive"`, which asks it to interrupt what it
 * is reading: leave it out for anything that can wait for the end of a
 * sentence. What is read, and when, is the screen reader's decision, and this
 * has not been tried with one.
 */
export function announce(message: string, options: { assertive?: boolean } = {}): void {
    if (typeof document === "undefined" || !message.trim()) return;
    const politeness: Politeness = options.assertive ? "assertive" : "polite";
    const entry: Waiting = { message, politeness, until: 0 };
    waiting.push(entry);
    sayLater(entry);
}
