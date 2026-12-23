/** Focus helpers for overlays (modals, sheets). Requires `app.css` focus ring classes. */

/** From `app.css` `@layer components` — import the library/app stylesheet. */
export const FOCUS_BRAND_CLASS = "focus-brand";

/** Every dialog panel: `dialog` and `alertdialog` are both dialogs to a focus trap. */
export const DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"]';

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
    const selector = [
        'button:not([disabled])',
        '[href]',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
    ].join(', ');

    return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => {
            // `tabindex="-1"` takes a control out of the Tab order whatever it
            // is: the items of a list with one roving Tab stop are buttons,
            // and counting them made a focus trap think the last of them was
            // its last stop, so Tab from the real one left the dialog.
            if (el.getAttribute('tabindex') === '-1') return false;
            const style = window.getComputedStyle(el);
            return style.display !== 'none' && style.visibility !== 'hidden';
        }
    );
}

/** The region a `Toaster` renders its toasts in. */
export const TOAST_REGION_SELECTOR = "[data-zabi-toaster]";

/**
 * Whether an event's target is in a toast. A toast is drawn over whatever is
 * open, and a press on it is for the toast (to hold it, read it, dismiss it):
 * a menu or a panel that closes on a press outside itself asks this first,
 * and leaves a press on a toast alone.
 */
export function isInsideToastRegion(target: unknown): boolean {
    if (typeof Node === "undefined" || !(target instanceof Node)) return false;
    // A press on text can report the text node.
    const element = target instanceof Element ? target : target.parentElement;
    return !!element?.closest(TOAST_REGION_SELECTOR);
}

/**
 * The controls of the toasts on screen. A toast is drawn over a modal
 * overlay and can cover its buttons, so a focus trap that kept the keyboard
 * out of it would leave no way to dismiss it: the trap takes these in, after
 * the overlay's own controls.
 */
export function getToastFocusables(): HTMLElement[] {
    if (typeof document === "undefined") return [];
    return Array.from(document.querySelectorAll<HTMLElement>(TOAST_REGION_SELECTOR)).flatMap(
        (region) => getFocusableElements(region),
    );
}

/**
 * One step of the Tab cycle of a modal overlay: through the controls of
 * `container`, then through the toasts on screen, and round again. Focusables
 * are looked up on every Tab, so what is added while the overlay is open is
 * in the cycle. Focus that is nowhere in it goes to the first control.
 */
export function cycleTrappedFocus(container: HTMLElement, event: KeyboardEvent): void {
    const focusable = [...getFocusableElements(container), ...getToastFocusables()];
    if (focusable.length === 0) {
        event.preventDefault();
        container.focus();
        return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (!active || !focusable.includes(active)) {
        event.preventDefault();
        first.focus();
        return;
    }
    if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
        return;
    }
    if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
        return;
    }
    // Between the overlay and the toasts the browser's own order would walk
    // the page that lies between them in the document: step across by hand.
    const next = focusable[focusable.indexOf(active) + (event.shiftKey ? -1 : 1)];
    if (active.closest(TOAST_REGION_SELECTOR) !== next.closest(TOAST_REGION_SELECTOR)) {
        event.preventDefault();
        next.focus();
    }
}

/**
 * One entry per overlay open; `returnFocus` pops LIFO (nested modals). The id
 * is kept beside the element: the element may be gone by the time the overlay
 * closes, replaced by another that carries the same id. So are its ancestors,
 * nearest first: when the opener is gone and nothing has its id, the nearest
 * of them that is still there and can take focus is where `restoreFocus`
 * ends up.
 */
const focusReturnStack: Array<{ element: HTMLElement; id: string; ancestors: HTMLElement[] } | null> = [];

export function saveFocus(): void {
    if (typeof document === 'undefined') {
        return;
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
        const ancestors: HTMLElement[] = [];
        for (let up = active.parentElement; up && up !== document.body; up = up.parentElement) {
            ancestors.push(up);
        }
        focusReturnStack.push({ element: active, id: active.id, ancestors });
    } else {
        focusReturnStack.push(null);
    }
}

/**
 * Restores focus from the last `saveFocus`. If that element has left the
 * document, the element that now has its id takes the focus instead (a
 * dropzone swapped for its Change button, say); with neither, nothing happens.
 */
export function returnFocus(): void {
    if (typeof document === 'undefined') {
        return;
    }
    const saved = focusReturnStack.pop();
    if (!saved) {
        return;
    }
    const el = saved.element.isConnected
        ? saved.element
        : saved.id
          ? document.getElementById(saved.id)
          : null;
    if (!el || typeof el.focus !== 'function') {
        return;
    }
    try {
        el.focus({ preventScroll: true });
    } catch {
        /* embeds / shadow roots may reject programmatic focus */
    }
}

