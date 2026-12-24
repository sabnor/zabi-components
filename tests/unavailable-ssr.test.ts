// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Button from "../src/components/atoms/Button.svelte";
import IconButton from "../src/components/atoms/IconButton.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const opening = (component: unknown, props: Record<string, unknown>) =>
    /<(?:a|button)\b(?:[^>"]|"[^"]*")*>/.exec(renderOnServer(component as never, { props: props as never }).body)![0];

describe.each([
    ["Button", Button, { text: "Start" }],
    ["IconButton", IconButton, { label: "Start" }],
] as const)("%s unavailable on the server", (_name, component, props) => {
    it("is aria-disabled and not disabled", () => {
        const button = opening(component, { ...props, unavailable: true });
        expect(button).toContain('aria-disabled="true"');
        expect(button).not.toMatch(/\sdisabled(=|\s|>)/);
        expect(button).not.toContain("aria-busy");
    });

    it("a link is a Tab stop without an address", () => {
        const link = opening(component, { ...props, href: "/next", unavailable: true });
        expect(link).toContain('tabindex="0"');
        expect(link).toContain('role="link"');
        expect(link).not.toContain("href=");
    });
});
