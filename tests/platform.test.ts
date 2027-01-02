import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ZabiPlatform } from "../src/components/util/platform";
import PlatformHarness from "./fixtures/PlatformHarness.svelte";

/**
 * ZabiPlatformProvider: which presses reach the app's functions, and that an
 * app that hands over nothing has what it had. The swipe and SvelteKit's
 * router are in playwright/platform.spec.ts.
 */

const writeText = vi.fn(async (_text: string) => {});
const vibrate = vi.fn();

beforeEach(() => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText }, vibrate });
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.useRealTimers();
});

const press = (name: string | RegExp, role = "button") => fireEvent.click(screen.getByRole(role, { name }));
const link = (id: string) => screen.getByTestId(id) as HTMLAnchorElement;
/** Presses a link, and says whether the browser would open it. (The test DOM writes "not implemented: navigation".) */
const browserOpens = (element: Element, init?: MouseEventInit) => fireEvent.click(element, init);

function touch(element: Element, type: string, y: number) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const point = { identifier: 1, clientX: 50, clientY: y, target: element };
    Object.assign(event, { touches: type === "touchend" ? [] : [point], changedTouches: [point] });
    return fireEvent(element, event);
}

/** One press of everything a provider reaches. */
async function useEverything() {
    await press("Reminders", "switch");
    await fireEvent.click(screen.getByRole("radio", { name: "Map" }));
    await press("Copy the code");
    await press("Copy code to clipboard");
    const pull = screen.getByTestId("pull");
    await touch(pull, "touchstart", 0);
    // To and fro over the threshold.
    for (const y of [20, 400, 30, 400]) await touch(pull, "touchmove", y);
    await touch(pull, "touchend", 400);
    await fireEvent.click(document.querySelector("[data-swipeable-more]")!);
    await press("Archive");
    await press("Delete…");
    await waitFor(() => screen.getByRole("button", { name: "Delete it" }));
    // A press right after the dialog opened is taken for the second of a double tap.
    await new Promise((resolve) => setTimeout(resolve, 600));
    await press("Delete it");
}

const MOMENTS = ["toggle", "selection", "pull-to-refresh", "swipe-action", "destructive-confirm"];

describe("an app that hands over nothing", () => {
    const cases: [string, ZabiPlatform | false][] = [
        ["without a provider", false],
        ["with an empty provider", {}],
    ];

    it.each(cases)("%s: the browser's clipboard, no vibration, no listener for links", async (_, platform) => {
        const listen = vi.spyOn(window, "addEventListener");
        render(PlatformHarness, { platform });
        await useEverything();
        expect(writeText.mock.calls).toEqual([["7F3K"], ["npm i"]]);
        expect(screen.getByTestId("ran").textContent).toBe("archive");
        expect(vibrate).not.toHaveBeenCalled();
        expect(listen.mock.calls.filter(([type]) => type === "click")).toEqual([]);

        for (const id of ["outside", "outside-blank", "plain", "download"]) expect(await browserOpens(link(id)), id).toBe(true);
        expect(link("outside").hasAttribute("target")).toBe(false);
    });

    it("has the same markup with an empty provider as without one", () => {
        const markup = (platform: ZabiPlatform | false) => {
            const { container } = render(PlatformHarness, { platform });
            const html = container.innerHTML.replace(/<!--[\s\S]*?-->/g, "").replace(/\b(id|for|name|form|aria-(?:controls|labelledby|describedby))="[^"]*"/g, '$1=""');
            cleanup();
            return html.replace(/\s+/g, " ").trim();
        };
        expect(markup({})).toBe(markup(false));
    });
});

describe("haptic", () => {
    it("is called once for each thing the person does", async () => {
        const haptic = vi.fn();
        render(PlatformHarness, { platform: { haptic } });
        await useEverything();
        expect(haptic.mock.calls.map(([detail]) => detail.moment)).toEqual(MOMENTS);
    });

    it("is not called for a change from code, a press that changes nothing, or a question that destroys nothing", async () => {
        const haptic = vi.fn();
        render(PlatformHarness, { platform: { haptic } });
        await press("Change both from code");
        expect(screen.getByRole("switch", { name: "Reminders" }).getAttribute("aria-checked")).toBe("true");
        await fireEvent.click(screen.getByRole("radio", { name: "Map" }));
        await press("Not available", "switch");
        const pull = screen.getByTestId("pull");
        await touch(pull, "touchstart", 0);
        await touch(pull, "touchmove", 20);
        await touch(pull, "touchmove", 40);
        await touch(pull, "touchend", 40);
        await press("Ask…");
        await new Promise((resolve) => setTimeout(resolve, 600));
        await press("Send it");
        expect(haptic).not.toHaveBeenCalled();
    });

    it.each([
        ["throws", () => { throw new Error("no motor"); }],
        ["rejects", () => Promise.reject(new Error("no motor"))],
    ])("one that %s does not stop the press", async (_, haptic) => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        render(PlatformHarness, { platform: { haptic } });
        await press("Reminders", "switch");
        expect(screen.getByRole("switch", { name: "Reminders" }).getAttribute("aria-checked")).toBe("true");
        await waitFor(() => expect(console.warn).toHaveBeenCalledTimes(1));
    });
});

