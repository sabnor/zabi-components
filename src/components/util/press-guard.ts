/**
 * Showing something that moves the page only once a press is over.
 *
 * Pressing a button below a field takes focus from the field. If the field
 * answers by showing a message (a line of text under it), the button is pushed
 * down before the mouse button is up, the press ends on something else, and the
 * browser sends the click to the nearest ancestor of the two, or to nothing: the
 * first press on Send, Cancel or Next does nothing. Measured in Chromium, with a
 * mouse and with a touch:
 *
 *   mouse  pointerdown, mousedown, (blur: the page moves), pointerup, mouseup, click (on an ancestor)
 *   touch  pointerdown, pointerup, mousedown, (blur: the page moves), mouseup, click (on an ancestor)
 *
 * So "is a pointer down now" is not enough: with a touch the pointer is up
 * before the blur. A press is over when its click has been sent, or when it is
 * certain none will come. The fix is not to show a new message before that.
 *
 *   const stop = watchPresses();                       // while the component is mounted
 *   const cancel = afterPress(() => (shown = issue));  // when the field loses focus
 *
 * `afterPress` runs the function now when no press is going on, so a Tab, a
 * script, assistive technology that only sends a click, or a keyboard press on
 * a button shows its message at once. During a press it waits, and runs the
 * function in a task AFTER the click's handlers have run (never in the click
 * itself: the page could change between listeners). The function must look at
 * the state again when it runs: what it was asked for may be out of date. Each
 * function runs on its own: one that throws is reported (`reportError`, else
 * thrown in a task of its own) and does not stop the others.
 *
 * Rules:
 * - A mouse press is over at `pointerup`; its mouseup and click come in the same
 *   task, so the function runs after them. Dragged off the button it is over all
 *   the same: a click is still sent, to an ancestor, or none is.
 * - A touch or pen press is over at the `click` that follows, wherever it goes
 *   (`detail` above 0: a key, a script or a screen reader sends a click of its
 *   own, which is not the touch's). If none comes (a long press, a page that
 *   cancelled the mouse events, a disabled target, a screen reader that sends
 *   only a click) at the latest `TOUCH_WAIT` ms after `pointerup`. That timer is
 *   the fallback, not the rule: a browser sends a tap's mouse events and click
 *   in a few milliseconds, and TOUCH_WAIT is longer than a busy page takes to
 *   get to them and shorter than a late message is noticed.
 * - A `mousedown` with no mouse `pointerdown` before it is a touch's (or a
 *   script's) compatibility event: it starts a wait of its own, so one that
 *   arrives after the wait above is not missed.
 * - A key ends a touch or pen press, and a wait for a click: somebody typing is
 *   not holding it, and a keyboard blur must never be late. Tab (and Shift+Tab)
 *   ends every press, a mouse press still down included: it moves focus anyway.
 *   No other key ends a mouse press that is still down (its click will come),
 *   and a modifier alone or a repeating key is not a key.
 * - `pointercancel` (the browser took the touch for scrolling), a window that
 *   loses focus or a tab that is hidden, and a mouse seen moving with no button
 *   down (its button came up where nothing heard it) end the press.
 * - A press with the right or middle button is not a press: it sends no click.
 *   A Ctrl+click on a Mac is reported as button 0, opens a context menu and
 *   sends no click either, so it is waited for, and how long depends on what
 *   the browser reported. If it sent a `pointerdown` with button 0 and no
 *   `pointerup`, the press counts as down until the mouse moves (a move with
 *   no button down ends it) or `PRESS_MAX` (10 s), not `TOUCH_WAIT`. If only a
 *   `mousedown` with button 0 was seen (no mouse `pointerdown`), it is a
 *   compatibility event and the wait is `TOUCH_WAIT` (1000 ms).
 * - A press that nothing has ended is not one `PRESS_MAX` ms after IT began
 *   (not after something started waiting for it). Each pointer has its own
 *   clock, so another finger that is really down is not ended with it. 10 s is
 *   longer than a person holds a press to be sure of it, a slow press included.
 *
 * Not covered: a press inside an iframe. The page sees only the field lose
 * focus, with the iframe as the active element, which is the same as Tab going
 * into the iframe, and a Tab must show its message at once. Nothing there is
 * guessed.
 *
 * Nothing runs after `cancel()`, and the same function registered twice is two
 * registrations. `watchPresses` is counted, and the document listeners are
 * there only while something watches (the one for moving pointers only while a
 * pointer is down). Where nothing watches, which is on a server and before
 * mount, `afterPress` runs the function at once.
 */

/** The longest a touch or a compatibility mousedown that sent no click is waited for. */
export const TOUCH_WAIT = 1000;
/** A press that nothing has ended is not one after this long, whatever the listeners saw. */
export const PRESS_MAX = 10_000;

interface Waiting {
    run: () => void;
    live: boolean;
}

interface Down {
    kind: string;
    /** Ends the press when its pointerup was lost: counted from when it began. */
    timer: ReturnType<typeof setTimeout>;
}

let watchers = 0;
const down = new Map<number, Down>();
const waiting = new Set<Waiting>();
let settling = false;
let settleTimer: ReturnType<typeof setTimeout> | undefined;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
let moving = false;

const busy = () => down.size > 0 || settling;

const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "NumLock", "ScrollLock", "Fn", "FnLock", "Hyper", "Super", "Symbol", "SymbolLock", "OS"]);

function report(error: unknown) {
    const global = globalThis as { reportError?: (error: unknown) => void };
    if (typeof global.reportError === "function") global.reportError(error);
    else setTimeout(() => {
        throw error;
    }, 0);
}

