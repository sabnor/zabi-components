import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import CommandPalette from "../src/components/molecules/CommandPalette.svelte";
import BeforeCloseHarness from "./fixtures/BeforeCloseHarness.svelte";

/**
 * G26. `onbeforeclose` on BottomSheet, Modal, SlideUp and Drawer: the app may
 * refuse a close the user asked for, at once or with a promise.
 */

const kinds = ["BottomSheet", "Modal", "Modal sheet", "SlideUp", "Drawer"] as const;
type Kind = (typeof kinds)[number];

/** Past the overlay's 0ms focus timer, and any answer. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const dialog = () => screen.queryByRole("dialog");
const state = () => screen.getByTestId("state").textContent;

async function open(kind: Kind, props: Record<string, unknown> = {}) {
    const onclose = vi.fn();
    render(BeforeCloseHarness, { props: { kind, onclose, ...props } });
    screen.getByTestId("opener").focus();
    await fireEvent.click(screen.getByTestId("opener"));
    await waitFor(() => expect(dialog()).not.toBeNull());
    await settle();
    return onclose;
}

/** A clock the test moves: the speed of a drag is read from `timeStamp`. */
async function swipeDown() {
    let time = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => time);
    vi.spyOn(Event.prototype, "timeStamp", "get").mockImplementation(() => time);
    const grip = dialog()!.querySelector<HTMLElement>("[data-sheet-grip]")!;
    await fireEvent.pointerDown(grip, { pointerId: 1, button: 0, clientY: 100 });
    for (let step = 1; step <= 5; step += 1) {
        time += 10;
        await fireEvent.pointerMove(grip, { pointerId: 1, clientY: 100 + step * 40 });
    }
    await fireEvent.pointerUp(grip, { pointerId: 1, clientY: 300 });
}

const ways: Record<string, () => Promise<unknown>> = {
    escape: () => fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" }),
    backdrop: () => fireEvent.click(dialog()!.parentElement!),
    "close-button": () => fireEvent.click(screen.getByRole("button", { name: "Close" })),
    swipe: swipeDown,
};
const reasonsOf = (kind: Kind) => Object.keys(ways).filter((reason) => reason !== "swipe" || (kind !== "Modal" && kind !== "Drawer"));
const cases = kinds.flatMap((kind) => reasonsOf(kind).map((reason) => [kind, reason] as const));

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe.each(cases)("%s, %s", (kind, reason) => {
    it("false keeps it open, with focus inside and no onclose; the handler hears the reason", async () => {
        const onbeforeclose = vi.fn(() => false);
        const onclose = await open(kind, { onbeforeclose });
        await ways[reason]();
        await settle();
        expect(onbeforeclose).toHaveBeenCalledExactlyOnceWith({ reason });
        expect(dialog()).not.toBeNull();
        expect(state()).toBe("open");
        expect(dialog()!.contains(document.activeElement)).toBe(true);
        expect(dialog()!.style.transform).toBe("");
        expect(onclose).not.toHaveBeenCalled();
        // And it can be asked again.
        await ways[reason]();
        expect(onbeforeclose).toHaveBeenCalledTimes(2);
    });

    it("undefined closes it, as does no handler", async () => {
        const onbeforeclose = vi.fn();
        const onclose = await open(kind, { onbeforeclose });
        await ways[reason]();
        await waitFor(() => expect(dialog()).toBeNull());
        expect(onclose).toHaveBeenCalledExactlyOnceWith({ reason });
        expect(document.activeElement).toBe(screen.getByTestId("opener"));
    });

    it("a promise: open until it answers, false keeps it open, anything else closes it", async () => {
        const answers: Array<(answer: unknown) => void> = [];
        const onbeforeclose = vi.fn(() => new Promise((resolve) => answers.push(resolve)));
        const onclose = await open(kind, { onbeforeclose });
        await ways[reason]();
        await settle();
        expect(dialog()).not.toBeNull();
        // Asked once: a second request while the answer is out is dropped.
        await ways[reason]();
        expect(onbeforeclose).toHaveBeenCalledTimes(1);
        answers[0](false);
        await settle();
        expect(dialog()).not.toBeNull();
        expect(onclose).not.toHaveBeenCalled();

        await ways[reason]();
        answers[1](undefined);
        await waitFor(() => expect(dialog()).toBeNull());
        expect(onclose).toHaveBeenCalledExactlyOnceWith({ reason });
    });

    it.each([
        ["throws", () => { throw new Error("no answer"); }],
        ["rejects", () => Promise.reject(new Error("no answer"))],
    ])("a handler that %s keeps it open, and the error is reported", async (_how, onbeforeclose) => {
        const report = vi.fn();
        vi.stubGlobal("reportError", report);
        const onclose = await open(kind, { onbeforeclose });
        await ways[reason]();
        await settle();
        expect(dialog()).not.toBeNull();
        expect(onclose).not.toHaveBeenCalled();
        expect(report).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: "no answer" }));
    });
});

