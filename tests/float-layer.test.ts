import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import MultiSelect from "../src/components/molecules/MultiSelect.svelte";
import { fitBlock, liftLayer, liftOverlay, supportsTopLayer } from "../src/components/util/float.js";
import DropdownOptionsHarness from "./fixtures/DropdownOptionsHarness.svelte";

/**
 * util/float.ts lifts a floating panel into the top layer with the Popover API.
 * jsdom has no Popover API, so every component test runs the fallback: the
 * panel stays in the page's flow, positioned as it always was. That is on
 * purpose, and checked first. The lifting itself is checked against a stub of
 * the API here; playwright/float-layer.spec.ts checks it in a real browser.
 */

afterEach(() => {
    cleanup();
    if (Object.getOwnPropertyDescriptor(document, "adoptedStyleSheets")?.configurable) {
        delete (document as Partial<Document> & { adoptedStyleSheets?: unknown }).adoptedStyleSheets;
    }
    vi.restoreAllMocks();
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
    document.body.innerHTML = "";
});

function rect(left: number, top: number, width: number, height: number): DOMRect {
    return {
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
    } as DOMRect;
}

/** A stand-in for the Popover API: tracks which elements are shown. */
function stubPopover() {
    const open = new Set<Element>();
    const show = vi.fn(function (this: HTMLElement) {
        open.add(this);
    });
    const hide = vi.fn(function (this: HTMLElement) {
        open.delete(this);
    });
    Object.assign(HTMLElement.prototype, { showPopover: show, hidePopover: hide });
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
        if (selector === ":popover-open") return open.has(this);
        return matches.call(this, selector);
    });
    return { show, hide, open };
}

function layerWithPanel() {
    const frame = document.createElement("div");
    const layer = document.createElement("div");
    layer.setAttribute("data-float-layer", "");
    layer.setAttribute("style", "display: contents");
    const panel = document.createElement("div");
    layer.append(panel);
    frame.append(layer);
    document.body.append(frame);
    return { frame, layer, panel };
}

describe("float: without the Popover API (jsdom, older browsers)", () => {
    it("says so, and leaves the layer as it was", () => {
        expect(supportsTopLayer()).toBe(false);
        const { frame, layer, panel } = layerWithPanel();
        expect(liftLayer(layer, { frame })).toBeNull();
        expect(layer.getAttribute("style")).toBe("display: contents");
        expect(layer.hasAttribute("popover")).toBe(false);
        expect(panel.getAttribute("style")).toBeNull();
    });

    it("keeps an open Dropdown's menu in the page's flow", async () => {
        render(DropdownOptionsHarness, { props: { initialOpen: true } });
        await tick();
        const menu = await screen.findByRole("menu");
        const layer = menu.closest("[data-float-layer]")!;
        expect(layer).not.toBeNull();
        expect(layer.getAttribute("style")).toBe("display: contents");
        expect(layer.hasAttribute("popover")).toBe(false);
        // Still inside the host, where the trigger's aria-controls points.
        const trigger = screen.getByRole("button", { name: "Actions" });
        expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
        expect(trigger.parentElement!.contains(menu)).toBe(true);
    });
});

