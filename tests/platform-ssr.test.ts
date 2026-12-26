// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import PlatformHarness from "./fixtures/PlatformHarness.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const render = (props: Record<string, unknown>) =>
    renderOnServer(PlatformHarness, { props: props as never })
        .body.replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\bs\d+\b|(?<=-)ssr-?\w+/g, "id")
        .trim();

describe("ZabiPlatformProvider on the server", () => {
    it("sends the same page with the functions as without, and calls none of them", () => {
        expect(typeof document).toBe("undefined");
        const platform = { haptic: vi.fn(), copy: vi.fn(), openLink: vi.fn() };
        expect(render({ platform })).toBe(render({}));
        for (const fn of Object.values(platform)) expect(fn).not.toHaveBeenCalled();
    });
});
