import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cutTitle } from "../src/components/util/cut-title";

/**
 * jsdom has no layout, so the widths are set by hand and ResizeObserver is
 * one the test calls itself.
 */
let resize: (() => void) | undefined;

class FakeResizeObserver {
    constructor(callback: () => void) {
        resize = callback;
    }
    observe() {}
    disconnect() {}
}

function sized(text: string, client: number, scroll: number): HTMLElement {
    const node = document.createElement("span");
    node.textContent = text;
    Object.defineProperty(node, "clientWidth", { configurable: true, get: () => client });
    Object.defineProperty(node, "scrollWidth", { configurable: true, get: () => scroll });
    document.body.append(node);
    return node;
}

function setWidths(node: HTMLElement, client: number, scroll: number) {
    Object.defineProperty(node, "clientWidth", { configurable: true, get: () => client });
    Object.defineProperty(node, "scrollWidth", { configurable: true, get: () => scroll });
}

beforeEach(() => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
});

afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
    resize = undefined;
});

describe("cutTitle", () => {
    it("gives cut text its whole self as a title, and none while it fits", () => {
        const node = sized("Arbetsmiljöverksinspektionsrapporten", 120, 300);
        cutTitle(node);
        expect(node.getAttribute("title")).toBe("Arbetsmiljöverksinspektionsrapporten");

        setWidths(node, 320, 300);
        resize?.();
        expect(node.hasAttribute("title")).toBe(false);
    });

    it("ignores a pixel of rounding", () => {
        const node = sized("Whisky", 60, 61);
        cutTitle(node);
        expect(node.hasAttribute("title")).toBe(false);
    });

    it("follows new text", async () => {
        const node = sized("Rom", 120, 40);
        cutTitle(node);
        expect(node.hasAttribute("title")).toBe(false);
        setWidths(node, 120, 300);
        node.textContent = "Ekfatslagrad   single malt";
        await new Promise((done) => setTimeout(done, 0));
        expect(node.getAttribute("title")).toBe("Ekfatslagrad single malt");
    });

    it("leaves a title the app gave alone", () => {
        const node = sized("Arbetsmiljöverksinspektionsrapporten", 120, 300);
        node.setAttribute("title", "Rapport");
        const detach = cutTitle(node);
        expect(node.getAttribute("title")).toBe("Rapport");
        expect(detach).toBeUndefined();
    });

    it("takes its title away when it is detached", () => {
        const node = sized("Arbetsmiljöverksinspektionsrapporten", 120, 300);
        const detach = cutTitle(node);
        expect(node.hasAttribute("title")).toBe(true);
        detach?.();
        expect(node.hasAttribute("title")).toBe(false);
    });

    it("does nothing without ResizeObserver", () => {
        vi.stubGlobal("ResizeObserver", undefined);
        const node = sized("Arbetsmiljöverksinspektionsrapporten", 120, 300);
        expect(cutTitle(node)).toBeUndefined();
        expect(node.hasAttribute("title")).toBe(false);
    });
});
