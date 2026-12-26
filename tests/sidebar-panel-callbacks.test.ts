import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import SidebarPanel from "../src/components/organisms/SidebarPanel.svelte";

/**
 * SidebarPanel reports a choice through `onselect` and its close button
 * through `onclose`: its own callbacks, not handlers on the root element.
 */

afterEach(cleanup);

describe("SidebarPanel", () => {
    const items = [{ id: "a", label: "Alpha" }];

    it("calls onselect with the item and onclose from the close button", async () => {
        const onselect = vi.fn();
        const onclose = vi.fn();
        render(SidebarPanel, { props: { items, onselect, onclose } });
        await fireEvent.click(screen.getByText("Alpha"));
        expect(onselect).toHaveBeenCalledTimes(1);
        expect(onselect).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }));
        expect(onclose).not.toHaveBeenCalled();
        await fireEvent.click(screen.getByRole("button", { name: "Close panel" }));
        expect(onclose).toHaveBeenCalledTimes(1);
    });
});
