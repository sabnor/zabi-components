import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SortableListAnswerHarness from "./fixtures/SortableListAnswerHarness.svelte";

/** `onreorder` that refuses or answers later, and `row.moveTo`. */

const reported = vi.fn();
beforeEach(() => vi.stubGlobal("reportError", reported));
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    reported.mockReset();
});

const button = (name: string) => screen.getByRole("button", { name });
const handle = (title: string) => button(`Reorder ${title}`);
const order = () => screen.getByTestId("order").textContent;
const announcement = () =>
    screen.getByRole("status").textContent?.split(String.fromCharCode(160)).join("").trim();
const busyRows = () => document.querySelectorAll("li[aria-busy='true']");

/** A promise the test settles, and time for the component to act on it. */
function deferred() {
    let settle!: { resolve: (value: unknown) => void; reject: (error: unknown) => void };
    const promise = new Promise<unknown>((resolve, reject) => (settle = { resolve, reject }));
    const flush = () => new Promise((done) => setTimeout(done, 0));
    return {
        promise,
        resolve: async (value: unknown) => {
            settle.resolve(value);
            await flush();
        },
        reject: async (error: unknown) => {
            settle.reject(error);
            await flush();
        },
    };
}

const song = (id: string, title = id) => ({ id, title });

async function press(name: string, key: string) {
    const grip = handle(name);
    grip.focus();
    await fireEvent.keyDown(grip, { key });
    await tick();
    return grip;
}

describe("SortableList: an answer at once", () => {
    it("puts the order back on false, and says so instead of saying it moved", async () => {
        const onreorder = vi.fn(() => false);
        render(SortableListAnswerHarness, { props: { onreorder } });
        const grip = await press("Alpha", "End");

        expect(onreorder).toHaveBeenCalledTimes(1);
        expect(order()).toBe("a,b,c,d");
        expect(announcement()).toBe("Alpha, move not saved, now at position 1 of 4");
        expect(document.activeElement).toBe(grip);
        expect(busyRows()).toHaveLength(0);
    });

    it.each([undefined, null, 0, "", true, { ok: false }])("accepts %o", async (answer) => {
        render(SortableListAnswerHarness, { props: { onreorder: () => answer } });
        await press("Alpha", "ArrowDown");
        expect(order()).toBe("b,a,c,d");
        expect(announcement()).toBe("Alpha, moved to position 2 of 4");
        expect(handle("Alpha").getAttribute("aria-disabled")).toBeNull();
    });

    it("refuses and reports when the handler throws", async () => {
        const error = new Error("no");
        render(SortableListAnswerHarness, {
            props: {
                onreorder: () => {
                    throw error;
                },
            },
        });
        await press("Alpha", "ArrowDown");
        expect(order()).toBe("a,b,c,d");
        expect(reported).toHaveBeenCalledWith(error);
        // The next move is not held off.
        expect(handle("Alpha").getAttribute("aria-disabled")).toBeNull();
    });
});

