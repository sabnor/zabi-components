import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { typingPossible, watchShortScreen } from "../src/components/util/short-screen";

/** jsdom has no layout: a window and a screen that are as tall as said, with a limit of 480. */
const screenOf = { width: 375, height: 740, device: 740 };
const listeners = new Set<() => void>();
const LIMIT = 480;

function size(next: Partial<typeof screenOf>) {
    Object.assign(screenOf, next);
    for (const listener of listeners) listener();
    window.dispatchEvent(new Event("resize"));
}

let field: HTMLInputElement;
let stop: () => void = () => {};
let seen: boolean[];
const watch = () => {
    seen = [];
    stop = watchShortScreen("30rem", (short) => seen.push(short));
};

beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(screenOf, { width: 375, height: 740, device: 740 });
    Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, get: () => screenOf.width });
    vi.stubGlobal("matchMedia", (query: string) => ({
        get matches() {
            return (query.includes("device") ? screenOf.device : screenOf.height) <= LIMIT;
        },
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }));
    field = document.body.appendChild(document.createElement("input"));
});
afterEach(() => {
    stop();
    field.remove();
    delete (document.documentElement as { clientWidth?: number }).clientWidth;
    expect(listeners.size).toBe(0);
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("watchShortScreen", () => {
    it("with no field in focus the height decides, whichever way the screen is held", () => {
        watch();
        size({ height: 480 });
        size({ height: 481 });
        size({ width: 740, height: 375 });
        expect(seen).toEqual([false, true, false, true]);
    });

    it("a field in focus on a tall screen: the keyboard took the height", () => {
        watch();
        field.focus();
        size({ height: 400 });
        expect(seen).toEqual([false]);
        field.blur();
        vi.advanceTimersByTime(300);
        size({ height: 740 });
        vi.advanceTimersByTime(1000);
        expect(seen).toEqual([false]);
    });

    it("moving between fields keeps the answer", () => {
        const other = document.body.appendChild(document.createElement("textarea"));
        watch();
        field.focus();
        size({ height: 400 });
        other.focus();
        vi.advanceTimersByTime(1000);
        expect(seen).toEqual([false]);
        other.remove();
    });

    it("a window that is still short once the field has lost focus is short", () => {
        field.focus();
        size({ height: 400 });
        watch();
        expect(seen, "cannot be told yet").toEqual([false]);
        field.blur();
        vi.advanceTimersByTime(1000);
        expect(seen).toEqual([false, true]);
    });

    it("what was short before the field took focus stays so, until the width changes", () => {
        screenOf.height = 400;
        watch();
        field.focus();
        size({ height: 200 });
        expect(seen).toEqual([true]);
        size({ width: 700 });
        expect(seen).toEqual([true, false]);
    });

    it("a device that is short itself is so with a field in focus as well", () => {
        field.focus();
        Object.assign(screenOf, { height: 220, device: 480 });
        watch();
        expect(seen).toEqual([true]);
    });

    it("does nothing without matchMedia", () => {
        vi.stubGlobal("matchMedia", undefined);
        watch();
        expect(seen).toEqual([]);
    });
});

describe("a maxHeight that is not a length", () => {
    it("is reported once each in a dev build", () => {
        // jsdom has no CSS.supports; a browser's answer is in playwright/gap-states.spec.ts.
        vi.stubGlobal("CSS", { supports: (_: string, value: string) => /^\d+(px|rem)$/.test(value) || value.startsWith("var(") });
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        for (const length of ["30rem", "480px", "480", "480", "foo", "var(--limit)"]) watchShortScreen(length, () => {})();
        expect(warn.mock.calls.map(([text]) => /given "(.*)"/.exec(text as string)?.[1])).toEqual(["480", "foo", "var(--limit)"]);
        warn.mockRestore();
    });
});

describe("typingPossible", () => {
    it("is so for what a keyboard opens for, in a shadow root too", () => {
        expect(typingPossible()).toBe(false);
        field.focus();
        expect(typingPossible()).toBe(true);
        field.type = "checkbox";
        expect(typingPossible()).toBe(false);
        const host = document.body.appendChild(document.createElement("div"));
        const inner = host.attachShadow({ mode: "open" }).appendChild(document.createElement("textarea"));
        inner.focus();
        expect(typingPossible()).toBe(true);
        host.remove();
    });
});
