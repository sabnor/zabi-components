import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { hydrate, tick, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SHEET_MEDIA_QUERY } from "../src/components/util/dropdown";
import { modalOpensAsSheet } from "../src/components/util/modal";
import ZabiStringsHarness from "./fixtures/ModalPresentationStringsHarness.svelte";
import ModalMountedOpenHarness from "./fixtures/ModalMountedOpenHarness.svelte";
import ModalPresentationHarness from "./fixtures/ModalPresentationHarness.svelte";

/**
 * G11. `presentation` on Modal: the dialog, a BottomSheet, or `auto`: a sheet
 * on a phone (a touch screen narrower than 640px) and the dialog everywhere
 * else, the rule Select and Dropdown use. The geometry, the drag and the
 * keyboard are the BottomSheet's and are measured in the browser
 * (playwright/modal-presentation.spec.ts).
 */

/** What `matchMedia` answers for the phone query; everything else is false. */
function device(phone: boolean) {
    const matchMedia = vi.fn((query: string) => ({
        matches: phone && query === SHEET_MEDIA_QUERY,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        onchange: null,
        dispatchEvent: () => false,
    }));
    vi.stubGlobal("matchMedia", matchMedia);
    return matchMedia;
}

/** Past the overlay's 0ms focus timer. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

const panel = () => document.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]');
const isSheet = () => panel()?.getAttribute("data-modal-presentation") === "sheet";
const state = () => screen.getByTestId("state").textContent;

async function open() {
    const opener = screen.getByTestId("opener");
    opener.focus();
    await fireEvent.click(opener);
    await waitFor(() => expect(panel()).not.toBeNull());
    await settle();
}

let mounted: ReturnType<typeof hydrate> | undefined;

afterEach(() => {
    if (mounted) unmount(mounted);
    mounted = undefined;
    cleanup();
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.style.overflow = "";
});

describe("modalOpensAsSheet", () => {
    it("dialog never, sheet always, auto on a touch screen narrower than 640px", () => {
        device(false);
        expect(modalOpensAsSheet("dialog")).toBe(false);
        expect(modalOpensAsSheet("sheet")).toBe(true);
        expect(modalOpensAsSheet("auto")).toBe(false);
        const asked = device(true);
        expect(modalOpensAsSheet("dialog")).toBe(false);
        expect(modalOpensAsSheet("auto")).toBe(true);
        expect(asked).toHaveBeenCalledWith("(pointer: coarse) and (max-width: 639.98px)");
    });
});

describe("Modal presentation", () => {
    it("is the dialog by default, on a phone too", async () => {
        device(true);
        render(ModalPresentationHarness);
        await open();
        expect(isSheet()).toBe(false);
        expect(document.querySelector("[data-sheet-grip]")).toBeNull();
    });

    it("dialog is the dialog on a phone", async () => {
        device(true);
        render(ModalPresentationHarness, { presentation: "dialog" });
        await open();
        expect(isSheet()).toBe(false);
    });

    it("auto is the dialog on a desktop and a sheet on a phone", async () => {
        device(false);
        render(ModalPresentationHarness, { presentation: "auto" });
        await open();
        expect(isSheet()).toBe(false);
        cleanup();

        device(true);
        render(ModalPresentationHarness, { presentation: "auto" });
        await open();
        expect(isSheet()).toBe(true);
    });

    it("sheet is a sheet on a desktop", async () => {
        device(false);
        render(ModalPresentationHarness, { presentation: "sheet" });
        await open();
        expect(isSheet()).toBe(true);
    });

    it("the sheet is the same modal: role, aria-modal, name, description, content, footer, class and attributes", async () => {
        device(true);
        render(ModalPresentationHarness, { presentation: "auto" });
        await open();
        const dialog = screen.getByRole("dialog", { name: "Rename trip" });
        expect(dialog).toBe(screen.getByTestId("panel"));
        expect(dialog.getAttribute("aria-modal")).toBe("true");
        const description = document.getElementById(dialog.getAttribute("aria-describedby")!);
        expect(description?.textContent?.trim()).toBe("The new name shows everywhere.");
        expect(dialog.classList.contains("extra-class")).toBe(true);
        expect(dialog.getAttribute("data-kind")).toBe("rename");
        expect(dialog.contains(screen.getByTestId("name"))).toBe(true);
        expect(dialog.contains(screen.getByTestId("save"))).toBe(true);
        // A control for every gesture: the grip only drags, and Close is a button.
        expect(document.querySelector("[data-sheet-grip]")).not.toBeNull();
        expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
        // As tall as its content: the BottomSheet's `fit`, up to the status bar.
        expect(dialog.style.height).toBe("auto");
        expect(dialog.style.maxHeight).toContain("safe-area-inset-top");
    });

    it("in a sheet: initialFocus, the focus trap and focus back to the opener", async () => {
        device(true);
        render(ModalPresentationHarness, { presentation: "auto" });
        await open();
        expect(document.activeElement).toBe(screen.getByTestId("name"));
        await fireEvent.click(screen.getByTestId("save"));
        await waitFor(() => expect(panel()).toBeNull());
        await settle();
        expect(document.activeElement).toBe(screen.getByTestId("opener"));
        expect(state()).toBe("closed");
    });

    it.each([
        ["Escape", "escape", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
        ["the close button", "close-button", () => fireEvent.click(screen.getByRole("button", { name: "Close" }))],
        ["the backdrop", "backdrop", () => fireEvent.click(panel()!.parentElement!)],
    ])("in a sheet, %s closes it, writes open back and reports the reason", async (_name, reason, act) => {
        device(true);
        const onclose = vi.fn();
        render(ModalPresentationHarness, { presentation: "auto", onclose });
        await open();
        await act();
        await waitFor(() => expect(panel()).toBeNull());
        expect(onclose.mock.calls).toEqual([[{ reason }]]);
        expect(state()).toBe("closed");
    });

    it("in a sheet that is not dismissible nothing closes it, and Close says so", async () => {
        device(true);
        const onclose = vi.fn();
        render(ModalPresentationHarness, { presentation: "auto", dismissible: false, onclose });
        await open();
        await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
        await fireEvent.click(panel()!.parentElement!);
        const close = screen.getByRole("button", { name: "Close" });
        await fireEvent.click(close);
        await settle();
        expect(close.getAttribute("aria-disabled")).toBe("true");
        expect(panel()).not.toBeNull();
        expect(onclose).not.toHaveBeenCalled();
        expect(state()).toBe("open");
    });

    it("in a sheet: showClose false leaves the button out, and alertdialog is the role", async () => {
        device(true);
        render(ModalPresentationHarness, { presentation: "auto", showClose: false, role: "alertdialog" });
        await open();
        expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
        expect(screen.getByRole("alertdialog", { name: "Rename trip" })).toBe(panel());
    });

    it("in a sheet: titleContent is drawn and names it; no title is no heading and no aria-labelledby", async () => {
        device(true);
        render(ModalPresentationHarness, { presentation: "auto", withTitleContent: true });
        await open();
        expect(screen.getByRole("dialog", { name: "Rename Lisboa" })).toBe(panel());
        expect(panel()!.querySelector("h2 bdi")?.textContent).toBe("Lisboa");
        cleanup();

        render(ModalPresentationHarness, { presentation: "auto", title: "" });
        await open();
        expect(panel()!.querySelector("h2")).toBeNull();
        expect(panel()!.hasAttribute("aria-labelledby")).toBe(false);
    });

    it("in a sheet: fullScreen is the full height of the screen, not the height of the content", async () => {
        device(true);
        render(ModalPresentationHarness, { presentation: "auto", fullScreen: "mobile" });
        await open();
        expect(panel()!.getAttribute("data-snap")).toBe("full");
        expect(panel()!.style.height).not.toBe("auto");
        expect(panel()!.style.height).toContain("100%");
    });

    it("in a sheet: onkeydown hears the keys, and portal is the modal's: in document.body by default, in place with false", async () => {
        device(true);
        const onkeydown = vi.fn();
        const { container } = render(ModalPresentationHarness, { presentation: "auto", onkeydown });
        await open();
        await fireEvent.keyDown(screen.getByTestId("name"), { key: "a" });
        expect(onkeydown).toHaveBeenCalledTimes(1);
        expect(container.contains(panel())).toBe(false);
        expect(panel()!.parentElement!.parentElement).toBe(document.body);
        cleanup();

        const second = render(ModalPresentationHarness, { presentation: "auto", portal: false });
        await open();
        expect(second.container.contains(panel())).toBe(true);
    });

    it("the built-in word of the sheet comes from the provider", async () => {
        device(true);
        render(ZabiStringsHarness);
        await open();
        expect(screen.getByRole("button", { name: "Zamknij" })).toBeTruthy();
    });

    it("is decided as it opens and kept while open: a resize across the breakpoint neither swaps it, closes it nor moves focus", async () => {
        device(true);
        render(ModalPresentationHarness, { presentation: "auto" });
        await open();
        const sheet = panel()!;
        const field = screen.getByTestId("name");
        expect(document.activeElement).toBe(field);

        device(false);
        window.dispatchEvent(new Event("resize"));
        await tick();
        await settle();
        expect(panel()).toBe(sheet);
        expect(isSheet()).toBe(true);
        expect(state()).toBe("open");
        expect(document.activeElement).toBe(field);

        // Closed and opened again, it is what the screen now asks for.
        await fireEvent.click(screen.getByTestId("cancel"));
        await waitFor(() => expect(panel()).toBeNull());
        await open();
        expect(isSheet()).toBe(false);

        // And the other way: a dialog stays a dialog when the window narrows.
        const dialog = panel()!;
        device(true);
        window.dispatchEvent(new Event("resize"));
        await tick();
        await settle();
        expect(panel()).toBe(dialog);
        expect(isSheet()).toBe(false);
        expect(document.activeElement).toBe(screen.getByTestId("name"));
    });

    it("mounted open in the browser (inside an #if), auto is looked up at once: a sheet on a phone", async () => {
        device(true);
        render(ModalMountedOpenHarness, { presentation: "auto" });
        await open();
        expect(isSheet()).toBe(true);
        expect(document.querySelectorAll('[role="dialog"]').length).toBe(1);
        expect(panel()!.contains(document.activeElement)).toBe(true);
        // Closing it gives the focus back once, to the opener.
        await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
        await waitFor(() => expect(panel()).toBeNull());
        await settle();
        expect(document.activeElement).toBe(screen.getByTestId("opener"));
        expect(document.body.style.overflow).toBe("");
    });

    it.each([
        ["on a phone", true, false],
        ["on a phone, with another dialog already open", true, true],
        ["on a desktop", false, false],
    ])("mounted open in the browser %s, the content mounts once and is not destroyed", async (_name, phone, insideDialog) => {
        device(phone);
        const onchildmount = vi.fn();
        const onchilddestroy = vi.fn();
        render(ModalMountedOpenHarness, { presentation: "auto", onchildmount, onchilddestroy, insideDialog });
        await settle();
        const opener = screen.getByTestId("opener");
        opener.focus();
        await fireEvent.click(opener);
        await screen.findByRole("dialog", { name: "Mounted open" });
        await settle();
        expect(screen.getByRole("dialog", { name: "Mounted open" }).getAttribute("data-modal-presentation")).toBe(
            phone ? "sheet" : null,
        );
        expect(onchildmount).toHaveBeenCalledTimes(1);
        expect(onchilddestroy).not.toHaveBeenCalled();
    });

    it.each([
        ["a dialog", "dialog", true],
        ["an alertdialog", "alertdialog", true],
        ["a dialog, on a desktop", "dialog", false],
    ] as const)(
        "with %s of the app in the page, the content mounts once and is not destroyed",
        async (_name, foreignDialog, phone) => {
            device(phone);
            const onchildmount = vi.fn();
            const onchilddestroy = vi.fn();
            render(ModalMountedOpenHarness, { presentation: "auto", onchildmount, onchilddestroy, foreignDialog });
            await settle();
            const opener = screen.getByTestId("opener");
            opener.focus();
            await fireEvent.click(opener);
            await screen.findByRole("dialog", { name: "Mounted open" });
            await settle();
            expect(
                screen.getByRole("dialog", { name: "Mounted open" }).getAttribute("data-modal-presentation"),
            ).toBe(phone ? "sheet" : null);
            expect(onchildmount).toHaveBeenCalledTimes(1);
            expect(onchilddestroy).not.toHaveBeenCalled();
            // The app's own dialog is left as it was.
            expect(screen.getByTestId("foreign").isConnected).toBe(true);
        },
    );

    it.each([
        ["on a phone", true],
        ["on a desktop", false],
    ])("two auto modals mounted open in the same update %s: each content mounts once", async (_name, phone) => {
        device(phone);
        const probes = { onchildmount: vi.fn(), onchilddestroy: vi.fn(), onsecondmount: vi.fn(), onseconddestroy: vi.fn() };
        render(ModalMountedOpenHarness, { presentation: "auto", two: true, ...probes });
        await settle();
        await fireEvent.click(screen.getByTestId("opener"));
        await screen.findByRole("dialog", { name: "Mounted open" });
        await screen.findByRole("dialog", { name: "Second, mounted open" });
        await settle();
        for (const name of ["Mounted open", "Second, mounted open"]) {
            expect(screen.getByRole("dialog", { name }).getAttribute("data-modal-presentation")).toBe(
                phone ? "sheet" : null,
            );
        }
        expect(probes.onchildmount).toHaveBeenCalledTimes(1);
        expect(probes.onsecondmount).toHaveBeenCalledTimes(1);
        expect(probes.onchilddestroy).not.toHaveBeenCalled();
        expect(probes.onseconddestroy).not.toHaveBeenCalled();
    });

    it("the dialog panel of a Modal carries the marker the first render looks for", async () => {
        device(false);
        render(ModalPresentationHarness, { presentation: "dialog" });
        await open();
        expect(panel()!.hasAttribute("data-zabi-modal")).toBe(true);
    });

    it("mounted open in the browser on a desktop, auto is the dialog", async () => {
        device(false);
        render(ModalMountedOpenHarness, { presentation: "auto" });
        await open();
        expect(isSheet()).toBe(false);
    });
});

describe("Modal presentation and hydration", () => {
    const SERVER = fs.readFileSync(
        path.join(
            path.dirname(fileURLToPath(import.meta.url)),
            "fixtures/modal-presentation-auto-open.ssr.html",
        ),
        "utf8",
    );

    it("an auto modal the server rendered open hydrates as that dialog on a phone: no mismatch, no swap", async () => {
        device(true);
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const error = vi.spyOn(console, "error").mockImplementation(() => {});
        document.body.innerHTML = SERVER;
        const fromServer = panel()!;
        expect(fromServer).not.toBeNull();

        mounted = hydrate(ModalPresentationHarness, {
            target: document.body,
            props: { presentation: "auto", initialOpen: true },
        });
        await tick();
        await settle();

        // The very node the server sent, still the dialog.
        expect(panel()).toBe(fromServer);
        expect(fromServer.isConnected).toBe(true);
        expect(isSheet()).toBe(false);
        expect(document.querySelectorAll('[role="dialog"]').length).toBe(1);
        expect(warn).not.toHaveBeenCalled();
        expect(error).not.toHaveBeenCalled();
        // It works: focus is inside, and Escape closes it.
        expect(fromServer.contains(document.activeElement)).toBe(true);
        await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
        await waitFor(() => expect(panel()).toBeNull());

        // Opened again, in the browser, it is a sheet.
        await open();
        expect(isSheet()).toBe(true);
    });
});
