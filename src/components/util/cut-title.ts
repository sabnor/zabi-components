/**
 * An attachment for text that is cut with an ellipsis or a line clamp: while
 * the text is cut, the element's `title` holds the whole of it, so a pointer
 * that rests on it shows what the ellipsis hides. While it fits there is no
 * `title`, so nothing pops up for text that is already all there.
 *
 * Put it on the element that cuts the text (the one with `truncate` or
 * `line-clamp-*`). The `title` is the very text the element shows, so it
 * adds nothing for a screen reader: a `title` equal to an element's name is
 * not made its description (checked in Chromium's accessibility tree), and
 * on a span inside a control it is neither the control's name nor its
 * description. Only ever while the text is cut, so a text that fits has none.
 *
 * An element that already has a `title` of its own keeps it, untouched.
 * Nothing happens on the server or without `ResizeObserver`: the full text
 * is in the page either way, and the `title` is only an aid for the eye.
 *
 * ```svelte
 * <span class="min-w-0 truncate" {@attach cutTitle}>{label}</span>
 * ```
 */
export function cutTitle(node: HTMLElement): (() => void) | void {
    if (typeof ResizeObserver === "undefined") return;
    // The app's own title wins, and is never taken away.
    if (node.hasAttribute("title")) return;

    const update = () => {
        const style = getComputedStyle(node);
        const clamped = style.webkitLineClamp !== "" && style.webkitLineClamp !== "none" && style.webkitLineClamp !== undefined;
        // 1px of slack: a width of 120.4px reads as 120 in clientWidth and 121 in scrollWidth.
        const cut = node.scrollWidth > node.clientWidth + 1 || (clamped && node.scrollHeight > node.clientHeight + 1);
        const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
        if (cut && text) {
            if (node.getAttribute("title") !== text) node.setAttribute("title", text);
        } else if (node.hasAttribute("title")) {
            node.removeAttribute("title");
        }
    };

    update();
    // Its own width changes with the room it has; its text with the app's.
    const sizes = new ResizeObserver(update);
    sizes.observe(node);
    const words = new MutationObserver(update);
    words.observe(node, { characterData: true, childList: true, subtree: true });
    // A web font that arrives late makes the text wider in a box that keeps its width.
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    fonts?.addEventListener?.("loadingdone", update);
    return () => {
        sizes.disconnect();
        words.disconnect();
        fonts?.removeEventListener?.("loadingdone", update);
        node.removeAttribute("title");
    };
}
