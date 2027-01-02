import { cleanup, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConnectionStatus } from "../src/components/index.js";

/**
 * ConnectionStatus (G51): when it says what. Where the line is, that it moves
 * nothing and what an open dialog does is in playwright/connection-status.spec.ts.
 */

const line = () => document.querySelector<HTMLElement>("[data-status]");
const says = () => line()?.textContent?.trim() ?? null;
/** What has been put in a live region, in order. */
let read: string[] = [];
let watcher: MutationObserver;

const wait = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    await tick();
};

let browserOnline = true;
let visibility: DocumentVisibilityState = "visible";
const browser = async (online: boolean) => {
    browserOnline = online;
    window.dispatchEvent(new Event(online ? "online" : "offline"));
    await tick();
};
const page = async (state: DocumentVisibilityState) => {
    visibility = state;
    document.dispatchEvent(new Event("visibilitychange"));
    await tick();
};

beforeEach(() => {
    vi.useFakeTimers();
    browserOnline = true;
    visibility = "visible";
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => browserOnline);
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
    read = [];
    watcher = new MutationObserver((records) => {
        for (const record of records) {
            const region = (record.target as Element).closest?.("[aria-live]");
            if (!region) continue;
            for (const node of record.addedNodes) read.push(`${region.getAttribute("aria-live")}: ${node.textContent}`);
        }
    });
    watcher.observe(document.body, { childList: true, subtree: true });
});
afterEach(() => {
    watcher.disconnect();
    cleanup();
    vi.runAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe("by the browser", () => {
    it("says nothing while there is a network", async () => {
        render(ConnectionStatus);
        await wait(60_000);
        expect(line()).toBeNull();
        expect(read).toEqual([]);
    });

    it("tells a loss after the delay and the return once, which then goes away", async () => {
        render(ConnectionStatus);
        await browser(false);
        await wait(2_900);
        expect(line()).toBeNull();
        await wait(200);
        expect(says()).toBe("No connection");
        await wait(60_000);
        expect(says()).toBe("No connection");

        await browser(true);
        expect(says()).toBe("Connected again");
        await wait(3_900);
        expect(says()).toBe("Connected again");
        await wait(200);
        expect(line()).toBeNull();
        await wait(60_000);
        expect(read).toEqual(["polite: No connection", "polite: Connected again"]);
    });

    it("tells a page that opened with no network, after the same delay", async () => {
        browserOnline = false;
        render(ConnectionStatus);
        await tick();
        expect(line()).toBeNull();
        await wait(3_100);
        expect(says()).toBe("No connection");
    });

    it("the line is no live region, or its words would be read twice", async () => {
        render(ConnectionStatus, { delay: 0 });
        await browser(false);
        await wait(10);
        expect(line()!.closest("[role], [aria-live]")).toBeNull();
    });
});

describe("a short drop", () => {
    it("is not told, and neither is the return from it", async () => {
        render(ConnectionStatus);
        for (let i = 0; i < 5; i++) {
            await browser(false);
            await wait(2_000);
            await browser(true);
            await wait(500);
        }
        await wait(10_000);
        expect(line()).toBeNull();
        expect(read).toEqual([]);
    });

    it("while the line says it is back takes the line away, and leaves none standing", async () => {
        render(ConnectionStatus);
        await browser(false);
        await wait(3_100);
        await browser(true);
        await wait(1_000);
        expect(says()).toBe("Connected again");
        await browser(false);
        expect(line()).toBeNull();
        await wait(1_000);
        await browser(true);
        await wait(60_000);
        expect(line()).toBeNull();
        expect(read).toHaveLength(2);
    });

    it("does not count the time in the background: an unlocked phone has the whole delay to reconnect", async () => {
        render(ConnectionStatus);
        await browser(false);
        await wait(1_000);
        await page("hidden");
        await wait(60_000);
        await page("visible");
        await wait(2_000);
        expect(line()).toBeNull();
        await browser(true);
        await wait(10_000);
        expect(read).toEqual([]);

        await browser(false);
        await wait(3_100);
        await page("hidden");
        await page("visible");
        await wait(10_000);
        expect(says()).toBe("No connection");
        expect(read).toEqual(["polite: No connection"]);
    });
});

describe("the return while the page is in the background", () => {
    it("is told when the page is seen again, once, and then stays its whole time", async () => {
        render(ConnectionStatus);
        await browser(false);
        await wait(3_100);
        await page("hidden");
        await browser(true);
        await wait(4_500);
        expect(read).toEqual(["polite: No connection"]);
        await page("visible");
        expect(says()).toBe("Connected again");
        await wait(1_000);
        await page("hidden");
        await wait(60_000);
        await page("visible");
        await wait(3_000);
        expect(says()).toBe("Connected again");
        await wait(1_500);
        expect(line()).toBeNull();
        expect(read).toEqual(["polite: No connection", "polite: Connected again"]);
    });
});

describe("delay", () => {
    it("Infinity never tells", async () => {
        render(ConnectionStatus, { online: false, delay: Infinity });
        await wait(600_000);
        expect(line()).toBeNull();
    });

    it("longer than a browser's timer can hold is not told at once", async () => {
        render(ConnectionStatus, { online: false, delay: 2 ** 31 + 1 });
        // Node's timers do as a browser's: 1ms in place of what does not fit.
        await wait(5_000);
        expect(line()).toBeNull();
    });
});

describe("the app says it", () => {
    it("online={false} is a loss with the browser online, and true is none with it offline", async () => {
        const { rerender } = render(ConnectionStatus, { online: false });
        await wait(3_100);
        expect(says()).toBe("No connection");
        await rerender({ online: true });
        expect(says()).toBe("Connected again");
        await browser(false);
        await wait(10_000);
        expect(line()).toBeNull();
    });

    it("undefined hands the question back to the browser", async () => {
        const { rerender } = render(ConnectionStatus, { online: true, delay: 100 });
        await browser(false);
        await wait(1_000);
        expect(line()).toBeNull();
        await rerender({ online: undefined });
        await wait(200);
        expect(says()).toBe("No connection");
    });
});

describe("words and attributes", () => {
    it("takes its own words, and a new language while it shows is drawn and not read again", async () => {
        const { rerender } = render(ConnectionStatus, { online: false, delay: 0, strings: { lost: "Ingen anslutning" } });
        await wait(500);
        expect(says()).toBe("Ingen anslutning");
        await rerender({ strings: { lost: "Keine Verbindung" } });
        await wait(500);
        expect(says()).toBe("Keine Verbindung");
        expect(read).toEqual(["polite: Ingen anslutning"]);
    });

    it("puts other attributes and the class on the line, and stops with the component", async () => {
        const { unmount } = render(ConnectionStatus, { online: false, class: "top-0", id: "net", "data-testid": "line" } as never);
        await wait(3_100);
        expect(line()!.id).toBe("net");
        expect(line()!.className).toContain("top-0");
        expect(line()!.className).not.toContain("top-[");
        unmount();
        render(ConnectionStatus, { online: false }).unmount();
        await wait(500);
        read = [];
        await wait(10_000);
        expect(read).toEqual([]);
    });
});
