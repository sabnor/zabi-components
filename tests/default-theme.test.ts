// The default theme of 10.0: neutral buttons, and the brand on what is chosen.
import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import TopNavbar from "../src/components/organisms/TopNavbar.svelte";
import { readThemeMaps, resolveTokenColor } from "../scripts/resolve-tokens.js";

const css = readFileSync("src/app.css", "utf8");
const maps = readThemeMaps(css);
const light: Record<string, string> = maps.light;
const dark: Record<string, string> = { ...maps.light, ...maps.darkOnly };

/** The rule both guides give for brand buttons without the generator. */
function documentedRule(file: string): Record<string, string> {
    const text = readFileSync(file, "utf8");
    const rule = /:root,\n\.dark,\n\[data-theme="dark"\],\n\[data-theme="auto"\],\n\.zabi-theme-scope,\n\.zabi-theme-scope\.dark,\n\.zabi-theme-scope\[data-theme\] \{\n([^}]*)\}/.exec(text);
    if (!rule) throw new Error(`${file} does not have the rule`);
    return Object.fromEntries([...rule[1].matchAll(/(--[\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]));
}

describe("the default theme", () => {
    it("has no colour in the primary button, and the brand in the solid brand fill", () => {
        for (const map of [light, dark]) {
            const ink = resolveTokenColor(map, "--color-action-primary")!;
            const [r, g, b] = [1, 3, 5].map((at) => parseInt(ink.slice(at, at + 2), 16));
            expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(4);
            expect(resolveTokenColor(map, "--color-brand-solid")).toBe(light["--zabi-brand-600"]);
        }
    });

    it.each(["THEMING.md", "docs/MIGRATING-10.md"])("%s: the rule for brand buttons gives the brand fill in both modes", (file) => {
        const rule = documentedRule(file);
        for (const map of [light, dark]) {
            const themed = { ...map, ...rule };
            for (const step of ["", "-hover", "-active"]) {
                expect(resolveTokenColor(themed, `--color-action-primary${step}`)).toBe(resolveTokenColor(map, `--color-brand-solid${step}`));
            }
            expect(resolveTokenColor(themed, "--color-action-primary-text")).toBe(resolveTokenColor(map, "--color-on-brand"));
        }
    });

    it("gives a brand block its fill, also as it was written before 10.0", () => {
        expect(css).toMatch(/\.bg-brand-solid,\n\.bg-action-primary:is\(\.on-brand, \.text-on-brand\):not\(:disabled\) \{\n\s*background-color: var\(--color-brand-solid\);/);
    });
});

describe("TopNavbar logo", () => {
    const logo = createRawSnippet(() => ({ render: () => `<svg data-testid="logo"></svg>` }));

    it("draws the logo and keeps the name for a screen reader", () => {
        render(TopNavbar, { props: { brand: "Acme", brandHref: "/", logo } });
        const link = screen.getByRole("link", { name: "Acme" });
        expect(link.querySelector("[data-testid=logo]")).not.toBeNull();
        expect(screen.getByText("Acme").classList.contains("sr-only")).toBe(true);
    });

    it("draws the name without one", () => {
        render(TopNavbar, { props: { brand: "Acme" } });
        expect(screen.getByText("Acme").classList.contains("sr-only")).toBe(false);
    });
});
