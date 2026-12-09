// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import CodeField from "../src/components/atoms/CodeField.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("CodeField (server render)", () => {
    it("is one named input that posts its value by name, with no boxes drawn until the page is interactive", () => {
        const { body } = renderOnServer(CodeField, { props: { name: "code", value: "123" } });
        expect(body.match(/<input/g)).toHaveLength(1);
        expect(body).toMatch(/<input[^>]*name="code"/);
        expect(body).toMatch(/<input[^>]*value="123"/);
        expect(body).toMatch(/<input[^>]*autocomplete="one-time-code"/);
        expect(body).toMatch(/<input[^>]*inputmode="numeric"/);
        expect(body).toMatch(/<label[^>]*for="([^"]+)"[^>]*>\s*Verification code/);
        expect(body).toContain("6 digits");
        // Typing is visible without scripts: the input is not the transparent layer yet.
        expect(body).not.toContain("text-transparent");
        expect(body).not.toContain("data-code-cell");
    });

    it("renders the error, hint and attributes the same as Input", () => {
        const { body } = renderOnServer(CodeField, {
            props: { error: "Wrong code", hint: "Six digits", required: true, disabled: true, readonly: true },
        });
        expect(body).toMatch(/<input[^>]*aria-invalid="true"/);
        expect(body).toMatch(/<input[^>]*aria-required="true"/);
        expect(body).toMatch(/<input[^>]*disabled/);
        expect(body).toMatch(/<input[^>]*readonly/);
        expect(body).toContain('role="alert"');
        expect(body).toContain("Wrong code");
        expect(body).toContain("Six digits");
    });

    it("renders a grouped, compact field as the same plain input, still posting one run of digits", () => {
        const { body } = renderOnServer(CodeField, {
            props: { name: "code", length: 8, groups: 4, size: "sm", value: "1234" },
        });
        expect(body.match(/<input/g)).toHaveLength(1);
        expect(body).toMatch(/<input[^>]*name="code"/);
        expect(body).toMatch(/<input[^>]*value="1234"/);
        expect(body).toContain("h-11");
        expect(body).toContain("8 digits");
        expect(body).not.toContain("data-code-group");
    });
});
