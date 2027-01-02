/**
 * Lifts a floating panel (a menu, a list of options, a picker) into the
 * browser's top layer, so nothing around its trigger can paint over it or cut
 * it off.
 *
 * A panel placed with `position: absolute` and a z-index stays inside every
 * stacking context around it. An ancestor with a running transform or opacity
 * animation, a `filter`, `will-change`, `contain` or `isolation` forms one, and
 * the panel then paints under whatever comes after that ancestor, whatever its
 * z-index; an `overflow: hidden` ancestor cuts it off. The top layer is above
 * all of them, and above a Modal or Drawer opened before it.
 *
 * How: the panel sits in a wrapper, the layer. Until it is lifted the layer is
 * `display: contents`, so the panel is laid out exactly as it always was. Lifted,
 * the layer becomes a manual popover (`popover="manual"`, `showPopover()`): it
 * is put in the top layer, given `position: fixed`, and kept over its frame,
 * the box the panel used to be positioned against (its offset parent). The
 * panel inside keeps its own classes (`top-full`, `start-0`, `inset-x-0`,
 * `min-w-…`, `mt-2`), so its width, offset, radius, shadow and height limit
 * are the ones it had. The layer lets the pointer through (`pointer-events:
 * none`); the panel takes it.
 *
 * What does not change:
 * - The DOM. The panel stays where the component rendered it, so `contains()`
 *   checks for an outside press, a dialog's focus trap, `aria-controls`, the
 *   Tab order and inherited styles (a `.dark` ancestor, `dir`) all see it
 *   where they always did.
 * - Who decides. A manual popover never closes by itself: Escape, an outside
 *   press and focus stay the component's own logic.
 *
 * While lifted, and only then, the layer is checked once a frame
 * (requestAnimationFrame) and moved when the frame has moved or changed size,
 * or when anything scrolled (capture) or the window was resized; the panel
 * changing size counts too with `watchPanel`. That follows what sends no
 * event at all, such as content added above the trigger or an ancestor's
 * transform animation. A trigger scrolled right out of the boxes that scroll
 * around it takes its panel with it: the layer is cut to what they show.
 *
 * The top layer is above everything that is not in it, so the overlays and
 * the toasts are lifted too (`liftOverlay`, `topLayerOverlay`): Modal,
 * Drawer, BottomSheet, SlideUp, PhotoViewer (and ConfirmDialog, through
 * Modal), the Toaster's region and a viewport Toast. An overlay shown after a
 * panel is above it, a panel opened inside an overlay is above that overlay,
 * and the toasts are shown again above anything lifted after them.
 *
 * Known limits: under an ancestor `scale()` or `zoom` a panel is no longer
 * scaled with its trigger. Layers lifted inside a panel are not closed with
 * it if the panel ever stays mounted while closed (today closing unmounts it).
 *
 * Where the Popover API is missing (an older browser, jsdom in tests),
 * `liftLayer` returns null and the panel stays in the page's flow, positioned
 * as it was before this module existed. Nothing here touches `window` at
 * module scope, so it is safe under SSR.
 */

/** Marks a layer; `"top"` (or `"top-passive"`, see `pointerEvents`) while it is lifted into the top layer. */
export const FLOAT_LAYER_ATTRIBUTE = "data-float-layer";

/**
 * Whether this browser has the Popover API. Read in the browser only, when a
 * panel opens: false on the server.
 */
export function supportsTopLayer(): boolean {
    return (
        typeof HTMLElement !== "undefined" &&
        typeof (HTMLElement.prototype as Partial<HTMLElement>).showPopover === "function"
    );
}

export interface FloatLayer {
    /** The wrapper that was lifted. */
    readonly element: HTMLElement;
    /** Moves the layer over its frame again now. */
    place(): void;
    /** Takes the layer back into the page's flow. Safe to call twice. */
    close(): void;
}

export interface LiftOptions {
    /**
     * The box the panel was positioned against. Without it, the offset parent
     * of the layer's first child, read before the layer is lifted.
     */
    frame?: HTMLElement | null;
    /** Runs after every move, for a component that also flips or limits its panel. */
    onplace?: () => void;
    /**
     * Gives the layer's children the pointer back (`pointer-events: auto`),
     * since the layer lets it through and the value is inherited. False for a
     * panel whose own styles decide it (Tooltip's bubble takes the pointer
     * only while shown).
     */
    pointerEvents?: boolean;
    /**
     * Also moves the layer, and calls `onplace`, when the panel changes size
     * (results arrive, a search filters them): for a list that may have to
     * change sides. Off by default: a panel that `onplace` narrows would
     * otherwise be measured again at every change it makes itself.
     */
    watchPanel?: boolean;
}