describe("SortableList: an answer later", () => {
    it("is busy and silent until the promise settles, and holds off other moves", async () => {
        const answer = deferred();
        const onreorder = vi.fn(() => answer.promise);
        render(SortableListAnswerHarness, { props: { onreorder } });
        const grip = await press("Alpha", "ArrowDown");

        expect(order()).toBe("b,a,c,d");
        expect(announcement()).toBe("");
        expect(busyRows()).toHaveLength(1);
        expect(busyRows()[0].textContent).toContain("Alpha");
        expect(screen.getByTestId("row-a").dataset.busy).toBe("true");
        expect(screen.getByTestId("row-b").dataset.busy).toBe("false");
        expect(document.activeElement).toBe(grip);
        for (const name of ["Reorder Alpha", "Reorder Gamma", "Move Gamma up", "Move Alpha down"]) {
            expect(button(name).getAttribute("aria-disabled")).toBe("true");
            expect((button(name) as HTMLButtonElement).disabled).toBe(false);
        }

        // Still keeps the page from scrolling.
        expect(await fireEvent.keyDown(grip, { key: "ArrowDown" })).toBe(false);
        await fireEvent.click(button("Move Gamma up"));
        await fireEvent.click(button("Delta to 0"));
        await fireEvent.pointerDown(handle("Gamma"), { pointerId: 1, button: 0 });
        expect(order()).toBe("b,a,c,d");
        expect(onreorder).toHaveBeenCalledTimes(1);

        await answer.resolve(undefined);
        expect(announcement()).toBe("Alpha, moved to position 2 of 4");
        expect(busyRows()).toHaveLength(0);
        expect(grip.getAttribute("aria-disabled")).toBeNull();
        await press("Alpha", "ArrowDown");
        expect(onreorder).toHaveBeenCalledTimes(2);
    });

    it("puts the order back when it resolves to false", async () => {
        const answer = deferred();
        render(SortableListAnswerHarness, { props: { onreorder: () => answer.promise } });
        const grip = await press("Delta", "Home");
        expect(order()).toBe("d,a,b,c");

        await answer.resolve(false);
        expect(order()).toBe("a,b,c,d");
        expect(announcement()).toBe("Delta, move not saved, now at position 4 of 4");
        expect(document.activeElement).toBe(grip);
        expect(busyRows()).toHaveLength(0);
        expect(reported).not.toHaveBeenCalled();
    });

    it("puts the order back when it rejects, and reports the error", async () => {
        const unhandled = vi.fn();
        process.on("unhandledRejection", unhandled);
        const error = new Error("offline");
        // Already rejected when it is returned.
        render(SortableListAnswerHarness, { props: { onreorder: () => Promise.reject(error) } });
        await press("Alpha", "ArrowDown");
        await new Promise((done) => setTimeout(done, 10));
        process.off("unhandledRejection", unhandled);

        expect(order()).toBe("a,b,c,d");
        expect(announcement()).toBe("Alpha, move not saved, now at position 1 of 4");
        expect(reported).toHaveBeenCalledExactlyOnceWith(error);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it("waits for a thenable that is not a Promise", async () => {
        let resolve!: (value: unknown) => void;
        const query = { then: (done: (value: unknown) => void) => void (resolve = done) };
        render(SortableListAnswerHarness, { props: { onreorder: () => query } });
        await press("Alpha", "ArrowDown");
        expect(busyRows()).toHaveLength(1);
        resolve(false);
        await new Promise((done) => setTimeout(done, 0));
        expect(order()).toBe("a,b,c,d");
    });

    it("leaves focus alone when it has gone elsewhere", async () => {
        const answer = deferred();
        render(SortableListAnswerHarness, { props: { onreorder: () => answer.promise } });
        await press("Alpha", "End");
        button("Outside").focus();
        await answer.resolve(false);
        expect(document.activeElement).toBe(button("Outside"));
    });
});

describe("SortableList: the parent sets items while a move waits", () => {

    it.each([
        ["a new order", [song("c"), song("b"), song("a", "Alpha"), song("d")], "c,b,a,d", 3],
        ["an added item", [song("b"), song("a", "Alpha"), song("c"), song("d"), song("e")], "a,b,c,d,e", 1],
        ["a removed item", [song("b"), song("a", "Alpha"), song("d")], "a,b,d", 1],
    ])("keeps %s when the move is refused", async (_name, next, expected, position) => {
        const answer = deferred();
        const { component } = render(SortableListAnswerHarness, {
            props: { onreorder: () => answer.promise },
        });
        await press("Alpha", "ArrowDown");
        component.replace(next);
        await tick();
        await answer.resolve(false);
        expect(order()).toBe(expected);
        expect(announcement()).toBe(
            `Alpha, move not saved, now at position ${position} of ${next.length}`,
        );
        expect(busyRows()).toHaveLength(0);
    });

    it("says nothing about an item that is gone, and takes moves again", async () => {
        const answer = deferred();
        const { component } = render(SortableListAnswerHarness, {
            props: { onreorder: () => answer.promise },
        });
        await press("Alpha", "ArrowDown");
        component.replace([song("b"), song("c")]);
        await tick();
        await answer.resolve(false);
        expect(order()).toBe("b,c");
        expect(announcement()).toBe("");
        expect(handle("b").getAttribute("aria-disabled")).toBeNull();
    });

    it("undoes the move and keeps an edit made meanwhile", async () => {
        const answer = deferred();
        const { component } = render(SortableListAnswerHarness, {
            props: { onreorder: () => answer.promise },
        });
        await press("Alpha", "ArrowDown");
        component.rename("c", "Gamma two");
        await tick();
        await answer.resolve(false);
        expect(screen.getByTestId("titles").textContent).toBe("Alpha,Beta,Gamma two,Delta");
    });
});

describe("SortableList: the list changed while a move waits", () => {
    it.each([
        ["an item added at the end", ["b", "c", "d", "a", "e"], "a,b,c,d,e"],
        ["an item added at the start", ["e", "b", "c", "d", "a"], "e,a,b,c,d"],
        ["another item removed", ["b", "d", "a"], "a,b,d"],
        ["an order of the parent's own", ["d", "c", "b", "a"], "d,c,b,a"],
    ])("%s", async (_what, now, after) => {
        const answer = deferred();
        const { component } = render(SortableListAnswerHarness, { props: { onreorder: () => answer.promise } });
        await press("Alpha", "End");
        expect(order()).toBe("b,c,d,a");
        component.replace(now.map(song));
        await tick();
        await answer.resolve(false);
        expect(order()).toBe(after);
    });
});

describe("SortableList: focus when onreorder is called", () => {
    it("is on the row's control in its new place, so a dialog opened there can give it back", async () => {
        const seen: (Element | null)[] = [];
        render(SortableListAnswerHarness, {
            props: {
                onreorder: () => {
                    expect(order()).toBe("b,a,c,d");
                    seen.push(document.activeElement);
                },
            },
        });
        const grip = await press("Alpha", "ArrowDown");
        expect(seen).toEqual([grip]);
    });

    it("is left where onreorder put it", async () => {
        const outside = () => screen.getByRole("button", { name: "Outside" });
        render(SortableListAnswerHarness, { props: { onreorder: () => outside().focus() } });
        await press("Alpha", "ArrowDown");
        await tick();
        expect(document.activeElement).toBe(outside());
    });
});

describe("SortableList: unmounted while a move waits", () => {
    it("still puts back the bound order when the move is refused", async () => {
        const answer = deferred();
        const { rerender } = render(SortableListAnswerHarness, {
            props: { onreorder: () => answer.promise },
        });
        await press("Alpha", "ArrowDown");
        await rerender({ shown: false });
        await answer.reject(new Error("offline"));
        expect(order()).toBe("a,b,c,d");
        expect(reported).toHaveBeenCalledTimes(1);

        await rerender({ shown: true });
        expect(handle("Alpha").getAttribute("aria-disabled")).toBeNull();
        expect(announcement()).toBe("");
    });

    it("does not touch a list the parent changed after the list had gone", async () => {
        const answer = deferred();
        const { component, rerender } = render(SortableListAnswerHarness, {
            props: { onreorder: () => answer.promise },
        });
        await press("Alpha", "ArrowDown");
        await rerender({ shown: false });
        component.replace([{ id: "z", title: "Zeta" }]);
        await answer.resolve(false);
        expect(order()).toBe("z");
    });

    it("ends quietly when the parent has gone too", async () => {
        const answer = deferred();
        const { unmount } = render(SortableListAnswerHarness, {
            props: { onreorder: () => answer.promise },
        });
        await press("Alpha", "ArrowDown");
        unmount();
        await answer.resolve(false);
        expect(reported).not.toHaveBeenCalled();
    });
});

describe("SortableList: row.moveTo", () => {
    it("moves the item, calls onreorder, announces, and hands focus to the handle when its button is disabled there", async () => {
        const user = userEvent.setup();
        const onreorder = vi.fn();
        render(SortableListAnswerHarness, { props: { onreorder } });
        await user.click(button("Gamma to 0"));

        expect(order()).toBe("c,a,b,d");
        expect(onreorder).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ from: 2, to: 0 }),
        );
        expect(announcement()).toBe("Gamma, moved to position 1 of 4");
        expect(document.activeElement).toBe(handle("Gamma"));
    });

    it("keeps focus on a button that is still there", async () => {
        const user = userEvent.setup();
        render(SortableListAnswerHarness, { props: { targets: [2] } });
        await user.click(button("Alpha to 2"));
        expect(order()).toBe("b,c,a,d");
        expect(document.activeElement).toBe(button("Alpha to 2"));
    });

    it("clamps, and does nothing for the present index or no number", async () => {
        const onreorder = vi.fn();
        render(SortableListAnswerHarness, { props: { onreorder, targets: [-5, 1, 99, NaN] } });
        await fireEvent.click(button("Beta to 1"));
        await fireEvent.click(button("Alpha to -5"));
        await fireEvent.click(button("Delta to 99"));
        await fireEvent.click(button("Beta to NaN"));
        expect(onreorder).not.toHaveBeenCalled();
        expect(announcement()).toBe("");

        await fireEvent.click(button("Alpha to 99"));
        expect(order()).toBe("b,c,d,a");
        await fireEvent.click(button("Alpha to -5"));
        expect(order()).toBe("a,b,c,d");
    });

    it("does nothing in a disabled list", async () => {
        const onreorder = vi.fn();
        render(SortableListAnswerHarness, { props: { onreorder, disabled: true } });
        await fireEvent.click(button("Gamma to 0"));
        expect(order()).toBe("a,b,c,d");
        expect(onreorder).not.toHaveBeenCalled();
    });
});

