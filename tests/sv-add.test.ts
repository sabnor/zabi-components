// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
// The stylesheet edit imports nothing, so it runs here without `sv` installed.
import { highestMajor } from "../sv-add/range.js";
import {
    addThemeImports,
    compiledImport,
    COMPILED_IMPORTS,
    DARK_IMPORTS,
    importsCompiledCss,
    importsTailwind,
    LIGHT_IMPORTS,
    usesTailwindDirectives,
} from "../sv-add/stylesheet.js";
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

describe("the stylesheet edit: imports that are already there under another name", () => {
    /** Every path of `exports` in package.json that is a stylesheet, as an app writes it. */
    const cssExports = Object.entries(library.exports as Record<string, unknown>)
        .filter(([key, target]) => typeof target === "string" && target.endsWith(".css") && !key.includes("*"))
        .map(([key]) => `zabi-components${key.slice(1)}`);

    it("knows every stylesheet the package exports, as light, dark, compiled or neither", () => {
        const neither = [
            // Variables only, for an app without the theme: the theme files can stand next to it.
            "zabi-components/colors",
            "zabi-components/dist/zabi-components-colors.css",
            // The rules of a themed subtree, which go with the two -core files.
            "zabi-components/theme-scope",
        ];
        expect([...LIGHT_IMPORTS, ...DARK_IMPORTS, ...COMPILED_IMPORTS, ...neither].sort()).toEqual([...cssExports].sort());
        expect(LIGHT_IMPORTS).toHaveLength(DARK_IMPORTS.length);
        expect(LIGHT_IMPORTS[0]).toBe("zabi-components/theme-only");
        expect(DARK_IMPORTS[0]).toBe("zabi-components/theme-dark-only");
    });

    it.each([
        ["zabi-components/theme", "zabi-components/theme-dark"],
        ["zabi-components/theme-core", "zabi-components/theme-dark-core"],
        ["zabi-components/dist/zabi-components-theme.css", "zabi-components/dist/zabi-components-theme-dark.css"],
        ["zabi-components/dist/zabi-components-theme-only.css", "zabi-components/dist/zabi-components-theme-dark-only.css"],
        ["zabi-components/theme", "zabi-components/theme-dark-only"],
        ["zabi-components/dist/zabi-components-theme-only.css", "zabi-components/theme-dark-only"],
    ])("a stylesheet with %s and %s has both already", (light, dark) => {
        expect(addThemeImports(`@import "tailwindcss";\n@import "${light}";\n@import "${dark}";\n`)).toBe(false);
    });

    it("the theme files that bring Tailwind with them count as the Tailwind import", () => {
        expect(importsTailwind('@import "zabi-components/theme";\n')).toBe(true);
        expect(importsTailwind('@import "zabi-components/dist/zabi-components-theme.css";\n')).toBe(true);
        expect(importsTailwind('@import "zabi-components/theme-only";\n')).toBe(false);
        expect(addThemeImports('@import "zabi-components/theme";\n@import "zabi-components/theme-dark";\n')).toBe(false);
    });

    it.each([
        ["zabi-components/theme", "zabi-components/theme-dark"],
        ["zabi-components/theme-core", "zabi-components/theme-dark-core"],
        ["zabi-components/dist/zabi-components-theme.css", "zabi-components/dist/zabi-components-theme-dark.css"],
        ["zabi-components/dist/zabi-components-theme-only.css", "zabi-components/dist/zabi-components-theme-dark-only.css"],
    ])("with only %s, the dark file added is its own pair, %s, and no second light file", (light, dark) => {
        const tailwind = light.endsWith("/theme") || light.endsWith("-theme.css") ? "" : '@import "tailwindcss";\n';
        expect(addThemeImports(`${tailwind}@import "${light}";\n.a { color: red; }\n`)).toBe(`${tailwind}@import "${light}";\n@import "${dark}";\n.a { color: red; }\n`);
    });

    it("with only a dark file, the light file of its pair goes before it", () => {
        expect(addThemeImports('@import "tailwindcss";\n@import "./fonts.css";\n@import "zabi-components/theme-dark-core";\n')).toBe(
            '@import "tailwindcss";\n@import "./fonts.css";\n@import "zabi-components/theme-core";\n@import "zabi-components/theme-dark-core";\n',
        );
        expect(addThemeImports('@import "zabi-components/theme-dark";\n')).toBe('@import "zabi-components/theme";\n@import "zabi-components/theme-dark";\n');
    });

    it("the compiled stylesheet under either of its names means there is nothing to add", () => {
        for (const specifier of COMPILED_IMPORTS) {
            const css = `@import "tailwindcss";\n@import "${specifier}";\n`;
            expect(importsCompiledCss(css)).toBe(true);
            expect(compiledImport(css)).toBe(specifier);
            expect(addThemeImports(css)).toBe(false);
        }
        expect(compiledImport('@import "tailwindcss";\n')).toBeUndefined();
    });

    it("the message about the compiled stylesheet names the import that was found", () => {
        expect(source).toContain("compiledImport(");
        expect(source).not.toMatch(/imports the compiled stylesheet "zabi-components\/css"/);
    });
});

