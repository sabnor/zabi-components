import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import SlideUpPortalHarness from "./fixtures/SlideUpPortalHarness.svelte";

/**
 * SlideUp renders in `document.body` from 10.0, as Modal, Drawer, BottomSheet
 * and PhotoViewer do: an ancestor with a transform, a filter or clipped
 * overflow cannot trap it. `portal={false}` renders it in place.
 */

afterEach(() => {
    cleanup();
    document.body.style.overflow = "";
});

describe("SlideUp portal", () => {
    it("renders in document.body by default, and removes the overlay on close", async () => {
        const user = userEvent.setup();
        const onclose = vi.fn();
        render(SlideUpPortalHarness, { onclose });
        const opener = screen.getByTestId("opener");
        await user.click(opener);
        const dialog = await screen.findByRole("dialog", { name: "Filters" });
        const overlay = dialog.parentElement!;

        expect(overlay.parentElement).toBe(document.body);
        expect(screen.getByTestId("host").contains(dialog)).toBe(false);
        expect(overlay.className).toContain("z-modal");
        // Attributes still land on the panel.
        expect(dialog.getAttribute("data-kind")).toBe("filters");
        expect(document.body.style.overflow).toBe("hidden");
        await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

        await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect(overlay.isConnected).toBe(false);
        expect(onclose).toHaveBeenCalledWith({ reason: "escape" });
        expect(document.activeElement).toBe(opener);
        expect(document.body.style.overflow).toBe("");
    });

    it("portal={true} is the default said out loud", async () => {
        render(SlideUpPortalHarness, { portal: true, initialOpen: true });
        const dialog = await screen.findByRole("dialog");
        expect(dialog.parentElement!.parentElement).toBe(document.body);
    });

    it("renders in place with portal={false}", async () => {
        render(SlideUpPortalHarness, { portal: false, initialOpen: true });
        const dialog = await screen.findByRole("dialog");
        expect(screen.getByTestId("host").contains(dialog)).toBe(true);
        expect(dialog.parentElement!.parentElement).not.toBe(document.body);
    });

    it("keeps the Tab trap, the close button and the backdrop working outside the app root", async () => {
        const user = userEvent.setup();
        const onclose = vi.fn();
        render(SlideUpPortalHarness, { onclose });
        await user.click(screen.getByTestId("opener"));
        const dialog = await screen.findByRole("dialog");
        const close = screen.getByRole("button", { name: "Close" });

        close.focus();
        await user.tab({ shift: true });
        expect(document.activeElement).toBe(screen.getByTestId("last"));
        await user.tab();
        expect(document.activeElement).toBe(close);

        await user.click(close);
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect(onclose).toHaveBeenLastCalledWith({ reason: "close-button" });

        await user.click(screen.getByTestId("opener"));
        await fireEvent.click((await screen.findByRole("dialog")).parentElement!);
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect(onclose).toHaveBeenLastCalledWith({ reason: "backdrop" });
        expect(dialog.isConnected).toBe(false);
    });

    it("Escape in a portalled inner sheet closes only the inner one", async () => {
        const user = userEvent.setup();
        render(SlideUpPortalHarness, { nested: true });
        await user.click(screen.getByTestId("opener"));
        await fireEvent.click(await screen.findByTestId("open-inner"));
        const inner = await screen.findByRole("dialog", { name: "Inner sheet" });
        const outer = screen.getByRole("dialog", { name: "Filters" });

        // Siblings under body, the inner one lifted above the outer one.
        expect(outer.contains(inner)).toBe(false);
        expect(inner.parentElement!.parentElement).toBe(document.body);
        expect(inner.parentElement!.getAttribute("data-overlay-depth")).toBe("1");

        await fireEvent.keyDown(inner, { key: "Escape" });
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Inner sheet" })).toBeNull());
        expect(screen.getByRole("dialog", { name: "Filters" })).toBeTruthy();
        expect(document.body.style.overflow).toBe("hidden");

        await fireEvent.keyDown(outer, { key: "Escape" });
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect(document.body.style.overflow).toBe("");
    });

    it("leaves nothing in document.body when unmounted while open", async () => {
        const { unmount } = render(SlideUpPortalHarness, { initialOpen: true });
        const dialog = await screen.findByRole("dialog");
        expect(dialog.parentElement!.parentElement).toBe(document.body);

        unmount();
        expect(dialog.isConnected).toBe(false);
        expect(document.querySelector('[role="dialog"]')).toBeNull();
        expect(document.body.style.overflow).toBe("");
    });
});
