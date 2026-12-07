import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRESS_MAX, TOUCH_WAIT, afterPress, watchPresses } from "../src/components/util/press-guard";

function pointer(type: string, init: { id?: number; kind?: string; buttons?: number; button?: number } = {}) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperties(event, {
        pointerId: { value: init.id ?? 1 },
        pointerType: { value: init.kind ?? "mouse" },
        buttons: { value: init.buttons ?? 0 },
        button: { value: init.button ?? 0 },
    });
    document.body.dispatchEvent(event);
}

/** Past the task that ends a press. */
const task = () => vi.advanceTimersByTimeAsync(0);

let release: () => void;

beforeEach(() => {
    vi.useFakeTimers();
    release = watchPresses();
});

afterEach(() => {
    release();
    vi.useRealTimers();
});

describe("afterPress", () => {
    it("runs at once when nothing is pressed: a Tab or a script is not a press", () => {
        const run = vi.fn();
        afterPress(run);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("runs at once where nothing watches (before mount, or on a server)", () => {
        release();
        pointer("pointerdown");
        const run = vi.fn();
        afterPress(run);
        expect(run).toHaveBeenCalledTimes(1);
        release = watchPresses();
    });

    it("waits for a mouse press to be over, and runs after its click", async () => {
        const order: string[] = [];
        document.addEventListener("click", () => order.push("click"), { once: true });
        pointer("pointerdown");
        afterPress(() => order.push("run"));
        expect(order).toEqual([]);
        pointer("pointerup");
        // The click that comes with the press, in the same task as its pointerup.
        document.body.dispatchEvent(new Event("click", { bubbles: true }));
        expect(order).toEqual(["click"]);
        await task();
        expect(order).toEqual(["click", "run"]);
    });

    it("a press dragged off the button has no click and is over all the same", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        pointer("pointerup");
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a cancelled pointer ends the press", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        afterPress(run);
        pointer("pointercancel", { kind: "touch" });
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("waits for every pointer", async () => {
        const run = vi.fn();
        pointer("pointerdown", { id: 1, kind: "touch" });
        pointer("pointerdown", { id: 2, kind: "touch" });
        afterPress(run);
        pointer("pointercancel", { id: 1, kind: "touch" });
        await task();
        expect(run).not.toHaveBeenCalled();
        pointer("pointercancel", { id: 2, kind: "touch" });
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a touch is over at its click, which comes after its pointerup and a blur in between", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        // The compatibility mouse events of a tap come now, and the blur with them.
        afterPress(run);
        await task();
        expect(run).not.toHaveBeenCalled();
        document.body.dispatchEvent(new Event("click", { bubbles: true }));
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a touch that sends no click is waited for only so long", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        afterPress(run);
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT - 1);
        expect(run).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(2);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a new press while a touch is settling takes the place of it", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        pointer("pointerdown", { id: 2 });
        afterPress(run);
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT * 2);
        expect(run).not.toHaveBeenCalled();
        pointer("pointerup", { id: 2 });
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("runs everything that waits, once", async () => {
        const first = vi.fn();
        const second = vi.fn();
        pointer("pointerdown");
        afterPress(first);
        afterPress(second);
        pointer("pointerup");
        await task();
        await task();
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
    });

    it("what is cancelled does not run", async () => {
        const run = vi.fn();
        const kept = vi.fn();
        pointer("pointerdown");
        const cancel = afterPress(run);
        afterPress(kept);
        cancel();
        pointer("pointerup");
        await task();
        expect(run).not.toHaveBeenCalled();
        expect(kept).toHaveBeenCalledTimes(1);
    });

    it("a press that ends outside the window, which nothing heard, ends when the mouse is seen with no button", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        pointer("pointermove", { buttons: 1 });
        await task();
        expect(run).not.toHaveBeenCalled();
        pointer("pointermove", { buttons: 0 });
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a window that loses focus ends every press", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        window.dispatchEvent(new Event("blur"));
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("when nothing watches any more, what waited runs", () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        release();
        expect(run).toHaveBeenCalledTimes(1);
        release = watchPresses();
    });

    it("watching is counted: two components, and the listeners stay until the last is gone", async () => {
        const second = watchPresses();
        release();
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        pointer("pointerup");
        await task();
        expect(run).toHaveBeenCalledTimes(1);
        second();
        release = watchPresses();
    });

    it("measured touch order: up, then mousedown and blur, then mouseup, then a click on an ancestor", async () => {
        const order: string[] = [];
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        // mousedown, and the field's blur with it:
        afterPress(() => order.push("shown"));
        // mouseup, then the click, on an ancestor of the button and not the button:
        order.push("mouseup");
        document.body.dispatchEvent(new Event("click", { bubbles: true }));
        order.push("click");
        expect(order).toEqual(["mouseup", "click"]);
        await task();
        expect(order).toEqual(["mouseup", "click", "shown"]);
    });

    it("measured mouse order: down, blur, up, click: shown in a task after the click", async () => {
        const order: string[] = [];
        pointer("pointerdown");
        afterPress(() => order.push("shown"));
        pointer("pointerup");
        document.body.dispatchEvent(new Event("click", { bubbles: true }));
        order.push("click");
        await task();
        expect(order).toEqual(["click", "shown"]);
    });

    it("pen behaves like a touch or a mouse: either way it is over at the click or the fallback", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "pen" });
        pointer("pointerup", { kind: "pen" });
        afterPress(run);
        await task();
        expect(run).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT + 1);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a press with the right or the middle button is not a press: no click comes", () => {
        for (const button of [1, 2]) {
            pointer("pointerdown", { button, buttons: 2 });
            const run = vi.fn();
            afterPress(run);
            expect(run).toHaveBeenCalledTimes(1);
            pointer("pointerup", { button });
        }
    });

    it("a key ends any press: an old one never delays a keyboard blur", async () => {
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        document.body.dispatchEvent(new Event("keydown", { bubbles: true }));
        const run = vi.fn();
        afterPress(run);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a press that nothing ends is not one after PRESS_MAX", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        await vi.advanceTimersByTimeAsync(PRESS_MAX - 1);
        expect(run).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(2);
        expect(run).toHaveBeenCalledTimes(1);
        // And a later blur is not held back by it.
        const later = vi.fn();
        afterPress(later);
        expect(later).toHaveBeenCalledTimes(1);
    });

    it("moving pointers are listened to only while one is down", () => {
        const add = vi.spyOn(document, "addEventListener");
        const remove = vi.spyOn(document, "removeEventListener");
        pointer("pointerdown");
        expect(add.mock.calls.filter(([type]) => type === "pointermove")).toHaveLength(1);
        pointer("pointerup");
        expect(remove.mock.calls.filter(([type]) => type === "pointermove")).toHaveLength(1);
        add.mockRestore();
        remove.mockRestore();
    });

    it("a cancelled callback leaves no timer behind", async () => {
        pointer("pointerdown");
        const cancel = afterPress(() => {});
        cancel();
        // Only the press's own clock is left, and it goes with the press.
        expect(vi.getTimerCount()).toBe(1);
        pointer("pointerup");
        await task();
        expect(vi.getTimerCount()).toBe(0);
    });
});

