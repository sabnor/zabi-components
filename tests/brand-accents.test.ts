import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { resolveTokenColor } from "../scripts/resolve-tokens.js";

import {
    ACCENTS,
    applyAccent,
    generatedTheme,
    settingsCode,
    tokensFor,
} from "../src/lib/marketing/brand-accents";

const appCss = fs.readFileSync(
    path.join(
        path.dirname(fileURLToPath(import.meta.url)),
        "../src/app.css",
    ),
    "utf-8",
);

describe("the looks", () => {
    const looks = ACCENTS.filter((item) => item.id !== "default");

    it("the default sets nothing: the stylesheet decides", () => {
        expect(tokensFor("default", false)).toEqual({});
        expect(tokensFor("default", true)).toEqual({});
    });

    it.each(looks.map((item) => item.id))("%s changes more than colour", (id) => {
        const tokens = tokensFor(id, false);
        for (const name of ["--font-family-sans", "--radius-control", "--radius-container", "--radius-overlay", "--zabi-brand-600", "--zabi-base-500"]) {
            expect(tokens[name], name).toBeTruthy();
            expect(tokens[name], name).not.toBe(lightTokens[name]);
        }
        expect(generatedTheme(id)!.warnings).toEqual([]);
    });

    it("no two looks share a font or a corner", () => {
        for (const name of ["--font-family-sans", "--radius-control", "--radius-container"]) {
            expect(new Set(looks.map((item) => tokensFor(item.id, false)[name])).size, name).toBe(looks.length);
        }
    });

    it("prints every setting of a look", () => {
        const code = settingsCode("candy");
        expect(code).toMatch(/^createTheme\(\{\n  brand: "#d6247f",/);
        expect(code).toContain('"--zabi-button-radius": "9999px"');
        // It is code: what it says is what the look was made from.
        const read = new Function("createTheme", `return ${code.replace(/;$/, "")}`);
        expect(read((options: unknown) => options)).toEqual(generatedTheme("candy")!.options);
    });

    it("leaves nothing behind when another look, or the default, goes on", () => {
        const root = document.documentElement;
        applyAccent(root, "candy", false);
        expect(root.style.getPropertyValue("--zabi-button-radius")).toBe("9999px");
        applyAccent(root, "ledger", false);
        expect(root.style.getPropertyValue("--zabi-button-radius")).toBe("");
        expect(root.style.getPropertyValue("--radius-control")).toBe("0px");
        applyAccent(root, "default", false);
        expect(root.getAttribute("style") ?? "").toBe("");
    });
});

/**
 * Contrast for every accent, in both themes.
 *
 * Only the default map used to be checked, and only for matching the stylesheet.
 * Pine and Citron were tuned by eye in dark mode and shipped a light focus
 * ring at 2.08:1. The values are resolved the way the browser would: the
 * stylesheet's tokens for the theme, with the accent's overrides on top.
 */
function declarations(block: string): Record<string, string> {
    const map: Record<string, string> = {};
    for (const [, name, value] of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
        map[name] = value.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    }
    return map;
}

const themeBlock = /@theme\s*\{([\s\S]*?)\n\}/.exec(appCss)?.[1] ?? "";
const darkBlock = /\n\.dark\s*\{([\s\S]*?)\n\}/.exec(appCss)?.[1] ?? "";
const lightTokens = declarations(themeBlock);
const darkTokens = { ...lightTokens, ...declarations(darkBlock) };

/**
 * Still throws on anything that is not one flat colour. The dark surface
 * levels are an opaque `color-mix()` of two neutral steps, which the shared
 * resolver evaluates to the hex the browser paints.
 */
function resolve(map: Record<string, string>, token: string): string {
    const colour = resolveTokenColor(map, token);
    if (!colour) {
        throw new Error(`${token} (${map[token]}) does not resolve to a flat colour`);
    }
    return colour;
}

function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((i) => {
        const v = parseInt(hex.slice(i, i + 2), 16) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

/** [name, foreground token, background token, minimum ratio] */
const PAIRS: [string, string, string, number][] = [
    ["button label on the primary fill", "--color-action-primary-text", "--color-action-primary", 4.5],
    ["button label on the hover fill", "--color-action-primary-text", "--color-action-primary-hover", 4.5],
    ["button label on the active fill", "--color-action-primary-text", "--color-action-primary-active", 4.5],
    ["primary fill against the page", "--color-action-primary", "--color-surface-base", 3],
    ["primary fill against a card", "--color-action-primary", "--color-surface-raised", 3],
    ["label on the solid brand fill", "--color-on-brand", "--color-brand-solid", 4.5],
    ["solid brand fill against the page", "--color-brand-solid", "--color-surface-base", 3],
    ["solid brand fill against a card", "--color-brand-solid", "--color-surface-raised", 3],
    ["focus ring on the page", "--color-focus-ring", "--color-surface-base", 3],
    ["focus ring on a card", "--color-focus-ring", "--color-surface-raised", 3],
    ["link on the page", "--color-link", "--color-surface-base", 4.5],
    ["link on a card", "--color-link", "--color-surface-raised", 4.5],
];

describe.each(ACCENTS.map((accent) => accent.id))("%s accent contrast", (id) => {
    describe.each([
        ["light", false],
        ["dark", true],
    ] as const)("%s", (_theme, dark) => {
        const map = { ...(dark ? darkTokens : lightTokens), ...tokensFor(id, dark) };

        it.each(PAIRS)("%s", (_name, foreground, background, minimum) => {
            const ratio = contrast(resolve(map, foreground), resolve(map, background));
            expect(Math.round(ratio * 100) / 100).toBeGreaterThanOrEqual(minimum);
        });
    });
});

/**
 * A look is a clean result of the generator: physical values, and the roles of
 * the brand buttons, in the same names for both modes.
 */
describe.each(ACCENTS.filter((item) => item.id !== "default").map((item) => item.id))("the generated file of %s", (id) => {
    it("sets the same names in light and dark, so a switch of mode leaves nothing behind", () => {
        expect(Object.keys(tokensFor(id, true)).sort()).toEqual(Object.keys(tokensFor(id, false)).sort());
    });
});