describe("float: with the Popover API", () => {
    it("lifts the layer as a manual popover over its frame, and puts it back", () => {
        const api = stubPopover();
        const { frame, layer, panel } = layerWithPanel();
        vi.spyOn(frame, "getBoundingClientRect").mockReturnValue(rect(40, 100, 200, 36));

        const lifted = liftLayer(layer, { frame });
        expect(lifted).not.toBeNull();
        expect(layer.getAttribute("popover")).toBe("manual");
        expect(layer.getAttribute("data-float-layer")).toBe("top");
        expect(api.show).toHaveBeenCalledTimes(1);
        expect(layer.style.position).toBe("fixed");
        expect(layer.style.pointerEvents).toBe("none");
        expect([layer.style.left, layer.style.top, layer.style.width, layer.style.height]).toEqual([
            "40px",
            "100px",
            "200px",
            "36px",
        ]);
        // The panel takes the pointer the layer lets through: a rule on
        // \`[data-float-layer="top"] > *\` where the browser has constructable
        // style sheets, else an inline style that is put back on close.
        const rule = [...(document.adoptedStyleSheets ?? [])].some((sheet) =>
            [...sheet.cssRules].some((cssRule) => cssRule.cssText.includes('[data-float-layer="top"] > *')),
        );
        expect(rule || panel.style.pointerEvents === "auto").toBe(true);

        lifted!.close();
        expect(api.hide).toHaveBeenCalledTimes(1);
        expect(layer.hasAttribute("popover")).toBe(false);
        expect(layer.getAttribute("data-float-layer")).toBe("");
        expect(layer.getAttribute("style")).toBe("display: contents");
        expect(panel.style.pointerEvents).toBe("");
        // Twice is harmless.
        lifted!.close();
        expect(api.hide).toHaveBeenCalledTimes(1);
    });

    it("follows the frame when something scrolls, once a frame", async () => {
        stubPopover();
        const { frame, layer } = layerWithPanel();
        const box = vi.spyOn(frame, "getBoundingClientRect").mockReturnValue(rect(40, 100, 200, 36));
        const onplace = vi.fn();
        const lifted = liftLayer(layer, { frame, onplace })!;
        box.mockReturnValue(rect(40, 60, 200, 36));
        window.dispatchEvent(new Event("scroll"));
        window.dispatchEvent(new Event("scroll"));
        await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
        expect(layer.style.top).toBe("60px");
        expect(onplace).toHaveBeenCalledTimes(1);
        lifted.close();
        box.mockReturnValue(rect(40, 10, 200, 36));
        window.dispatchEvent(new Event("scroll"));
        await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
        expect(onplace).toHaveBeenCalledTimes(1);
    });

    it("lifts an open Dropdown menu, and keeps it where it was declared", async () => {
        stubPopover();
        render(DropdownOptionsHarness, { props: { initialOpen: true } });
        await tick();
        const menu = await screen.findByRole("menu");
        const layer = menu.closest("[data-float-layer]")!;
        expect(layer.getAttribute("popover")).toBe("manual");
        // Still in the DOM where it was declared: contains() checks see it.
        const trigger = screen.getByRole("button", { name: "Actions" });
        expect(trigger.parentElement!.contains(menu)).toBe(true);
    });

    it("leaves MultiSelect's list in the flow when topLayer is false", async () => {
        stubPopover();
        render(MultiSelect, {
            props: { label: "Cities", options: [{ value: "a", label: "A" }], topLayer: false },
        });
        const input = screen.getByRole("combobox");
        input.focus();
        await fireEvent.keyDown(input, { key: "ArrowDown" });
        const list = await screen.findByRole("listbox");
        const layer = list.closest("[data-float-layer]")!;
        expect(layer.hasAttribute("popover")).toBe(false);
        expect(layer.getAttribute("style")).toBe("display: contents");
    });
});

describe("fitBlock", () => {
    function panelOf(height: number) {
        const panel = document.createElement("div");
        document.body.append(panel);
        vi.spyOn(panel, "getBoundingClientRect").mockReturnValue(rect(0, 0, 200, height));
        return panel;
    }
    function anchorAt(top: number, height = 40) {
        const anchor = document.createElement("div");
        document.body.append(anchor);
        vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue(rect(0, top, 200, height));
        return anchor;
    }

    it("opens below when it fits there", () => {
        vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
        expect(fitBlock(anchorAt(100), panelOf(256))).toEqual({ block: "bottom", maxHeight: null });
    });

    it("opens above when only that side has room", () => {
        vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
        expect(fitBlock(anchorAt(700), panelOf(256))).toEqual({ block: "top", maxHeight: null });
    });

    it("takes the roomier side, limited to it, when neither has room", () => {
        vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(400);
        // 180px above and 156px below, less the gap and the margin.
        expect(fitBlock(anchorAt(192, 40), panelOf(256), { gap: 4, margin: 8 })).toEqual({
            block: "top",
            maxHeight: 180,
        });
    });

    it("changes nothing without a layout", () => {
        expect(fitBlock(anchorAt(0, 0), panelOf(0))).toEqual({ block: "bottom", maxHeight: null });
    });
});

