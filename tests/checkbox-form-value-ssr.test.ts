// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Checkbox from "../src/components/atoms/Checkbox.svelte";

// The shared Vitest config resolves `svelte` with the `browser` condition, so the server runtime is named by path.
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const input = (props: Record<string, unknown>) => /<input\b.*?\/>/s.exec(renderOnServer(Checkbox as never, { props: props as never }).body)![0];

describe("Checkbox in the markup of the server", () => {
    it("has the value on when none is given: a form posted without scripts sends it", () => {
        expect(input({ name: "terms", label: "Terms" })).toContain('value="on"');
    });

    it("keeps a value of its own", () => {
        expect(input({ name: "plan", value: "pro", label: "Pro" })).toContain('value="pro"');
    });
});
