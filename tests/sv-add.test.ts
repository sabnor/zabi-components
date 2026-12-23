// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
// The stylesheet edit imports nothing, so it runs here without `sv` installed.
import { addThemeImports, importsCompiledCss, importsTailwind, usesTailwindDirectives } from "../sv-add/stylesheet.js";
import { violations } from "./claims";

/**
 * The Svelte CLI add-on in sv-add/, published as its own package
 * (`npx sv add zabi-components-sv`). It is not part of the zabi-components
 * tarball.
 *
 * These hold it to this repository: what it writes is what the
 * getting-started guide says to write, the ranges it installs are the
 * library's, and its package has what `sv` requires of a community add-on
 * (https://svelte.dev/docs/cli/community: an `sv` peer dependency, nothing in
 * `dependencies`, the `sv-add` keyword).
 *
 * The add-on applied to real projects by `sv` is sv-add/tests/addon.test.js:
 * `cd sv-add && npm install && npm test`. RELEASING.md has it as a gate of
 * the add-on's own publish.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");
const library = JSON.parse(read("package.json"));
const addon = JSON.parse(read("sv-add/package.json"));
const source = read("sv-add/index.js");
const guide = read("src/lib/agent-docs/guides/getting-started.md");

/** The CSS of the guide's "with Tailwind" part: the three imports. */
const guideCss = /## CSS: with Tailwind[\s\S]*?```css\n([\s\S]*?)```/.exec(guide)?.[1] ?? "";