/**
 * Where an overlay puts focus when it closes: the `returnFocus` prop of
 * Modal, Drawer, SlideUp, BottomSheet, PhotoViewer, ConfirmDialog and
 * Dropdown.
 *
 * - an element;
 * - a CSS selector, looked up in the document when the overlay closes;
 * - a function that returns either, called when the overlay closes, after the
 *   page has been updated: what the dialog added is there to be found;
 * - `false`: the overlay does not move focus. It is yours to place.
 *
 * `null` or `undefined`, as a value or from the function, is "no target":
 * focus goes back to what opened the overlay.
 */
export type ReturnFocusTarget =
    | HTMLElement
    | string
    | false
    | null
    | (() => HTMLElement | string | false | null | undefined);

/**
 * Whether an element can be given focus now: it is in the document, not
 * disabled, not inside an `inert` subtree, and not hidden (`hidden`,
 * `display: none` on it or above it, `visibility: hidden`).
 */
export function canTakeFocus(el: unknown): el is HTMLElement {
    if (typeof HTMLElement === 'undefined' || !(el instanceof HTMLElement)) return false;
    if (!el.isConnected || typeof el.focus !== 'function') return false;
    if (el.matches(':disabled') || el.closest('[inert]')) return false;
    if (window.getComputedStyle(el).visibility === 'hidden') return false;
    for (let up: HTMLElement | null = el; up; up = up.parentElement) {
        if (up.hidden || window.getComputedStyle(up).display === 'none') return false;
    }
    return true;
}

/** Gives `el` focus and says whether it took it. */
function tryFocus(el: unknown, within: HTMLElement | null, options?: FocusOptions): boolean {
    if (!canTakeFocus(el)) return false;
    // With another modal overlay still open, focus stays inside it.
    if (within && !within.contains(el)) return false;
    try {
        el.focus(options);
    } catch {
        /* embeds / shadow roots may reject programmatic focus */
    }
    return document.activeElement === el;
}

function resolveReturnTarget(target: ReturnFocusTarget | undefined): HTMLElement | false | null {
    let wanted = target;
    if (typeof wanted === 'function') {
        try {
            wanted = wanted();
        } catch (error) {
            // A target that throws is no target; the close still finishes.
            wanted = null;
            if (typeof reportError === 'function') reportError(error);
        }
    }
    if (wanted === false) return false;
    if (typeof wanted === 'string') {
        try {
            return wanted ? document.querySelector<HTMLElement>(wanted) : null;
        } catch {
            return null;
        }
    }
    return wanted instanceof HTMLElement ? wanted : null;
}

/** Attribute or kind that lets an ancestor hold focus: a region with `tabindex="-1"`, a dialog panel, a link. */
const HOLDS_FOCUS = '[tabindex], a[href], button, input, select, textarea';

/**
 * Restores focus as an overlay closes, to where its `returnFocus` prop says.
 * It pops the entry the overlay's `saveFocus` pushed, so call it exactly
 * where `returnFocus()` was called.
 *
 * Without the prop (`undefined`) this is `returnFocus()` and nothing else.
 * With `false` nothing is focused. Otherwise the first of these that takes
 * focus has it:
 *
 * 1. the target: the element, the first match of the selector, or what the
 *    function returns now;
 * 2. the opener: what had focus when the overlay opened;
 * 3. the element that now carries the opener's `id`;
 * 4. the nearest ancestor the opener had that is still in the document and
 *    can hold focus (a dialog panel, a region with `tabindex="-1"`);
 * 5. the panel of the modal overlay that is still open on top, if any.
 *
 * A step is skipped when its element is missing, out of the document,
 * disabled, hidden or inert, when it does not take the focus it is given,
 * and, while another modal overlay is open, when it is outside that overlay.
 * When every step is skipped nothing is focused: the browser has put focus on
 * `<body>` when the overlay's panel left, and it is never on a removed node.
 *
 * `closing` is the panel of the overlay that is closing, if it may still be
 * on the stack of open overlays.
 */
export function restoreFocus(
    target?: ReturnFocusTarget,
    closing?: HTMLElement | null,
): void {
    if (target === undefined) {
        returnFocus();
        return;
    }
    if (typeof document === 'undefined') {
        return;
    }
    walkReturnChain(target, focusReturnStack.pop() ?? null, closing);
}

/**
 * The same walk for an overlay that keeps its own opener and never called
 * `saveFocus` (Dropdown, whose opener is its trigger): `opener` is step 2,
 * and its ancestors are read now.
 */
export function restoreFocusFrom(
    target: ReturnFocusTarget | undefined,
    opener: HTMLElement | null,
): void {
    if (typeof document === 'undefined') return;
    if (!opener) {
        walkReturnChain(target, null);
        return;
    }
    const ancestors: HTMLElement[] = [];
    for (let up = opener.parentElement; up && up !== document.body; up = up.parentElement) {
        ancestors.push(up);
    }
    walkReturnChain(target, { element: opener, id: opener.id, ancestors });
}

