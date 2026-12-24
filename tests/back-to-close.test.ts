import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import BackToCloseHarness from "./fixtures/BackToCloseHarness.svelte";

/**
 * G27. `createBackToClose` against a small router that numbers its entries as
 * SvelteKit does. What SvelteKit itself makes of it is in
 * playwright/back-to-close.spec.ts and in the compatibility app.
 */

let count = 0;
/** The entries, as the page would see them: which one it is on. */
const at = () => (history.state as { entry: number } | null)?.entry;
const pushEntry = () => history.pushState({ entry: ++count }, "");

/** A turn of the browser's own: jsdom reports a step back from a task. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 40));
/** Back or Forward as the user does it, and what follows. */
async function travel(delta: number) {
    const arrived = new Promise((resolve) => window.addEventListener("popstate", resolve, { once: true }));
    history.go(delta);
    await arrived;
    await settle();
}
const state = () => screen.getByTestId("state").textContent;

/** SvelteKit 2 makes the entry at once, SvelteKit 3 after some promises. */
const routers = {
    "a router that pushes at once": () => pushEntry(),
    "a router that pushes later": async () => {
        await Promise.resolve();
        await Promise.resolve();
        pushEntry();
        await Promise.resolve();
    },
};

/**
 * jsdom has no Navigation API, so this keeps what the helper reads of it: the
 * names of the entries, and which one the page is on. The listener is there
 * before the helper's, as the browser moves on before it tells the page.
 */
let names: { key: string }[] = [];
let named = 0;
let place = 0;
let steps: number[] = [];
function added() {
    names = [...names.slice(0, place + 1), { key: `entry-${++named}` }];
    place = names.length - 1;
}
window.addEventListener("popstate", () => {
    const step = steps.shift();
    if (step === undefined) added();
    else place += step;
});
const { go, pushState } = history;
history.go = (delta = 0) => {
    steps.push(delta);
    go.call(history, delta);
};
history.pushState = (...args) => {
    pushState.apply(history, args);
    added();
};
const withNavigation = () => vi.stubGlobal("navigation", { get currentEntry() { return names[place]; }, entries: () => names });

let base = 0;
beforeEach(() => {
    names = [];
    place = -1;
    steps = [];
    // An entry of the page itself, and one before it that nothing here may reach.
    pushEntry();
    pushEntry();
    base = count;
});