describe("the stylesheet edit: the file's own shape", () => {
    it("keeps each line's own ending in a file that mixes them", () => {
        expect(addThemeImports('/* a */\n@import "tailwindcss";\r\nbody {}\n.x {}\r\n')).toBe(
            '/* a */\n@import "tailwindcss";\r\n@import "zabi-components/theme-only";\r\n@import "zabi-components/theme-dark-only";\r\nbody {}\n.x {}\r\n',
        );
        expect(addThemeImports('/* a */\r\n@import "tailwindcss";\nbody {}\r\n')).toBe(
            '/* a */\r\n@import "tailwindcss";\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\nbody {}\r\n',
        );
    });

    it("a file that does not end in a line break still does not", () => {
        expect(addThemeImports('@import "tailwindcss";')).toBe('@import "tailwindcss";\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";');
        expect(addThemeImports('/* a */\r\n@import "tailwindcss";')).toBe(
            '/* a */\r\n@import "tailwindcss";\r\n@import "zabi-components/theme-only";\r\n@import "zabi-components/theme-dark-only";',
        );
    });

    it("in a file of one line, the imports go right after the Tailwind import's semicolon", () => {
        // After the rule they would be dropped: an @import has to come before every rule.
        expect(addThemeImports('@import "tailwindcss"; body { margin: 0 } .a { color: red }')).toBe(
            '@import "tailwindcss"; @import "zabi-components/theme-only"; @import "zabi-components/theme-dark-only"; body { margin: 0 } .a { color: red }',
        );
        expect(addThemeImports("@import 'tailwindcss';@theme{--color-a:red}\n")).toBe(
            "@import 'tailwindcss'; @import 'zabi-components/theme-only'; @import 'zabi-components/theme-dark-only';@theme{--color-a:red}\n",
        );
        const twice = addThemeImports('@import "tailwindcss"; body { margin: 0 }') as string;
        expect(addThemeImports(twice)).toBe(false);
    });

    it("a comment after the import on its line stays with it", () => {
        expect(addThemeImports('@import "tailwindcss"; /* v4 */\nbody {}\n')).toBe(
            '@import "tailwindcss"; /* v4 */\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\nbody {}\n',
        );
    });

    it("keeps the indentation of the import it follows", () => {
        expect(addThemeImports('@layer base {\n}\n  @import "tailwindcss";\n')).toBe(
            '@layer base {\n}\n  @import "tailwindcss";\n  @import "zabi-components/theme-only";\n  @import "zabi-components/theme-dark-only";\n',
        );
    });
});