describe("SortableList: focus after a refused move that disabled the button pressed", () => {
    const wait = () => new Promise((done) => setTimeout(done, 0));
    for (const name of ["Move Beta up", "Move Gamma down"]) {
        it.each([
            ["at once", () => false],
            ["later", () => wait().then(() => false)],
        ])(`${name}, refused %s: back on the same button`, async (_, onreorder) => {
            render(SortableListAnswerHarness, { props: { onreorder } });
            button(name).focus();
            await fireEvent.click(button(name));
            for (let i = 0; i < 4; i += 1) await wait();
            expect(order()).toBe("a,b,c,d");
            expect(document.activeElement).toBe(button(name));
        });
    }

    it("leaves focus the user has moved in the meantime", async () => {
        const answer = deferred();
        render(SortableListAnswerHarness, { props: { onreorder: () => answer.promise } });
        button("Move Gamma down").focus();
        await fireEvent.click(button("Move Gamma down"));
        await tick();
        handle("Alpha").focus();
        await answer.resolve(false);
        await answer.promise.then(() => wait());
        expect(document.activeElement).toBe(handle("Alpha"));
    });
});

it("SortableList: `held` is true on every row while one move waits", async () => {
    const answer = deferred();
    render(SortableListAnswerHarness, { props: { onreorder: () => answer.promise } });
    const held = () => [...document.querySelectorAll("[data-held]")].map((row) => row.getAttribute("data-held"));
    expect(held()).toEqual(["false", "false", "false", "false"]);
    await press("Alpha", "ArrowDown");
    expect(held()).toEqual(["true", "true", "true", "true"]);
    await answer.resolve(undefined);
    expect(held()).toEqual(["false", "false", "false", "false"]);
});

