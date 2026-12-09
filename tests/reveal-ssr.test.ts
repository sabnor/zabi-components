// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Card from "../src/components/atoms/Card.svelte";
import { reveal, watchReveals } from "../src/components/util/reveal";

vi.mock("svelte", () => import("../node_modules/svelte/src/index-server.js"));

const html = (props: Record<string, unknown>) => renderOnServer(Card, { props }).body;

/**
 * The motion is CSS that reads attributes, so they must be in the server's
 * markup: the reveal runs from the first paint, before (and without) scripts.
 */
describe("Card reveal on the server", () => {
    it("is off by default", () => {
        const body = html({});
        expect(body).not.toContain("data-reveal");
        expect(body).not.toContain("data-entrance");
        expect(body).not.toContain("--zabi-reveal-index");
    });

    it("reveal is a scroll reveal, rise when true", () => {
        expect(typeof document).toBe("undefined");
        expect(html({ reveal: true })).toMatch(/<div\b[^>]*data-reveal="rise"/);
        expect(html({ reveal: "fade" })).toMatch(/data-reveal="fade"/);
        expect(html({ reveal: "scale" })).toMatch(/data-reveal="scale"/);
    });

    it("revealOn load is an entrance, not a scroll reveal", () => {
        const body = html({ reveal: "fade", revealOn: "load" });
        expect(body).toMatch(/data-entrance="fade"/);
        expect(body).not.toContain("data-reveal");
    });

    it("revealIndex is a stagger in the style, before the app's own style", () => {
        const body = html({ reveal: true, revealIndex: 2, style: "color: red" });
        expect(body).toMatch(/style="--zabi-reveal-index: 2; color: red"/);
        // Without a reveal the index means nothing and is left out.
        expect(html({ revealIndex: 2 })).not.toContain("--zabi-reveal-index");
        // 0 is the default, so it is not written.
        expect(html({ reveal: true, revealIndex: 0 })).not.toContain("--zabi-reveal-index");
    });

    it("works on a link card and a button card", () => {
        expect(html({ reveal: true, href: "/x" })).toMatch(/<a\b[^>]*data-reveal="rise"/);
        expect(html({ reveal: "scale", type: "button" })).toMatch(/<button\b[^>]*data-reveal="scale"/);
    });

    it("an effect it does not know is no reveal", () => {
        expect(html({ reveal: "spin" })).not.toContain("data-reveal");
        expect(html({ reveal: false })).not.toContain("data-reveal");
    });

    it("the script half is safe to import and call on the server", () => {
        expect(() => watchReveals()()).not.toThrow();
        expect(typeof reveal).toBe("function");
    });
});