/**
 * Where every ancestor of `element` that clips (any `overflow` but `visible`)
 * lets something be seen: the intersection of their insides, in viewport
 * coordinates. Null when only the viewport clips.
 */
function visibleArea(element: Element): DOMRect | null {
    let area: { left: number; top: number; right: number; bottom: number } | null = null;
    for (
        let current = element.parentElement;
        current && current !== document.body && current !== document.documentElement;
        current = current.parentElement
    ) {
        const style = getComputedStyle(current);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const outer = current.getBoundingClientRect();
        const left = outer.left + current.clientLeft;
        const top = outer.top + current.clientTop;
        const box = { left, top, right: left + current.clientWidth, bottom: top + current.clientHeight };
        area = area
            ? {
                  left: Math.max(area.left, box.left),
                  top: Math.max(area.top, box.top),
                  right: Math.min(area.right, box.right),
                  bottom: Math.min(area.bottom, box.bottom),
              }
            : box;
    }
    return area
        ? new DOMRect(area.left, area.top, Math.max(0, area.right - area.left), Math.max(0, area.bottom - area.top))
        : null;
}

/**
 * The styles of a lifted layer. Every property the browser's own `[popover]`
 * rules set (inset, margin, padding, border, colours, overflow, size) is set
 * here inline, and so is everything a page's own `[popover]` or
 * `:popover-open` rules commonly set (an entrance animation, a transform, a
 * shadow): the layer has no classes, and only the panel inside it is styled.
 */
const LIFTED_STYLE: Record<string, string> = {
    display: "block",
    position: "fixed",
    inset: "auto",
    margin: "0",
    padding: "0",
    border: "0",
    background: "transparent",
    color: "inherit",
    overflow: "visible",
    "pointer-events": "none",
    "box-sizing": "border-box",
    "max-width": "none",
    "max-height": "none",
    "min-width": "0",
    "min-height": "0",
    transform: "none",
    translate: "none",
    scale: "none",
    rotate: "none",
    opacity: "1",
    filter: "none",
    "box-shadow": "none",
    animation: "none",
    transition: "none",
};

/**
 * The panel takes the pointer that the layer lets through. `pointer-events`
 * is inherited, so a rule gives the layer's children `auto` back: a rule and
 * not an inline style, which Svelte would wipe whenever it rewrites a panel's
 * `style`. In the `base` layer, so a panel's own class (Tooltip's bubble,
 * which takes the pointer only while shown) still wins. Added once, in the
 * browser, when the first layer is lifted.
 *
 * The second rule is for an overlay lifted whole (`liftOverlay`): it undoes
 * what the browser's own `[popover]` rules would add to its root (a
 * fit-content size, `inset: 0`, auto overflow, the system's colours). Also in
 * `base`, so the overlay's own classes (`fixed inset-0 bg-overlay`, `h-dvh`)
 * decide everything they set, as they did before it was lifted.
 */
const POINTER_RULE = `@layer base {
    [data-float-layer="top"] > * { pointer-events: auto; }
    [data-float-overlay]:popover-open {
        inset: auto; width: auto; height: auto; max-width: none; max-height: none;
        margin: 0; padding: 0; border: 0; overflow: visible;
        color: inherit; background-color: transparent;
    }
    [data-float-overlay]:popover-open, [data-float-layer^="top"] { margin: 0 !important; border-width: 0 !important; }
    [data-float-overlay]::backdrop, [data-float-layer^="top"]::backdrop { display: none !important; }
}`;
let pointerRuleAdded = false;
function addPointerRule(): boolean {
    if (pointerRuleAdded) return true;
    try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(POINTER_RULE);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
        pointerRuleAdded = true;
    } catch {
        // No constructable style sheets: the children get an inline style instead.
    }
    return pointerRuleAdded;
}

function frameOf(layer: HTMLElement, given?: HTMLElement | null): HTMLElement | null {
    if (given) return given;
    const first = layer.firstElementChild;
    const parent = first instanceof HTMLElement ? first.offsetParent : null;
    return parent instanceof HTMLElement ? parent : layer.parentElement;
}

/**
 * Lifts `layer` into the top layer and keeps it over its frame. Returns null,
 * changing nothing, where the Popover API is missing or refuses: the panel
 * then stays where the page's flow puts it.
 */
