/**
 * An attachment for a box that scrolls its content (`overflow: auto` or
 * `scroll`): while there is something to scroll to and nothing inside it can
 * take focus, the box is a Tab stop (`tabindex="0"`), so the arrow keys can
 * scroll it. Without that, what is outside the box cannot be reached from a
 * keyboard in a browser that does not make a scrolling box focusable by
 * itself (Safari; WCAG 2.1.1).
 *
 * A box that fits its content gets nothing: a Tab stop that does nothing is
 * worse than none. So does a box with a link, a button or a field inside:
 * Tab reaches that, and the browser scrolls it into view. A box that does
 * not scroll by its own style (`overflow: hidden`, as under `sr-only`) is
 * left alone as well, and so is one the app gave a `tabindex` of its own.
 *
 * The box draws its own focus mark; an outline inside its edge is not cut
 * off by a parent that clips. Nothing happens on the server or without
 * `ResizeObserver`.
 *
 * ```svelte
 * <div class="overflow-x-auto" {@attach scrollFocus}>...</div>
 * ```
 */
/** What Tab stops at. A control taken out of the Tab order (`tabindex="-1"`) is not one. */
const TABBABLE = [
    "a[href]",
    "button:not([disabled])",
    'input:not([disabled]):not([type="hidden"])',
    "select:not([disabled])",
    "textarea:not([disabled])",
    "summary",
    '[contenteditable]:not([contenteditable="false"])',
    "[tabindex]",
]
    .map((selector) => `${selector}:not([tabindex^="-"])`)
    .join(", ");

const MARK = "data-scroll-focus";

export function scrollFocus(node: HTMLElement): (() => void) | void {
    return attach(node);
}

/**
 * The same, for a box that has a name to go by: while it is a Tab stop it is
 * also a `region` with that name, so a screen reader says what focus landed
 * on. `labelledby` is read each time, and a box without a name stays a plain
 * Tab stop. A role the app set is left alone.
 *
 * ```svelte
 * <div class="overflow-x-auto" {@attach scrollFocusRegion(() => captionId)}>...</div>
 * ```
 */
export function scrollFocusRegion(labelledby: () => string | undefined) {
    return (node: HTMLElement) => attach(node, labelledby);
}

function attach(node: HTMLElement, labelledby?: () => string | undefined): (() => void) | void {
    if (typeof ResizeObserver === "undefined") return;
    // The app's own tabindex wins, and is never taken away.
    if (node.hasAttribute("tabindex")) return;

    const ownRole = node.hasAttribute("role");

    const scrolls = (overflow: string) => overflow === "auto" || overflow === "scroll";

    const name = (on: boolean) => {
        if (ownRole || !labelledby) return;
        const id = on ? labelledby() : undefined;
        if (id) {
            node.setAttribute("role", "region");
            node.setAttribute("aria-labelledby", id);
        } else {
            node.removeAttribute("role");
            node.removeAttribute("aria-labelledby");
        }
    };

    const update = () => {
        const style = getComputedStyle(node);
        // 1px of slack: a width of 120.4px reads as 120 in clientWidth and 121 in scrollWidth.
        const more =
            (scrolls(style.overflowX) && node.scrollWidth > node.clientWidth + 1) ||
            (scrolls(style.overflowY) && node.scrollHeight > node.clientHeight + 1);
        const needed = more && node.querySelector(TABBABLE) === null;
        if (needed) {
            if (!node.hasAttribute(MARK)) {
                node.setAttribute("tabindex", "0");
                node.setAttribute(MARK, "");
            }
            name(true);
        } else if (node.hasAttribute(MARK)) {
            node.removeAttribute("tabindex");
            node.removeAttribute(MARK);
            name(false);
        }
    };

    update();
    // Its own size changes with the room it has; its content with the app's.
    const sizes = new ResizeObserver(update);
    sizes.observe(node);
    for (const child of node.children) sizes.observe(child);
    const content = new MutationObserver(update);
    content.observe(node, { childList: true, subtree: true, characterData: true });
    return () => {
        sizes.disconnect();
        content.disconnect();
        if (node.hasAttribute(MARK)) {
            node.removeAttribute("tabindex");
            node.removeAttribute(MARK);
            name(false);
        }
    };
}
