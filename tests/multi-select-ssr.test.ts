// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import MultiSelect from "../src/components/molecules/MultiSelect.svelte";

vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const options = [
    { value: "sto", label: "Stockholm" },
    { value: "got", label: "Göteborg" },
];

describe("MultiSelect on the server", () => {
    it("renders a closed combobox with its label, chips and live region", () => {
        expect(typeof document).toBe("undefined");
        const { body } = renderOnServer(MultiSelect, { props: { label: "Cities", options, value: ["got"] } });
        expect(body).toMatch(/<input[^>]*role="combobox"/);
        expect(body).toMatch(/aria-expanded="false"/);
        expect(body).toContain("Cities");
        expect(body).toContain("Göteborg");
        expect(body).toContain('aria-label="Remove Göteborg"');
        expect(body).toContain('aria-live="polite"');
        expect(body).not.toContain('role="listbox"');
    });

    it("renders a hidden input per value, so a form works before the page has run", () => {
        const { body } = renderOnServer(MultiSelect, { props: { label: "Cities", options, value: ["sto", "got"], name: "city" } });
        expect(body.match(/<input[^>]*type="hidden"[^>]*>/g)).toHaveLength(2);
        expect(body).toMatch(/name="city"[^>]*value="sto"|value="sto"[^>]*name="city"/);
    });

    it("renders required natively, and no chips for an empty choice", () => {
        const { body } = renderOnServer(MultiSelect, { props: { label: "Cities", options, required: true } });
        expect(body).toMatch(/<input[^>]*role="combobox"[^>]*required|<input[^>]*required[^>]*role="combobox"/);
        expect(body).not.toContain("data-multi-select-chip");
    });

    it("renders with no value given", () => {
        const { body } = renderOnServer(MultiSelect, { props: { label: "Cities", options } });
        expect(body).toContain("Cities");
    });
});