afterEach(async () => {
    cleanup();
    await settle();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function start(push: () => void | Promise<void>, props: Record<string, unknown> = {}) {
    const spy = vi.fn(push);
    const { component } = render(BackToCloseHarness, { props: { push: spy, ...props } });
    return { push: spy, ...(component as unknown as { sheets: Record<"outer" | "inner", { open: boolean; close: () => Promise<void> }> }).sheets };
}

const cases = Object.entries(routers).flatMap(([name, router]) => [
    { name: `${name}, with the Navigation API`, router, navigation: true },
    { name: `${name}, without it`, router, navigation: false },
]);

describe.each(cases)("$name", ({ router, navigation }) => {
    beforeEach(() => {
        if (navigation) withNavigation();
    });

    it.runIf(navigation)("a step to an entry nobody knows, below the one it was opened on: it closes", async () => {
        const onback = vi.fn();
        const { outer, inner } = start(router, { onback });
        outer.open = true;
        await settle();
        inner.open = true;
        await settle();
        await travel(-3);
        expect(at()).toBe(base - 1);
        expect(state()).toBe("- -");
        expect(onback.mock.calls).toEqual([["inner"], ["outer"]]);
        outer.open = true;
        await settle();
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base - 1);
    });

    it.runIf(navigation)("opened on an entry without a state: Back closes it, a link to a place above it does not", async () => {
        const { outer } = start(router);
        location.hash = `#x${++count}`;
        await settle();
        expect(at()).toBeUndefined();
        outer.open = true;
        await settle();
        location.hash = `#y${count}`;
        await settle();
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBeUndefined();
    });

    it("Back closes it and stays on the page, without onclose", async () => {
        const onclose = vi.fn();
        const { outer, push } = start(router, { onclose });
        expect(push).not.toHaveBeenCalled();
        outer.open = true;
        await settle();
        expect(state()).toBe("outer -");
        expect(at()).toBe(base + 1);
        await travel(-1);
        expect(state()).toBe("- -");
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(at()).toBe(base);
        expect(push).toHaveBeenCalledTimes(1);
        expect(onclose).not.toHaveBeenCalled();
    });

    it("closed by the overlay, the entry is taken off", async () => {
        const onclose = vi.fn();
        const { outer } = start(router, { onclose });
        outer.open = true;
        await settle();
        await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
        expect(onclose).toHaveBeenCalledExactlyOnceWith({ reason: "escape" });
        await settle();
        expect(at()).toBe(base);
        // It opens again as the first time.
        outer.open = true;
        await settle();
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);
    });

    it("close() resolves once the entry is off", async () => {
        const { outer } = start(router);
        outer.open = true;
        await settle();
        const closed = outer.close();
        expect(outer.open).toBe(false);
        expect(at()).toBe(base + 1);
        await closed;
        expect(at()).toBe(base);
        // With nothing to close it resolves too.
        await outer.close();
        expect(at()).toBe(base);
    });

    it("opened and closed in one handler, or closed before the entry is there: no entry is left", async () => {
        const { outer } = start(router);
        outer.open = true;
        outer.open = false;
        await settle();
        expect(at()).toBe(base);
        outer.open = true;
        await Promise.resolve();
        await Promise.resolve();
        await outer.close();
        expect(at()).toBe(base);
    });

    it("closed and opened again in one handler keeps its entry", async () => {
        const { outer, push } = start(router);
        outer.open = true;
        await settle();
        outer.open = false;
        outer.open = true;
        await settle();
        expect(push).toHaveBeenCalledTimes(1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);
    });

    it("one closed and another opened in one handler: the second takes the entry over", async () => {
        const { outer, inner, push } = start(router);
        outer.open = true;
        await settle();
        outer.open = false;
        inner.open = true;
        await settle();
        expect(push).toHaveBeenCalledTimes(1);
        expect(at()).toBe(base + 1);
        expect(state()).toBe("- inner");
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);
    });

    it("nested: Back closes the top one, then the one under it", async () => {
        const { outer, inner } = start(router);
        outer.open = true;
        await settle();
        inner.open = true;
        await settle();
        expect(at()).toBe(base + 2);
        await travel(-1);
        expect(state()).toBe("outer -");
        // Forward goes to the entry of the one that closed: the lower one is left alone.
        await travel(1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);
    });

    it("nested: two steps back at once close both, and so does closing both in one handler", async () => {
        const { outer, inner } = start(router);
        const both = async () => {
            outer.open = true;
            await settle();
            inner.open = true;
            await settle();
        };
        await both();
        await travel(-2);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);

        await both();
        const go = vi.spyOn(history, "go");
        outer.open = false;
        await inner.close();
        expect(go.mock.calls).toEqual([[-2]]);
        expect(at()).toBe(base);
    });

    it("the lower one closed first: the top one stays open, and both entries go with it", async () => {
        const { outer, inner } = start(router);
        outer.open = true;
        await settle();
        inner.open = true;
        await settle();
        outer.open = false;
        await settle();
        expect(state()).toBe("- inner");
        expect(at()).toBe(base + 2);
        await inner.close();
        expect(at()).toBe(base);
    });

    it("after a navigation the entry stays: nothing goes back", async () => {
        const { outer } = start(router);
        outer.open = true;
        await settle();
        pushEntry();
        const go = vi.spyOn(history, "go");
        await outer.close();
        expect(go).not.toHaveBeenCalled();
        expect(at()).toBe(count);
    });

    it("a link to a place on the page leaves it open, and Back from there too", async () => {
        const { outer } = start(router);
        outer.open = true;
        await settle();
        location.hash = `#place-${count}`;
        await settle();
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);
    });

    it("an entry of the app's between two overlays: one Back closes one of them", async () => {
        const { outer, inner } = start(router);
        outer.open = true;
        await settle();
        pushEntry();
        inner.open = true;
        await settle();
        await travel(-1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);
    });

    it("the entry's state changed under the overlay (replaceState): the one over it closes alone", async () => {
        const { outer, inner } = start(router);
        outer.open = true;
        await settle();
        history.replaceState({ entry: at(), changed: true }, "");
        inner.open = true;
        await settle();
        await travel(-1);
        expect(state()).toBe("outer -");
        await travel(-1);
        expect(state()).toBe("- -");
        expect(at()).toBe(base);
    });

    it("Back from an entry of the app's to the overlay, and Forward to it again: the overlay stays", async () => {
        const { outer } = start(router);
        outer.open = true;
        await settle();
        pushEntry();
        await travel(-1);
        expect(state()).toBe("outer -");
        await travel(1);
        expect(state()).toBe("outer -");
        await travel(-1);
        await travel(-1);
        expect(state()).toBe("- -");
    });

    it("both closed with an entry of the app's between them: that entry is not taken back", async () => {
        const { outer, inner } = start(router);
        outer.open = true;
        await settle();
        pushEntry();
        const between = at();
        inner.open = true;
        await settle();
        outer.open = false;
        await inner.close();
        expect(at()).toBe(between);
    });

    it("onback says that Back closed it, and nothing else does", async () => {
        const onback = vi.fn();
        const { outer, inner } = start(router, { onback });
        outer.open = true;
        await settle();
        await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
        await settle();
        outer.open = true;
        await settle();
        await outer.close();
        expect(onback).not.toHaveBeenCalled();

        outer.open = true;
        await settle();
        inner.open = true;
        await settle();
        onback.mockImplementationOnce(() => expect(inner.open).toBe(false));
        await travel(-1);
        expect(onback.mock.calls).toEqual([["inner"]]);
        inner.open = true;
        await settle();
        onback.mockClear();
        await travel(-2);
        expect(onback.mock.calls).toEqual([["inner"], ["outer"]]);
    });

    it("the component leaving the page takes its entry with it", async () => {
        const { outer } = start(router);
        outer.open = true;
        await settle();
        cleanup();
        await settle();
        expect(at()).toBe(base);
    });

    it("a refusal through onbeforeclose keeps the entry; Back is not asked", async () => {
        const onbeforeclose = vi.fn(() => false);
        const { outer } = start(router, { onbeforeclose });
        outer.open = true;
        await settle();
        await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
        await settle();
        expect(state()).toBe("outer -");
        expect(at()).toBe(base + 1);
        await travel(-1);
        expect(state()).toBe("- -");
        expect(onbeforeclose).toHaveBeenCalledTimes(1);
        expect(at()).toBe(base);
    });
});

it.each([
    ["throws", () => { throw new Error("no route"); }],
    ["rejects", () => Promise.reject(new Error("no route"))],
])("a push that %s is reported; the overlay opens and closes, and nothing goes back", async (_how, push) => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const { outer } = start(push);
    outer.open = true;
    await settle();
    expect(report).toHaveBeenCalledTimes(1);
    expect(state()).toBe("outer -");
    const go = vi.spyOn(history, "go");
    await outer.close();
    expect(state()).toBe("- -");
    expect(go).not.toHaveBeenCalled();
});

it("a push that makes no entry: the overlay works, and nothing goes back", async () => {
    const { outer } = start(() => {});
    outer.open = true;
    await settle();
    const go = vi.spyOn(history, "go");
    await outer.close();
    expect(go).not.toHaveBeenCalled();
    expect(at()).toBe(base);
});