export function liftLayer(layer: HTMLElement, options: LiftOptions = {}): FloatLayer | null {
    if (!supportsTopLayer() || !layer.isConnected) return null;
    const frame = frameOf(layer, options.frame);
    if (!frame) return null;

    const restingStyle = layer.getAttribute("style");
    const restingMark = layer.getAttribute(FLOAT_LAYER_ATTRIBUTE);
    // `top` gives the children the pointer (see POINTER_RULE); `top-passive`
    // leaves it to the panel's own styles.
    const passive = options.pointerEvents === false;
    // Without the rule, an inline style on each child, put back on close.
    const inlinePointer = !passive && !addPointerRule();
    const children = inlinePointer
        ? [...layer.children].filter((child): child is HTMLElement => child instanceof HTMLElement)
        : [];
    const childPointer = children.map((child) => child.style.pointerEvents);

    layer.setAttribute("popover", "manual");
    layer.setAttribute(FLOAT_LAYER_ATTRIBUTE, passive ? "top-passive" : "top");
    for (const [name, value] of Object.entries(LIFTED_STYLE)) layer.style.setProperty(name, value);
    for (const child of children) if (!child.style.pointerEvents) child.style.pointerEvents = "auto";

    /** Where the frame was at the last move, to tell whether it has moved since. */
    let last = "";
    const place = () => {
        if (!frame.isConnected) return;
        const box = frame.getBoundingClientRect();
        last = `${box.left},${box.top},${box.width},${box.height}`;
        const style = getComputedStyle(frame);
        const borderLeft = parseFloat(style.borderLeftWidth) || 0;
        const borderTop = parseFloat(style.borderTopWidth) || 0;
        const borderRight = parseFloat(style.borderRightWidth) || 0;
        const borderBottom = parseFloat(style.borderBottomWidth) || 0;
        // The frame's padding box: what `position: absolute` children are placed against.
        const left = box.left + borderLeft;
        const top = box.top + borderTop;
        layer.style.left = `${left}px`;
        layer.style.top = `${top}px`;
        layer.style.width = `${Math.max(0, box.width - borderLeft - borderRight)}px`;
        layer.style.height = `${Math.max(0, box.height - borderTop - borderBottom)}px`;
        // A trigger scrolled out of the boxes that scroll around it takes its
        // panel with it, as it did in the page's flow: the layer is cut to
        // what those boxes let be seen. Left whole, the panel would float over
        // the page with nothing to show what it belongs to. While any of the
        // trigger can be seen, the panel reaches out of them.
        const area = visibleArea(frame);
        const outOfView =
            !!area &&
            (box.bottom <= area.top || box.top >= area.bottom || box.right <= area.left || box.left >= area.right);
        if (outOfView && area) {
            const x1 = area.left - left;
            const y1 = area.top - top;
            const x2 = area.right - left;
            const y2 = area.bottom - top;
            layer.style.clipPath = `polygon(${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px)`;
        } else {
            layer.style.clipPath = "";
        }
    };

    place();
    try {
        layer.showPopover();
    } catch {
        restore();
        return null;
    }
    raiseKept(layer);

    let closed = false;
    let pending = false;
    const move = () => {
        place();
        options.onplace?.();
    };
    // Something changed that may move the trigger, or the room around it:
    // moved on the next frame.
    const schedule = (event?: Event) => {
        // The panel scrolling its own list moves nothing it is placed against.
        if (event?.type === "scroll" && event.target instanceof Node && layer.contains(event.target)) return;
        pending = true;
    };
    // Once a frame while lifted: moved when asked to, or when the frame is no
    // longer where it was. The second catches what sends no event at all:
    // content added above the trigger, an ancestor's transform animation.
    // One `getBoundingClientRect` a frame, and only while a panel is open.
    let frameRequest = 0;
    const tick = () => {
        frameRequest = 0;
        if (closed) return;
        if (frame.isConnected) {
            const box = frame.getBoundingClientRect();
            const now = `${box.left},${box.top},${box.width},${box.height}`;
            if (pending || now !== last) {
                pending = false;
                move();
            }
        }
        frameRequest = requestAnimationFrame(tick);
    };
    frameRequest = requestAnimationFrame(tick);
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    const resized =
        options.watchPanel && typeof ResizeObserver === "function" ? new ResizeObserver(() => schedule()) : null;
    if (resized) for (const child of layer.children) resized.observe(child);

    function restore() {
        layer.removeAttribute("popover");
        if (restingMark === null) layer.removeAttribute(FLOAT_LAYER_ATTRIBUTE);
        else layer.setAttribute(FLOAT_LAYER_ATTRIBUTE, restingMark);
        if (restingStyle === null) layer.removeAttribute("style");
        else layer.setAttribute("style", restingStyle);
        children.forEach((child, index) => (child.style.pointerEvents = childPointer[index]));
    }

    return {
        element: layer,
        place,
        close() {
            if (closed) return;
            closed = true;
            if (frameRequest) cancelAnimationFrame(frameRequest);
            window.removeEventListener("scroll", schedule, true);
            window.removeEventListener("resize", schedule);
            resized?.disconnect();
            try {
                if (layer.isConnected && layer.matches(":popover-open")) layer.hidePopover();
            } catch {
                // Already hidden (removed from the page, say): nothing to undo.
            }
            restore();
        },
    };
}

