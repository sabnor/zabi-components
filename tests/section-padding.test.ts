import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Section from "../src/components/molecules/Section.svelte";

afterEach(cleanup);

function parts(props: Record<string, unknown>) {
    const { container } = render(Section, { props: { title: "T", ...props } });
    const section = container.querySelector("section")!;
    const inner = section.querySelector("section > div > div")!;
    return { section, inner };
}

describe("Section padding", () => {
    it('padding="none" removes only the vertical padding and keeps the gutter (as in 9.0)', () => {
        const { section, inner } = parts({ padding: "none" });
        expect(section.className).not.toMatch(/\bpy-/);
        expect(inner.className).toContain("px-4 sm:px-6 lg:px-8");
    });

    it('padding="flush" removes the vertical and the horizontal padding', () => {
        const { section, inner } = parts({ padding: "flush" });
        expect(section.className).not.toMatch(/\bpy-/);
        expect(inner.className).not.toMatch(/\bpx-|sm:px-|lg:px-/);
    });

    it.each(["sm", "md", "lg", "xl"] as const)('padding="%s" keeps the horizontal padding', (padding) => {
        const { inner } = parts({ padding });
        expect(inner.className).toContain("px-4 sm:px-6 lg:px-8");
    });

    it("keeps the default padding when none is given", () => {
        const { section, inner } = parts({});
        expect(section.className).toContain("py-16");
        expect(inner.className).toContain("px-4");
    });

    it('still centres the text with padding="flush"', () => {
        const { inner } = parts({ padding: "flush", centered: true });
        expect(inner.className).toContain("text-center");
    });
});
