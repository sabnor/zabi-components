/** Focus helpers for overlays (modals, sheets). Requires `app.css` focus ring classes. */

import { isGecko } from "./webkit.js";

/** From `app.css` `@layer components` — import the library/app stylesheet. */
export const FOCUS_BRAND_CLASS = "focus-brand";

/** Every dialog panel: `dialog` and `alertdialog` are both dialogs to a focus trap. */
export const DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"]';

/** What browsers let Tab stop at, before `getFocusableElements` has looked at each. */
const TAB_STOPS = [
    "button",
    "a[href]",
    "area[href]",
    "input",
    "select",
    "textarea",
    "summary",
    '[contenteditable]:not([contenteditable="false"])',
    "[tabindex]",
].join(", ");

/** Whether an element is drawn: nothing on it or around it takes it off the page, a closed `<details>` included. */
function isDrawn(el: Element): boolean {
    if (window.getComputedStyle(el).visibility === "hidden") return false;
    if (typeof el.checkVisibility === "function") return el.checkVisibility();
    // Not in jsdom, nor in older engines.
    for (let up: Element | null = el; up; up = up.parentElement) {
        if (window.getComputedStyle(up).display === "none") return false;
    }
    return true;
}

/** Whether an element is a radio of a native group. */
function isGroupedRadio(el: Element): el is HTMLInputElement {
    return el instanceof HTMLInputElement && el.type === "radio" && el.name !== "";
}

/** Whether two elements are radios of one native group, which has one Tab stop between them. */
function inOneRadioGroup(a: Element, b: Element): boolean {
    return isGroupedRadio(a) && isGroupedRadio(b) && a.name === b.name && a.form === b.form;
}

/**
 * Whether a Tab stop is a radio whose group has its checked one where it
 * cannot take focus (hidden, `inert`). Chromium goes to the first that can;
 * WebKit skips the group and Firefox stays where it is, so the step to it is
 * not left to the browser.
 */
function hasStuckChoice(stop: HTMLElement): boolean {
    if (!isGroupedRadio(stop) || stop.checked) return false;
    return Array.from(document.querySelectorAll('input[type="radio"]:checked')).some((radio) => inOneRadioGroup(radio, stop));
}

/** The radios that are no Tab stop: Tab stops at the checked one of a group alone, or at the first when none is. */
function getPassedRadios(controls: HTMLElement[]): Set<HTMLElement> {
    const passed = new Set<HTMLElement>();
    const groups: HTMLInputElement[][] = [];
    const byName = new Map<string, HTMLInputElement[][]>();
    for (const radio of controls.filter(isGroupedRadio)) {
        const named = byName.get(radio.name) ?? [];
        const group = named.find(([first]) => first.form === radio.form);
        if (group) {
            group.push(radio);
            continue;
        }
        const started = [radio];
        groups.push(started);
        byName.set(radio.name, [...named, started]);
    }
    if (groups.length === 0) return passed;
    // One that cannot take focus itself does not count: browsers go to the first that can.
    const checked = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked')).filter(
        (radio) => radio.getAttribute("tabindex") !== "-1" && canTakeFocus(radio),
    );
    for (const group of groups) {
        // The checked one may be behind the overlay: then Tab stops at none of these.
        const stop = group.find((radio) => radio.checked) ?? (checked.some((radio) => inOneRadioGroup(radio, group[0])) ? undefined : group[0]);
        for (const radio of group) if (radio !== stop) passed.add(radio);
    }
    return passed;
}

/**
 * The Tab stops of `container`, in the order of the document. An SVG link or
 * shape is one of them, whatever the type says: only ask of it what every
 * element with `focus()` has.
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
    const controls = getControls(container);
    const passed = getPassedRadios(controls);
    return controls.filter((el) => !passed.has(el));
}

/** The same with every radio of a group: what can be given focus, though Tab goes past some of it. */
function getControls(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(TAB_STOPS)).filter((el) => {
        // `tabindex="-1"` takes a control out of the Tab order whatever it
        // is: the items of a list with one roving Tab stop are buttons,
        // and counting them made a focus trap think the last of them was
        // its last stop, so Tab from the real one left the dialog.
        if (el.getAttribute("tabindex") === "-1") return false;
        if (el instanceof HTMLInputElement && el.type === "hidden") return false;
        // Only the first summary of a `<details>` opens it, and only that one takes focus.
        if (el.matches("summary:not([tabindex])") && !el.matches("details > summary:first-of-type")) return false;
        // Editable text inside editable text is part of it.
        if (el.matches("[contenteditable]:not([tabindex])") && el.parentElement?.isContentEditable) return false;
        // A disabled fieldset and an `inert` part take out the controls in
        // them, which do not say so themselves. An `inert` around the
        // container says nothing about what is in it.
        if (el.matches(":disabled")) return false;
        const inert = el.closest("[inert]");
        if (inert && container.contains(inert)) return false;
        return isDrawn(el);
    });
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

