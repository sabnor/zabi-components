import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { canTakeFocus } from "../src/components/util/focus-utils";
import DropdownReturnFocusHarness from "./fixtures/DropdownReturnFocusHarness.svelte";
import ReturnFocusHarness from "./fixtures/ReturnFocusHarness.svelte";
import ReturnFocusNestedHarness from "./fixtures/ReturnFocusNestedHarness.svelte";
import ReturnFocusStackedHarness from "./fixtures/ReturnFocusStackedHarness.svelte";

/**
 * G6. `returnFocus`: where an overlay puts focus when it closes.
 *
 * Without the prop focus goes back to what opened the overlay, as it always
 * has. That is wrong when the dialog removed that row, or added one that
 * should have focus next. The prop takes an element, a selector, a function
 * (called as the overlay closes, once the page has been updated) or `false`.
 *
 * The fallbacks, in order: the target, the opener, the element with the
 * opener's id, the nearest ancestor of the opener that can hold focus, the
 * modal overlay still open on top, and then nothing (`<body>`).
 */

const KINDS = ["modal", "drawer", "slide-up", "bottom-sheet", "photo-viewer", "confirm-dialog"] as const;
type Kind = (typeof KINDS)[number];

/** Past the overlay's 0ms focus timer. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]');

/** Opens the overlay as a keyboard user does: with focus on the opener. */
async function open() {
    const opener = screen.getByTestId("opener");
    opener.focus();
    await fireEvent.click(opener);
    await waitFor(() => expect(dialog()).not.toBeNull());
    await settle();
    expect(dialog()!.contains(document.activeElement)).toBe(true);
}

/** Presses one of the harness controls without moving focus, then waits for the overlay to go. */
async function press(testId: string) {
    await fireEvent.click(screen.getByTestId(testId));
    await waitFor(() => expect(dialog()).toBeNull());
    await settle();
}

/** Escape, where the overlay is: the user closing it. */
async function escape() {
    await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(dialog()).toBeNull());
    await settle();
}

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.body.style.overflow = "";
});

describe("canTakeFocus", () => {
    it("is false for what is missing, detached, disabled, inert or hidden", () => {
        render(ReturnFocusHarness, { kind: "modal" });
        expect(canTakeFocus(screen.getByTestId("elsewhere"))).toBe(true);
        expect(canTakeFocus(null)).toBe(false);
        expect(canTakeFocus("button")).toBe(false);
        expect(canTakeFocus(document.createElement("button"))).toBe(false);
        for (const id of ["disabled", "inert", "hidden", "invisible", "undisplayed"]) {
            expect(canTakeFocus(screen.getByTestId(id)), id).toBe(false);
        }
    });
});

