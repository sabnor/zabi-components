// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Pagination from "../src/components/molecules/Pagination.svelte";
import PaginationHarness from "./fixtures/PaginationHarness.svelte";

/**
 * Compiled for the server, with no `document`. The shared Vitest config
 * resolves `svelte` with the `browser` condition, so the server runtime is
 * named by path.
 *
 * The row that leaves the server is the whole component: a landmark, a list
 * of real links when there is an `href`, and nothing that needs script to be
 * right.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("Pagination on the server", () => {
    it("renders the landmark, the list and the current page", () => {
        expect(typeof document).toBe("undefined");
        const { body } = renderOnServer(PaginationHarness, { props: { initial: 5, pageCount: 10 } });

        expect(body).toMatch(/<nav[^>]*aria-label="Pagination"/);
        expect(body.match(/<ul/g)).toHaveLength(1);
        expect(body.match(/aria-current="page"/g)).toHaveLength(1);
        expect(body).toMatch(/<button[^>]*aria-current="page"[^>]*data-page="5"|<button[^>]*data-page="5"[^>]*aria-current="page"/);
        expect(body).toContain('aria-label="Previous"');
        expect(body).toContain('aria-label="Next"');
        expect(body).toContain('aria-label="Page 5"');
        expect(body.match(/data-pagination-gap/g)).toHaveLength(2);
        expect(body).toMatch(/<span[^>]*role="status"[^>]*><\/span>/);
    });

    it("renders real links with an href, which work without JavaScript", () => {
        const { body } = renderOnServer(PaginationHarness, {
            props: { initial: 5, pageCount: 10, href: (n: number) => `/orders?page=${n}` },
        });
        // The harness has buttons of its own, outside the nav.
        const row = /<nav[\s\S]*<\/nav>/.exec(body)?.[0] ?? "";
        expect(row).not.toContain("<button");
        expect(row.match(/<a /g)).toHaveLength(7);
        expect(body).toContain('href="/orders?page=6"');
        expect(body).toContain('href="/orders?page=4"');
        // Previous and Next point at the neighbours of the current page.
        expect(body).toMatch(/<a[^>]*href="\/orders\?page=4"[^>]*aria-label="Previous"|<a[^>]*aria-label="Previous"[^>]*href="\/orders\?page=4"/);
    });

    it("leaves the unavailable end without an address", () => {
        const { body } = renderOnServer(PaginationHarness, {
            props: { initial: 1, pageCount: 10, href: (n: number) => `/orders?page=${n}` },
        });
        expect(body).not.toContain('href="/orders?page=0"');
        const previous = /<a[^>]*aria-label="Previous"[^>]*>/.exec(body)?.[0] ?? "";
        expect(previous).not.toContain("href=");
        expect(previous).toContain('aria-disabled="true"');
    });

    it("mirrors the arrows by class, so it is right before any script runs", () => {
        const { body } = renderOnServer(PaginationHarness, { props: { initial: 5, pageCount: 10 } });
        expect(body.match(/rtl:rotate-180/g)).toHaveLength(2);
    });

    it("shows an out-of-range page as the nearest one", () => {
        const { body } = renderOnServer(Pagination, { props: { pageCount: 10, page: 99 } });
        expect(body).toMatch(/data-page="10"/);
        expect(/aria-current="page"[^>]*data-page="(\d+)"|data-page="(\d+)"[^>]*aria-current="page"/.exec(body)?.slice(1).find(Boolean)).toBe("10");
    });

    it("renders nothing for fewer than 2 pages, and does not throw for odd totals", () => {
        for (const pageCount of [0, 1, -1, NaN, Infinity]) {
            const { body } = renderOnServer(Pagination, { props: { pageCount, page: 1 } });
            expect(body, String(pageCount)).not.toContain("<nav");
        }
        const large = renderOnServer(Pagination, { props: { pageCount: 1e15, page: 7 } }).body;
        expect(large.match(/data-page=/g)).toHaveLength(5);
    });

    it("reads the strings it is given", () => {
        const { body } = renderOnServer(PaginationHarness, {
            props: {
                initial: 2,
                pageCount: 5,
                strings: { label: "Sidor", previous: "Föregående", next: "Nästa", pageLabel: (n: number) => `Sida ${n}` },
            },
        });
        expect(body).toContain('aria-label="Sidor"');
        expect(body).toContain('aria-label="Föregående"');
        expect(body).toContain('aria-label="Sida 2"');
    });
});