/** A box the browser made a Tab stop because it scrolls: it has focus, and nothing in the markup says it can. */
function isScrollStop(active: HTMLElement, container: HTMLElement): boolean {
    if (active === container || active.tabIndex >= 0 || active.hasAttribute("tabindex")) return false;
    return container.contains(active) || isInsideToastRegion(active);
}

/**
 * The boxes of `container` the browser stops at by itself because they scroll:
 * in Firefox every one, in Chromium those with no control in them. WebKit
 * stops at none, and refuses to give them focus.
 */
function getScrollStops(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>("*")).filter((el) => {
        if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth) return false;
        if (!isScrollStop(el, container)) return false;
        const { overflowX, overflowY, visibility } = window.getComputedStyle(el);
        if (visibility === "hidden" || ![overflowX, overflowY].some((value) => value === "auto" || value === "scroll")) return false;
        return isGecko() || getFocusableElements(el).length === 0;
    });
}

/**
 * One step of the Tab cycle of a modal overlay: through the controls of
 * `container`, then through the toasts on screen, and round again. Focusables
 * are looked up on every Tab, so what is added while the overlay is open is
 * in the cycle. Focus that is nowhere in it goes to the first control.
 *
 * Browsers also stop at boxes that scroll, and such a box is not among the
 * focusables. Between two controls the browser goes there and on by itself.
 * Before the first control and after the last one the step is taken by hand,
 * or the keyboard would never get to such a box, or never past it.
 */
export function cycleTrappedFocus(container: HTMLElement, event: KeyboardEvent): void {
    const controls = getFocusableElements(container);
    const toasts = getToastFocusables();
    const focusable = [...controls, ...toasts];
    const back = event.shiftKey;
    const active = document.activeElement as HTMLElement | null;
    // Going back into a group of radios with none checked, a browser stops at
    // the last one: it stands for the group as the first one does.
    const stop = active && (focusable.find((el) => el === active || inOneRadioGroup(el, active)) ?? null);
    const inOrder = stop !== null;
    const scrollStop = active !== null && !inOrder && isScrollStop(active, container);

    if (focusable.length > 0 && !inOrder && !scrollStop) {
        event.preventDefault();
        focusable[0].focus();
        return;
    }
    if (active && (inOrder || scrollStop)) {
        // Between the overlay and the toasts the browser's own order would walk
        // the page that lies between them in the document: only a step inside
        // one of the two is left to it.
        const region = active.closest(TOAST_REGION_SELECTOR);
        const side = back ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
        const ahead = (el: HTMLElement) => (active.compareDocumentPosition(el) & side) !== 0;
        const left = focusable.filter((el) => el !== stop && el.closest(TOAST_REGION_SELECTOR) === region && ahead(el));
        const next = back ? left.at(-1) : left[0];
        if (next && !hasStuckChoice(next)) return;
    }

    event.preventDefault();
    const boxes = getScrollStops(container);
    if (active && scrollStop && container.contains(active) && !boxes.includes(active)) boxes.push(active);
    const inside = [...controls, ...boxes].sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    const stops = [...inside, ...toasts];
    let at = active ? stops.indexOf(stop ?? active) : -1;
    // The stack of the toasts itself, which lies before them; and focus on the panel, with no control to go to.
    if (at < 0 && back) at = scrollStop ? inside.length : 0;
    for (let step = 1; step <= stops.length; step += 1) {
        const next = stops[(at + (back ? -step : step) + stops.length * 2) % stops.length];
        const before = document.activeElement;
        next.focus();
        // A box WebKit does not stop at, or a control that would not take it:
        // on to the next. One that hands focus on to something else is a stop.
        if (document.activeElement === next || document.activeElement !== before) return;
    }
    container.focus();
}