describe.each(KINDS)("%s returnFocus", (kind: Kind) => {
    it("without the prop, focus goes back to the opener", async () => {
        render(ReturnFocusHarness, { kind });
        await open();
        await press("do-close");
        expect(document.activeElement).toBe(screen.getByTestId("opener"));
    });

    it("without the prop and with the opener gone, nothing is focused, as before", async () => {
        render(ReturnFocusHarness, { kind });
        await open();
        await press("do-remove-close");
        expect(document.activeElement).toBe(document.body);
    });

    it("an element takes focus", async () => {
        const { rerender } = render(ReturnFocusHarness, { kind });
        await rerender({ kind, returnFocus: screen.getByTestId("elsewhere") });
        await open();
        await press("do-close");
        expect(document.activeElement).toBe(screen.getByTestId("elsewhere"));
    });

    it("a selector is looked up as the overlay closes", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: '[data-testid="row-added-1"]' });
        await open();
        expect(screen.queryByTestId("row-added-1")).toBeNull();
        await press("do-add-close");
        expect(document.activeElement).toBe(screen.getByTestId("row-added-1"));
    });

    it("a function is called as the overlay closes, when what was added is in the page", async () => {
        const target = vi.fn(() => document.querySelector<HTMLElement>('[data-testid="row-added-1"]'));
        render(ReturnFocusHarness, { kind, returnFocus: target });
        await open();
        expect(target).not.toHaveBeenCalled();
        await press("do-add-close");
        expect(target).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(screen.getByTestId("row-added-1"));
    });

    it("a function may return a selector", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: () => '[data-testid="elsewhere"]' });
        await open();
        await press("do-close");
        expect(document.activeElement).toBe(screen.getByTestId("elsewhere"));
    });

    it("closed by the user, the target is looked up after the close handler has run", async () => {
        render(ReturnFocusHarness, {
            kind,
            addOnClose: true,
            returnFocus: () => document.querySelector<HTMLElement>('[data-testid="row-added-1"]'),
        });
        await open();
        await escape();
        expect(document.activeElement).toBe(screen.getByTestId("row-added-1"));
    });

    it("false leaves focus alone", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: false });
        await open();
        await press("do-close");
        // The panel is gone and nothing was focused in its place.
        expect(document.activeElement).toBe(document.body);
    });

    it("a function may return false", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: () => false });
        await open();
        await press("do-close");
        expect(document.activeElement).toBe(document.body);
    });

    it.each([
        ["a selector that matches nothing", "#not-there"],
        ["a selector that is not valid", "::::"],
        ["a function that returns nothing", () => null],
        ["a function that returns undefined", () => undefined],
        ["null", null],
        ["a disabled control", '[data-testid="disabled"]'],
        ["a control in an inert subtree", '[data-testid="inert"]'],
        ["a control in a hidden subtree", '[data-testid="hidden"]'],
        ["a control with visibility: hidden", '[data-testid="invisible"]'],
        ["a control under display: none", '[data-testid="undisplayed"]'],
        ["an element that cannot take focus", '[data-testid="text"]'],
        ["an element that is not in the document", () => document.createElement("button")],
    ])("%s falls back to the opener", async (_name, returnFocus) => {
        render(ReturnFocusHarness, { kind, returnFocus });
        await open();
        await press("do-close");
        expect(document.activeElement).toBe(screen.getByTestId("opener"));
    });

    it("a function that throws falls back to the opener, and the error is reported", async () => {
        const reported = vi.fn();
        vi.stubGlobal("reportError", reported);
        const failure = new Error("no target");
        render(ReturnFocusHarness, {
            kind,
            returnFocus: () => {
                throw failure;
            },
        });
        await open();
        await press("do-close");
        expect(document.activeElement).toBe(screen.getByTestId("opener"));
        expect(reported).toHaveBeenCalledWith(failure);
    });

    it("the target wins when the opener is gone", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: '[data-testid="row-one"]' });
        await open();
        await press("do-remove-close");
        expect(document.activeElement).toBe(screen.getByTestId("row-one"));
    });

    it("target and opener gone: the nearest ancestor of the opener that can hold focus", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: "#not-there" });
        await open();
        await press("do-remove-close");
        // Not the plain `<div>` between them, which cannot.
        expect(document.activeElement).toBe(screen.getByTestId("region"));
    });

    it.each([
        ["null", null],
        ["a function that returns null", () => null],
        ["a function that returns undefined", () => undefined],
    ])("%s with the opener gone: the fallback chain, to the nearest ancestor that can hold focus", async (_name, returnFocus) => {
        render(ReturnFocusHarness, { kind, returnFocus });
        await open();
        await press("do-remove-close");
        expect(document.activeElement).toBe(screen.getByTestId("region"));
    });

    it("undefined passed as the prop is the prop left out: with the opener gone nothing is focused", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: undefined });
        await open();
        await press("do-remove-close");
        expect(document.activeElement).toBe(document.body);
    });

    it("target, opener and every ancestor gone: nothing is focused, and focus is not on a removed node", async () => {
        render(ReturnFocusHarness, { kind, returnFocus: "#not-there" });
        await open();
        await press("do-remove-all-close");
        expect(document.activeElement).toBe(document.body);
        expect(document.activeElement!.isConnected).toBe(true);
    });
});