/**
 * Layers that stay above every other one: the toasts. The top layer is in
 * the order things were shown, so each time anything else is lifted these are
 * shown again (hidden and shown in the same task, so the browser never lays
 * them out hidden: nothing inside loses focus or restarts an animation).
 */
const kept = new Set<HTMLElement>();

/**
 * Hides and shows `element` again, so it goes to the top of the top layer.
 * Its box is rebuilt, and the browser forgets how far it and what is inside
 * it were scrolled (the toast stack scrolls to its newest toast): put back.
 */
function reshow(element: HTMLElement): void {
    const scrolled = [element, ...element.querySelectorAll<HTMLElement>("*")]
        .filter((node) => node.scrollTop !== 0 || node.scrollLeft !== 0)
        .map((node) => ({ node, top: node.scrollTop, left: node.scrollLeft }));
    if (element.matches(":popover-open")) element.hidePopover();
    element.showPopover();
    for (const { node, top, left } of scrolled) {
        node.scrollTop = top;
        node.scrollLeft = left;
    }
}

function raiseKept(except?: HTMLElement): void {
    for (const element of kept) {
        if (element === except || !element.isConnected) continue;
        // A panel lifted from inside a toast (its own content) stays above it.
        if (except && element.contains(except)) continue;
        // Nothing to show: an empty toast region is raised with the next toast.
        if (!element.firstElementChild) continue;
        try {
            if (!element.matches(":popover-open")) continue;
            reshow(element);
        } catch {
            // Taken out of the page meanwhile: nothing to raise.
        }
    }
}

export interface OverlayOptions {
    /** Shown again above anything lifted after it: for the toasts, which stay on top. */
    keepOnTop?: boolean;
}

export interface LiftedOverlay {
    /** Shows it again, above everything lifted since (a new toast). */
    raise(): void;
    /** Puts it back in the page's stacking, under its z-index. Safe to call twice. */
    close(): void;
}

/**
 * Lifts a whole overlay into the top layer: the root of a Modal, Drawer,
 * BottomSheet, SlideUp or PhotoViewer (its backdrop, `fixed inset-0`), or the
 * Toaster's region. Floating panels are lifted when they open, so an overlay
 * placed with a z-index would stay under a panel opened before it; lifted
 * when it opens too, it goes above that panel, and a panel opened from inside
 * it goes above it in turn, since the top layer is in the order things were
 * shown.
 *
 * Nothing moves in the DOM and nothing else changes: the overlay keeps its
 * classes, focus trap, scroll lock, backdrop and animations. The browser's
 * own `[popover]` rules are undone by a rule in the `base` layer (see
 * POINTER_RULE), so the overlay's classes decide its size and colours.
 *
 * Returns null, changing nothing, without the Popover API or constructable
 * style sheets: the overlay then stays under its z-index, as before.
 */