function walkReturnChain(
    target: ReturnFocusTarget | undefined,
    saved: { element: HTMLElement; id: string; ancestors: HTMLElement[] } | null,
    closing?: HTMLElement | null,
): void {
    const wanted = resolveReturnTarget(target);
    if (wanted === false) return;

    const open = overlayStack.filter((entry) => entry.panel !== closing && entry.panel.isConnected);
    const within = open[open.length - 1]?.panel ?? null;

    // The target may be off screen (a row just added): let it scroll into view.
    if (tryFocus(wanted, within)) return;
    if (saved) {
        if (tryFocus(saved.element, within, { preventScroll: true })) return;
        if (saved.id && tryFocus(document.getElementById(saved.id), within, { preventScroll: true })) {
            return;
        }
        for (const ancestor of saved.ancestors) {
            if (!ancestor.matches(HOLDS_FOCUS)) continue;
            if (tryFocus(ancestor, within, { preventScroll: true })) return;
        }
    }
    if (within) tryFocus(within, null, { preventScroll: true });
}

/**
 * Moves focus into an overlay: to its first focusable element, or to the
 * container itself when it has none (give the container `tabindex="-1"`), so
 * focus never stays on the opener behind the backdrop.
 *
 * `preferred` is a CSS selector, looked up inside the container: the matching
 * control takes focus instead of the first one, if it can take focus.
 */
export function focusFirstElement(container: HTMLElement, preferred?: string): void {
    const focusableElements = getFocusableElements(container);
    const wanted = preferred
        ? focusableElements.find((element) => element.matches(preferred))
        : undefined;
    (wanted ?? focusableElements[0] ?? container).focus();
}

/** Open modal overlays, oldest first. The last one is the one on top. */
const overlayStack: Array<{ panel: HTMLElement; depth: number }> = [];

/**
 * Joins the stack of open modal overlays (Modal, SlideUp, a drawer).
 *
 * Every overlay shares one z-index, so without this the paint order is the
 * DOM order, and an overlay opened later but placed earlier in the document
 * opens behind the first. `depth` is 0 for the first overlay and one more than
 * the highest open one after that: put it on the overlay root as
 * `z-index: calc(var(--z-modal) + depth)`.
 *
 * `panel` is the element with the dialog role. Call this when the overlay
 * opens, in the browser, and `leave()` when it closes.
 */
export function joinOverlayStack(panel: HTMLElement): {
    depth: number;
    leave: () => void;
} {
    const depth = overlayStack.reduce((max, entry) => Math.max(max, entry.depth + 1), 0);
    const entry = { panel, depth };
    overlayStack.push(entry);
    return {
        depth,
        leave() {
            const index = overlayStack.indexOf(entry);
            if (index !== -1) overlayStack.splice(index, 1);
        },
    };
}

/** Whether `panel` is the overlay on top of the stack: the one opened last. */
export function isTopOverlay(panel: HTMLElement): boolean {
    return overlayStack[overlayStack.length - 1]?.panel === panel;
}

/**
 * Keeps a modal overlay in charge of the keyboard when focus has left it
 * without a Tab: the focused control was disabled or removed and the browser
 * dropped focus on `<body>`, where the overlay's own key handlers never hear
 * the key, and Tab would walk the page behind it.
 *
 * While installed, a Tab pressed with focus outside every dialog moves focus
 * to the first focusable element of `container` (or to `container` itself),
 * and Escape calls `onEscape`. Only the overlay on top of the stack acts (the
 * one opened last), so every open overlay can install its own. An overlay that
 * has not called `joinOverlayStack` is added to the stack for as long as the
 * recovery is installed.
 *
 * `container` is the panel with `role="dialog"` or `"alertdialog"` and
 * `aria-modal="true"`. Call it when the overlay opens, in the browser, and call
 * the returned function when it closes.
 */
export function recoverStrayFocus(
    container: HTMLElement,
    options: { onEscape?: (event: KeyboardEvent) => void } = {},
): () => void {
    const joined = overlayStack.some((entry) => entry.panel === container)
        ? null
        : joinOverlayStack(container);

    function handleKeydown(event: KeyboardEvent) {
        if (event.defaultPrevented) return;
        if (event.key !== 'Tab' && event.key !== 'Escape') return;
        // Inside a dialog, that dialog's own handlers deal with the key.
        if (document.activeElement?.closest(DIALOG_SELECTOR)) return;
        if (overlayStack[overlayStack.length - 1]?.panel !== container) return;

        // In a toast: part of the trap. Tab goes on through the toasts and
        // back into the overlay; Escape is the toast region's own business.
        if (document.activeElement?.closest(TOAST_REGION_SELECTOR)) {
            if (event.key === 'Tab') cycleTrappedFocus(container, event);
            return;
        }

        event.preventDefault();
        if (event.key === 'Escape') {
            options.onEscape?.(event);
            return;
        }
        (getFocusableElements(container)[0] ?? container).focus();
    }

    document.addEventListener('keydown', handleKeydown);
    return () => {
        document.removeEventListener('keydown', handleKeydown);
        joined?.leave();
    };
}