describe("returnFocus in a nested dialog", () => {
    async function openBoth(innerReturnFocus?: unknown) {
        render(ReturnFocusNestedHarness, { innerReturnFocus } as never);
        const openOuter = screen.getByTestId("open-outer");
        openOuter.focus();
        await fireEvent.click(openOuter);
        await screen.findByRole("dialog", { name: "Outer" });
        await settle();
        const openInner = screen.getByTestId("open-inner");
        openInner.focus();
        await fireEvent.click(openInner);
        await screen.findByRole("dialog", { name: "Inner" });
        await settle();
    }
    async function closeInner(control = "do-close-inner") {
        await fireEvent.click(screen.getByTestId(control));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Inner" })).toBeNull());
        await settle();
    }

    it("a target inside the outer dialog takes focus", async () => {
        await openBoth('[data-testid="outer-other"]');
        await closeInner();
        expect(document.activeElement).toBe(screen.getByTestId("outer-other"));
    });

    it("a target behind the outer dialog is not used: focus goes to the opener, inside it", async () => {
        await openBoth('[data-testid="behind"]');
        await closeInner();
        expect(document.activeElement).toBe(screen.getByTestId("open-inner"));
    });

    it("a target behind the outer dialog, with the opener gone: the outer panel", async () => {
        await openBoth('[data-testid="behind"]');
        await closeInner("do-remove-close-inner");
        const outer = screen.getByRole("dialog", { name: "Outer" });
        expect(outer.contains(document.activeElement)).toBe(true);
        expect(document.activeElement).not.toBe(screen.getByTestId("behind"));
    });

    it("false still leaves focus alone, and Tab then goes into the outer dialog", async () => {
        await openBoth(false);
        await closeInner();
        expect(document.activeElement).toBe(document.body);
        // The outer dialog takes the key back from `<body>`.
        await fireEvent.keyDown(document, { key: "Tab" });
        const outer = screen.getByRole("dialog", { name: "Outer" });
        expect(outer.contains(document.activeElement)).toBe(true);
    });

    it("without the prop the inner dialog returns focus to its opener, as before", async () => {
        await openBoth();
        await closeInner();
        expect(document.activeElement).toBe(screen.getByTestId("open-inner"));
    });
});

/**
 * Two dialogs closed by one handler. Each restores from the entry it saved
 * itself as it opened, whichever is torn down first, and each follows its own
 * `returnFocus`.
 */