/** What had focus when an overlay opened, and where to look when it is gone. */
export interface SavedFocus {
    element: HTMLElement;
    id: string;
    ancestors: HTMLElement[];
}

/**
 * One entry per overlay open. The id is kept beside the element: the element
 * may be gone by the time the overlay closes, replaced by another that
 * carries the same id. So are its ancestors, nearest first: when the opener
 * is gone and nothing has its id, the nearest of them that is still there and
 * can take focus is where `restoreFocus` ends up.
 *
 * `owner` is the panel of the overlay that saved the entry, and an overlay
 * takes back its own entry whatever was saved after it: two overlays closed
 * by one handler are torn down in the order they are in the page, which need
 * not be the order they were opened in. An entry without an owner is taken
 * back last in, first out, as all of them were before 10.0.
 *
 * `order` counts the saves: the lower number is the overlay opened first.
 */
const focusReturnStack: Array<{ owner: object | null; order: number; saved: SavedFocus | null }> = [];
let savedOrder = 0;

/**
 * Remembers what has focus, for `returnFocus` or `restoreFocus` to go back
 * to. `owner` is the panel of the overlay that is opening: give the same one
 * when it closes.
 */
export function saveFocus(owner?: object | null): void {
    if (typeof document === 'undefined') {
        return;
    }
    const active = document.activeElement;
    let saved: SavedFocus | null = null;
    if (active instanceof HTMLElement && active !== document.body) {
        const ancestors: HTMLElement[] = [];
        for (let up = active.parentElement; up && up !== document.body; up = up.parentElement) {
            ancestors.push(up);
        }
        saved = { element: active, id: active.id, ancestors };
    }
    focusReturnStack.push({ owner: owner ?? null, order: ++savedOrder, saved });
}

/**
 * Takes the entry of `owner` off the stack: the last one it saved. Without an
 * owner, or when the owner saved none (it called `saveFocus()` with no
 * owner), the last entry that has no owner.
 */
function takeSavedFocus(owner?: object | null) {
    let index = -1;
    if (owner) index = focusReturnStack.findLastIndex((entry) => entry.owner === owner);
    if (index === -1) index = focusReturnStack.findLastIndex((entry) => entry.owner === null);
    // Nothing of its own and nothing unowned: an owner never takes the entry of another.
    if (index === -1) return owner ? null : (focusReturnStack.pop() ?? null);
    return focusReturnStack.splice(index, 1)[0];
}

/**
 * Restores focus from the `saveFocus` of `owner` (without one: from the last
 * `saveFocus` that had none). If that element has left the document, the
 * element that now has its id takes the focus instead (a dropzone swapped for
 * its Change button, say); with neither, nothing happens.
 *
 * While another modal overlay is open on top, focus is not sent behind it.
 * With focus inside that overlay nothing is focused. With the saved element
 * outside it (this overlay was under it, or was opened from a control that
 * is not in it), focus that is on `<body>` goes to the panel of that
 * overlay, and focus that is anywhere else stays where it is.
 */
export function returnFocus(owner?: object | null): void {
    if (typeof document === 'undefined') {
        return;
    }
    const entry = takeSavedFocus(owner);
    const saved = entry?.saved;
    if (!entry || !saved) {
        return;
    }
    const focusSaved = () => {
        const el = saved.element.isConnected
            ? saved.element
            : saved.id
              ? document.getElementById(saved.id)
              : null;
        if (!el || typeof el.focus !== 'function') {
            return;
        }
        // Another modal overlay is still open on top: the user is working
        // there. Focus that is in that overlay stays where it is, and none
        // is sent out of it. What opened this one may be behind it (this
        // one was under it, or was opened from a toast): then focus that
        // was left on `<body>` goes to the panel of the open overlay, where
        // `null` sends it, and focus that is anywhere else is not moved.
        const within = topOpenOverlay(owner)?.panel ?? null;
        if (within) {
            const active = document.activeElement;
            if (active && active !== within && within.contains(active)) return;
            if (!within.contains(el)) {
                if (!active || active === document.body) tryFocus(within, null, { preventScroll: true });
                return;
            }
        }
        try {
            el.focus({ preventScroll: true });
        } catch {
            /* embeds / shadow roots may reject programmatic focus */
        }
    };
    restoreInTurn(entry.order, focusSaved);
}