describe("liftOverlay (Modal, Drawer, BottomSheet, SlideUp, PhotoViewer, the toasts)", () => {
    /** jsdom has neither constructable style sheets in `adoptedStyleSheets` nor `replaceSync`: given here. */
    function stubSheets() {
        if (!("adoptedStyleSheets" in document)) {
            Object.defineProperty(document, "adoptedStyleSheets", { value: [], writable: true, configurable: true });
        }
        if (typeof CSSStyleSheet.prototype.replaceSync !== "function") {
            Object.defineProperty(CSSStyleSheet.prototype, "replaceSync", { value() {}, configurable: true });
        }
    }

    it("changes nothing without the Popover API", () => {
        const node = document.createElement("div");
        document.body.append(node);
        expect(liftOverlay(node)).toBeNull();
        expect(node.hasAttribute("popover")).toBe(false);
    });

    it("lifts the overlay's own root, and puts it back", () => {
        const api = stubPopover();
        stubSheets();
        const node = document.createElement("div");
        node.className = "fixed inset-0 z-modal";
        document.body.append(node);
        const lifted = liftOverlay(node)!;
        expect(lifted).not.toBeNull();
        expect(node.getAttribute("popover")).toBe("manual");
        expect(node.hasAttribute("data-float-overlay")).toBe(true);
        expect(api.open.has(node)).toBe(true);
        // Its classes and inline styles are its own.
        expect(node.className).toBe("fixed inset-0 z-modal");
        expect(node.getAttribute("style")).toBeNull();
        lifted.close();
        expect(api.open.has(node)).toBe(false);
        expect(node.hasAttribute("popover")).toBe(false);
        expect(node.hasAttribute("data-float-overlay")).toBe(false);
    });

    /** Shows and hides, in order, as `show:name` and `hide:name`. */
    function logged() {
        const api = stubPopover();
        stubSheets();
        const log: string[] = [];
        const name = (element: Element) => element.getAttribute("data-name") ?? element.tagName;
        api.show.mockImplementation(function (this: HTMLElement) {
            api.open.add(this);
            log.push(`show:${name(this)}`);
        });
        api.hide.mockImplementation(function (this: HTMLElement) {
            api.open.delete(this);
            log.push(`hide:${name(this)}`);
        });
        return { api, log };
    }
    function named(name: string, parent: Element = document.body) {
        const element = document.createElement("div");
        element.setAttribute("data-name", name);
        parent.append(element);
        return element;
    }

    it("keeps the toasts above a panel or an overlay lifted after them", () => {
        const { api, log } = logged();
        const toaster = named("toaster");
        named("toast", toaster);
        const toasts = liftOverlay(toaster, { keepOnTop: true })!;

        log.length = 0;
        const overlay = liftOverlay(named("modal"))!;
        // Hidden and shown again straight after, in the same task: never laid out hidden.
        expect(log).toEqual(["show:modal", "hide:toaster", "show:toaster"]);

        log.length = 0;
        const { frame, layer } = layerWithPanel();
        layer.setAttribute("data-name", "panel");
        vi.spyOn(frame, "getBoundingClientRect").mockReturnValue(rect(0, 0, 100, 40));
        const panel = liftLayer(layer, { frame })!;
        expect(log).toEqual(["show:panel", "hide:toaster", "show:toaster"]);
        expect(api.open.has(toaster)).toBe(true);

        // A new toast: raised again.
        log.length = 0;
        toasts.raise();
        expect(log).toEqual(["hide:toaster", "show:toaster"]);

        panel.close();
        overlay.close();
        toasts.close();
        // Closed, it is no longer raised.
        log.length = 0;
        liftOverlay(named("other"))!.close();
        expect(log).toEqual(["show:other", "hide:other"]);
    });

    it("does not raise an empty toast region, nor one above a panel lifted from inside it", () => {
        const { log } = logged();
        const toaster = named("toaster");
        const toasts = liftOverlay(toaster, { keepOnTop: true })!;
        log.length = 0;
        const overlay = liftOverlay(named("modal"))!;
        expect(log).toEqual(["show:modal"]);

        // A toast with a menu of its own: the menu stays above it.
        const frame = named("frame", toaster);
        const layer = named("panel", frame);
        named("menu", layer);
        vi.spyOn(frame, "getBoundingClientRect").mockReturnValue(rect(0, 0, 100, 40));
        log.length = 0;
        const panel = liftLayer(layer, { frame })!;
        expect(log).toEqual(["show:panel"]);
        panel.close();
        overlay.close();
        toasts.close();
    });

    it("shows again, above the overlay, a panel lifted inside it before it", () => {
        const { log } = logged();
        const root = named("drawer");
        const frame = named("frame", root);
        const layer = named("panel", frame);
        named("menu", layer);
        vi.spyOn(frame, "getBoundingClientRect").mockReturnValue(rect(0, 0, 100, 40));
        const panel = liftLayer(layer, { frame })!;
        log.length = 0;
        const overlay = liftOverlay(root)!;
        expect(log).toEqual(["show:drawer", "hide:panel", "show:panel"]);
        panel.close();
        overlay.close();
    });

    it("shows a lifted overlay again when a move in the DOM hid it", async () => {
        const { api } = logged();
        const root = named("modal");
        const overlay = liftOverlay(root)!;
        // The browser hides a popover that is moved: what it does, and the event it sends.
        api.open.delete(root);
        root.dispatchEvent(Object.assign(new Event("toggle"), { newState: "closed" }));
        await Promise.resolve();
        expect(api.open.has(root)).toBe(true);
        // Closed on purpose, it stays closed.
        overlay.close();
        root.dispatchEvent(Object.assign(new Event("toggle"), { newState: "closed" }));
        await Promise.resolve();
        expect(api.open.has(root)).toBe(false);
    });
});