/** A click as a browser sends it: `detail` is 1 for a tap or a mouse, 0 for a key, a script or a screen reader. */
function click(detail?: number) {
    const event = new Event("click", { bubbles: true });
    if (detail !== undefined) Object.defineProperty(event, "detail", { value: detail });
    document.body.dispatchEvent(event);
}

function key(init: { key: string; repeat?: boolean; shiftKey?: boolean }) {
    const event = new Event("keydown", { bubbles: true });
    Object.defineProperties(event, { key: { value: init.key }, repeat: { value: init.repeat ?? false }, shiftKey: { value: init.shiftKey ?? false } });
    document.body.dispatchEvent(event);
}

function mouse(type: string, init: { button?: number; ctrlKey?: boolean } = {}) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperties(event, { button: { value: init.button ?? 0 }, ctrlKey: { value: init.ctrlKey ?? false } });
    document.body.dispatchEvent(event);
}

describe("keys", () => {
    it("a held modifier, repeating, does not end a mouse press that is still down", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        for (const name of ["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "Fn"]) {
            key({ key: name });
            key({ key: name, repeat: true });
        }
        await task();
        expect(run).not.toHaveBeenCalled();
        pointer("pointerup");
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a repeating key of any kind is not a new key", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        afterPress(run);
        key({ key: "a", repeat: true });
        await task();
        expect(run).not.toHaveBeenCalled();
    });

    it("a key does not end a mouse press that is still down: its click will come", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        key({ key: "a" });
        await task();
        expect(run).not.toHaveBeenCalled();
        pointer("pointerup");
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a key ends a touch that is down or waiting for its click: somebody typing is not holding it", async () => {
        const waiting = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        afterPress(waiting);
        key({ key: "Tab" });
        await task();
        expect(waiting).toHaveBeenCalledTimes(1);
        const held = vi.fn();
        pointer("pointerdown", { id: 5, kind: "pen" });
        afterPress(held);
        key({ key: "Tab" });
        await task();
        expect(held).toHaveBeenCalledTimes(1);
        // And the keyboard blur that follows is not held back.
        const later = vi.fn();
        afterPress(later);
        expect(later).toHaveBeenCalledTimes(1);
    });
});

