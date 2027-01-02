// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import SlideUpPortalHarness from "./fixtures/SlideUpPortalHarness.svelte";

/**
 * Compiled for the server, with no `document`: the portal is an action, and
 * actions do not run here. An open SlideUp is in the markup where it was
 * written, whatever `portal` says, and the browser moves it to `<body>` when
 * it mounts.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

/** Ids are generated per render: take them out before comparing. */
const neutral = (body: string) =>
    body.replace(/(id|for|aria-controls|aria-labelledby|aria-describedby)="[^"]*-ssr-\d+"/g, '$1=""');

const render = (portal: boolean | undefined, initialOpen: boolean) =>
    neutral(renderOnServer(SlideUpPortalHarness, { props: { portal, initialOpen } }).body);

describe("SlideUp portal on the server", () => {
    it("renders nothing for a closed sheet", () => {
        expect(typeof document).toBe("undefined");
        const body = render(undefined, false);
        expect(body).not.toContain('role="dialog"');
        expect(body).toContain('data-testid="opener"');
    });

    it("renders an open sheet in place, without touching document, and the same for every portal value", () => {
        const byDefault = render(undefined, true);
        expect(byDefault).toContain('role="dialog"');
        expect(byDefault).toContain('aria-modal="true"');
        expect(byDefault).toContain("Filters");
        // In place: inside the host, after the opener.
        expect(byDefault.indexOf('role="dialog"')).toBeGreaterThan(byDefault.indexOf('data-testid="opener"'));
        expect(byDefault).toBe(render(true, true));
        expect(byDefault).toBe(render(false, true));
        // `portal` is not an attribute of the panel.
        expect(byDefault).not.toMatch(/\sportal(=|\s|>)/);
    });
});
