import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import ModalFullScreenHarness from "./fixtures/ModalFullScreenHarness.svelte";

/**
 * A dialog with more content than fits. Until 10.0 the whole Card scrolled,
 * so the title and the close button went off the top and the footer was only
 * reached at the end, while the same Modal as a sheet kept all three in
 * place. Now the Card is a column, and the content between the header and
 * the footer is what scrolls. What it measures to is in the browser
 * (playwright/modal-presentation.spec.ts, playwright/phone-rework.spec.ts).
 */

afterEach(cleanup);

const classesOf = (element: Element | null | undefined) => (element?.className ?? "").split(/\s+/).filter(Boolean);
const panel = () => screen.getByRole("dialog");
const card = () => panel().firstElementChild!;
const body = () => panel().querySelector("[data-modal-body]");

describe("Modal as a dialog: the content scrolls, the header and the footer stay", () => {
    it("the Card is a column no taller than the panel", () => {
        render(ModalFullScreenHarness, { initialOpen: true });
        expect(classesOf(card())).toEqual(expect.arrayContaining(["flex", "min-h-0", "flex-col"]));
        // The panel caps the height and does not scroll: the glass layer behind the content stays put.
        expect(classesOf(panel())).toContain("max-h-[90dvh]");
        expect(classesOf(panel())).not.toContain("overflow-y-auto");
    });

    it("the content takes the room that is left and scrolls inside itself", () => {
        render(ModalFullScreenHarness, { initialOpen: true });
        expect(body()).not.toBeNull();
        expect(body()!.parentElement).toBe(card());
        expect(classesOf(body())).toEqual(
            expect.arrayContaining(["min-h-0", "flex-1", "overflow-y-auto", "overscroll-contain"]),
        );
        expect(body()!.contains(screen.getByTestId("save"))).toBe(false);
        expect(body()!.contains(screen.getByRole("heading", { name: "New quiz round" }))).toBe(false);
    });

    it("the header and the footer are not squeezed, and sit before and after the content", () => {
        render(ModalFullScreenHarness, { initialOpen: true });
        const [header, content, footer] = Array.from(card().children);
        expect(header.tagName).toBe("HEADER");
        expect(content).toBe(body());
        expect(footer.tagName).toBe("FOOTER");
        expect(classesOf(header)).toContain("shrink-0");
        expect(classesOf(footer)).toContain("shrink-0");
        expect(header.contains(screen.getByRole("button", { name: "Close" }))).toBe(true);
    });

    it("the paddings are what they were: 24px at the sides, and at the ends where there is no header or footer", () => {
        render(ModalFullScreenHarness, { initialOpen: true, withFooter: false, title: "", showClose: false });
        expect(classesOf(body())).toEqual(expect.arrayContaining(["px-[24px]", "pt-[24px]", "pb-[24px]"]));
        cleanup();
        render(ModalFullScreenHarness, { initialOpen: true });
        expect(classesOf(body())).toContain("px-[24px]");
        expect(classesOf(body())).not.toContain("pt-[24px]");
        expect(classesOf(body())).not.toContain("pb-[24px]");
    });

    it("fullScreen mobile is the same dialog from md up: its content scrolls there too", () => {
        render(ModalFullScreenHarness, { initialOpen: true, fullScreen: "mobile" });
        const content = panel().querySelector("[data-modal-content]")!;
        expect(classesOf(content)).toEqual(expect.arrayContaining(["min-h-0", "flex-1", "overflow-y-auto", "overscroll-contain"]));
        expect(classesOf(content).some((name) => name.startsWith("max-md:overflow"))).toBe(false);
        expect(classesOf(card())).toEqual(expect.arrayContaining(["flex", "min-h-0", "flex-col"]));
    });
});
