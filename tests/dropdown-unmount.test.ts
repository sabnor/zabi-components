import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, expect, it, vi } from "vitest";

import DropdownUnmountHarness from "./fixtures/DropdownUnmountHarness.svelte";

afterEach(cleanup);

it("a menu that is open when its Dropdown goes is closed when the Dropdown comes back", async () => {
    const onclose = vi.fn();
    render(DropdownUnmountHarness, { props: { onclose } });
    await fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByRole("menuitem", { name: "Copy" })).toBeTruthy();
    await fireEvent.click(screen.getByText("Toggle"));
    expect(screen.getByTestId("open").textContent).toBe("false");
    await fireEvent.click(screen.getByText("Toggle"));
    expect(screen.queryByRole("menuitem")).toBeNull();
    // The user did not close it.
    expect(onclose).not.toHaveBeenCalled();
});
