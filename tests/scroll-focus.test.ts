import { cleanup, render } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import CodeBlock from "../src/components/atoms/CodeBlock.svelte";
import Table from "../src/components/atoms/Table.svelte";
import BarChart from "../src/components/molecules/BarChart.svelte";
import { scrollFocus, scrollFocusRegion } from "../src/components/util/scroll-focus";

/**
 * axe: scrollable-region-focusable (WCAG 2.1.1). A box that scrolls and holds
 * nothing that takes focus cannot be scrolled from a keyboard where the
 * browser does not make it focusable by itself. `scrollFocus` makes it a Tab
 * stop while that is so, and only then.
 *
 * jsdom has no layout, so the sizes and the overflow are set by hand and
 * ResizeObserver is one the test calls itself.
 */
let resize: (() => void) | undefined;

class FakeResizeObserver {
    constructor(callback: () => void) {
        resize = callback;
    }
    observe() {}
    disconnect() {}
}

function size(node: HTMLElement, client: number, scroll: number, overflowX = "auto") {
    Object.defineProperty(node, "clientWidth", { configurable: true, get: () => client });
    Object.defineProperty(node, "scrollWidth", { configurable: true, get: () => scroll });
    node.style.overflowX = overflowX;
}

function box(client: number, scroll: number, html = "<p>Text</p>", overflowX = "auto"): HTMLElement {
    const node = document.createElement("div");
    node.innerHTML = html;
    size(node, client, scroll, overflowX);
    document.body.append(node);
    return node;
}

beforeEach(() => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
    resize = undefined;
});

describe("scrollFocus", () => {
    it("makes a box that scrolls a Tab stop, and takes that away when it fits again", () => {
        const node = box(100, 300);
        const stop = scrollFocus(node)!;
        expect(node.getAttribute("tabindex")).toBe("0");
        size(node, 300, 300);
        resize!();
        expect(node.hasAttribute("tabindex")).toBe(false);
        size(node, 100, 300);
        resize!();
        expect(node.getAttribute("tabindex")).toBe("0");
        stop();
        expect(node.hasAttribute("tabindex")).toBe(false);
    });

    it("leaves a box that fits alone, within a pixel of rounding", () => {
        const node = box(120, 121);
        scrollFocus(node);
        expect(node.hasAttribute("tabindex")).toBe(false);
    });

    it("leaves a box alone when something inside it takes focus: Tab reaches that", () => {
        const node = box(100, 300, '<a href="/x">Link</a>');
        scrollFocus(node);
        expect(node.hasAttribute("tabindex")).toBe(false);
        // A control that is out of the Tab order does not count.
        const other = box(100, 300, '<button tabindex="-1">Hidden from Tab</button>');
        scrollFocus(other);
        expect(other.getAttribute("tabindex")).toBe("0");
    });

    it("leaves a box alone that does not scroll by its own style, however much is cut off", () => {
        const node = box(1, 300, "<p>Text</p>", "hidden");
        scrollFocus(node);
        expect(node.hasAttribute("tabindex")).toBe(false);
    });

    it("never touches a tabindex the app set", () => {
        const node = box(100, 300);
        node.setAttribute("tabindex", "-1");
        const stop = scrollFocus(node);
        expect(node.getAttribute("tabindex")).toBe("-1");
        stop?.();
        expect(node.getAttribute("tabindex")).toBe("-1");
    });

    it("as a region it has a role and a name while it is a Tab stop, and neither otherwise", () => {
        const node = box(100, 300);
        const stop = scrollFocusRegion(() => "caption-1")(node)!;
        expect(node.getAttribute("role")).toBe("region");
        expect(node.getAttribute("aria-labelledby")).toBe("caption-1");
        size(node, 300, 300);
        resize!();
        expect(node.hasAttribute("role")).toBe(false);
        expect(node.hasAttribute("aria-labelledby")).toBe(false);
        stop();
        // Without a name it is a plain Tab stop: a region with no name is noise.
        const plain = box(100, 300);
        scrollFocusRegion(() => undefined)(plain);
        expect(plain.getAttribute("tabindex")).toBe("0");
        expect(plain.hasAttribute("role")).toBe(false);
    });

    it("does nothing where there is no ResizeObserver", () => {
        vi.stubGlobal("ResizeObserver", undefined);
        const node = box(100, 300);
        expect(scrollFocus(node)).toBeUndefined();
        expect(node.hasAttribute("tabindex")).toBe(false);
    });
});

const rows = createRawSnippet(() => ({
    render: () => "<tbody><tr><td>One</td><td>Two</td></tr></tbody>",
}));

describe("the boxes that use it", () => {
    it("Table: the scrolling box is not a Tab stop or a region while the table fits", () => {
        const { container } = render(Table, { props: { caption: "Scores", children: rows } });
        const scroller = container.querySelector("table")!.parentElement!;
        expect(scroller.className).toContain("overflow-x-auto");
        expect(scroller.hasAttribute("tabindex")).toBe(false);
        expect(scroller.hasAttribute("role")).toBe(false);
    });

    it("Table: a table wider than its room is a Tab stop, a region named by the caption, with a focus mark", () => {
        const { container } = render(Table, { props: { caption: "Scores", children: rows } });
        const scroller = container.querySelector("table")!.parentElement!;
        size(scroller, 200, 640);
        resize!();
        expect(scroller.getAttribute("tabindex")).toBe("0");
        expect(scroller.getAttribute("role")).toBe("region");
        expect(document.getElementById(scroller.getAttribute("aria-labelledby")!)!.textContent).toContain("Scores");
        expect(scroller.className).toContain("focus-visible:outline-focus-ring");
    });

    it("CodeBlock: a line longer than the block makes the <pre> a Tab stop", () => {
        const { container } = render(CodeBlock, { props: { code: "npx zabi-theme --brand #C17B00 --out src/lib/brand.generated.css" } });
        const pre = container.querySelector("pre")!;
        expect(pre.hasAttribute("tabindex")).toBe(false);
        size(pre, 200, 640);
        resize!();
        expect(pre.getAttribute("tabindex")).toBe("0");
        expect(pre.className).toContain("focus-visible:outline-focus-ring");
    });

    it("a chart keeps its hidden data table out of the Tab order: it is clipped, not scrolling", () => {
        const { container } = render(BarChart, {
            props: { label: "Sales", data: [{ label: "Jan", value: 3 }, { label: "Feb", value: 5 }] },
        });
        const scroller = container.querySelector("table")!.parentElement!;
        const classes = scroller.className.split(/\s+/);
        expect(classes).toContain("sr-only");
        expect(classes).toContain("overflow-hidden");
        expect(classes).not.toContain("overflow-x-auto");
    });
});
