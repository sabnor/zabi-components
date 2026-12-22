// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import ModalPresentationHarness from "./fixtures/ModalPresentationHarness.svelte";

/**
 * G11. The server cannot know the screen, so `presentation="auto"` is the
 * dialog there, open or closed: the same markup as `dialog`, which the
 * browser's first render has to match. Only `sheet` is a sheet on the server.
 *
 * The markup of the open `auto` modal is kept in a file, and
 * `modal-presentation.test.ts` hydrates from it in jsdom. This test fails
 * when the file is not what the server renders now; run it with
 * `UPDATE_SSR_FIXTURE=1` to write it again.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const FIXTURE = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "fixtures/modal-presentation-auto-open.ssr.html",
);

/** Ids are generated per render: take them out before comparing. */
const neutral = (body: string) =>
    body.replace(/(id|for|aria-controls|aria-labelledby|aria-describedby)="[^"]*-ssr-\d+"/g, '$1=""');

const render = (presentation: "auto" | "dialog" | "sheet" | undefined, initialOpen: boolean) =>
    neutral(renderOnServer(ModalPresentationHarness, { props: { presentation, initialOpen } }).body);

describe("Modal presentation on the server", () => {
    it("closed, the markup is the same whatever the presentation", () => {
        expect(typeof document).toBe("undefined");
        expect(render("auto", false)).toBe(render("dialog", false));
        expect(render("sheet", false)).toBe(render("dialog", false));
        expect(render(undefined, false)).toBe(render("dialog", false));
        expect(render("dialog", false)).not.toContain('role="dialog"');
    });

    it("open, auto is the dialog: the same markup as dialog and as no presentation", () => {
        const dialog = render("dialog", true);
        expect(dialog).toContain('role="dialog"');
        expect(dialog).not.toContain("data-modal-presentation");
        expect(render("auto", true)).toBe(dialog);
        expect(render(undefined, true)).toBe(dialog);
    });

    it("open, sheet is a sheet on the server too, with the modal's name, content and footer", () => {
        const sheet = render("sheet", true);
        expect(sheet).toContain('data-modal-presentation="sheet"');
        expect(sheet).toContain('role="dialog"');
        expect(sheet).toContain('aria-modal="true"');
        expect(sheet).toContain("data-sheet-grip");
        expect(sheet).toContain("Rename trip");
        expect(sheet).toContain("The new name shows everywhere.");
        expect(sheet).toContain('data-testid="name"');
        expect(sheet).toContain('data-testid="save"');
        expect(sheet).toContain('data-kind="rename"');
        expect(sheet).toContain("extra-class");
    });

    it("portal is on by default, and the server renders the same markup for it as for portal={false}: in place", () => {
        const withPortal = (portal: boolean | undefined, presentation: "dialog" | "sheet") =>
            neutral(renderOnServer(ModalPresentationHarness, { props: { portal, presentation, initialOpen: true } }).body);
        for (const presentation of ["dialog", "sheet"] as const) {
            const byDefault = withPortal(undefined, presentation);
            // In place in the markup, after the opener; the browser moves it to body on mount.
            expect(byDefault.indexOf('role="dialog"')).toBeGreaterThan(byDefault.indexOf('data-testid="opener"'));
            expect(byDefault).toBe(withPortal(true, presentation));
            expect(byDefault).toBe(withPortal(false, presentation));
        }
    });

    it("the markup the hydration test starts from is what the server renders", () => {
        const now = render("auto", true);
        if (process.env.UPDATE_SSR_FIXTURE) fs.writeFileSync(FIXTURE, now);
        expect(fs.readFileSync(FIXTURE, "utf8")).toBe(now);
    });
});
