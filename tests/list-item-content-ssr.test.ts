// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import ListItem from "../src/components/atoms/ListItem.svelte";
import Harness from "./fixtures/ListItemContentHarness.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const draw = (component: unknown, props: Record<string, unknown>) =>
    renderOnServer(component as never, { props: props as never }).body.replace(/<!--.*?-->/g, "");

describe("ListItem with markup of its own on the server", () => {
    it("the markup is inside the link, in place of the plain text", () => {
        const body = draw(Harness, { kind: "link" });
        const link = /<a\b[^>]*>.*<\/a>/s.exec(body)![0];
        expect(link).toContain('<bdi translate="no">Mira</bdi> sent a photo');
        expect(link).toContain("<strong>2 new</strong> today");
        expect(link).not.toContain("Plain label");
    });

    it("without it the label and the description are the plain texts, and a row with neither has one line", () => {
        const both = draw(ListItem, { item: { id: "a", label: "Invoice", description: "Net 30" } });
        expect(both).toMatch(/font-medium">Invoice<\/span>/);
        expect(both).toMatch(/text-description"[^>]*>Net 30<\/span>/);
        expect(draw(ListItem, { item: { id: "a", label: "Invoice" } })).not.toContain("text-description");
    });
});