function flush() {
    flushTimer = undefined;
    if (busy()) return;
    const run = [...waiting];
    waiting.clear();
    for (const entry of run) {
        // One that an earlier one cancelled does not run.
        if (!entry.live) continue;
        entry.live = false;
        try {
            entry.run();
        } catch (error) {
            report(error);
        }
    }
}

/** In the task after the one that ended the press: after the click that comes with it. */
function flushSoon() {
    if (flushTimer === undefined) flushTimer = setTimeout(flush, 0);
}

function endSettling() {
    settling = false;
    clearTimeout(settleTimer);
    settleTimer = undefined;
}

/** Waits for a click, at most TOUCH_WAIT. */
function settle() {
    settling = true;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
        endSettling();
        flushSoon();
    }, TOUCH_WAIT);
}

function forget(pointer: number) {
    const entry = down.get(pointer);
    if (!entry) return;
    clearTimeout(entry.timer);
    down.delete(pointer);
    if (!down.size) watchMoves(false);
}

function endAll() {
    for (const pointer of [...down.keys()]) forget(pointer);
    endSettling();
    flushSoon();
}

const id = (event: Event) => (event as PointerEvent).pointerId ?? 0;
const kind = (event: Event) => (event as PointerEvent).pointerType ?? "mouse";
const primary = (event: Event) => ((event as PointerEvent).button ?? 0) === 0;
const hasMouse = () => [...down.values()].some((entry) => entry.kind === "mouse");

function onMove(event: Event) {
    // A mouse that moves with no button down: its button came up where nothing heard it.
    if (down.size && kind(event) === "mouse" && (event as PointerEvent).buttons === 0) endAll();
}

/** Moves are heard only while a pointer is down. */
function watchMoves(on: boolean) {
    if (on === moving) return;
    moving = on;
    if (on) document.addEventListener("pointermove", onMove, { capture: true, passive: true });
    else document.removeEventListener("pointermove", onMove, { capture: true });
}

const listeners: [string, (event: Event) => void, boolean][] = [
    [
        "pointerdown",
        (event) => {
            // Not a press: it sends no click.
            if (!primary(event)) return;
            const pointer = id(event);
            forget(pointer);
            const timer = setTimeout(() => {
                forget(pointer);
                flushSoon();
            }, PRESS_MAX);
            down.set(pointer, { kind: kind(event), timer });
            endSettling();
            watchMoves(true);
        },
        true,
    ],
    [
        "pointerup",
        (event) => {
            forget(id(event));
            if (down.size) return;
            if (kind(event) === "mouse") {
                flushSoon();
                return;
            }
            // A touch sends its mouse events and its click after this.
            settle();
        },
        true,
    ],
    [
        "pointercancel",
        (event) => {
            forget(id(event));
            if (down.size) return;
            endSettling();
            flushSoon();
        },
        true,
    ],
    [
        "mousedown",
        (event) => {
            // The right and the middle button send no click.
            if (!primary(event)) return;
            // With no mouse pointerdown before it, a touch's compatibility event, or a script's: its click is still to come.
            if (!hasMouse()) settle();
        },
        true,
    ],
    [
        "click",
        (event) => {
            // A key, a script or a screen reader sends a click of its own (detail 0): not the touch's.
            if (!settling || (event as UIEvent).detail === 0) return;
            endSettling();
            flushSoon();
        },
        true,
    ],
    [
        "keydown",
        (event) => {
            const key = event as KeyboardEvent;
            if (key.repeat || MODIFIERS.has(key.key)) return;
            // Somebody typing is not holding a touch or a pen. A mouse press still down is left, since its click will
            // come: but not for Tab (or Shift+Tab), which moves focus whatever the mouse is doing, so a blur that comes
            // with it is the keyboard's and its message is never late, even after a mouse button whose release was lost.
            const tab = key.key === "Tab";
            let ended = settling;
            for (const [pointer, entry] of down) {
                if (entry.kind !== "mouse" || tab) {
                    forget(pointer);
                    ended = true;
                }
            }
            endSettling();
            if (ended) flushSoon();
        },
        true,
    ],
    ["blur", () => endAll(), false],
    ["visibilitychange", () => document.visibilityState === "hidden" && endAll(), false],
];

const target = (type: string): Window | Document => (type === "blur" ? window : document);

function listen() {
    for (const [type, handler, capture] of listeners) target(type).addEventListener(type, handler, { capture });
}

function unlisten() {
    for (const [type, handler, capture] of listeners) target(type).removeEventListener(type, handler, { capture });
    watchMoves(false);
    for (const pointer of [...down.keys()]) forget(pointer);
    endSettling();
    clearTimeout(flushTimer);
    flushTimer = undefined;
    // Whoever was waiting is told: nothing is watching, so nothing is pressed.
    flush();
}

/** Starts watching presses while something is mounted. Call the result when it goes. Counted. */
export function watchPresses(): () => void {
    if (typeof document === "undefined") return () => {};
    if (watchers++ === 0) listen();
    let released = false;
    return () => {
        if (released) return;
        released = true;
        if (--watchers === 0) unlisten();
    };
}

/**
 * Runs `run` now if no press is going on, else in a task after it is over.
 * Returns what cancels it. Without a `watchPresses` it runs now.
 */
export function afterPress(run: () => void): () => void {
    if (watchers === 0 || !busy()) {
        run();
        return () => {};
    }
    const entry: Waiting = { run, live: true };
    waiting.add(entry);
    return () => {
        entry.live = false;
        waiting.delete(entry);
    };
}
