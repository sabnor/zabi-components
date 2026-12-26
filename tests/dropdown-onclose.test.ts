import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { listenForPickers } from "../src/components/util/open-picker";
import DropdownReturnFocusHarness from "./fixtures/DropdownReturnFocusHarness.svelte";

/**
 * Dropdown `onclose({ reason })`. The menu closes itself on Escape, on a
 * press outside, when Tab leaves the list and, in a sheet, in the ways a
 * BottomSheet does. It had no way to say so: with a one-way `open={value}`
 * the parent never learnt that it had closed.
 */

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
const trigger = () => screen.getByRole("button", { name: "Actions" });
const state = () => screen.getByTestId("state").textContent;

async function openMenu(props: Record<string, unknown> = {}) {
    const user = userEvent.setup();
    const onclose = vi.fn();
    render(DropdownReturnFocusHarness, { onclose, ...props } as never);
    await user.click(trigger());
    await screen.findByRole("menu");
    await settle();
    return { user, onclose };
}
const gone = () => waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

afterEach(() => {
    cleanup();
    document.body.style.overflow = "";
});

describe("Dropdown onclose", () => {
    it("Escape reports escape", async () => {
        const { user, onclose } = await openMenu();
        screen.getByRole("menuitem", { name: "Edit" }).focus();
        await user.keyboard("{Escape}");
        await gone();
        expect(onclose.mock.calls).toEqual([[{ reason: "escape" }]]);
    });

    it("a press outside reports outside", async () => {
        const { onclose } = await openMenu();
        await fireEvent.mouseDown(screen.getByTestId("next-row"));
        await gone();
        expect(onclose.mock.calls).toEqual([[{ reason: "outside" }]]);
    });

    it("Tab out of the list reports tab", async () => {
        const { user, onclose } = await openMenu();
        screen.getByRole("menuitem", { name: "Edit" }).focus();
        await user.keyboard("{Tab}");
        await gone();
        expect(onclose.mock.calls).toEqual([[{ reason: "tab" }]]);
    });

    it("is not called when the app closes it: an item chosen, or the trigger pressed again", async () => {
        const { user, onclose } = await openMenu();
        await user.click(screen.getByRole("menuitem", { name: "Edit" }));
        await gone();
        await user.click(trigger());
        await screen.findByRole("menu");
        await user.click(trigger());
        await gone();
        expect(onclose).not.toHaveBeenCalled();
    });

    it("a press inside the menu is not a press outside", async () => {
        const { onclose } = await openMenu();
        await fireEvent.mouseDown(screen.getByRole("menu"));
        await settle();
        expect(screen.getByRole("menu")).toBeTruthy();
        expect(onclose).not.toHaveBeenCalled();
    });

    it.each([
        ["Escape", "escape", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
        ["the close button", "close-button", () => fireEvent.click(screen.getByRole("button", { name: "Close" }))],
        ["the backdrop", "backdrop", () => fireEvent.click(screen.getByRole("dialog").parentElement!)],
    ])("in a sheet, %s reports %s, once", async (_name, reason, act) => {
        const { onclose } = await openMenu({ presentation: "sheet" });
        await act();
        await gone();
        expect(onclose.mock.calls).toEqual([[{ reason }]]);
    });

    it.each([
        ["popover", undefined],
        ["sheet", "sheet"],
    ])("one-way open in a %s: Escape closes it once the parent writes the close back, and it opens again", async (_name, presentation) => {
        const { user, onclose } = await openMenu({ oneWay: true, presentation });
        expect(state()).toBe("open");
        screen.getByRole("menuitem", { name: "Edit" }).focus();
        await user.keyboard("{Escape}");
        await gone();
        expect(state()).toBe("closed");
        expect(onclose.mock.calls).toEqual([[{ reason: "escape" }]]);
        await user.click(trigger());
        expect(await screen.findByRole("menu")).toBeTruthy();
        expect(state()).toBe("open");
    });

    it.each([
        ["popover", undefined],
        ["sheet", "sheet"],
    ])("one-way open in a %s: Back, where `pickersFirst` asked for it, reports back once, and the trigger opens it again", async (_name, presentation) => {
        let back = () => {};
        listenForPickers((shut) => {
            back = shut;
            return () => {};
        });
        const { user, onclose } = await openMenu({ oneWay: true, presentation });
        back();
        await gone();
        expect(onclose.mock.calls).toEqual([[{ reason: "back" }]]);
        expect(state()).toBe("closed");
        await user.click(trigger());
        expect(await screen.findByRole("menu")).toBeTruthy();
        listenForPickers(() => undefined);
    });
});
