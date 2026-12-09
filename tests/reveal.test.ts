import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss, { type AtRule, type Container, type Rule } from "postcss";
import { cleanup, render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Card from "../src/components/atoms/Card.svelte";
import { watchReveals } from "../src/components/util/reveal";

/**
 * The script half of reveals (src/components/util/reveal.ts): the fallback
 * for browsers without scroll-driven animations. jsdom has no layout, so the
 * IntersectionObserver is a stand-in whose reports the tests write.
 */

type Report = Partial<IntersectionObserverEntry> & { target: Element };

let observers: FakeObserver[] = [];

class FakeObserver {
    observed = new Set<Element>();
    disconnected = false;
    constructor(public callback: IntersectionObserverCallback) {
        observers.push(this);
    }
    observe(node: Element) {
        this.observed.add(node);
    }
    unobserve(node: Element) {
        this.observed.delete(node);
    }
    disconnect() {
        this.disconnected = true;
        this.observed.clear();
    }
    takeRecords() {
        return [];
    }
    report(entries: Report[]) {
        this.callback(entries as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
    }
}

const fold = { bottom: 800 } as DOMRectReadOnly;
const below = (target: Element): Report => ({
    target,
    isIntersecting: false,
    boundingClientRect: { top: 1200 } as DOMRectReadOnly,
    rootBounds: fold,
});
const above = (target: Element): Report => ({
    target,
    isIntersecting: false,
    boundingClientRect: { top: -400 } as DOMRectReadOnly,
    rootBounds: fold,
});
const arrived = (target: Element): Report => ({
    target,
    isIntersecting: true,
    boundingClientRect: { top: 700 } as DOMRectReadOnly,
    rootBounds: fold,
});

function environment({ scrollTimelines = false, reduced = false } = {}) {
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    vi.stubGlobal("CSS", { supports: (query: string) => (query.includes("animation-timeline") ? scrollTimelines : false) });
    vi.stubGlobal(
        "matchMedia",
        (query: string) =>
            ({
                matches: reduced && query.includes("reduce"),
                media: query,
                addEventListener() {},
                removeEventListener() {},
            }) as unknown as MediaQueryList,
    );
}

/** jsdom has no AnimationEvent: an Event with the name on it. */
function animationEvent(type: string, animationName: string, bubbles = false): Event {
    const event = new Event(type, { bubbles });
    Object.defineProperty(event, "animationName", { value: animationName });
    return event;
}

const card = (props: Record<string, unknown> = {}) =>
    render(Card, { reveal: true, "data-testid": "card", ...props }).getByTestId("card");

beforeEach(() => {
    observers = [];
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("reveal fallback", () => {
    it("where scroll-driven animations exist it only tidies up once the reveal has ended", () => {
        environment({ scrollTimelines: true });
        const node = card();
        expect(node.dataset.zabiReveal).toBe("rise");
        expect(observers).toHaveLength(0);
        expect(node.hasAttribute("data-zabi-reveal-state")).toBe(false);

        // Someone else's animation, or one inside the card, is not the reveal.
        node.dispatchEvent(animationEvent("animationend", "spin"));
        node.append(document.createElement("span"));
        node.lastElementChild!.dispatchEvent(animationEvent("animationend", "zabi-reveal-rise", true));
        expect(node.hasAttribute("data-zabi-reveal-state")).toBe(false);

        // The end of its own reveal: `done` takes the finished animation off.
        node.dispatchEvent(animationEvent("animationend", "zabi-reveal-rise"));
        expect(node.dataset.zabiRevealState).toBe("done");
    });

    it("a reveal taken off by focus (focus-within) is done too, any other cancel is not", () => {
        environment({ scrollTimelines: true });
        const node = render(Card, { reveal: true, href: "/x", "data-testid": "card" }).getByTestId("card");
        // Cancelled for another reason (the effect changed, the block was hidden).
        node.dispatchEvent(animationEvent("animationcancel", "zabi-reveal-rise"));
        expect(node.hasAttribute("data-zabi-reveal-state")).toBe(false);
        node.focus();
        node.dispatchEvent(animationEvent("animationcancel", "zabi-reveal-rise"));
        expect(node.dataset.zabiRevealState).toBe("done");
    });

    it("an end event while the reveal is not finished (scrolled back above it) is not done", () => {
        environment({ scrollTimelines: true });
        const running = [{ animationName: "zabi-reveal-rise", playState: "running" }];
        Object.defineProperty(HTMLElement.prototype, "getAnimations", { value: () => running, configurable: true });
        try {
            const node = card();
            node.dispatchEvent(animationEvent("animationend", "zabi-reveal-rise"));
            expect(node.hasAttribute("data-zabi-reveal-state")).toBe(false);
            running[0].playState = "finished";
            node.dispatchEvent(animationEvent("animationend", "zabi-reveal-rise"));
            expect(node.dataset.zabiRevealState).toBe("done");
        } finally {
            delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
        }
    });

    it("a reveal switched on after mount is watched", async () => {
        environment();
        const view = render(Card, { reveal: false, "data-testid": "card" });
        expect(observers).toHaveLength(0);
        await view.rerender({ reveal: "fade", "data-testid": "card" });
        const node = view.getByTestId("card");
        expect(node.dataset.zabiReveal).toBe("fade");
        expect(observers).toHaveLength(1);
        expect(observers[0].observed.has(node)).toBe(true);
    });

    it("a reveal already finished when the script arrives is done at once", () => {
        environment({ scrollTimelines: true });
        const finished = [{ animationName: "zabi-reveal-fade", playState: "finished" }];
        Object.defineProperty(HTMLElement.prototype, "getAnimations", { value: () => finished, configurable: true });
        try {
            expect(card({ reveal: "fade" }).dataset.zabiRevealState).toBe("done");
        } finally {
            delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
        }
    });

    it("does nothing under reduced motion", () => {
        environment({ reduced: true });
        card();
        expect(observers).toHaveLength(0);
    });

    it("does nothing for an entrance, which is CSS alone", () => {
        environment();
        card({ revealOn: "load" });
        expect(observers).toHaveLength(0);
    });

    it("hides a block below the fold until it arrives, then lets it go", () => {
        environment();
        const node = card();
        const [observer] = observers;
        expect(observer.observed.has(node)).toBe(true);
        // Nothing is hidden before the first report: the block is as the server drew it.
        expect(node.hasAttribute("data-zabi-reveal-state")).toBe(false);

        observer.report([below(node)]);
        expect(node.dataset.zabiRevealState).toBe("pending");

        observer.report([arrived(node)]);
        expect(node.dataset.zabiRevealState).toBe("in");
        expect(observer.observed.has(node)).toBe(false);

        // An animation of something inside it is not the block's own.
        const child = document.createElement("span");
        node.append(child);
        child.dispatchEvent(animationEvent("animationend", "zabi-reveal-rise", true));
        expect(node.dataset.zabiRevealState).toBe("in");

        node.dispatchEvent(animationEvent("animationend", "zabi-reveal-rise"));
        expect(node.dataset.zabiRevealState).toBe("done");
    });

    it("leaves a block that is on screen or above it alone", () => {
        environment();
        const first = card();
        const [observer] = observers;
        observer.report([above(first)]);
        expect(first.hasAttribute("data-zabi-reveal-state")).toBe(false);
        expect(observer.observed.has(first)).toBe(false);
    });

    it("shows a waiting block at once when something in it takes focus", () => {
        environment();
        const node = render(Card, { reveal: "fade", href: "/x", "data-testid": "card" }).getByTestId("card");
        observers[0].report([below(node)]);
        expect(node.dataset.zabiRevealState).toBe("pending");
        node.focus();
        expect(node.dataset.zabiRevealState).toBe("done");
    });

    it("never leaves a block hidden once nobody watches it", () => {
        environment();
        const node = card();
        observers[0].report([below(node)]);
        expect(node.dataset.zabiRevealState).toBe("pending");
        cleanup();
        expect(node.hasAttribute("data-zabi-reveal-state")).toBe(false);
        expect(observers[0].disconnected).toBe(true);
    });

    it("watchReveals covers a page's own blocks, and stopping shows what waits", () => {
        environment();
        document.body.innerHTML = `<section data-zabi-reveal="fade" id="a"></section><p id="b"></p>`;
        const stop = watchReveals();
        const node = document.getElementById("a")!;
        const [observer] = observers;
        expect([...observer.observed]).toEqual([node]);
        observer.report([below(node)]);
        expect(node.dataset.zabiRevealState).toBe("pending");
        stop();
        expect(node.hasAttribute("data-zabi-reveal-state")).toBe(false);
        document.body.innerHTML = "";
    });

    it("a block watched twice (a Card and watchReveals) is observed once and freed last", () => {
        environment();
        const node = card();
        const stop = watchReveals();
        const [observer] = observers;
        expect(observers).toHaveLength(1);
        observer.report([below(node)]);
        stop();
        // The Card still watches it, so it still waits.
        expect(node.dataset.zabiRevealState).toBe("pending");
    });
});

/**
 * The CSS half, read from the theme's source: what hides a block, and what is
 * left on it once it has arrived.
 */
describe("reveal CSS in the theme", () => {
    const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
    const css = postcss.parse(fs.readFileSync(path.join(root, "src/app.css"), "utf8"));

    const isReveal = (rule: Rule) => /data-zabi-(reveal|entrance)/.test(rule.selector);
    const ancestors = (node: Rule) => {
        const found: AtRule[] = [];
        for (let up: Container | undefined = node.parent as Container; up; up = up.parent as Container | undefined) {
            if (up.type === "atrule") found.push(up as AtRule);
        }
        return found;
    };

    it("the keyframes only have a `from`: the end is the block's own style", () => {
        const frames: string[] = [];
        css.walkAtRules("keyframes", (rule) => {
            if (!rule.params.startsWith("zabi-reveal-")) return;
            rule.each((step) => frames.push(rule.params + " " + (step as Rule).selector));
        });
        expect(frames.sort()).toEqual(["zabi-reveal-fade from", "zabi-reveal-rise from", "zabi-reveal-scale from"]);
    });

    it("every rule that moves or hides a block is inside no-preference, or is print", () => {
        css.walkRules((rule) => {
            if (!isReveal(rule)) return;
            const media = ancestors(rule).filter((at) => at.name === "media").map((at) => at.params);
            const ok = media.some((params) => params.includes("prefers-reduced-motion: no-preference")) || media.includes("print");
            expect(ok, rule.selector).toBe(true);
        });
    });

    it("only the script's pending state hides a block at rest", () => {
        css.walkDecls("opacity", (decl) => {
            const rule = decl.parent as Rule;
            if (rule.type !== "rule" || !isReveal(rule)) return;
            if (decl.value.startsWith("1")) return;
            expect(rule.selector).toContain('[data-zabi-reveal-state="pending"]');
        });
        css.walkDecls("transform", (decl) => {
            const rule = decl.parent as Rule;
            if (rule.type === "rule" && isReveal(rule)) throw new Error(`${rule.selector} sets a transform at rest`);
        });
    });

    it("animations fill backwards only, so nothing is in effect after the arrival", () => {
        const fills: string[] = [];
        css.walkDecls("animation", (decl) => {
            const rule = decl.parent as Rule;
            if (rule.type !== "rule" || !isReveal(rule) || decl.value.startsWith("none")) return;
            fills.push(decl.value);
        });
        expect(fills.length).toBeGreaterThanOrEqual(3);
        for (const value of fills) {
            expect(value).toMatch(/\bbackwards\b/);
            expect(value).not.toMatch(/\b(both|forwards|infinite)\b/);
        }
    });
});
