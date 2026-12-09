// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Breadcrumbs from "../src/components/molecules/Breadcrumbs.svelte";

/**
 * Compiled for the server, with no `document`: the trail that leaves the
 * server is the whole component, links and all, and works without script.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const trail = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "Clothes", href: "/shop/clothes" },
    { label: "Jackets", href: "/shop/clothes/jackets" },
    { label: "Parkas" },
];

describe("Breadcrumbs on the server", () => {
    it("renders the landmark, the ordered list, real links and the current page", () => {
        expect(typeof document).toBe("undefined");
        const { body } = renderOnServer(Breadcrumbs, { props: { items: trail } });
        expect(body).toMatch(/<nav[^>]*aria-label="Breadcrumb"/);
        expect(body.match(/<ol/g)).toHaveLength(1);
        expect(body.match(/<li/g)).toHaveLength(5);
        expect(body.match(/<a /g)).toHaveLength(4);
        expect(body).toContain('href="/shop/clothes"');
        expect(body.match(/aria-current="page"/g)).toHaveLength(1);
        expect(body).toMatch(/<span[^>]*aria-current="page"/);
        expect(body).not.toContain("<button");
    });

    it("marks the separators decorative and mirrored by class, so it is right before any script runs", () => {
        const { body } = renderOnServer(Breadcrumbs, { props: { items: trail } });
        expect(body.match(/data-breadcrumb-separator/g)).toHaveLength(4);
        expect(body.match(/aria-hidden="true"/g)!.length).toBeGreaterThanOrEqual(4);
        expect(body.match(/rtl:rotate-180/g)).toHaveLength(4);
    });

    it("renders the collapsed trail with its button", () => {
        const { body } = renderOnServer(Breadcrumbs, { props: { items: trail, maxItems: 3 } });
        expect(body).toMatch(/<button[^>]*aria-label="Show all levels, 3 hidden"/);
        expect(body).not.toContain("Shop");
        expect(body).toContain("Home");
        expect(body).toContain("Parkas");
    });

    it("reads the strings it is given, and renders nothing for an empty trail", () => {
        const { body } = renderOnServer(Breadcrumbs, { props: { items: trail, strings: { label: "Sökväg" } } });
        expect(body).toContain('aria-label="Sökväg"');
        expect(renderOnServer(Breadcrumbs, { props: { items: [] } }).body).not.toContain("<nav");
    });
});