describe.each([
    ["siblings, the lower one torn down first", false],
    ["the upper one inside the lower one", true],
])("returnFocus with two dialogs closed together (%s)", (_name, nested) => {
    async function openBoth(props: Record<string, unknown>) {
        render(ReturnFocusStackedHarness, { ...props, nested } as never);
        const openLower = screen.getByTestId("open-lower");
        openLower.focus();
        await fireEvent.click(openLower);
        await screen.findByRole("dialog", { name: "Lower" });
        await settle();
        const openUpper = screen.getByTestId("open-upper");
        openUpper.focus();
        await fireEvent.click(openUpper);
        await screen.findByRole("dialog", { name: "Upper" });
        await settle();
    }
    async function closeBoth() {
        await fireEvent.click(screen.getByTestId("do-close-both"));
        await waitFor(() => expect(dialog()).toBeNull());
        await settle();
    }

    it("the selector of the lower dialog takes focus", async () => {
        await openBoth({ lowerReturnFocus: "[data-testid=mine]" });
        await closeBoth();
        expect(document.activeElement).toBe(screen.getByTestId("mine"));
    });

    it("false on the lower dialog leaves focus alone: it is not on the opener of the lower one", async () => {
        await openBoth({ lowerReturnFocus: false });
        await closeBoth();
        expect(document.activeElement).toBe(document.body);
    });

    it("no prop on the lower dialog and false on the upper one: the opener of the lower one", async () => {
        await openBoth({ upperReturnFocus: false });
        await closeBoth();
        expect(document.activeElement).toBe(screen.getByTestId("open-lower"));
    });

    it("no prop on either: the opener of the lower one, as before", async () => {
        await openBoth({});
        await closeBoth();
        expect(document.activeElement).toBe(screen.getByTestId("open-lower"));
    });

    it("both name a target: the lower dialog, nearest the page, has the last word", async () => {
        await openBoth({ lowerReturnFocus: "[data-testid=mine]", upperReturnFocus: "[data-testid=theirs]" });
        await closeBoth();
        expect(document.activeElement).toBe(screen.getByTestId("mine"));
    });

    it("a target on the upper dialog and no prop on the lower one: the opener of the lower one", async () => {
        await openBoth({ upperReturnFocus: "[data-testid=theirs]" });
        await closeBoth();
        expect(document.activeElement).toBe(screen.getByTestId("open-lower"));
    });

    it("false on the lower dialog and a target on the upper one: the first opened decides, and focus is left alone", async () => {
        await openBoth({ lowerReturnFocus: false, upperReturnFocus: "[data-testid=theirs]" });
        await closeBoth();
        expect(document.activeElement).toBe(document.body);
    });

    it("false on the lower dialog and null on the upper one: focus is left alone", async () => {
        await openBoth({ lowerReturnFocus: false, upperReturnFocus: null });
        await closeBoth();
        expect(document.activeElement).toBe(document.body);
    });

    it.each([
        ["no prop", undefined],
        ["null", null],
        ["a selector", "[data-testid=mine]"],
        ["false", false],
    ])("focus the app places itself right after closing both stays where it put it (%s on the lower dialog)", async (_name, lowerReturnFocus) => {
        await openBoth({ lowerReturnFocus });
        await fireEvent.click(screen.getByTestId("do-close-both-and-focus"));
        await waitFor(() => expect(dialog()).toBeNull());
        await settle();
        expect(document.activeElement).toBe(screen.getByTestId("elsewhere"));
    });

    it("false on both, with focus the app placed before it closed them: it is not taken away", async () => {
        await openBoth({ lowerReturnFocus: false, upperReturnFocus: false });
        screen.getByTestId("elsewhere").focus();
        await closeBoth();
        expect(document.activeElement).toBe(screen.getByTestId("elsewhere"));
    });

    it("a function on the lower dialog is called once", async () => {
        const target = vi.fn(() => screen.getByTestId("mine"));
        await openBoth({ lowerReturnFocus: target });
        await closeBoth();
        expect(target).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(screen.getByTestId("mine"));
    });
});

