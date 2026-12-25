import { render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Heading from "../src/components/atoms/Heading.svelte";
import { fitAttachment, fitText, nextFitSize } from "../src/components/util/fit-text";

/** jsdom has no layout: what the text looks like is playwright/fit-text.spec.ts. */

describe("nextFitSize", () => {
    it("is proportional with one measurement, rounded down", () => {
        expect(nextFitSize([{ size: 36, width: 400 }], 300, 12)).toBe(27);
        expect(nextFitSize([{ size: 36, width: 301 }], 300, 12)).toBe(35.88);
    });

    it("allows for a part that does not scale once there are two", () => {
        // 40px of icon and 10px of text for each px of size.
        const width = (size: number) => 40 + 10 * size;
        const first = nextFitSize([{ size: 36, width: width(36) }], 300, 12);
        expect(width(first)).toBeGreaterThan(300);
        const second = nextFitSize([{ size: 36, width: width(36) }, { size: first, width: width(first) }], 300, 12);
        expect(second).toBeCloseTo(26, 1);
        expect(width(second)).toBeLessThanOrEqual(300);
    });

    it("stops at the floor, also when a smaller size is no narrower", () => {
        expect(nextFitSize([{ size: 36, width: 4000 }], 300, 12)).toBe(12);
        expect(nextFitSize([{ size: 36, width: 400 }, { size: 27, width: 400 }], 300, 12)).toBe(12);
    });
});

describe("fitAttachment", () => {
    it("is the same function for the same choice, so a new object measures nothing again", () => {
        expect(fitAttachment(false)).toBeUndefined();
        expect(fitAttachment(true)).toBe(fitText);
        expect(fitAttachment({})).toBe(fitText);
        expect(fitAttachment({ keepLineHeight: false })).toBe(fitText);
        const keep = fitAttachment({ keepLineHeight: true });
        expect(keep).not.toBe(fitText);
        expect(fitAttachment({ keepLineHeight: true })).toBe(keep);
    });
});

describe("fitText", () => {
    const observed = new Set<Element>();
    let made = 0;

    beforeEach(() => {
        observed.clear();
        made = 0;
        vi.stubGlobal(
            "ResizeObserver",
            class {
                constructor() {
                    made += 1;
                }
                observe(node: Element) {
                    observed.add(node);
                }
                unobserve(node: Element) {
                    observed.delete(node);
                }
                disconnect() {
                    observed.clear();
                }
            },
        );
    });
    afterEach(() => vi.unstubAllGlobals());

    it("shares one observer, and takes everything down with the last element", () => {
        const removed = vi.spyOn(window, "removeEventListener");
        const nodes = [document.createElement("p"), document.createElement("p")];
        const stops = nodes.map((node) => fitText(node) as () => void);
        expect(made).toBe(1);
        expect([...observed]).toEqual(nodes);
        stops[0]();
        expect([...observed]).toEqual([nodes[1]]);
        expect(removed).not.toHaveBeenCalledWith("resize", expect.anything());
        stops[1]();
        expect(observed.size).toBe(0);
        expect(removed).toHaveBeenCalledWith("resize", expect.anything());
        removed.mockRestore();
    });

    it("runs on a Heading only while `fit` is set, beside the app's own attributes", async () => {
        const { container, rerender } = render(Heading, { props: { text: "Bo Ek", style: "color: red" } });
        const heading = container.querySelector("h1")!;
        expect(observed.size).toBe(0);
        await rerender({ fit: true });
        expect(observed.has(heading)).toBe(true);
        await rerender({ fit: false });
        expect(observed.size).toBe(0);
        expect(heading.style.cssText).toBe("color: red;");
        expect(heading.hasAttribute("data-fitted")).toBe(false);
    });

    it("lets go of every element when one of them throws", () => {
        let frame: () => void = () => {};
        vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
            frame = run;
            return 1;
        });
        vi.stubGlobal("cancelAnimationFrame", () => {});
        const nodes = [document.createElement("p"), document.createElement("p")];
        const stops = nodes.map((node) => fitText(node) as () => void);
        const styles = vi.spyOn(window, "getComputedStyle").mockImplementation((node) => {
            if (node === nodes[1]) throw new Error("gone");
            return { fontSize: "16px" } as CSSStyleDeclaration;
        });
        expect(frame).toThrow("gone");
        styles.mockRestore();
        for (const node of nodes) expect(node.getAttributeNames().filter((name) => name.startsWith("data-"))).toEqual([]);
        for (const stop of stops) stop();
    });

    it("measures again for a new style inside the text, but not for a custom property", async () => {
        const frames = vi.fn(() => 1);
        vi.stubGlobal("requestAnimationFrame", frames);
        vi.stubGlobal("cancelAnimationFrame", () => {});
        const node = document.createElement("p");
        const word = node.appendChild(document.createElement("span"));
        word.style.setProperty("--progress", "0%");
        const stop = fitText(node) as () => void;
        // Every request to measure observes the element afresh.
        const again = vi.spyOn(observed, "add");
        const changed = () => new Promise((done) => setTimeout(done, 0));

        word.style.setProperty("--progress", "40%");
        await changed();
        expect(again).not.toHaveBeenCalled();
        word.style.letterSpacing = "2px";
        await changed();
        expect(again).toHaveBeenCalledTimes(1);
        word.style.flex = "1 11 0px";
        await changed();
        word.style.flex = "11 1 0px";
        await changed();
        expect(again).toHaveBeenCalledTimes(3);
        // On the element itself its own classes may read it.
        node.style.setProperty("--size", "3rem");
        await changed();
        expect(again).toHaveBeenCalledTimes(4);
        stop();
    });

    it("does nothing without ResizeObserver", () => {
        vi.stubGlobal("ResizeObserver", undefined);
        expect(fitText(document.createElement("p"))).toBeUndefined();
    });
});
