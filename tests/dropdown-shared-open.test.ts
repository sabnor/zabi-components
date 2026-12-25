import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import DropdownSharedOpenHarness from "./fixtures/DropdownSharedOpenHarness.svelte";

afterEach(cleanup);

/** G57 in docs/GAPS.md: rows whose `open` comes from one shared id. */
describe("the open row goes", () => {
    it.each([
        ["b", "b"],
        // Left on the row that went: the menu that is gone is closed.
        ["a", "none"],
        [null, "none"],
    ])("with openId set to %s in the same update, it ends as %s", async (next, expected) => {
        render(DropdownSharedOpenHarness, { props: { next } });
        expect(screen.getByRole("menuitem", { name: "Copy a" })).toBeTruthy();
        await fireEvent.click(screen.getByText("Remove"));
        await tick();
        await tick();
        expect(screen.getByTestId("open-id").textContent).toBe(expected);
        expect(screen.queryAllByRole("menuitem").map((item) => item.textContent?.trim())).toEqual(
            expected === "b" ? ["Copy b"] : [],
        );
    });
});
