/**
 * What Modal, SlideUp and Drawer share beyond `focus-utils.ts`: the scroll
 * lock on `<body>` and the Tab cycle inside the panel. One copy, so the
 * overlays cannot drift apart and keep working when nested in any order.
 */

import { cycleTrappedFocus, DIALOG_SELECTOR, getFocusableElements } from "./focus-utils.js";
import { readKeyboardInset } from "./keyboard-inset.js";

/**
 * Stops the page behind an overlay from scrolling. Ref-counted on `<body>`
 * (`data-zabi-scroll-lock`), so nested overlays share one lock and the page
 * scrolls again only when the last one has released it.
 *
 * Call it when the overlay opens, in the browser, and call the returned
 * function when it closes.
 */
export function lockBodyScroll(): () => void {
    const body = document.body;
    const count = Number(body.dataset.zabiScrollLock ?? "0");
    if (count === 0) {
        body.dataset.zabiScrollLockOverflow = body.style.overflow;
        body.style.overflow = "hidden";
    }
    body.dataset.zabiScrollLock = String(count + 1);
    return () => {
        const next = Number(body.dataset.zabiScrollLock ?? "1") - 1;
        if (next <= 0) {
            body.style.overflow = body.dataset.zabiScrollLockOverflow ?? "";
            delete body.dataset.zabiScrollLock;
            delete body.dataset.zabiScrollLockOverflow;
        } else {
            body.dataset.zabiScrollLock = String(next);
        }
    };
}

/**
 * Keeps Tab inside `container`: call it from the panel's `keydown` handler.
 * Focusables are re-queried on every Tab, so content added while the overlay
 * is open stays inside the cycle. A Tab that comes from a dialog nested in the
 * container is left to that dialog. The toasts on screen are in the cycle too,
 * after the container's own controls: see `getToastFocusables`.
 */
export function trapTabKey(container: HTMLElement | undefined, event: KeyboardEvent): void {
    if (event.key !== "Tab" || !container) return;
    // A nested dialog handles its own Tab cycle.
    const owner = (event.target as Element | null)?.closest?.(DIALOG_SELECTOR);
    if (owner && owner !== container) return;
    cycleTrappedFocus(container, event);
}

/**
 * Watches a scrolling box in an overlay and reports whether it has to be a
 * Tab stop itself: true when its content is taller than it and holds nothing
 * that can take focus, so the keyboard would otherwise have no way to scroll
 * it. The answer changes with the viewport and with the content (a picture that
 * arrives late too), so it is reported again whenever either does.
 *
 * Call it when the overlay opens, in the browser; the returned function stops it.
 */
export function watchScrollerNeedsFocus(
    box: HTMLElement,
    onChange: (needsFocus: boolean) => void,
): () => void {
    const measure = () => {
        // A pixel over is rounding.
        onChange(box.scrollHeight > box.clientHeight + 1 && getFocusableElements(box).length === 0);
    };
    measure();
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : undefined;
    // The box keeps its size when what is in it grows: the content is watched as well.
    const watchSizes = () => {
        resize?.disconnect();
        for (const element of [box, ...box.children]) resize?.observe(element);
    };
    watchSizes();
    const mutation = new MutationObserver(() => {
        watchSizes();
        measure();
    });
    mutation.observe(box, {
        childList: true,
        subtree: true,
        characterData: true,
        // A control that is disabled, or in a part that is, no longer takes focus.
        attributes: true,
        attributeFilter: ["disabled", "hidden", "inert"],
    });
    return () => {
        resize?.disconnect();
        mutation.disconnect();
    };
}

/** Room kept under the field, so its focus ring is not cut by the footer. */
const FIELD_ROOM = 8;

/** Whether some of the field can be seen in the box that scrolls it, were the box this high. */
function showsIn(box: HTMLElement, field: HTMLElement, height: number): boolean {
    const top = box.getBoundingClientRect().top + box.clientTop;
    const rect = field.getBoundingClientRect();
    return rect.bottom > top && rect.top < top + height;
}

/**
 * Keeps the field that has focus in view when a part of the overlay that
 * scrolls gets lower around it: the footer grows by an error line or a button,
 * or the browser shrinks the page by itself for the on-screen keyboard. The
 * browser moves nothing then, and the field ends up under the footer.
 *
 * Only that part is scrolled, never the page. A field the reader has scrolled
 * out of view is left there. While a sheet is dragged, and until it has come
 * to rest, nothing is scrolled: a pull on the content moves the sheet only
 * while the content is at its top.
 */