describe.each([
    ["a Modal, before the one that stays", "modal", false],
    ["a Modal, after the one that stays", "modal", true],
    ["a Drawer, before the one that stays", "drawer", false],
    ["a Drawer, after the one that stays", "drawer", true],
] as const)("returnFocus of a dialog that closes under one that stays open (%s)", (_name, lowerKind, upperFirst) => {
    async function openBoth(props: Record<string, unknown>) {
        render(ReturnFocusStackedHarness, { ...props, lowerKind, upperFirst } as never);
        const openLower = screen.getByTestId("open-lower");
        openLower.focus();
        await fireEvent.click(openLower);
        await screen.findByRole("dialog", { name: "Lower" });
        await settle();
        const openUpper = screen.getByTestId("open-upper");
        openUpper.focus();
        await fireEvent.click(openUpper);
        await screen.findByRole("dialog", { name: "Upper" });
        await settle();
    }

    it.each([
        ["a selector", "[data-testid=mine]"],
        ["null", null],
        ["no prop", undefined],
    ])("%s: focus stays on the field the user is in", async (_name, lowerReturnFocus) => {
        await openBoth({ lowerReturnFocus });
        const field = screen.getByTestId("upper-field");
        field.focus();
        await fireEvent.click(screen.getByTestId("do-close-lower"));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Lower" })).toBeNull());
        await settle();
        expect(document.activeElement).toBe(field);
    });

    it.each([
        ["a selector", "[data-testid=mine]"],
        ["null", null],
        ["no prop", undefined],
    ])("%s, with focus on nothing: it does not go behind the dialog that stays open", async (_name, lowerReturnFocus) => {
        await openBoth({ lowerReturnFocus });
        (document.activeElement as HTMLElement).blur();
        expect(document.activeElement).toBe(document.body);
        await fireEvent.click(screen.getByTestId("do-close-lower"));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Lower" })).toBeNull());
        await settle();
        const upper = screen.getByRole("dialog", { name: "Upper" });
        expect(upper.contains(document.activeElement) || document.activeElement === document.body).toBe(true);
        expect(document.activeElement).not.toBe(screen.getByTestId("open-lower"));
    });

    it.each([
        ["a selector", "[data-testid=mine]"],
        ["null", null],
        ["no prop", undefined],
    ])("%s, with focus on nothing: it goes to the panel of the dialog that stays open", async (_name, lowerReturnFocus) => {
        await openBoth({ lowerReturnFocus });
        (document.activeElement as HTMLElement).blur();
        expect(document.activeElement).toBe(document.body);
        await fireEvent.click(screen.getByTestId("do-close-lower"));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Lower" })).toBeNull());
        await settle();
        expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Upper" }));
    });

    it("no prop, with focus on something that is not in either dialog: it is left there", async () => {
        await openBoth({});
        const outside = screen.getByTestId("elsewhere");
        outside.focus();
        await fireEvent.click(screen.getByTestId("do-close-lower"));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Lower" })).toBeNull());
        await settle();
        expect(document.activeElement).toBe(outside);
    });

    /**
     * The upper dialog was opened from a control that is not in the lower
     * one (the action of a toast): its opener is behind the dialog that is
     * still open when it closes.
     */
    it.each([
        ["no prop", undefined],
        ["null", null],
    ])("the upper one, opened from outside the lower one, closes (%s): focus goes to the panel of the lower one", async (_name, upperReturnFocus) => {
        render(ReturnFocusStackedHarness, { upperReturnFocus, lowerKind, upperFirst } as never);
        const openLower = screen.getByTestId("open-lower");
        openLower.focus();
        await fireEvent.click(openLower);
        await screen.findByRole("dialog", { name: "Lower" });
        await settle();
        const outside = screen.getByTestId("open-upper-outside");
        outside.focus();
        await fireEvent.click(outside);
        await screen.findByRole("dialog", { name: "Upper" });
        await settle();
        expect(screen.getByRole("dialog", { name: "Upper" }).contains(document.activeElement)).toBe(true);
        await fireEvent.click(screen.getByTestId("do-close-upper"));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Upper" })).toBeNull());
        await settle();
        expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Lower" }));
    });

    it.each([
        ["a selector", "[data-testid=mine]"],
        ["null", null],
        ["no prop", undefined],
        ["false", false],
    ])("three stacked, the two under the third close together (%s): focus stays in the third", async (_name, lowerReturnFocus) => {
        await openBoth({ lowerReturnFocus, three: true });
        const openThird = screen.getByTestId("open-third");
        openThird.focus();
        await fireEvent.click(openThird);
        await screen.findByRole("dialog", { name: "Third" });
        await settle();
        const field = screen.getByTestId("third-field");
        field.focus();
        await fireEvent.click(screen.getByTestId("do-close-both"));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Lower" })).toBeNull());
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Upper" })).toBeNull());
        await settle();
        expect(screen.getByRole("dialog", { name: "Third" })).toBeTruthy();
        expect(document.activeElement).toBe(field);
    });
});

