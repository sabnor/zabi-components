// @vitest-environment node
import { render } from "svelte/server";
import { describe, expect, it, vi } from "vitest";
import NavigationMenuLink from "../src/components/molecules/NavigationMenuLink.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("NavigationMenuLink", () => {
    it.each([false, true])("puts class on the element, over its own (asChild: %s)", (asChild) => {
        const { body } = render(NavigationMenuLink, { props: { href: "/a", asChild, class: "flex items-center" } });
        const classes = /class="([^"]*)"/.exec(body)![1].split(" ");
        expect(classes).toEqual(expect.arrayContaining(["flex", "items-center", "rounded-control"]));
        expect(classes).not.toContain("block");
        expect(body).not.toContain("{className}");
    });
});