function keepFocusedFieldInView(root: HTMLElement): () => void {
    if (typeof ResizeObserver !== "function") return () => {};
    let field: HTMLElement | undefined;
    let frame = 0;
    /**
     * The parts that scroll around the field, each with the height it had
     * last, and whether the reader has scrolled the field out of view in it.
     * That is noted as the field takes focus, as they scroll and as the part
     * gets higher: once it is lower it cannot be told from a field that new
     * text above has pushed down.
     */
    const boxes = new Map<HTMLElement, { height: number; away: boolean }>();
    const reveal = () => {
        if (!field) return;
        for (const [box, last] of boxes) {
            const height = box.clientHeight;
            const lower = height < last.height;
            if (height > last.height && showsIn(box, field, height)) last.away = false;
            last.height = height;
            if (!lower || last.away) continue;
            const top = box.getBoundingClientRect().top + box.clientTop;
            const rect = field.getBoundingClientRect();
            // What a bar at the bottom of the box has reserved for itself (StickyActionBar).
            const reserved = parseFloat(getComputedStyle(box).scrollPaddingBottom) || 0;
            const hidden = rect.bottom + FIELD_ROOM - (top + height - reserved);
            // No further than the field's own top: one taller than the room shows its start.
            const move = Math.min(hidden, rect.top - top);
            if (move > 0) box.scrollTop += Math.ceil(move);
        }
    };
    /** The sheet around the field while a finger moves it. */
    const dragged = () => field?.closest<HTMLElement>('[role][data-dragging="true"]');
    const onResize = () => {
        if (frame) return;
        const panel = dragged();
        if (!panel) return reveal();
        const rest = () => {
            const moving =
                dragged() ||
                panel.getAnimations?.().some(
                    ({ playState, effect }) =>
                        // One without an end is not the sheet coming to rest.
                        playState === "running" &&
                        effect?.getComputedTiming().iterations !== Infinity,
                );
            frame = moving ? requestAnimationFrame(rest) : 0;
            if (!moving) reveal();
        };
        frame = requestAnimationFrame(rest);
    };
    const observer = new ResizeObserver(onResize);
    const onScroll = (event: Event) => {
        const box = event.currentTarget as HTMLElement;
        const last = boxes.get(box);
        // By the height it had: it may have got lower since, in the same frame.
        if (field && last) last.away = !showsIn(box, field, last.height);
    };
    const release = () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        frame = 0;
        for (const box of boxes.keys()) box.removeEventListener("scroll", onScroll);
        boxes.clear();
        field = undefined;
    };
    const watch = (target: EventTarget | null) => {
        release();
        if (!(target instanceof HTMLElement) || target === root || !root.contains(target)) return;
        field = target;
        /** Something on the way sticks to the next box, and does not move as that one scrolls. */
        let stuck = false;
        for (
            let node: HTMLElement | null = target;
            node && node !== root;
            node = node.parentElement
        ) {
            const { overflowY, position, top, bottom } = getComputedStyle(node);
            if (node !== target && (overflowY === "auto" || overflowY === "scroll")) {
                if (!stuck) {
                    boxes.set(node, {
                        height: node.clientHeight,
                        away: !showsIn(node, target, node.clientHeight),
                    });
                    observer.observe(node);
                    node.addEventListener("scroll", onScroll, { passive: true });
                }
                stuck = false;
            }
            if (position === "fixed") break;
            // Not one that sticks sideways only, such as the first column of a table.
            if (position === "sticky" && (top !== "auto" || bottom !== "auto")) stuck = true;
        }
    };
    const onFocusIn = (event: FocusEvent) => watch(event.target);
    watch(document.activeElement);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", release);
    return () => {
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("focusout", release);
        release();
    };
}

/**
 * Keeps an overlay on the part of the screen the on-screen keyboard leaves.
 *
 * Where the keyboard covers the page instead of shrinking it (iOS Safari,
 * Chrome on Android), a panel at the bottom of a `fixed inset-0` root ends up
 * behind it, footer and all. This moves the root's bottom edge up to the top
 * of the keyboard (and its top edge down, if the browser has panned the
 * screen), so everything laid out against the root follows: a sheet's height,
 * a pinned footer, a drawer's end. `data-keyboard-open` is set on the root
 * meanwhile. The field that has focus is scrolled back into view once the
 * root has its new size. Where the page shrinks by itself, the root is left
 * alone, and the field is kept in view as the part that scrolls gets lower
 * (`keepFocusedFieldInView`).
 *
 * The root is usually the backdrop as well: while it is moved, its dimming is
 * carried on past its edges, so the page does not show undimmed where the
 * keyboard was while that slides away.
 *
 * `root` is the overlay's outermost, fixed element. Call it when the overlay
 * opens, in the browser; the returned function stops it and puts the root back.
 */