describe("Dropdown returnFocus", () => {
    const trigger = () => screen.getByRole("button", { name: "Actions" });

    async function openMenu(props: Record<string, unknown> = {}) {
        const user = userEvent.setup();
        render(DropdownReturnFocusHarness, props as never);
        await user.click(trigger());
        await screen.findByRole(props.presentation === "sheet" ? "dialog" : "menu");
        await settle();
        return user;
    }
    async function chooseDelete(user: ReturnType<typeof userEvent.setup>) {
        const item = screen.getByRole("menuitem", { name: "Delete" });
        item.focus();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
        await settle();
    }

    it("without the prop focus goes back to the trigger", async () => {
        const user = await openMenu();
        await chooseDelete(user);
        expect(document.activeElement).toBe(trigger());
    });

    it("a target takes focus when the menu closes", async () => {
        const user = await openMenu({ returnFocus: '[data-testid="next-row"]' });
        await chooseDelete(user);
        expect(document.activeElement).toBe(screen.getByTestId("next-row"));
    });

    it("a function is called once the menu has closed", async () => {
        const target = vi.fn(() => screen.getByTestId("next-row"));
        const user = await openMenu({ returnFocus: target });
        expect(target).not.toHaveBeenCalled();
        await chooseDelete(user);
        expect(target).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(screen.getByTestId("next-row"));
    });

    it("a target that cannot take focus falls back to the trigger", async () => {
        const user = await openMenu({ returnFocus: "#not-there" });
        await chooseDelete(user);
        expect(document.activeElement).toBe(trigger());
    });

    it("false leaves focus alone", async () => {
        const user = await openMenu({ returnFocus: false });
        await chooseDelete(user);
        expect(document.activeElement).toBe(document.body);
    });

    it("focus the item handler moved itself is left where it is", async () => {
        const user = await openMenu({
            returnFocus: '[data-testid="next-row"]',
            focusElsewhereOnChoose: true,
        });
        await chooseDelete(user);
        expect(document.activeElement).toBe(screen.getByRole("button", { name: "Elsewhere" }));
    });

    it("Escape goes to the target too", async () => {
        const user = await openMenu({ returnFocus: '[data-testid="next-row"]' });
        screen.getByRole("menuitem", { name: "Delete" }).focus();
        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
        await settle();
        expect(document.activeElement).toBe(screen.getByTestId("next-row"));
    });

    it("in a sheet: the target, then the trigger, and false leaves it alone", async () => {
        let user = await openMenu({ presentation: "sheet", returnFocus: '[data-testid="next-row"]' });
        await chooseDelete(user);
        expect(document.activeElement).toBe(screen.getByTestId("next-row"));
        cleanup();

        user = await openMenu({ presentation: "sheet", returnFocus: "#not-there" });
        await chooseDelete(user);
        expect(document.activeElement).toBe(trigger());
        cleanup();

        user = await openMenu({ presentation: "sheet", returnFocus: false });
        await chooseDelete(user);
        expect(document.activeElement).toBe(document.body);
    });

    it("destroyed with focus on a trigger whose menu was never opened: the chain is not walked", async () => {
        const target = vi.fn(() => screen.getByTestId("next-row"));
        render(DropdownReturnFocusHarness, { returnFocus: target } as never);
        trigger().focus();
        // Without moving focus: the row goes while the trigger has it.
        await fireEvent.click(screen.getByTestId("remove-row"));
        await waitFor(() => expect(screen.queryByTestId("row")).toBeNull());
        await settle();
        expect(target).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(document.body);
    });

    it("destroyed with the menu open and focus on its trigger: the chain is walked", async () => {
        const target = vi.fn(() => screen.getByTestId("next-row"));
        const user = await openMenu({ returnFocus: target });
        trigger().focus();
        expect(screen.queryByRole("menu")).not.toBeNull();
        await fireEvent.click(screen.getByTestId("remove-row"));
        await waitFor(() => expect(screen.queryByTestId("row")).toBeNull());
        await settle();
        void user;
        expect(target).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(screen.getByTestId("next-row"));
    });

    it("opened, closed, and destroyed later with focus on its trigger: the chain is not walked again", async () => {
        const target = vi.fn(() => screen.getByTestId("next-row"));
        const user = await openMenu({ returnFocus: target });
        screen.getByRole("menuitem", { name: "Delete" }).focus();
        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
        await settle();
        // The close walked it, once.
        expect(target).toHaveBeenCalledTimes(1);
        // Much later the row goes while focus rests on the trigger.
        trigger().focus();
        await fireEvent.click(screen.getByTestId("remove-row"));
        await waitFor(() => expect(screen.queryByTestId("row")).toBeNull());
        await settle();
        expect(target).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(document.body);
    });

    /**
     * "Delete" in a row menu removes the row, and the Dropdown with it: there
     * is no close for it to act on, so it restores as it is destroyed.
     */
    describe.each(["popover", "sheet"] as const)("the item removes the row the menu is in (%s)", (presentation) => {
        async function chooseDeleteRow(user: ReturnType<typeof userEvent.setup>) {
            const item = screen.getByRole("menuitem", { name: "Delete" });
            item.focus();
            await user.keyboard("{Enter}");
            await waitFor(() => expect(screen.queryByTestId("row")).toBeNull());
            await settle();
        }

        it("a selector takes focus", async () => {
            const user = await openMenu({ presentation, removeRowOnChoose: true, returnFocus: '[data-testid="next-row"]' });
            await chooseDeleteRow(user);
            expect(document.activeElement).toBe(screen.getByTestId("next-row"));
        });

        it("a function is called once, after the row has left the page", async () => {
            let rowWasThere: boolean | null = null;
            const target = vi.fn(() => {
                rowWasThere = !!document.querySelector('[data-testid="row"]');
                return screen.getByTestId("next-row");
            });
            const user = await openMenu({ presentation, removeRowOnChoose: true, returnFocus: target });
            await chooseDeleteRow(user);
            expect(target).toHaveBeenCalledTimes(1);
            expect(rowWasThere).toBe(false);
            expect(document.activeElement).toBe(screen.getByTestId("next-row"));
        });

        it("false leaves focus alone", async () => {
            const user = await openMenu({ presentation, removeRowOnChoose: true, returnFocus: false });
            await chooseDeleteRow(user);
            expect(document.activeElement).toBe(document.body);
        });

        it("focus the handler moved itself is left where it is", async () => {
            const target = vi.fn(() => screen.getByTestId("next-row"));
            const user = await openMenu({
                presentation,
                removeRowOnChoose: true,
                focusElsewhereOnChoose: true,
                returnFocus: target,
            });
            await chooseDeleteRow(user);
            expect(document.activeElement).toBe(screen.getByRole("button", { name: "Elsewhere" }));
        });

        it("without the prop nothing is focused, as before", async () => {
            const user = await openMenu({ presentation, removeRowOnChoose: true });
            await chooseDeleteRow(user);
            expect(document.activeElement).toBe(document.body);
        });
    });

    it("in a sheet a function is called once, and one that returns false leaves focus alone", async () => {
        const target = vi.fn(() => false as const);
        const user = await openMenu({ presentation: "sheet", returnFocus: target });
        await chooseDelete(user);
        expect(target).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(document.body);
        cleanup();

        const found = vi.fn(() => screen.getByTestId("next-row"));
        const again = await openMenu({ presentation: "sheet", returnFocus: found });
        await chooseDelete(again);
        expect(found).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(screen.getByTestId("next-row"));
        cleanup();

        // Nothing it can focus: the sheet falls back to the trigger, and asks once.
        const nothing = vi.fn(() => null);
        const third = await openMenu({ presentation: "sheet", returnFocus: nothing });
        await chooseDelete(third);
        expect(nothing).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(trigger());
    });
});
