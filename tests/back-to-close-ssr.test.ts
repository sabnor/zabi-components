// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import BackToCloseHarness from "./fixtures/BackToCloseHarness.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("createBackToClose on the server", () => {
    it("starts closed, and asks the router for nothing", () => {
        const push = vi.fn();
        const { body } = renderOnServer(BackToCloseHarness, { props: { push } });
        expect(typeof window).toBe("undefined");
        expect(body).toContain("- -");
        expect(body).not.toContain('role="dialog"');
        expect(push).not.toHaveBeenCalled();
    });
});
