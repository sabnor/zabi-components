// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import CommandPalette from "../src/components/molecules/CommandPalette.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const items = [
    { id: "new", label: "New trip", group: "Trips", hint: "N" },
    { id: "settings", label: "Settings", group: "Pages", href: "/settings" },
    { id: "sign-out", label: "Sign out", disabled: true },
];

describe("CommandPalette on the server", () => {
    it("renders nothing while it is closed, with a shortcut or without", () => {
        expect(typeof document).toBe("undefined");
        expect(renderOnServer(CommandPalette, { props: { items } }).body).not.toContain("dialog");
        expect(renderOnServer(CommandPalette, { props: { items, shortcut: "mod+k" } }).body).not.toContain("dialog");
        expect(renderOnServer(CommandPalette, { props: { items, open: undefined, query: undefined } }).body).not.toContain("combobox");
    });

    it("open, it is the dialog with the field, the groups and the commands", () => {
        const { body } = renderOnServer(CommandPalette, { props: { items, open: true } });
        expect(body).toMatch(/role="dialog"[^>]*aria-modal="true"/);
        expect(body).toContain('aria-label="Command palette"');
        expect(body).toMatch(/<input[^>]*role="combobox"/);
        expect(body).toMatch(/<input[^>]*aria-expanded="true"/);
        expect(body).toMatch(/role="listbox"/);
        expect(body.match(/role="group"/g)).toHaveLength(2);
        expect(body.match(/role="option"/g)).toHaveLength(3);
        expect(body).toMatch(/<a[^>]*href="\/settings"[^>]*role="option"|<a[^>]*role="option"[^>]*href="\/settings"/);
        // The live region starts empty: it speaks once the page runs and the list has been still.
        expect(body).toMatch(/aria-live="polite"[^>]*>\s*<\/span>/);
        expect(body).not.toContain("3 commands");
        // On the server `auto` is the dialog, as Modal's is.
        expect(body).not.toContain('data-modal-presentation="sheet"');
    });

    it("open with a text, it lists what the text matches", () => {
        const { body } = renderOnServer(CommandPalette, { props: { items, open: true, query: "sett" } });
        expect(body.match(/role="option"/g)).toHaveLength(1);
        expect(body).toContain("Settings");
        expect(body).not.toContain("New trip");
    });
});