describe("the stylesheet edit", () => {
    it("writes the imports of the getting-started guide, to the letter", () => {
        expect(guideCss.trim().split("\n")).toHaveLength(3);
        expect(addThemeImports('@import "tailwindcss";\n')).toBe(guideCss);
    });

    it("writes no @source line: the guide says theme-only makes Tailwind scan the package", () => {
        expect(guide).toContain("so no `@source` line is needed");
        expect(addThemeImports('@import "tailwindcss";\n')).not.toContain("@source");
        expect(read("sv-add/stylesheet.js").replace(/\/\*[\s\S]*?\*\//g, "")).not.toContain("@source");
    });

    it("keeps the file's quotes, and what follows the Tailwind import", () => {
        expect(addThemeImports("@import 'tailwindcss';\n@plugin '@tailwindcss/forms';\n\nbody { margin: 0; }\n")).toBe(
            "@import 'tailwindcss';\n@import 'zabi-components/theme-only';\n@import 'zabi-components/theme-dark-only';\n@plugin '@tailwindcss/forms';\n\nbody { margin: 0; }\n",
        );
    });

    it("goes after the last Tailwind import when Tailwind is imported in parts, or over several lines", () => {
        const parts = '@layer theme, base, components, utilities;\n@import "tailwindcss/theme" layer(theme);\n@import "tailwindcss/utilities"\n    layer(utilities);\n.card { color: red; }\n';
        expect(addThemeImports(parts)).toBe(
            '@layer theme, base, components, utilities;\n@import "tailwindcss/theme" layer(theme);\n@import "tailwindcss/utilities"\n    layer(utilities);\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\n.card { color: red; }\n',
        );
        expect(addThemeImports('@import "tailwindcss" source("../src");\n')).toBe(
            '@import "tailwindcss" source("../src");\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\n',
        );
    });

    it("changes nothing the second time", () => {
        const once = addThemeImports('@import "tailwindcss";\n') as string;
        expect(addThemeImports(once)).toBe(false);
    });

    it("adds only the import that is missing, next to the one that is there", () => {
        expect(addThemeImports('@import "tailwindcss";\n@import "./fonts.css";\n@import "zabi-components/theme-only";\n')).toBe(
            '@import "tailwindcss";\n@import "./fonts.css";\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\n',
        );
        expect(addThemeImports('@import "tailwindcss";\n@import "zabi-components/theme-dark-only";\n')).toBe(
            '@import "tailwindcss";\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\n',
        );
    });

    it("does not read an import inside a comment as one", () => {
        expect(addThemeImports('/* @import "zabi-components/theme-only"; */\n@import "tailwindcss";\n')).toBe(
            '/* @import "zabi-components/theme-only"; */\n@import "tailwindcss";\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\n',
        );
        expect(importsTailwind('/* @import "tailwindcss"; */\nbody {}\n')).toBe(false);
    });

    it("keeps Windows line endings", () => {
        expect(addThemeImports('@import "tailwindcss";\r\nbody {}\r\n')).toBe(
            '@import "tailwindcss";\r\n@import "zabi-components/theme-only";\r\n@import "zabi-components/theme-dark-only";\r\nbody {}\r\n',
        );
    });

    it("leaves a stylesheet without Tailwind alone", () => {
        expect(addThemeImports("body { margin: 0; }\n")).toBe(false);
        expect(addThemeImports("")).toBe(false);
        expect(addThemeImports("@tailwind base;\n@tailwind utilities;\n")).toBe(false);
    });

    it("tells Tailwind v3 directives and the compiled stylesheet apart from the v4 import", () => {
        expect(usesTailwindDirectives("@tailwind base;\n@tailwind utilities;\n")).toBe(true);
        expect(usesTailwindDirectives('@import "tailwindcss";\n')).toBe(false);
        expect(importsCompiledCss('@import "zabi-components/css";\n')).toBe(true);
        expect(importsCompiledCss('@import "zabi-components/theme-only";\n')).toBe(false);
    });
});

describe("what the add-on installs", () => {
    const constant = (name: string) => new RegExp(`export const ${name} = (.+);`).exec(source)?.[1];

    it("zabi-components at the major of this repository", () => {
        expect(constant("LIBRARY")).toBe("'zabi-components'");
        // index.js builds the range from the add-on's own version: `^<major>.0.0`.
        expect(constant("LIBRARY_RANGE")).toBe("`^${manifest.version.split('.')[0]}.0.0`");
        expect(addon.version.split(".")[0]).toBe(library.version.split(".")[0]);
        expect(read("sv-add/README.md")).toContain(`at \`^${library.version.split(".")[0]}.0.0\``);
    });

    it("the icon package at the range the library depends on, which is the range the guide gives", () => {
        const range = library.dependencies["@lucide/svelte"];
        expect(constant("ICONS_RANGE")).toBe(`'${range}'`);
        expect(guide).toContain(`npm install @lucide/svelte@"${range}"`);
        expect(read("sv-add/README.md")).toContain(`\`${range}\``);
    });

    it("as dependencies, and nothing else", () => {
        const calls = [...source.matchAll(/sv\.(dependency|devDependency|execute|files|removeFile)\(([^,)]*)/g)].map((match) => `${match[1]} ${match[2]}`);
        expect(calls).toEqual(["dependency LIBRARY", "dependency ICONS"]);
        expect([...source.matchAll(/sv\.file\(/g)]).toHaveLength(1);
    });
});

describe("the add-on package", () => {
    it("is what the Svelte CLI requires of a community add-on", () => {
        expect(addon.keywords).toContain("sv-add");
        expect(addon.peerDependencies.sv).toMatch(/^\^1\./);
        // Nothing in `dependencies` is installed when `sv` runs an add-on.
        expect(addon.dependencies).toBeUndefined();
        expect(addon.type).toBe("module");
        expect(addon.exports["."].default).toBe("./index.js");
    });

    it("imports only sv, Node and its own files", () => {
        for (const file of ["index.js", "stylesheet.js"]) {
            const imports = [...read(`sv-add/${file}`).matchAll(/^import .* from '([^']+)';$/gm)].map((match) => match[1]);
            expect(imports.filter((name) => name !== "sv" && !name.startsWith("node:") && !name.startsWith("./"))).toEqual([]);
        }
    });

    it("ships every file it imports, and its licence", () => {
        expect(addon.files).toEqual(expect.arrayContaining(["index.js", "stylesheet.js", "README.md", "LICENSE"]));
        for (const file of addon.files) expect(fs.existsSync(path.join(root, "sv-add", file)), file).toBe(true);
        expect(read("sv-add/LICENSE")).toBe(read("LICENSE"));
    });

    it("is its own package: the library's tarball does not hold it", () => {
        expect(addon.name).toBe("zabi-components-sv");
        expect((library.files as string[]).some((entry) => entry.startsWith("sv-add"))).toBe(false);
        expect(library.peerDependencies.sv).toBeUndefined();
    });

    it("points at the repository and the site of the library", () => {
        expect(addon.repository.url).toBe(library.repository.url);
        expect(addon.repository.directory).toBe("sv-add");
        expect(addon.homepage).toBe(library.homepage);
        expect(addon.license).toBe(library.license);
    });

    it("says nothing the home page may not say", () => {
        const strings = [...source.matchAll(/(['"`])((?:(?!\1).)*)\1/g)].map((match) => match[2]).join(" ");
        expect(violations(addon.description)).toEqual([]);
        expect(violations(read("sv-add/README.md"))).toEqual([]);
        expect(violations(strings)).toEqual([]);
    });
});