describe.each(kinds)("%s", (kind) => {
    it("the app closing it is not asked and hears no onclose, also while an answer is out", async () => {
        let answer: (value: unknown) => void = () => {};
        const onbeforeclose = vi.fn(() => new Promise((resolve) => (answer = resolve)));
        const onclose = await open(kind, { onbeforeclose });
        await ways.escape();
        await fireEvent.click(screen.getByTestId("parent-close"));
        await waitFor(() => expect(dialog()).toBeNull());
        // Open again: the answer to the first opening does not close the second.
        await fireEvent.click(screen.getByTestId("opener"));
        await waitFor(() => expect(dialog()).not.toBeNull());
        answer(true);
        await settle();
        expect(dialog()).not.toBeNull();
        expect(onclose).not.toHaveBeenCalled();
        // And the second opening asks for itself.
        await ways.escape();
        expect(onbeforeclose).toHaveBeenCalledTimes(2);
    });

    it("a refused Escape is still prevented, so what is under the overlay does not take it", async () => {
        await open(kind, { onbeforeclose: () => false });
        expect(await ways.escape()).toBe(false);
    });

    it("focus the backdrop press dropped on <body> is put on the panel", async () => {
        await open(kind, { onbeforeclose: () => false });
        (document.activeElement as HTMLElement).blur();
        expect(document.activeElement).toBe(document.body);
        await ways.backdrop();
        expect(document.activeElement).toBe(dialog());
    });

    it("asking with a ConfirmDialog: Cancel comes back to the overlay, confirm closes it and goes to the opener", async () => {
        const onclose = await open(kind, { confirm: true });
        screen.getByTestId("field").focus();
        await ways.escape();
        await screen.findByRole("alertdialog");
        await settle();
        await fireEvent.click(screen.getByRole("button", { name: "Keep writing" }));
        await settle();
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(document.activeElement).toBe(screen.getByTestId("field"));
        expect(onclose).not.toHaveBeenCalled();

        await ways.escape();
        await screen.findByRole("alertdialog");
        await settle();
        await fireEvent.click(screen.getByRole("button", { name: "Leave" }));
        await waitFor(() => expect(dialog()).toBeNull());
        await settle();
        expect(onclose).toHaveBeenCalledExactlyOnceWith({ reason: "escape" });
        expect(document.activeElement).toBe(screen.getByTestId("opener"));
    });
});

it.each(["BottomSheet", "Modal", "Modal sheet", "Drawer"] as const)("%s: dismissible={false} does not ask", async (kind) => {
    const onbeforeclose = vi.fn();
    await open(kind, { onbeforeclose, dismissible: false });
    for (const reason of reasonsOf(kind)) await ways[reason]();
    await settle();
    expect(dialog()).not.toBeNull();
    expect(onbeforeclose).not.toHaveBeenCalled();
});

it("a handler that closes the overlay itself: closed once, without onclose", async () => {
    const onclose = await open("Modal", {
        onbeforeclose: () => screen.getByTestId("parent-close").click(),
    });
    await ways.escape();
    await waitFor(() => expect(dialog()).toBeNull());
    expect(onclose).not.toHaveBeenCalled();
});

it("CommandPalette has no onbeforeclose, and does not hand one on to its Modal", async () => {
    const onbeforeclose = vi.fn(() => false);
    render(CommandPalette, { props: { open: true, items: [], ...({ onbeforeclose } as object) } });
    await waitFor(() => expect(dialog()).not.toBeNull());
    await settle();
    await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(dialog()).toBeNull());
    expect(onbeforeclose).not.toHaveBeenCalled();
});