export function followKeyboard(root: HTMLElement): () => void {
    if (typeof window === "undefined") return () => {};
    const viewport = window.visualViewport;
    const restore = () => {
        root.style.bottom = "";
        root.style.top = "";
        root.style.boxShadow = "";
        delete root.dataset.keyboardOpen;
    };
    let last = "";
    const update = () => {
        const inset = readKeyboardInset();
        // How far the browser has panned the screen to show the field. It
        // counts when the pan is complete as well: nothing of the page is
        // under the keyboard then (the inset is 0), and the top of the root
        // is as far above the screen as the keyboard is tall.
        const shorter =
            !!viewport &&
            Math.abs(viewport.scale - 1) <= 0.01 &&
            document.documentElement.clientHeight - viewport.height > 1;
        const panned = shorter ? Math.max(0, Math.round(viewport.offsetTop)) : 0;
        const key = `${inset}:${panned}`;
        if (key === last) return;
        last = key;
        if (inset > 0 || panned > 0) {
            root.style.bottom = inset > 0 ? `${inset}px` : "";
            root.style.top = panned > 0 ? `${panned}px` : "";
            root.dataset.keyboardOpen = "true";
            // The root is the backdrop too. What it no longer covers is under
            // the keyboard, but shows for a moment while the keyboard slides
            // away: the dimming goes on past the root's edges.
            const dim = getComputedStyle(root).backgroundColor;
            root.style.boxShadow =
                dim && dim !== "transparent" && dim !== "rgba(0, 0, 0, 0)"
                    ? `0 0 0 100vmax ${dim}`
                    : "";
        } else {
            restore();
        }
        notifyOverlayFooters();
        const active = document.activeElement;
        if (inset > 0 && active instanceof HTMLElement && root.contains(active)) {
            active.scrollIntoView?.({ block: "nearest" });
        }
    };
    update();
    const stopKeeping = keepFocusedFieldInView(root);
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
        viewport?.removeEventListener("resize", update);
        viewport?.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
        stopKeeping();
        restore();
    };
}

/**
 * The parts of the open overlays that must stay in reach while something is
 * drawn over them: the header, with its close button, and a footer pinned to
 * the bottom. One entry per overlay that has said so, oldest first.
 */
interface OverlayParts {
    panel: Element | null;
    header?: HTMLElement;
    footer?: HTMLElement;
}
const overlayParts: OverlayParts[] = [];
const footerListeners = new Set<() => void>();

function notifyOverlayFooters(): void {
    for (const listener of footerListeners) listener();
}

function registerOverlayPart(part: "header" | "footer", element: HTMLElement): () => void {
    const panel = element.closest<HTMLElement>(DIALOG_SELECTOR);
    let entry = panel ? overlayParts.find((candidate) => candidate.panel === panel) : undefined;
    if (!entry) {
        entry = { panel };
        overlayParts.push(entry);
    }
    const mine = entry;
    mine[part] = element;
    const observer =
        typeof ResizeObserver === "function" ? new ResizeObserver(notifyOverlayFooters) : undefined;
    observer?.observe(element);
    notifyOverlayFooters();
    // An overlay that slides in is still on its way when its parts are
    // rendered, and a move is not a change of size: say so again once the
    // panel has come to rest.
    let frame = 0;
    const settle = () => {
        frame = 0;
        if (typeof panel?.getAnimations === "function" && panel.getAnimations().length > 0) {
            frame = requestAnimationFrame(settle);
            return;
        }
        notifyOverlayFooters();
    };
    if (panel && typeof requestAnimationFrame === "function") frame = requestAnimationFrame(settle);
    return () => {
        if (frame) cancelAnimationFrame(frame);
        observer?.disconnect();
        if (mine[part] === element) delete mine[part];
        if (!mine.header && !mine.footer) {
            const index = overlayParts.indexOf(mine);
            if (index !== -1) overlayParts.splice(index, 1);
        }
        notifyOverlayFooters();
    };
}

/**
 * Says that `footer` is pinned to the bottom of an open overlay, so what is
 * drawn over the overlays (the toast stack) can stay off it. Call it when the
 * footer is rendered, in the browser; the returned function withdraws it.
 */
export function registerOverlayFooter(footer: HTMLElement): () => void {
    return registerOverlayPart("footer", footer);
}

/**
 * Says that `header` is the top of an open overlay and holds its close
 * button, so the toast stack starts below it and never lies over the one
 * control that always closes the overlay. Call it when the header is
 * rendered, in the browser; the returned function withdraws it.
 */
export function registerOverlayHeader(header: HTMLElement): () => void {
    return registerOverlayPart("header", header);
}

/** The parts of the overlay opened last that has registered any. */
function topOverlayParts(): OverlayParts | undefined {
    for (let index = overlayParts.length - 1; index >= 0; index -= 1) {
        const entry = overlayParts[index];
        if (entry.header?.isConnected || entry.footer?.isConnected) return entry;
    }
    return undefined;
}

/** The footer of the overlay on top, if it has one. */
export function topOverlayFooter(): HTMLElement | null {
    const footer = topOverlayParts()?.footer;
    return footer?.isConnected ? footer : null;
}

/** The header of the overlay on top, if it has one. */
export function topOverlayHeader(): HTMLElement | null {
    const header = topOverlayParts()?.header;
    return header?.isConnected ? header : null;
}

/** Calls `listener` whenever a registered header or footer appears, goes, moves or changes size. */
export function watchOverlayFooters(listener: () => void): () => void {
    footerListeners.add(listener);
    return () => {
        footerListeners.delete(listener);
    };
}
