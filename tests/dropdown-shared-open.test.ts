import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import DropdownSelectionHarness from "./fixtures/DropdownSelectionHarness.svelte";
import DropdownSharedOpenHarness from "./fixtures/DropdownSharedOpenHarness.svelte";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

/** G57 in docs/GAPS.md: rows whose `open` comes from one shared id. */
describe("the open row goes", () => {
    it.each([
        ["b", "b"],
        // Left on the row that went: the menu that is gone is closed.
        ["a", "none"],
        [null, "none"],
    ])("set to %s in the same update, it ends as %s", async (next, expected) => {
        const warn = vi.spyOn(console, "warn");
        render(DropdownSharedOpenHarness, { props: { next } });
        expect(screen.getByRole("menuitem", { name: "Copy a" })).toBeTruthy();
        await fireEvent.click(screen.getByText("Remove"));
        await tick();
        await tick();
        expect(screen.getByTestId("open-id").textContent).toBe(expected);
        expect(screen.queryAllByRole("menuitem").map((item) => item.textContent?.trim())).toEqual(
            expected === "b" ? ["Copy b"] : [],
        );
        expect(warn).not.toHaveBeenCalled();
    });
});

it("through a $derived of the row, the menu that is gone is closed", async () => {
    // Not with another row opened in the same update: see the JSDoc of `open`.
    render(DropdownSharedOpenHarness, { props: { next: "a", derived: true } });
    await fireEvent.click(screen.getByText("Remove"));
    await tick();
    expect(screen.getByTestId("open-id").textContent).toBe("none");
});

it("the object `open` is a field of is set to null: the field is false when it comes back", async () => {
    render(DropdownSelectionHarness);
    expect(screen.getByRole("menuitem", { name: "Copy" })).toBeTruthy();
    await fireEvent.click(screen.getByText("Select"));
    await tick();
    expect(screen.getByTestId("open").textContent).toBe("false");
    await fireEvent.click(screen.getByText("Select"));
    expect(screen.queryByRole("menuitem")).toBeNull();
});
