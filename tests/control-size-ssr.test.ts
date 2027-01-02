// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import ControlSizeHarness from "./fixtures/ControlSizeHarness.svelte";

/** The size is Svelte context, so it is in the first byte and belongs to the render it was given to. */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

/** The ids are counted over all renders of a server, so they are taken out: `input-ssr-12` and Svelte's own `s12`. */
const render = (props: Record<string, unknown>) =>
    renderOnServer(ControlSizeHarness, { props: props as never })
        .body.replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\bs\d+\b|(?<=-)ssr-?\w+/g, "id")
        .trim();

describe("ZabiSizeProvider on the server", () => {
    it("sends each control as its own size would", () => {
        expect(typeof document).toBe("undefined");
        const [stays, follows] = [/<div data-stays[\s\S]*$/, /<div data-follows[\s\S]*(?=<div data-stays)/].map(
            (part) => (props: Record<string, unknown>) => render(props).match(part)![0],
        );
        for (const size of ["sm", "lg"]) {
            expect(follows({ provider: size })).toBe(follows({ own: size }));
            expect(follows({ provider: size })).not.toBe(follows({}));
            expect(stays({ provider: size })).toBe(stays({}));
        }
        expect(render({ provider: "md" })).toBe(render({}));
    });

    it("one render's size is not another's, and an inner one wins", () => {
        const large = render({ kind: "nested", provider: "lg", inner: "sm" });
        expect(large).toMatch(/min-h-12[^>]*data-testid="outer"|data-testid="outer"[^>]*min-h-12/);
        expect(large).toMatch(/min-h-8[^>]*data-testid="inner"|data-testid="inner"[^>]*min-h-8/);
        expect(render({})).toBe(render({ own: "md" }));
    });
});