describe("a touch whose mouse events come late", () => {
    it("a compatibility mousedown after the wait is a new press: it waits for its own click", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT + 300);
        // The page was busy: the touch's mouse events come now. mousedown, and the blur with it.
        mouse("mousedown");
        afterPress(run);
        mouse("mouseup");
        await task();
        expect(run).not.toHaveBeenCalled();
        click(1);
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("and with no click after it, it is waited for only TOUCH_WAIT", async () => {
        const run = vi.fn();
        mouse("mousedown");
        afterPress(run);
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT - 1);
        expect(run).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(2);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a real mouse press is not taken for one: it is over at its pointerup", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        mouse("mousedown");
        afterPress(run);
        pointer("pointerup");
        mouse("mouseup");
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });
});

describe("a click that is not the touch's own", () => {
    it("a keyboard, script or screen-reader click (detail 0) does not end a touch that waits for its click", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        afterPress(run);
        click(0);
        await task();
        expect(run).not.toHaveBeenCalled();
        click(1);
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a screen reader that sends only a click after its pointer events still gets the message, after TOUCH_WAIT", async () => {
        const run = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        afterPress(run);
        click(0);
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT + 1);
        expect(run).toHaveBeenCalledTimes(1);
    });
});

describe("what runs", () => {
    it("one that throws does not stop the rest, and the error is reported, not hidden", async () => {
        const reported: unknown[] = [];
        const original = (globalThis as { reportError?: unknown }).reportError;
        (globalThis as { reportError?: unknown }).reportError = (error: unknown) => reported.push(error);
        try {
            const boom = new Error("boom");
            const after = vi.fn();
            pointer("pointerdown");
            afterPress(() => {
                throw boom;
            });
            afterPress(after);
            pointer("pointerup");
            await task();
            expect(after).toHaveBeenCalledTimes(1);
            expect(reported).toEqual([boom]);
        } finally {
            (globalThis as { reportError?: unknown }).reportError = original;
        }
    });

    it("where there is no reportError the error is thrown in a task of its own", async () => {
        const original = (globalThis as { reportError?: unknown }).reportError;
        (globalThis as { reportError?: unknown }).reportError = undefined;
        try {
            const after = vi.fn();
            pointer("pointerdown");
            afterPress(() => {
                throw new Error("late");
            });
            afterPress(after);
            pointer("pointerup");
            // The flush itself does not throw: the rest ran, and the error comes out of a timer.
            await vi.advanceTimersByTimeAsync(0).catch(() => {});
            expect(after).toHaveBeenCalledTimes(1);
        } finally {
            (globalThis as { reportError?: unknown }).reportError = original;
        }
    });

    it("one that an earlier one cancels in the same flush does not run", async () => {
        const second = vi.fn();
        let cancelSecond = () => {};
        pointer("pointerdown");
        afterPress(() => cancelSecond());
        cancelSecond = afterPress(second);
        pointer("pointerup");
        await task();
        expect(second).not.toHaveBeenCalled();
    });

    it("the same function twice is two registrations, cancelled one at a time", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        const first = afterPress(run);
        afterPress(run);
        first();
        pointer("pointerup");
        await task();
        expect(run).toHaveBeenCalledTimes(1);
        const again = vi.fn();
        pointer("pointerdown");
        afterPress(again);
        afterPress(again);
        pointer("pointerup");
        await task();
        expect(again).toHaveBeenCalledTimes(2);
    });
});

