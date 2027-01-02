import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { announce } from "../src/components/index.js";
import { joinOverlayStack } from "../src/components/util/focus-utils.js";

/**
 * `announce` (G38): a message that is read out and not drawn. That it takes no
 * room, and that it is in an open Modal and not beside it, is measured in
 * playwright/announce.spec.ts.
 */

const regions = () => [...document.querySelectorAll<HTMLElement>("[data-zabi-announce]")];
const region = (politeness = "polite") => document.querySelector<HTMLElement>(`[data-zabi-announce="${politeness}"]`);
const words = (from: Element | null) => [...(from?.children ?? [])].map((child) => child.textContent);

function dialog(parent: Element = document.body): HTMLElement {
    const panel = document.createElement("div");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.innerHTML = "<button>Close</button>";
    parent.append(panel);
    return panel;
}

beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "<main>Page</main>";
});
afterEach(() => {
    if (vi.isFakeTimers()) vi.runAllTimers();
    vi.useRealTimers();
    document.body.innerHTML = "";
});

describe("announce", () => {
    it("fills a region that was empty in the page first", () => {
        announce("Your turn");
        const made = region()!;
        expect(made.getAttribute("aria-live")).toBe("polite");
        expect(made.textContent).toBe("");
        vi.advanceTimersByTime(150);
        expect(region()).toBe(made);
        expect(words(made)).toEqual(["Your turn"]);
    });

    it("puts the region first, where no spacing rule for all but the last child reaches a neighbour", () => {
        announce("Your turn");
        expect(document.body.firstElementChild).toBe(region());
        expect(region()!.style.position).toBe("fixed");
    });

    it("reads the same words again, as an element of their own", () => {
        announce("Wrong answer");
        vi.advanceTimersByTime(500);
        const first = region()!.firstElementChild;
        announce("Wrong answer");
        vi.advanceTimersByTime(500);
        expect(words(region())).toEqual(["Wrong answer", "Wrong answer"]);
        expect(region()!.firstElementChild).toBe(first);
        expect(region()!.getAttribute("aria-atomic")).toBe("false");
    });

    it("keeps two messages of one moment, in order", () => {
        announce("One");
        announce("Two");
        vi.advanceTimersByTime(150);
        expect(words(region())).toEqual(["One", "Two"]);
    });

    it("has a region of its own for assertive, which also gets its time empty", () => {
        announce("Saved");
        vi.advanceTimersByTime(90);
        announce("Connection lost", { assertive: true });
        vi.advanceTimersByTime(20);
        expect(words(region())).toEqual(["Saved"]);
        expect(words(region("assertive"))).toEqual([]);
        vi.advanceTimersByTime(100);
        expect(region("assertive")!.getAttribute("aria-live")).toBe("assertive");
        expect(words(region("assertive"))).toEqual(["Connection lost"]);
    });

    it("leaves nothing in the page and no timer", () => {
        announce("Saved");
        announce("Gone", { assertive: true });
        vi.advanceTimersByTime(12_000);
        expect(regions()).toEqual([]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("says nothing for an empty message", () => {
        announce("  ");
        expect(regions()).toEqual([]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("is inside the modal that is open, the one with focus", () => {
        const under = dialog();
        dialog();
        under.querySelector("button")!.focus();
        announce("Copied");
        vi.advanceTimersByTime(150);
        expect(words(under.querySelector("[data-zabi-announce]"))).toEqual(["Copied"]);
        expect(regions()).toHaveLength(1);
    });

    it("with focus outside every modal, is in the overlay opened last", () => {
        const top = dialog();
        const under = dialog();
        const leave = [joinOverlayStack(under), joinOverlayStack(top)];
        announce("Copied");
        vi.advanceTimersByTime(150);
        expect(top.contains(region())).toBe(true);
        for (const entry of leave) entry.leave();
    });

    it("goes into a modal the same handler opened", () => {
        announce("Three results");
        const panel = dialog();
        vi.advanceTimersByTime(250);
        expect(words(panel.querySelector("[data-zabi-announce]"))).toEqual(["Three results"]);
        vi.advanceTimersByTime(100);
        expect(regions(), "the empty one in the page is gone").toHaveLength(1);
    });

    it("still speaks after fake timers were taken away under a message", async () => {
        announce("one");
        vi.useRealTimers();
        announce("two");
        await vi.waitFor(() => expect(words(region())).toEqual(["two"]));
    });

    it("knows a dialog that another copy of the package is closing", () => {
        const panel = dialog();
        joinOverlayStack(panel).leave();
        const mark = [...panel.attributes].map((item) => item.name).filter((item) => item.startsWith("data-"));
        expect(mark).toEqual(["data-overlay-leaving"]);
        const again = joinOverlayStack(panel);
        expect(panel.hasAttribute("data-overlay-leaving"), "opened again").toBe(false);
        again.leave();
    });

    it("keeps the order when the first has to wait again for the page's region", () => {
        const panel = dialog();
        const overlay = joinOverlayStack(panel);
        announce("first");
        overlay.leave();
        vi.advanceTimersByTime(20);
        announce("second");
        vi.advanceTimersByTime(20);
        announce("third", { assertive: true });
        const page = (politeness: string) => words(document.querySelector(`body > [data-zabi-announce="${politeness}"]`));
        for (let time = 0; time < 600; time += 10) {
            vi.advanceTimersByTime(10);
            if (page("polite").includes("second")) expect(page("polite")).toEqual(["first", "second"]);
            if (page("assertive").length > 0) expect(page("polite")).toEqual(["first", "second"]);
        }
        expect(page("polite")).toEqual(["first", "second"]);
        expect(page("assertive")).toEqual(["third"]);
    });

    it("does not wait for a message whose timer was dropped, whatever the clock said then", async () => {
        vi.setSystemTime(new Date("2040-01-01"));
        vi.advanceTimersByTime(3_600_000);
        announce("dropped");
        vi.useRealTimers();
        announce("next");
        await vi.waitFor(() => expect(words(region())).toEqual(["next"]));
    });

    it("goes to the page when the same handler closed the modal, which is still sliding out", () => {
        const panel = dialog();
        const overlay = joinOverlayStack(panel);
        panel.querySelector("button")!.focus();
        announce("Saved");
        overlay.leave();
        vi.advanceTimersByTime(250);
        expect(panel.querySelector("[data-zabi-announce]")!.textContent).toBe("");
        expect(words(document.querySelector("body > [data-zabi-announce]"))).toEqual(["Saved"]);
    });
});
