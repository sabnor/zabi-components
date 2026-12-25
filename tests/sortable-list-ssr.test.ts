// @vitest-environment node
import { createRawSnippet } from "svelte";
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import SortableList from "../src/components/molecules/SortableList.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

type Song = { id: string };
const item = createRawSnippet<[Song, { held: boolean }]>((song, row) => ({
    render: () => `<span data-held="${row().held}">${song().id}</span>`,
}));

/** The ids are numbered per render. */
const html = (props: Record<string, unknown> = {}) =>
    renderOnServer(SortableList as never, {
        props: { items: [{ id: "a" }, { id: "b" }], getKey: (song: Song) => song.id, getLabel: (song: Song) => song.id, item, ...props } as never,
    }).body.replace(/sortable-list-help-[\w-]+/g, "help");
const buttons = (body: string) => body.match(/<button\b(?:[^>"]|"[^"]*")*>/g)!;

describe("SortableList on the server", () => {
    it("draws the 32px controls, 44px on a touch screen, when no size is given", () => {
        expect(html({ controlSize: "sm", unavailable: false })).toBe(html());
        for (const button of buttons(html())) {
            expect(button).toContain(
                'class="focus-ring focus-ring--muted flex size-8 pointer-coarse:min-h-11 pointer-coarse:min-w-11 shrink-0 items-center',
            );
            expect(button).not.toContain("aria-disabled");
        }
        expect(html()).toContain('class="min-w-0 flex-1 pointer-coarse:mt-1.5"');
    });

    it.each([
        ["md", "size-10 pointer-coarse:min-h-11 pointer-coarse:min-w-11"],
        ["lg", "size-12"],
    ])("draws the shared %s size", (controlSize, box) => {
        const drawn = buttons(html({ controlSize }));
        expect(drawn).toHaveLength(6);
        for (const button of drawn) expect(button).toContain(`flex ${box} shrink-0`);
    });

    it("is aria-disabled and not disabled while unavailable", () => {
        const body = html({ unavailable: true });
        expect(body.match(/aria-disabled="true"/g)).toHaveLength(6);
        // Only the two at the ends of the list, as always.
        expect(buttons(body).filter((button) => /\sdisabled(=|\s|>)/.test(button))).toHaveLength(2);
        expect(body.match(/data-held="true"/g)).toHaveLength(2);
        expect(body).not.toContain("aria-busy");
    });
});
