// @vitest-environment node
import { createRawSnippet } from "svelte";
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Heading from "../src/components/atoms/Heading.svelte";
import Text from "../src/components/atoms/Text.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const children = createRawSnippet(() => ({ render: () => "<b>Bo Ek</b>" }));

describe("fit on the server", () => {
    it("renders the full size and the text once", () => {
        const { body } = renderOnServer(Heading, { props: { level: 2, size: 1, text: "Bo Ek", fit: true } });
        expect(body).toContain("text-4xl");
        expect(body).toContain("leading-10");
        expect(body.match(/Bo Ek/g)).toHaveLength(1);
        // Neither the mark of a stepped-down text nor a size of its own.
        expect(body).not.toMatch(/\sdata-fitted(?=[\s=>])/);
        expect(body).not.toContain("style=");
    });

    it("renders the same with a kept line height: there is nothing to keep yet", () => {
        const { body } = renderOnServer(Heading, { props: { text: "Bo Ek", fit: true } });
        expect(renderOnServer(Heading, { props: { text: "Bo Ek", fit: { keepLineHeight: true } } }).body).toBe(body);
    });

    it("renders the full size with `min` and `lines` too, and only `lines` adds classes", () => {
        const body = (fit: object | boolean) => renderOnServer(Heading, { props: { text: "Bo Ek", fit } as never }).body;
        expect(body({ min: "1rem" })).toBe(body(true));
        expect(body({ lines: 1 })).toBe(body(true));
        const lines = body({ min: "1rem", lines: 2 });
        expect(lines).toContain("data-fit-lines:");
        expect(lines).toContain("text-4xl");
        expect(lines).not.toMatch(/\sdata-fit[a-z-]*(?=[\s=>])/);
        expect(lines).not.toContain("style=");
        expect(body(true)).not.toContain("data-fit-lines");
    });

    it("changes no markup without it", () => {
        for (const props of [{ text: "x" }, { text: "x", variant: "display", fluid: true }]) {
            const { body } = renderOnServer(Heading, { props });
            expect(renderOnServer(Heading, { props: { ...props, fit: false } }).body).toBe(body);
            expect(body).not.toContain("fit");
        }
        expect(renderOnServer(Text, { props: { children } }).body).not.toContain("fit");
    });

    it("gives a span a box to fit in, and leaves the display of the others", () => {
        const classes = (as: "p" | "span" | "div") => renderOnServer(Text, { props: { as, fit: true, children } }).body;
        expect(classes("span")).toContain("inline-block");
        expect(classes("p")).not.toContain("inline-block");
        expect(classes("div")).not.toContain("inline-block");
    });
});
