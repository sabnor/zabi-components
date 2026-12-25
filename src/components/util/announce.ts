import { isLeavingOverlay, topOverlayPanel } from "./focus-utils.js";

/**
 * `announce`: a message for a screen reader that is not drawn.
 *
 * The live region is made when there is something to say and removed after.
 * It is empty at first and filled a moment later, since a region that comes
 * into the page together with its words is often not read. Each message is an
 * element of its own in a region that reads what is added to it, so the same
 * words twice are read twice, and one message does not replace another.
 *
 * It goes in `<body>`, or in the modal that is open: with `aria-modal` a
 * screen reader may leave out everything outside the dialog, and the browser
 * makes everything outside a `<dialog>` opened with `showModal()` inert.
 *
 * In both it comes first and is out of the flow. A flex or grid gap is not
 * counted for it, and `space-y-*` and `divide-y` put their margin or border
 * on every child but the last: on the region itself, whose own style wins,
 * and on no neighbour.
 */

/** From the call to the words: the region is in the page, and a dialog the same handler opened or closed has come or gone. */
const DELAY = 100;
/** How long the words stay. They are read as they arrive; after that they would only be found by reading on through the page. */
const KEEP = 10_000;

/** Inline, so it holds without a stylesheet and against the classes of the element it is in. */
const HIDDEN =
    "position:fixed;top:0;left:0;width:1px;height:1px;margin:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none";

type Politeness = "polite" | "assertive";

let waiting: { message: string; politeness: Politeness }[] = [];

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

/** Regions that have been in the page for `DELAY`, so what is added to them is read. */
const ready = new WeakSet<HTMLElement>();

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
    setTimeout(() => ready.add(region), DELAY);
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

function flush(): void {
    const messages = waiting;
    waiting = [];
    // A test that ended, and took its page with it.
    if (typeof document === "undefined") return;
    for (const { message, politeness } of messages) {
        const region = regionIn(hearingPlace(), politeness);
        if (ready.has(region)) say(region, message);
        else wait(message, politeness);
    }
}

function wait(message: string, politeness: Politeness): void {
    if (waiting.length === 0) setTimeout(flush, DELAY);
    waiting.push({ message, politeness });
}

/**
 * Has a screen reader read `message` out, and draws nothing.
 *
 * For news that is on the screen already in another form: whose turn it is, a
 * count that changed, a row that moved. What everybody has to be told is an
 * `Alert` or a toast, which are drawn and read out.
 *
 * ```ts
 * announce("Your turn");
 * announce("Connection lost", { assertive: true });
 * ```
 *
 * Call it from an event handler or an effect, also while a modal is open. It
 * takes no room, the same words again are read again, and nothing stays in
 * the page. On the server it does nothing.
 *
 * `assertive` interrupts what is being read. Leave it out for anything that
 * can wait for the end of a sentence.
 */
export function announce(message: string, options: { assertive?: boolean } = {}): void {
    if (typeof document === "undefined" || !message.trim()) return;
    const politeness: Politeness = options.assertive ? "assertive" : "polite";
    regionIn(hearingPlace(), politeness);
    wait(message, politeness);
}