export function liftOverlay(node: HTMLElement, options: OverlayOptions = {}): LiftedOverlay | null {
    if (!supportsTopLayer() || !node.isConnected || !addPointerRule()) return null;
    if (node.hasAttribute("popover")) return null;
    node.setAttribute("popover", "manual");
    node.setAttribute("data-float-overlay", "");
    try {
        node.showPopover();
    } catch {
        node.removeAttribute("popover");
        node.removeAttribute("data-float-overlay");
        return null;
    }
    // Panels (or a nested overlay) lifted inside it in the same update were
    // shown before it, and would be under its backdrop: shown again, in order.
    for (const inner of node.querySelectorAll<HTMLElement>("[data-float-layer^='top'], [data-float-overlay]")) {
        try {
            if (inner.matches(":popover-open")) reshow(inner);
        } catch {
            // Gone meanwhile.
        }
    }
    if (options.keepOnTop) kept.add(node);
    // A new toast is on top already; anything else goes under the toasts.
    else raiseKept(node);
    let closed = false;
    // Moving an open popover in the DOM (a portal given a new target, a keyed
    // list reordered) hides it, and it would stay hidden while its focus trap
    // and scroll lock went on: shown again where it now is.
    const onToggle = (event: Event) => {
        if (closed || (event as Event & { newState?: string }).newState !== "closed") return;
        queueMicrotask(() => {
            if (closed || !node.isConnected) return;
            try {
                if (!node.matches(":popover-open")) {
                    node.showPopover();
                    if (!options.keepOnTop) raiseKept(node);
                }
            } catch {
                // Not showable here.
            }
        });
    };
    node.addEventListener("toggle", onToggle);
    return {
        raise() {
            if (closed || !node.isConnected) return;
            try {
                reshow(node);
            } catch {
                // Taken out of the page meanwhile.
            }
            // A new toast goes above everything; other kept layers stay above it in their order.
            raiseKept(node);
        },
        close() {
            if (closed) return;
            closed = true;
            node.removeEventListener("toggle", onToggle);
            kept.delete(node);
            try {
                if (node.isConnected && node.matches(":popover-open")) node.hidePopover();
            } catch {
                // Already hidden.
            }
            node.removeAttribute("popover");
            node.removeAttribute("data-float-overlay");
        },
    };
}

/**
 * `use:topLayerOverlay` on the root of an overlay: lifted when it is mounted
 * (after a portal on the same element has moved it, since moving a shown
 * popover hides it), put back when it is destroyed. `{ enabled: false }`
 * keeps it under its z-index.
 */
export function topLayerOverlay(
    node: HTMLElement,
    params: (OverlayOptions & { enabled?: boolean }) | undefined = {},
) {
    let lifted: LiftedOverlay | null = null;
    let current = params ?? {};
    let destroyed = false;
    const sync = () => {
        if (destroyed) return;
        if (current.enabled === false) {
            lifted?.close();
            lifted = null;
            return;
        }
        // Moved by a portal since it was lifted: being moved hid it.
        if (lifted && !node.matches(":popover-open")) {
            lifted.close();
            lifted = null;
        }
        lifted ??= liftOverlay(node, current);
    };
    // After the actions declared before this one (a portal) have run.
    queueMicrotask(sync);
    return {
        update(next: (OverlayOptions & { enabled?: boolean }) | undefined) {
            current = next ?? {};
            queueMicrotask(sync);
        },
        destroy() {
            destroyed = true;
            lifted?.close();
        },
        /** For a component that has to bring it forward (a new toast). */
        get lifted() {
            return lifted;
        },
    };
}

export interface BlockFit {
    /** The side of the anchor the panel opens on. */
    block: "bottom" | "top";
    /** A height limit to set, in px, or null when the panel fits as its classes size it. */
    maxHeight: number | null;
}

/**
 * The side a list that hangs under `anchor` opens on, and a height limit when
 * neither side has room for it: below when it fits there, above when only
 * that fits, else the side with more room, limited to it. The list's height is
 * the one its classes give it (`max-h-64`, say): an inline limit set by an
 * earlier answer is lifted while it is measured. Without a layout (jsdom),
 * below with no limit, as before.
 */
export function fitBlock(
    anchor: Element,
    panel: HTMLElement,
    { gap = 4, margin = 8 }: { gap?: number; margin?: number } = {},
): BlockFit {
    const saved = panel.style.maxHeight;
    // The panel scrolls, or the list directly inside it does (MultiSelect).
    const scrollers = [panel, ...panel.children];
    const scrolled = scrollers.map((element) => element.scrollTop);
    panel.style.maxHeight = "";
    const height = panel.getBoundingClientRect().height;
    panel.style.maxHeight = saved;
    scrollers.forEach((element, index) => {
        if (element.scrollTop !== scrolled[index]) element.scrollTop = scrolled[index];
    });
    if (!height) return { block: "bottom", maxHeight: null };

    const box = anchor.getBoundingClientRect();
    const root = document.documentElement;
    const viewportHeight = root.clientHeight || window.innerHeight;
    const room = {
        bottom: viewportHeight - margin - box.bottom - gap,
        top: box.top - gap - margin,
    };
    const block: BlockFit["block"] =
        room.bottom >= height || room.bottom >= room.top ? "bottom" : "top";
    return {
        block,
        maxHeight: height > room[block] ? Math.max(0, Math.floor(room[block])) : null,
    };
}
