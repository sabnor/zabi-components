// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import TableSelectionHarness from "./fixtures/TableSelectionHarness.svelte";

/**
 * Compiled for the server, with no `document`: the selection parts, the
 * stacked table's roles and the bar's focus handling must not reach for one
 * while rendering. The shared Vitest config resolves `svelte` with the
 * `browser` condition, so the server runtime is named by path.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("table selection on the server", () => {
    it("renders the boxes with a name each, and the bar with its count, without a DOM", () => {
        expect(typeof document).toBe("undefined");
        const { body } = renderOnServer(TableSelectionHarness, { props: { initial: ["a", "b"], stacked: "sm" } });
        for (const name of ["Select all rows", "Select Ada", "Select Bo", "Select Cia", "Select Dan"]) {
            expect(body).toContain(name);
        }
        const host = /<div[^>]*data-testid="bar"[^>]*>/.exec(body)?.[0] ?? "";
        expect(host).toContain('role="region"');
        expect(host).toContain('aria-label="Actions for selected rows"');
        expect(body).toMatch(/<p[^>]*role="status"[^>]*>\s*2 rows selected\s*<\/p>/);
        expect(body).toContain("Clear selection");
    });

    it("renders an empty host with a silent status while nothing is selected", () => {
        const { body } = renderOnServer(TableSelectionHarness, {});
        const host = /<div[^>]*data-testid="bar"[^>]*>/.exec(body)?.[0] ?? "";
        expect(host).not.toContain('role="region"');
        expect(body).toMatch(/<p[^>]*role="status"[^>]*>\s*<\/p>/);
        expect(body).not.toContain("Clear selection");
    });

    it("ticks a selected row's box and leaves the disabled one off the tab order", () => {
        const { body } = renderOnServer(TableSelectionHarness, { props: { initial: ["a"] } });
        const boxes = body.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
        expect(boxes.length).toBe(5);
        expect(boxes[1]).toContain("checked");
        expect(boxes[3]).toContain("disabled");
    });

    it("says nothing a plain table would not say, for a row of a table", () => {
        const { body } = renderOnServer(TableSelectionHarness, {});
        expect(body).not.toContain("aria-selected");
        expect(body).toContain("table-select-cell");
    });
});
