import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import CodeBlock from "../src/components/atoms/CodeBlock.svelte";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const dots = (container: HTMLElement) => container.querySelectorAll(".rounded-full");

describe("CodeBlock compact", () => {
    it("is unchanged by default: title bar with three dots, roomy code", () => {
        const { container } = render(CodeBlock, { code: "a" });
        expect(dots(container)).toHaveLength(3);
        expect(container.querySelector("pre")!.className).toContain("p-4");
        expect(container.querySelector("[data-code-block-compact]")).toBeNull();
    });

    it("compact hides the title bar and tightens the padding", () => {
        const { container } = render(CodeBlock, { code: "a", compact: true });
        expect(dots(container)).toHaveLength(0);
        expect(container.querySelector(".border-b")).toBeNull();
        const pre = container.querySelector("pre")!;
        expect(pre.className).toContain("py-2");
        expect(pre.className).not.toMatch(/\bp-4\b/);
    });

    it("compact keeps a labelled copy button that still copies", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
        render(CodeBlock, { code: "npm i zabi", compact: true, copyLabel: "Kopiera" });
        const button = screen.getByRole("button", { name: "Kopiera" });
        await fireEvent.click(button);
        expect(writeText).toHaveBeenCalledWith("npm i zabi");
        expect(screen.getByRole("status")).toBeTruthy();
    });

    it("compact leaves room for the button so it does not cover the code", () => {
        const { container } = render(CodeBlock, { code: "a", compact: true });
        expect(container.querySelector("pre")!.className).toContain("pe-12");
    });

    it("compact without a copy button has no button and no status region", () => {
        render(CodeBlock, { code: "a", compact: true, showCopyButton: false });
        expect(screen.queryByRole("button")).toBeNull();
        expect(screen.queryByRole("status")).toBeNull();
    });
});
