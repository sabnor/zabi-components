import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import MobileFormHarness from "./fixtures/MobileFormHarness.svelte";
import { registerTabBar, watchTabBars } from "../src/components/util/tab-bar-registry";

/** Where a tab bar is on the 800px screen. jsdom has no layout. */
let tabs = { top: 736, height: 64 };

beforeEach(() => {
    tabs = { top: 736, height: 64 };
    Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, value: 800 });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
        const { top, height } =
            this.getAttribute("data-testid") === "tabs" ? tabs : { top: 0, height: 72 };
        return { top, height, bottom: top + height, y: top, x: 0, left: 0, right: 0, width: 0 } as DOMRect;
    });
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.documentElement.style.scrollPaddingBottom = "";
});

const bar = () => screen.getByTestId("bar");
const overlap = () => bar().style.getPropertyValue("--actionbar-overlay");
const page = { piece: "bar", inScroller: false } as const;

describe("StickyActionBar aboveTabBar", () => {
    it("without it the bar pays a tab bar no attention", async () => {
        render(MobileFormHarness, { props: { ...page, withTabs: true } });
        expect(bar().getAttribute("style")?.trim() ?? "").toBe("");
        expect(bar().className).toContain("pb-[max(0.75rem,env(safe-area-inset-bottom))]");
        await waitFor(() => expect(document.documentElement.style.scrollPaddingBottom).toBe("72px"));
    });

    it("stands on the tab bar, whichever mounts first, and reserves the room of both", async () => {
        const { rerender } = render(MobileFormHarness, { props: { ...page, aboveTabBar: true } });
        await waitFor(() => expect(overlap()).toBe("0px"));
        await rerender({ withTabs: true });
        await waitFor(() => expect(overlap()).toBe("64px"));
        expect(bar().style.bottom).toBe("var(--actionbar-overlay)");
        expect(bar().style.marginBottom).toBe("");
        await waitFor(() => expect(document.documentElement.style.scrollPaddingBottom).toBe("136px"));
        await rerender({ withTabs: false });
        await waitFor(() => expect(overlap()).toBe("0px"));
        await waitFor(() => expect(document.documentElement.style.scrollPaddingBottom).toBe("72px"));
    });

    it("follows one that a class or a style moves, and one that is no longer drawn", async () => {
        render(MobileFormHarness, { props: { ...page, aboveTabBar: true, withTabs: true } });
        await waitFor(() => expect(overlap()).toBe("64px"));
        tabs.top = 800;
        screen.getByTestId("tabs").classList.add("translate-y-full");
        await waitFor(() => expect(overlap()).toBe("0px"));
        tabs.top = 716;
        document.body.classList.toggle("tabs-back");
        await waitFor(() => expect(overlap()).toBe("84px"));
        tabs = { top: 0, height: 0 };
        window.dispatchEvent(new Event("resize"));
        await waitFor(() => expect(overlap()).toBe("0px"));
    });

    it("counts one that is hidden with visibility as gone, and one that is only see-through as there", async () => {
        render(MobileFormHarness, { props: { ...page, aboveTabBar: true, withTabs: true } });
        await waitFor(() => expect(overlap()).toBe("64px"));
        screen.getByTestId("tabs").style.visibility = "hidden";
        await waitFor(() => expect(overlap()).toBe("0px"));
        screen.getByTestId("tabs").style.visibility = "";
        await waitFor(() => expect(overlap()).toBe("64px"));
        screen.getByTestId("tabs").style.opacity = "0";
        await new Promise((done) => setTimeout(done, 60));
        expect(overlap()).toBe("64px");
    });

    it.each([
        ["not one on the page behind", false, "0px"],
        ["one in the same dialog", true, "64px"],
    ])("a tab bar in a dialog holds up a bar: %s", async (_, shared, expected) => {
        const dialog = document.body.appendChild(document.createElement("div"));
        dialog.setAttribute("role", "dialog");
        const nav = dialog.appendChild(document.createElement("nav"));
        nav.dataset.testid = "tabs";
        const leave = registerTabBar(nav);
        const home = shared ? dialog : document.body;
        const container = home.appendChild(document.createElement("div"));
        render(MobileFormHarness, { target: container, props: { ...page, aboveTabBar: true } });
        await waitFor(() => expect(overlap()).toBe(expected));
        cleanup();
        leave();
        dialog.remove();
        container.remove();
    });

    it("leaves a tab bar that is in the page alone", async () => {
        render(MobileFormHarness, {
            props: { ...page, aboveTabBar: true, withTabs: true, tabsPosition: "static" },
        });
        await waitFor(() => expect(overlap()).toBe("0px"));
    });
});

describe("the tab bars on the page", () => {
    it.each([
        ["one that follows a scroll", { timeline: {}, effect: { getComputedTiming: () => ({ endTime: 1000 }) } }],
        ["one without a timeline", { timeline: null, effect: { getComputedTiming: () => ({ endTime: 1000 }) } }],
        ["one that never ends", { effect: { getComputedTiming: () => ({ endTime: Infinity }) } }],
        ["one with no effect", { effect: null }],
    ])("comes to rest beside an animation that is always running: %s", async (_, animation) => {
        const timeline = {};
        Object.defineProperty(document, "timeline", { configurable: true, value: timeline });
        const nav = document.createElement("nav");
        nav.getAnimations = () => [{ playState: "running", timeline, ...animation } as unknown as Animation];
        let reads = 0;
        const leave = registerTabBar(nav);
        const stop = watchTabBars(() => (reads += 1));
        await new Promise((done) => setTimeout(done, 200));
        const settled = reads;
        await new Promise((done) => setTimeout(done, 200));
        stop();
        leave();
        Reflect.deleteProperty(document, "timeline");
        expect(settled).toBeLessThan(6);
        expect(reads).toBe(settled);
    });

    it("tells a watcher of each that comes and goes, and nothing after it has stopped", () => {
        const seen: number[] = [];
        const first = document.createElement("nav");
        const second = document.createElement("nav");
        const leaveFirst = registerTabBar(first);
        const stop = watchTabBars((navs) => seen.push(navs.length));
        const leaveSecond = registerTabBar(second);
        leaveFirst();
        expect(seen).toEqual([1, 2, 1]);
        stop();
        leaveSecond();
        expect(seen).toEqual([1, 2, 1]);
    });
});