/**
 * The restores of this turn. Two overlays closed by one handler are torn
 * down in the order they are in the page, and the one torn down last would
 * decide where focus ends. It is the overlay opened first that is nearest
 * the page, so it has the last word: when more than one overlay restored in
 * a turn, the walk of the earliest is done again once all have left. An
 * overlay with `returnFocus={false}` has no walk (`again` is `null`): when it
 * is the earliest, focus a later one placed is taken off again.
 */
const restoredThisTurn: Array<{ order: number; again: (() => void) | null }> = [];
/** Where the restores of this turn put focus last, if any of them moved it. */
let restoredTo: Element | null = null;

/**
 * Runs the restore of an overlay (`walk`, or nothing for `false`) and keeps
 * it for the end of the turn. Without an `order` the overlay saved no entry
 * of its own, and the walk is only run.
 */
function restoreInTurn(order: number | undefined, walk: (() => void) | null): void {
    if (order === undefined) {
        walk?.();
        return;
    }
    if (restoredThisTurn.length === 0) {
        restoredTo = null;
        queueMicrotask(() => {
            const all = restoredThisTurn.splice(0);
            const placed = restoredTo;
            restoredTo = null;
            if (all.length < 2) return;
            // Focus is somewhere none of the restores put it: the app has
            // placed it itself since, and it stays there.
            const active = document.activeElement;
            if (active && active !== document.body && active !== placed) return;
            const first = all.reduce((earliest, entry) => (entry.order < earliest.order ? entry : earliest));
            if (first.again) {
                first.again();
                return;
            }
            // `false` on the overlay opened first: focus is the app's to
            // place, so what a later overlay focused is let go. Not inside
            // an overlay that is still open, where focus has to stay.
            if (placed instanceof HTMLElement && active === placed && !topOpenOverlay()?.panel.contains(placed)) {
                placed.blur();
            }
        });
    }
    restoredThisTurn.push({ order, again: walk });
    const before = document.activeElement;
    walk?.();
    const after = document.activeElement;
    if (after && after !== before && after !== document.body) restoredTo = after;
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
 * Three ways to give no target, and what each does:
 *
 * - the prop is absent, or `undefined` is passed: as before 10.0. Focus goes
 *   back to what opened the overlay, or to the element that now carries its
 *   `id`; when neither is in the document nothing is focused. The steps
 *   after that are not tried.
 * - `null`: no target, and the whole fallback chain. The opener, the element
 *   with its `id`, the nearest ancestor of the opener that can hold focus
 *   (a region with `tabindex="-1"`, a dialog panel), the modal overlay still
 *   open on top; each only if it can take focus now. Pass `null` to have the
 *   ancestor step without naming a target.
 * - a function that returns `null` or `undefined`, a selector that matches
 *   nothing, or a target that cannot take focus: the same fallback chain.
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
 * It takes back the entry the overlay's `saveFocus` pushed, so call it
 * exactly where `returnFocus()` was called.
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
 * With focus already inside the overlay that is still open on top, nothing
 * is focused at all: the user is working there.
 *
 * A step is skipped when its element is missing, out of the document,
 * disabled, hidden or inert, when it does not take the focus it is given,
 * and, while another modal overlay is open, when it is outside that overlay.
 * When every step is skipped nothing is focused: the browser has put focus on
 * `<body>` when the overlay's panel left, and it is never on a removed node.
 *
 * `closing` is the panel of the overlay that is closing: the owner it gave
 * `saveFocus`, whose entry this takes back. It may still be on the stack of
 * open overlays.
 *
 * Closed in the same turn as another overlay (one handler closes both), the
 * overlay that was opened first has the last word: its walk is done again
 * once both have left, so focus ends where the one nearest the page says,
 * whichever is torn down first. With `false` on the one opened first, focus
 * a later one placed is taken off again. Neither happens when the app has
 * put focus somewhere itself in the meantime: it stays there.
 */
export function restoreFocus(
    target?: ReturnFocusTarget,
    closing?: HTMLElement | null,
): void {
    if (target === undefined) {
        returnFocus(closing);
        return;
    }
    if (typeof document === 'undefined') {
        return;
    }
    const entry = takeSavedFocus(closing);
    walkReturnChain(target, entry?.saved ?? null, closing, entry?.order);
}

/**
 * An opener and the ancestors it has now, for `restoreFocusFrom` to use
 * later, when the opener may have left the document and its ancestors can
 * no longer be read from it.
 */
export function rememberOpener(opener: HTMLElement | null): SavedFocus | null {
    if (!opener || typeof document === 'undefined') return null;
    const ancestors: HTMLElement[] = [];
    for (let up = opener.parentElement; up && up !== document.body; up = up.parentElement) {
        ancestors.push(up);
    }
    return { element: opener, id: opener.id, ancestors };
}

/**
 * The same walk for an overlay that keeps its own opener and never called
 * `saveFocus` (Dropdown, whose opener is its trigger): `opener` is step 2,
 * and its ancestors are read now, unless it is what `rememberOpener` gave.
 */
export function restoreFocusFrom(
    target: ReturnFocusTarget | undefined,
    opener: HTMLElement | SavedFocus | null,
): void {
    if (typeof document === 'undefined') return;
    walkReturnChain(target, opener instanceof HTMLElement ? rememberOpener(opener) : opener);
}

function walkReturnChain(
    target: ReturnFocusTarget | undefined,
    saved: SavedFocus | null,
    closing?: HTMLElement | null,
    order?: number,
): void {
    // Resolved once: a function is called one time per close.
    const wanted = resolveReturnTarget(target);
    // `false`: nothing is focused, now or at the end of the turn.
    const walk =
        wanted === false
            ? null
            : () => walkSteps(wanted, saved, topOpenOverlay(closing)?.panel ?? null);
    restoreInTurn(order, walk);
}

/** The overlay on top of the ones still open, leaving out the one that is closing. */
function topOpenOverlay(closing?: object | null) {
    const open = overlayStack.filter((entry) => entry.panel !== closing && entry.panel.isConnected);
    return open[open.length - 1] ?? null;
}

function walkSteps(wanted: HTMLElement | null, saved: SavedFocus | null, within: HTMLElement | null): void {
    // The user is in the overlay that stays open on top: focus is theirs.
    const active = document.activeElement;
    if (within && active && active !== within && within.contains(active)) return;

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
 *
 * `scroller` is the box of the content, which is a Tab stop while it is long:
 * focus does not start on it.
 */
export function focusFirstElement(container: HTMLElement, preferred?: string, scroller?: HTMLElement): void {
    const focusableElements = getFocusableElements(container);
    // Any radio of a group can be asked for, also one Tab goes past.
    const wanted = preferred
        ? getControls(container).find((element) => element.matches(preferred))
        : undefined;
    (wanted ?? focusableElements.find((element) => element !== scroller) ?? container).focus();
}

/** Open modal overlays, oldest first. The last one is the one on top. */
const overlayStack: Array<{ panel: HTMLElement; depth: number }> = [];

/**
 * On a panel that has left the stack: closed, and in the page for as long as
 * it takes to slide or fade out. An attribute, so a second copy of the
 * package in the page sees it too.
 */
const LEAVING_ATTRIBUTE = "data-overlay-leaving";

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
    panel.removeAttribute(LEAVING_ATTRIBUTE);
    return {
        depth,
        leave() {
            const index = overlayStack.indexOf(entry);
            if (index !== -1) overlayStack.splice(index, 1);
            if (!isOpenOverlay(panel)) panel.setAttribute(LEAVING_ATTRIBUTE, "");
        },
    };
}

/** Whether `panel` is an overlay that has closed and is still on its way out of the page. */
export function isLeavingOverlay(panel: Element): boolean {
    return panel.hasAttribute(LEAVING_ATTRIBUTE);
}

/** Whether `panel` is on the stack of open modal overlays: opened in this browser, not markup waiting to be hydrated. */
export function isOpenOverlay(panel: Element): boolean {
    return overlayStack.some((entry) => entry.panel === panel);
}

/**
 * The panel of the modal overlay on top of the stack (the one opened last),
 * or undefined when none is open. For what must stand back while a modal is
 * open, such as a shortcut that would open something under it.
 */
export function topOverlayPanel(): HTMLElement | undefined {
    for (let index = overlayStack.length - 1; index >= 0; index -= 1) {
        if (overlayStack[index].panel.isConnected) return overlayStack[index].panel;
    }
    return undefined;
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
