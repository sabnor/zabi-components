import { render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Heading from "../src/components/atoms/Heading.svelte";
import { fitAttachment, fitText, lineSearch, nextFitSize } from "../src/components/util/fit-text";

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

describe("lineSearch", () => {
    /** Words of these widths at 1px of text, broken as a browser does: the lines, and what the widest word sticks out by. */
    const wrap = (words: number[], size: number, room: number) => {
        let lines = 1;
        let used = 0;
        for (const word of words) {
            const width = word * size;
            if (used > 0 && used + 0.25 * size + width > room) {
                lines += 1;
                used = width;
            } else used += (used > 0 ? 0.25 * size : 0) + width;
        }
        return { lines, over: Math.max(0, Math.round(Math.max(...words) * size - room)) };
    };
    const run = (words: number[], { size = 36, room = 300, lines = 2, floor = 12 }) => {
        const width = size * (words.reduce((sum, word) => sum + word, 0) + 0.25 * (words.length - 1));
        const search = lineSearch({ size, width, room, lines, floor });
        let tries = 0;
        while (search.next > 0) {
            tries += 1;
            const now = wrap(words, search.next, room);
            search.report(now.lines <= lines, now.over);
        }
        return { ...search, tries };
    };
    const fits = (words: number[], size: number, room: number, lines: number) => {
        const now = wrap(words, size, room);
        return now.lines <= lines && now.over === 0;
    };

    it("finds the largest size that takes at most that many lines, in few tries", () => {
        const texts = [
            [4.5, 9.2, 5],
            [3, 2, 6, 4, 2, 7, 3, 5, 2, 4],
            [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
            [1, 12, 1, 1],
        ];
        for (const words of texts) {
            for (const lines of [2, 3, 4]) {
                for (let room = 90; room < 900; room += 37) {
                    const at = `${words} ${lines} ${room}`;
                    const { size, whole, tries } = run(words, { room, lines, floor: 1 });
                    expect(tries, at).toBeLessThanOrEqual(12);
                    expect(whole, at).toBe(true);
                    expect(fits(words, size, room, lines), at).toBe(true);
                    // A little larger does not fit, or is more than the text's own size.
                    expect(size === 36 || !fits(words, size * 1.012, room, lines), at).toBe(true);
                }
            }
        }
    });

    it("keeps the text's own size when that takes few enough lines, after one try", () => {
        expect(run([4, 4], { size: 36, room: 200 })).toMatchObject({ size: 36, whole: true, tries: 1 });
    });

    it("ends at the floor when nothing larger fits, and says whether the floor does", () => {
        expect(run([9, 9, 9, 9], { room: 60 })).toMatchObject({ size: 12, whole: false });
        // A word wider than the room at the smallest size.
        expect(run([20], { room: 100, lines: 3 })).toMatchObject({ size: 12, whole: false });
        const just = run([9, 9], { room: 108 });
        expect(just.whole).toBe(true);
        expect(just.size).toBeCloseTo(12, 0);
    });

    it("ends when the answers make no sense", () => {
        for (const answer of [
            () => [false, 0],
            () => [false, 400],
            () => [Math.random() > 0.5, 1],
        ] as (() => [boolean, number])[]) {
            const search = lineSearch({ size: 36, width: 900, room: 300, lines: 2, floor: 12 });
            let tries = 0;
            while (search.next > 0 && tries < 100) {
                tries += 1;
                search.report(...answer());
            }
            expect(tries).toBeLessThan(25);
        }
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

    it("holds for `min` and `lines` too, and tells every choice apart", () => {
        const all = [
            {},
            { keepLineHeight: true },
            { min: "1rem" },
            { min: "2rem" },
            { lines: 2 },
            { lines: 3 },
            { min: "1rem", lines: 2 },
            { min: "1rem", lines: 2, keepLineHeight: true },
        ];
        expect(new Set(all.map((fit) => fitAttachment(fit))).size).toBe(all.length);
        for (const fit of all) expect(fitAttachment({ ...fit })).toBe(fitAttachment(fit));
        // One line is what `fit` does without it.
        expect(fitAttachment({ lines: 1 })).toBe(fitText);
        expect(fitAttachment({ min: undefined, lines: undefined })).toBe(fitText);
    });

    it("does not grow without end when an app computes `min`", () => {
        const first = fitAttachment({ min: "1.001rem" });
        for (let i = 0; i < 500; i += 1) fitAttachment({ min: `${i}px` });
        expect(fitAttachment({ min: "1.001rem" })).not.toBe(first);
    });

    it("takes a number of lines that is none as one line, and says so once", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        for (const lines of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(fitAttachment({ lines })).toBe(fitText);
        expect(warn).toHaveBeenCalledTimes(5);
        expect(warn.mock.calls[0][0]).toContain("fit.lines");
        fitAttachment({ lines: 0 });
        expect(warn).toHaveBeenCalledTimes(5);
        warn.mockRestore();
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

    it("does not start again when the app writes the object inline", async () => {
        const { container, rerender } = render(Heading, { props: { text: "Bo Ek", fit: { min: "1rem", lines: 2 } } });
        expect(observed.has(container.querySelector("h1")!)).toBe(true);
        const stopped = vi.spyOn(observed, "delete");
        await rerender({ fit: { min: "1rem", lines: 2 } });
        expect(stopped).not.toHaveBeenCalled();
        await rerender({ fit: { min: "1rem", lines: 3 } });
        expect(stopped).toHaveBeenCalled();
    });

    it("keeps the function of every choice in use, and lets go of the others", () => {
        const choices = Array.from({ length: 250 }, (_, i) => ({ min: `${i + 1}.5px` }));
        // As a page mounts: all are rendered, then all are attached.
        const used = choices.map((fit) => fitAttachment(fit)!);
        const stops = used.map((attachment) => attachment(document.createElement("p")) as () => void);
        for (let render = 0; render < 2; render += 1) {
            expect(choices.filter((fit, i) => fitAttachment(fit) !== used[i])).toEqual([]);
            for (let i = 0; i < 300; i += 1) fitAttachment({ min: `${render}.${i + 1}rem` });
        }
        for (const stop of stops) stop();
        for (let i = 0; i < 300; i += 1) fitAttachment({ min: `${i + 1}vw` });
        expect(choices.filter((fit, i) => fitAttachment(fit) === used[i])).toEqual([]);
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