describe("a pointerup that was lost", () => {
    it("is not a press after PRESS_MAX from when it BEGAN, not from when something started waiting", async () => {
        const run = vi.fn();
        pointer("pointerdown", { id: 7, kind: "touch" });
        await vi.advanceTimersByTimeAsync(PRESS_MAX - 1000);
        afterPress(run);
        await vi.advanceTimersByTimeAsync(999);
        expect(run).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(2);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("another finger that is really down is not ended with it", async () => {
        const run = vi.fn();
        pointer("pointerdown", { id: 1, kind: "touch" });
        await vi.advanceTimersByTimeAsync(PRESS_MAX - 2000);
        pointer("pointerdown", { id: 2, kind: "touch" });
        afterPress(run);
        await vi.advanceTimersByTimeAsync(2001);
        // The first is over by its time; the second is still down.
        expect(run).not.toHaveBeenCalled();
        pointer("pointercancel", { id: 2, kind: "touch" });
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("a press that does end leaves no timer behind", async () => {
        pointer("pointerdown", { id: 3, kind: "touch" });
        pointer("pointercancel", { id: 3, kind: "touch" });
        await task();
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe("Tab ends every press", () => {
    it("Tab and Shift+Tab after a lost pointerup show the message at once: a keyboard blur is never late", async () => {
        for (const shiftKey of [false, true]) {
            // The mouse button came up where nothing heard it: the press is still "down".
            pointer("pointerdown");
            key({ key: "Tab", shiftKey });
            const run = vi.fn();
            afterPress(run);
            expect(run, shiftKey ? "Shift+Tab" : "Tab").toHaveBeenCalledTimes(1);
        }
    });

    it("Tab also ends a press that a callback is already waiting for, even a mouse press still held", async () => {
        const waiting = vi.fn();
        pointer("pointerdown");
        afterPress(waiting);
        key({ key: "Tab" });
        await task();
        expect(waiting).toHaveBeenCalledTimes(1);
    });

    it("Tab ends a touch's wait for its click", async () => {
        const waiting = vi.fn();
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        afterPress(waiting);
        key({ key: "Tab" });
        await task();
        expect(waiting).toHaveBeenCalledTimes(1);
    });

    it("a repeated Tab, Shift on its own and letters do not end a mouse press that is really down", async () => {
        const run = vi.fn();
        pointer("pointerdown");
        afterPress(run);
        key({ key: "Tab", repeat: true });
        key({ key: "Shift", shiftKey: true });
        key({ key: "a" });
        key({ key: "Enter" });
        await task();
        expect(run).not.toHaveBeenCalled();
        pointer("pointerup");
        await task();
        expect(run).toHaveBeenCalledTimes(1);
    });
});

describe("a mousedown that is not the primary button", () => {
    it("the right and the middle button send no click and are not waited for", () => {
        for (const button of [1, 2]) {
            mouse("mousedown", { button });
            const run = vi.fn();
            afterPress(run);
            expect(run, `button ${button}`).toHaveBeenCalledTimes(1);
        }
    });

    it("a Mac Ctrl+click is button 0 and opens a context menu with no click: it is waited for TOUCH_WAIT, no more", async () => {
        const run = vi.fn();
        mouse("mousedown", { button: 0, ctrlKey: true });
        afterPress(run);
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT - 1);
        expect(run).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(2);
        expect(run).toHaveBeenCalledTimes(1);
    });
});

