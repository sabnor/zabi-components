/**
 * Whether a press on a surface that is a control itself (a Card with
 * `onclick`) was meant for the surface, or for a control inside it.
 */

/**
 * What takes its own presses. Attributes and not tag names alone: a link
 * without an address is text, and a `div` with an interactive role is a control.
 * A label counts when it has a control, whose press it is.
 */
const CONTROL_TAGS = "a[href], area[href], button, input, select, textarea, summary, audio[controls], video[controls], iframe, embed, object";
const CONTROL_ROLES = new Set([
    "button",
    "checkbox",
    "combobox",
    "gridcell",
    "link",
    "listbox",
    "menu",
    "menubar",
    "menuitem",
    "menuitemcheckbox",
    "menuitemradio",
    "option",
    "radio",
    "scrollbar",
    "searchbox",
    "slider",
    "spinbutton",
    "switch",
    "tab",
    "textbox",
    "treeitem",
    // An overlay drawn in place, not in the body, is over the surface and not part of it.
    "alertdialog",
    "dialog",
]);

function isControl(element: Element): boolean {
    if (element.matches(CONTROL_TAGS)) return true;
    if (element.localName === "label" && (element as HTMLLabelElement).control) return true;
    // The first role is the one that counts; the rest are fallbacks.
    const role = element.getAttribute("role")?.trim().split(/\s+/)[0]?.toLowerCase();
    if (role && CONTROL_ROLES.has(role)) return true;
    const editable = element.getAttribute("contenteditable");
    if (editable !== null && editable.toLowerCase() !== "false") return true;
    // What a control has opened belongs to it, the padding around a list and the
    // backdrop around a dialog drawn in place included. (The library's popups are in a float layer.)
    return element.matches("[data-float-layer], [popover], [data-overlay-depth]");
}

/**
 * True when nothing between the target of `event` and `surface` is a control.
 * It reads the event's path, not the tree: the path reaches into an open
 * shadow root, and it still holds a control that its own handler has just
 * removed. A press in something moved elsewhere in the page does not come
 * through the surface at all.
 */
export function isOwnPress(event: Event, surface: EventTarget | null): boolean {
    for (const node of event.composedPath()) {
        if (node === surface) return true;
        if (node instanceof Element && isControl(node)) return false;
    }
    return true;
}
