import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Harness from "./fixtures/CheckboxFormHarness.svelte";

afterEach(cleanup);

/**
 * A ticked checkbox with a name and no value is posted as "on": what a native
 * checkbox does, what Toggle does, and what a server reads (`=== "on"`, or a
 * library that takes any non-empty string as true). Before 10.0.0 Checkbox
 * wrote `value=""`, so a ticked box was posted as an empty string and read as
 * not ticked.
 */
describe("Checkbox in a form", () => {
    it("posts on when ticked and no value is given, and the value when one is", async () => {
        render(Harness);
        const form = screen.getByTestId("form") as HTMLFormElement;
        expect([...new FormData(form).keys()]).toEqual([]);

        await fireEvent.click(screen.getByRole("checkbox", { name: "I accept the terms" }));
        await fireEvent.click(screen.getByRole("checkbox", { name: "Pro plan" }));

        const data = new FormData(form);
        expect(data.get("terms")).toBe("on");
        expect(data.get("plan")).toBe("pro");
    });
});
