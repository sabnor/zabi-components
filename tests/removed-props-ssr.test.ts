// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import Card from "../src/components/atoms/Card.svelte";
import Page from "../src/components/molecules/Page.svelte";
import SidebarShell from "../src/components/organisms/SidebarShell.svelte";

/**
 * The removed names on the server, with no `document`: kept out of the HTML
 * and reported in the terminal of a dev server. The shared Vitest config
 * resolves `svelte` with the `browser` condition, so the server runtime is
 * named by path.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

afterEach(() => vi.restoreAllMocks());

const removalWarnings = (warn: { mock: { calls: unknown[][] } }) =>
    warn.mock.calls.map(([first]) => String(first)).filter((text) => text.includes("was removed in 10.0"));

describe("removed names on the server", () => {
    it("are not written as attributes, and are reported once", () => {
        expect(typeof document).toBe("undefined");
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const props = { className: "mine", ariaLabel: "Team", id: "kept" };
        const first = renderOnServer(Card, { props }).body;
        const second = renderOnServer(Card, { props }).body;

        for (const body of [first, second]) {
            expect(body).toContain('id="kept"');
            expect(body).not.toMatch(/classname|arialabel/i);
            expect(body).not.toContain("mine");
        }
        expect(removalWarnings(warn).sort()).toEqual([
            '[zabi-components] <Card>: "ariaLabel" was removed in 10.0. Use "aria-label".',
            '[zabi-components] <Card>: "className" was removed in 10.0. Use "class".',
        ]);
    });

    it("a component that spreads nothing unknown reports the name too", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const { body } = renderOnServer(Page, { props: { className: "mine" } });
        expect(body).not.toMatch(/classname|mine/i);
        expect(removalWarnings(warn)).toEqual(['[zabi-components] <Page>: "className" was removed in 10.0. Use "class".']);
    });

    it("the current names render as before and report nothing", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const { body } = renderOnServer(SidebarShell, { props: { class: "mine", "aria-label": "Site", open: false, id: "kept" } });
        expect(body).toContain('aria-label="Site"');
        expect(body).toContain("mine");
        expect(body).toContain('id="kept"');
        expect(removalWarnings(warn)).toEqual([]);
    });
});