it("SortableList: user-event's presses are not taken for a double press", async () => {
    // It presses everything at 0,0, one press right after the other.
    const user = userEvent.setup();
    render(SortableListAnswerHarness);
    await user.click(button("Move Gamma up"));
    await user.click(button("Move Beta up"));
    expect(order()).toBe("a,b,c,d");
});

describe("SortableList: held by the app with `unavailable`", () => {
    const pointer = (type: string, clientY: number) => fireEvent(window, new MouseEvent(type, { clientY, bubbles: true }));

    it("keeps focus and the Tab stops, and takes no move until it ends", async () => {
        const onreorder = vi.fn();
        const { rerender } = render(SortableListAnswerHarness, { props: { onreorder } });
        const grip = handle("Beta");
        grip.focus();
        await rerender({ unavailable: true });

        expect(document.activeElement).toBe(grip);
        for (const name of ["Reorder Alpha", "Move Beta up", "Move Alpha down"]) {
            expect(button(name).getAttribute("aria-disabled")).toBe("true");
            expect((button(name) as HTMLButtonElement).disabled).toBe(false);
        }
        expect(document.querySelectorAll("[data-held='true']")).toHaveLength(4);
        // No row's own move is waiting.
        expect(busyRows()).toHaveLength(0);

        expect(await fireEvent.keyDown(grip, { key: "ArrowDown" })).toBe(false);
        await fireEvent.click(button("Move Beta up"));
        await fireEvent.click(button("Gamma to 0"));
        await fireEvent.pointerDown(handle("Gamma"), { pointerId: 1, button: 0 });
        await pointer("pointermove", 200);
        expect(document.querySelector("[data-dragging]")).toBeNull();
        expect(order()).toBe("a,b,c,d");
        expect(onreorder).not.toHaveBeenCalled();
        expect(announcement()).toBe("");

        await rerender({ unavailable: false });
        await press("Beta", "ArrowDown");
        expect(order()).toBe("a,c,b,d");
        expect(announcement()).toBe("Beta, moved to position 3 of 4");
    });

    it("gives way to `disabled`", () => {
        render(SortableListAnswerHarness, { props: { unavailable: true, disabled: true } });
        expect((handle("Alpha") as HTMLButtonElement).disabled).toBe(true);
    });

    it("stays held after a move it was held by has been answered, and a refused move still goes back", async () => {
        const answer = deferred();
        const { rerender } = render(SortableListAnswerHarness, { props: { onreorder: () => answer.promise } });
        const grip = await press("Alpha", "End");
        await rerender({ unavailable: true });
        await answer.resolve(false);
        expect(order()).toBe("a,b,c,d");
        expect(announcement()).toBe("Alpha, move not saved, now at position 1 of 4");
        expect(document.activeElement).toBe(grip);
        expect(grip.getAttribute("aria-disabled")).toBe("true");
        await rerender({ unavailable: false });
        expect(grip.getAttribute("aria-disabled")).toBeNull();
    });
});
