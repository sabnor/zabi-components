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
 * The layer is moved when anything scrolls (capture), when the window is
 * resized and when the frame changes size (and the panel, with `watchPanel`);
 * at most once a frame, and only while lifted. A trigger that moves with no
 * such event (an ancestor animating its transform on a timer) is followed at
 * the next one. A trigger scrolled right out of the box that scrolls around
 * it takes its panel with it: the layer is cut where that box ends.
 *
 * Where the Popover API is missing (an older browser, jsdom in tests),
 * `liftLayer` returns null and the panel stays in the page's flow, positioned
 * as it was before this module existed. Nothing here touches `window` at
 * module scope, so it is safe under SSR.
 */

/** Marks a layer; `"top"` while it is lifted into the top layer. */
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
     * Gives the layer's children `pointer-events: auto`, since the layer lets
     * the pointer through and the value is inherited. False for a panel whose
     * own styles set it (Tooltip's bubble takes the pointer only while shown).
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

/** The nearest ancestor of `element` that clips (any `overflow` but `visible`), with the box it clips to. */
function clipperOf(element: Element): DOMRect | null {
    for (
        let current = element.parentElement;
        current && current !== document.body && current !== document.documentElement;
        current = current.parentElement
    ) {
        const style = getComputedStyle(current);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const outer = current.getBoundingClientRect();
        return new DOMRect(
            outer.left + current.clientLeft,
            outer.top + current.clientTop,
            current.clientWidth,
            current.clientHeight,
        );
    }
    return null;
}

/**
 * The styles of a lifted layer. Every property the browser's own `[popover]`
 * rules set (inset, margin, padding, border, colours, overflow, size) is set
 * here inline: the layer has no classes, so nothing else applies to it.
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
};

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
    // The panel takes the pointer that the layer lets through; `pointer-events`
    // is inherited, so it is set on each child, and put back afterwards.
    const children =
        options.pointerEvents === false
            ? []
            : [...layer.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
    const childPointer = children.map((child) => child.style.pointerEvents);

    const restingMark = layer.getAttribute(FLOAT_LAYER_ATTRIBUTE);
    layer.setAttribute("popover", "manual");
    layer.setAttribute(FLOAT_LAYER_ATTRIBUTE, "top");
    for (const [name, value] of Object.entries(LIFTED_STYLE)) layer.style.setProperty(name, value);
    for (const child of children) if (!child.style.pointerEvents) child.style.pointerEvents = "auto";

    const place = () => {
        if (!frame.isConnected) return;
        const box = frame.getBoundingClientRect();
        const style = getComputedStyle(frame);
        const borderLeft = parseFloat(style.borderLeftWidth) || 0;
        const borderTop = parseFloat(style.borderTopWidth) || 0;
        const borderRight = parseFloat(style.borderRightWidth) || 0;
        const borderBottom = parseFloat(style.borderBottomWidth) || 0;
        // The frame's padding box: what `position: absolute` children are placed against.
        layer.style.left = `${box.left + borderLeft}px`;
        layer.style.top = `${box.top + borderTop}px`;
        layer.style.width = `${Math.max(0, box.width - borderLeft - borderRight)}px`;
        layer.style.height = `${Math.max(0, box.height - borderTop - borderBottom)}px`;
        // A trigger scrolled out of the box that scrolls around it takes its
        // panel with it, as it did in the page's flow: the layer is cut where
        // that box ends. Left whole, the panel would float over the page with
        // nothing to show what it belongs to. While any of the trigger can be
        // seen in the box, the panel reaches out of it.
        const clip = clipperOf(frame);
        const outOfView =
            !!clip &&
            (box.bottom <= clip.top || box.top >= clip.bottom || box.right <= clip.left || box.left >= clip.right);
        if (outOfView && clip) {
            const left = box.left + borderLeft;
            const top = box.top + borderTop;
            const x1 = clip.left - left;
            const y1 = clip.top - top;
            const x2 = clip.right - left;
            const y2 = clip.bottom - top;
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

    let frameRequest = 0;
    let closed = false;
    const schedule = (event?: Event) => {
        // The panel scrolling its own list moves nothing it is placed against.
        if (event?.type === "scroll" && event.target instanceof Node && layer.contains(event.target)) return;
        if (frameRequest || closed) return;
        frameRequest = requestAnimationFrame(() => {
            frameRequest = 0;
            if (closed) return;
            place();
            options.onplace?.();
        });
    };
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    const resized = typeof ResizeObserver === "function" ? new ResizeObserver(() => schedule()) : null;
    resized?.observe(frame);
    if (options.watchPanel) for (const child of layer.children) resized?.observe(child);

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
    const scrolled = panel.scrollTop;
    panel.style.maxHeight = "";
    const height = panel.getBoundingClientRect().height;
    panel.style.maxHeight = saved;
    panel.scrollTop = scrolled;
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
