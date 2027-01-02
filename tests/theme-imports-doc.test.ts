import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// @ts-expect-error a build script, plain JS with no types
import { componentSources, SOURCE_LAYERS, HELPER_SOURCES } from "../scripts/component-sources.js";

/**
 * Every `@import "zabi-components/…"` the published documents show has to be
 * an import the package answers: an `exports` path, or `source/<Name>` for a
 * name that has a source file (docs/GAPS.md G8). A document that shows
 * `@import "zabi-components/source/Buton"` gives the reader an unstyled
 * component and no error.
 *
 * What the imports produce is tests/theme-output.test.js (`npm run test:themes`),
 * which needs the built CSS. This file needs nothing built.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");
const manifest = JSON.parse(read("package.json")) as { exports: Record<string, unknown>; files: string[] };

const DOCS = ["README.md", "THEMING.md", "THEME.md", "docs/theme-imports.md", "docs/MIGRATING-10.md"];

const sources = componentSources() as {
    components: Record<string, string[]>;
    layers: Record<string, string[]>;
    helpers: Record<string, string[]>;
};
const sourceNames = new Set([...Object.keys(sources.components), ...SOURCE_LAYERS, ...Object.keys(HELPER_SOURCES)]);

function importsIn(file: string) {
    return [...read(file).matchAll(/@import\s+"(zabi-components(?:\/[^"]*)?)"/g)].map((match) => match[1]);
}

describe("CSS imports in the published documents", () => {
    it("each one is an export of the package, or a source file that is built", () => {
        const unknown: string[] = [];
        let seen = 0;
        for (const file of DOCS) {
            for (const specifier of importsIn(file)) {
                seen += 1;
                const subpath = `.${specifier.slice("zabi-components".length)}`;
                const source = /^\.\/source\/([^/]+)$/.exec(subpath)?.[1];
                if (source !== undefined) {
                    if (!sourceNames.has(source)) unknown.push(`${file}: ${specifier}`);
                } else if (!(subpath in manifest.exports)) {
                    unknown.push(`${file}: ${specifier}`);
                }
            }
        }
        expect(unknown).toEqual([]);
        expect(seen).toBeGreaterThan(20);
    });

    it("the four G8 paths are exported, and the pattern points at dist/source", () => {
        expect(manifest.exports["./theme-core"]).toBe("./dist/zabi-components-theme-core.css");
        expect(manifest.exports["./theme-dark-core"]).toBe("./dist/zabi-components-theme-dark-core.css");
        expect(manifest.exports["./theme-scope"]).toBe("./dist/zabi-components-theme-scope.css");
        expect(manifest.exports["./source/*"]).toBe("./dist/source/*.css");
        // The paths an app already imports are what they were.
        expect(manifest.exports["./theme-only"]).toBe("./dist/zabi-components-theme-only.css");
        expect(manifest.exports["./theme-dark-only"]).toBe("./dist/zabi-components-theme-dark-only.css");
        expect(manifest.exports["./css"]).toBe("./dist/zabi-components.css");
    });

    it("docs/theme-imports.md shows the lean setup with real component names, core before dark-core before the sources", () => {
        const doc = read("docs/theme-imports.md");
        const section = doc.slice(doc.indexOf("## Only the components you use"), doc.indexOf("## Rebranding"));
        expect(section.length).toBeGreaterThan(1000);
        const blocks = [...section.matchAll(/```css\n([\s\S]*?)```/g)].map((match) => match[1]);
        const lean = blocks.filter((block) => block.includes("zabi-components/source/"));
        expect(lean.length).toBeGreaterThanOrEqual(2);
        for (const block of lean) {
            const lines = block.split("\n").filter((line) => line.startsWith("@import"));
            const at = (text: string) => lines.findIndex((line) => line.includes(text));
            expect(at('"tailwindcss"')).toBe(0);
            expect(at("zabi-components/theme-core")).toBe(1);
            expect(at("zabi-components/theme-dark-core")).toBe(2);
            expect(lines.slice(3).every((line) => line.includes("zabi-components/source/"))).toBe(true);
        }
        // The names the prose gives outside the code blocks.
        for (const name of ["atoms", "molecules", "organisms", "variant-utils"]) {
            expect(section).toContain(`zabi-components/source/${name}`);
            expect(sourceNames.has(name)).toBe(true);
        }
    });

    it("THEMING.md sends the reader to that section, and the section exists", () => {
        expect(read("THEMING.md")).toContain("(./docs/theme-imports.md#only-the-components-you-use)");
        expect(read("docs/theme-imports.md")).toMatch(/^## Only the components you use$/m);
        expect(read("docs/theme-imports.md")).toContain("(../THEMING.md#a-themed-subtree)");
        expect(read("THEMING.md")).toMatch(/^### A themed subtree$/m);
    });

    it("variant-utils, the helper the docs name, is a file with class strings that no component imports", () => {
        const all = new Set(Object.values(sources.layers).flat());
        for (const [name, paths] of Object.entries(sources.helpers)) {
            for (const item of paths) {
                expect(all.has(item), `${name}: ${item} is already in a layer`).toBe(false);
                expect(fs.existsSync(path.join(root, "src/components", item.replace(/\.js$/, ".ts")))).toBe(true);
            }
        }
        expect(manifest.exports["./lib/variant-utils"]).toBeDefined();
    });
});