describe("the stylesheet edit: comments and strings", () => {
    it("a comment opener inside a string is text, not a comment", () => {
        // Read as a comment, "/*" would hide everything up to the next "*/": here, the Tailwind import.
        const css = '.a::before { content: "/*"; }\n@import "tailwindcss";\n.b::after { content: "*/"; }\n';
        expect(importsTailwind(css)).toBe(true);
        expect(importsTailwind(".a::before { content: '/*'; }\n@import 'tailwindcss';\n.b { content: '*/'; }\n")).toBe(true);
        expect(importsTailwind('@import "tailwindcss/*theme*/";\n')).toBe(true);
        expect(usesTailwindDirectives('.a { content: "/*"; }\n@tailwind base;\n.b { content: "*/"; }\n')).toBe(true);
    });

    it("an escaped quote does not end the string", () => {
        expect(importsTailwind('.a { content: "\\"/*"; }\n@import "tailwindcss";\n/* "*/\n')).toBe(true);
    });

    it("a quote inside a comment does not start a string", () => {
        expect(importsTailwind("/* don't */\n@import \"tailwindcss\";\n/* it's */\n")).toBe(true);
        expect(importsTailwind('/* " */ /* @import "tailwindcss"; */\n')).toBe(false);
    });

    it("what is commented out is still not read, and the file comes back as it was around the edit", () => {
        const css = '.a { content: "/*"; }\n/* @import "zabi-components/theme-only"; */\n@import "tailwindcss";\n';
        expect(addThemeImports(css)).toBe(`${css}@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\n`);
    });
});

describe("the highest major a version range allows", () => {
    it.each([
        ["4.1.0", 4],
        ["^4.1.0", 4],
        ["~4.1", 4],
        ["v4.0.0", 4],
        ["=4.2.0", 4],
        ["4", 4],
        ["4.x", 4],
        ["^3 || ^4", 4],
        ["^4.0.0 || ^3.4.0", 4],
        ["^3.4.0 || ^4.0.0-beta.1", 4],
        [">=3.4.0 <5", 4],
        [">=3.4.0 <5.0.0", 4],
        [">=3.4.0 <5.0.0-0", 4],
        [">=3.4.0 <=4.1.2", 4],
        [">=3 <4.2.0", 4],
        [">= 3.4.0 < 5", 4],
        ["3.4.0 - 4.1.0", 4],
        ["3 - 4", 4],
        ["^3.4.17", 3],
        [">=3.0.0 <4.0.0", 3],
        ["<4", 3],
        ["^0.544.0", 0],
        ["workspace:^4.1.0", 4],
        ["npm:tailwindcss@^4.1.0", 4],
        ["npm:@scope/tailwind@^3.4.0", 3],
        ["5.0.0-next.3", 5],
    ])("%s → %i", (range, expected) => {
        expect(highestMajor(range)).toBe(expected);
    });

    it.each([">=3.4.0", ">3", "*", "x", "", "^3 || >=4", "workspace:*"])("%s has no upper end", (range) => {
        expect(highestMajor(range)).toBe(Number.POSITIVE_INFINITY);
    });

    it.each(["latest", "next", "catalog:", "github:tailwindlabs/tailwindcss", "file:../tailwind", undefined, null])("%s cannot be read, and is not held against the project", (range) => {
        expect(Number.isNaN(highestMajor(range))).toBe(true);
        // What index.js does with it: `major < 4` is false for a range it cannot read.
        expect(highestMajor(range) < 4).toBe(false);
    });

    it("index.js decides by it, for Svelte and for Tailwind", () => {
        expect(source).toContain("import { highestMajor } from './range.js';");
        expect(source).toMatch(/highestMajor\(svelte\) < 5/);
        expect(source).toMatch(/highestMajor\(tailwind\) < 4/);
        expect(source).not.toMatch(/Number\.parseInt/);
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
        for (const file of ["index.js", "stylesheet.js", "range.js"]) {
            const imports = [...read(`sv-add/${file}`).matchAll(/^import .* from '([^']+)';$/gm)].map((match) => match[1]);
            expect(imports.filter((name) => name !== "sv" && !name.startsWith("node:") && !name.startsWith("./"))).toEqual([]);
        }
    });

    it("ships every file it imports, and its licence", () => {
        expect(addon.files).toEqual(["index.js", "stylesheet.js", "range.js", "README.md", "LICENSE"]);
        // RELEASING.md says what `npm pack --dry-run` has to list.
        for (const file of [...addon.files, "package.json"]) expect(read("RELEASING.md"), file).toContain(`\`${file}\``);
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