describe("copy", () => {
    it("takes the place of the browser's clipboard", async () => {
        const copy = vi.fn();
        render(PlatformHarness, { platform: { copy } });
        await press("Copy the code");
        await waitFor(() => screen.getByRole("button", { name: "Copied" }));
        expect(copy.mock.calls).toEqual([[{ text: "7F3K" }]]);
        expect(writeText).not.toHaveBeenCalled();
    });

    it("one that rejects is said, as when the browser refuses", async () => {
        render(PlatformHarness, { platform: { copy: () => Promise.reject(new Error("no")) } });
        await press("Copy the code");
        await waitFor(() => screen.getByRole("button", { name: "Could not copy" }));
    });
});

describe("openLink", () => {
    it("gets the links to another site, whoever drew them, with or without a new window", async () => {
        const openLink = vi.fn();
        render(PlatformHarness, { platform: { openLink } });
        for (const id of ["outside", "outside-blank"]) expect(await browserOpens(link(id)), id).toBe(false);
        expect(await browserOpens(screen.getByText("A link of the app"))).toBe(false);
        await press("Open a dialog");
        expect(await browserOpens(link("dialog-outside"))).toBe(false);
        expect(openLink.mock.calls.map(([detail]) => detail.url)).toEqual([
            "https://outside.example/page?a=1#b",
            "https://outside.example/new",
            "https://outside.example/plain",
            "https://outside.example/dialog",
        ]);
        // As they were written.
        expect(link("outside").hasAttribute("target")).toBe(false);
        expect(link("outside-blank").target).toBe("_blank");
    });

    it("does not get a link of the app, a download, mail, a press with a modifier key, or one the app prevented", async () => {
        const openLink = vi.fn();
        render(PlatformHarness, { platform: { openLink } });
        await press("Open a dialog");
        for (const id of ["inside", "download", "mail"]) expect(await browserOpens(link(id)), id).toBe(true);
        expect(await browserOpens(link("outside"), { metaKey: true })).toBe(true);
        for (const id of ["refused", "dialog-refused"]) expect(await browserOpens(link(id)), id).toBe(false);
        expect(openLink).not.toHaveBeenCalled();
        expect(link("refused").hasAttribute("target")).toBe(false);
    });

    it("gets a press that a handler stopped on its way up, unless a handler prevented it, before or after", async () => {
        const openLink = vi.fn();
        render(PlatformHarness, { platform: { openLink } });
        const stop = (id: string, handler: (event: Event) => void) => link(id).addEventListener("click", handler);
        stop("plain", (event) => event.stopPropagation());
        stop("outside", (event) => event.stopImmediatePropagation());
        for (const id of ["plain", "outside"]) expect(await browserOpens(link(id)), id).toBe(false);
        await waitFor(() => expect(openLink.mock.calls.map(([detail]) => detail.url)).toEqual(["https://outside.example/plain", "https://outside.example/page?a=1#b"]));
        for (const id of ["plain", "outside"]) expect(link(id).hasAttribute("target"), id).toBe(false);

        openLink.mockClear();
        const seen: boolean[] = [];
        stop("outside-blank", (event) => event.stopPropagation());
        stop("outside-blank", (event) => { seen.push(event.defaultPrevented); event.preventDefault(); seen.push(event.defaultPrevented); });
        expect(await browserOpens(link("outside-blank"))).toBe(false);
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(openLink).not.toHaveBeenCalled();
        // To the app's handlers the event is what it is without the provider.
        expect(seen).toEqual([false, true]);
        expect(link("outside-blank").target).toBe("_blank");
    });

    it.each([
        ["throws", () => { throw new Error("no browser"); }],
        ["rejects", () => Promise.reject(new Error("no browser"))],
    ])("one that %s is warned about in development, and the next press still reaches it", async (_, fail) => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const openLink = vi.fn(fail);
        render(PlatformHarness, { platform: { openLink } });
        for (const times of [1, 2]) {
            expect(await browserOpens(link("outside"))).toBe(false);
            await waitFor(() => expect(console.warn).toHaveBeenCalledTimes(times));
        }
        expect(vi.mocked(console.warn).mock.calls[0][0]).toContain("`openLink`");
        expect(openLink).toHaveBeenCalledTimes(2);
    });

    it("gets links in an open shadow root and links in an SVG", async () => {
        const openLink = vi.fn();
        render(PlatformHarness, { platform: { openLink } });
        const host = document.body.appendChild(document.createElement("div"));
        const root = host.attachShadow({ mode: "open" });
        root.innerHTML = '<a href="https://outside.example/shadow"><b>Shadow</b></a>';
        const drawing = document.body.appendChild(document.createElement("div"));
        drawing.innerHTML = '<svg><a href="https://outside.example/svg"><text>SVG</text></a><a xlink:href="https://outside.example/old"><text>Old</text></a><a href="#here"><text>Here</text></a></svg>';
        expect(await browserOpens(root.querySelector("b")!)).toBe(false);
        const [svg, old, here] = drawing.querySelectorAll("text");
        expect(await browserOpens(svg)).toBe(false);
        expect(await browserOpens(old)).toBe(false);
        expect(await browserOpens(here)).toBe(true);
        expect(openLink.mock.calls.map(([detail]) => detail.url)).toEqual(["https://outside.example/shadow", "https://outside.example/svg", "https://outside.example/old"]);
        expect(drawing.querySelector("a")!.hasAttribute("target")).toBe(false);
        host.remove();
        drawing.remove();
    });

    it("leaves a link in text being edited to the browser, and takes one in a part that is not", async () => {
        const openLink = vi.fn();
        render(PlatformHarness, { platform: { openLink } });
        const text = document.createElement("div");
        const a = (id: string) => `<a href="https://outside.example/${id}" data-testid="${id}">${id}</a>`;
        text.innerHTML = `<div contenteditable>${a("edited")}<span contenteditable="false">${a("fixed")}</span></div><div contenteditable="plaintext-only">${a("plain-text")}</div>`;
        document.body.append(text);
        for (const id of ["edited", "plain-text"]) expect(await browserOpens(link(id)), id).toBe(true);
        expect(openLink).not.toHaveBeenCalled();
        expect(await browserOpens(link("fixed"))).toBe(false);
        expect(openLink).toHaveBeenCalledExactlyOnceWith({ url: "https://outside.example/fixed" });
        text.remove();
    });

    it("leaves a link that opens in a frame of the page to the browser, and takes one that names no frame", async () => {
        const openLink = vi.fn();
        render(PlatformHarness, { platform: { openLink } });
        const frame = document.createElement("iframe");
        frame.name = "map";
        document.body.append(frame);
        link("plain").target = "map";
        link("outside").setAttribute("target", "elsewhere");
        expect(await browserOpens(link("plain"))).toBe(true);
        expect(openLink).not.toHaveBeenCalled();
        expect(await browserOpens(link("outside"))).toBe(false);
        expect(openLink).toHaveBeenCalledOnce();
        expect([link("plain").target, link("outside").target]).toEqual(["map", "elsewhere"]);
        frame.remove();
    });

    it("with two providers side by side, the first gets the links, then the other, and the link stays as it was", async () => {
        const [first, second] = [vi.fn(), vi.fn()];
        const one = render(PlatformHarness, { platform: { openLink: first } });
        const two = render(PlatformHarness, { platform: { openLink: second } });
        const link = two.getAllByTestId("outside")[1];
        await browserOpens(link);
        expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 0]);
        expect(link.hasAttribute("target")).toBe(false);
        one.unmount();
        const left = two.getByTestId("outside");
        expect(await browserOpens(left)).toBe(false);
        expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);
        expect(left.hasAttribute("target")).toBe(false);
    });

    it("leaves a link as it was when its press is stopped and prevented, and nothing listens once it is gone", async () => {
        const openLink = vi.fn();
        const { unmount } = render(PlatformHarness, { platform: { openLink } });
        link("plain").addEventListener("click", (event) => { event.stopPropagation(); event.preventDefault(); });
        await fireEvent.click(link("plain"));
        await waitFor(() => expect(link("plain").hasAttribute("target")).toBe(false));
        unmount();
        const left = document.body.appendChild(Object.assign(document.createElement("a"), { href: "https://outside.example/" }));
        expect(await browserOpens(left)).toBe(true);
        left.remove();
        expect(openLink).not.toHaveBeenCalled();
    });
});

describe("a provider inside another", () => {
    it("replaces only the functions it gives, and a link is opened once, by the outer one", async () => {
        const outer = { haptic: vi.fn(), openLink: vi.fn() };
        const inner = { haptic: vi.fn(), openLink: vi.fn() };
        const { rerender } = render(PlatformHarness, { platform: outer, inner });
        await press("Inner", "switch");
        expect(inner.haptic).toHaveBeenCalledTimes(1);
        expect(outer.haptic).not.toHaveBeenCalled();
        await fireEvent.click(link("outside"));
        expect(outer.openLink).toHaveBeenCalledTimes(1);
        expect(inner.openLink).not.toHaveBeenCalled();
        await rerender({ platform: outer, inner: {} });
        await press("Inner", "switch");
        expect(outer.haptic).toHaveBeenCalledTimes(1);
    });
});
