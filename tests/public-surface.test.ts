import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";

// src/lib/agent-docs reads the version the site build inlines; the test config does not inline it.
vi.hoisted(() => {
    (globalThis as { __PKG_VERSION__?: string }).__PKG_VERSION__ = "0.0.0-test";
});

import { agentComponents } from "../src/lib/agent-docs";
// @ts-expect-error a build script, in plain JavaScript
import { componentSources } from "../scripts/component-sources.js";

/**
 * The names an app can depend on, in one list that only grows.
 *
 * CHANGELOG.md promises no breaking change to props, exports and string keys
 * within a major. tests/__snapshots__/public-surface.snap.json is that
 * promise as data:
 *
 *   components  every component the package documents, with its prop names
 *               (props, snippets and callbacks), from the generated catalogue
 *               data in src/lib/agent-docs, which is what `catalog.json` is
 *               written from;
 *   exports     the keys of `exports` in package.json;
 *   entries     what each entry point that is not a stylesheet exports, as
 *               `<path> <name>`: components, functions, constants and types
 *               alike (`. createToaster`, `./types ButtonProps`), read from
 *               the source file each entry is built from, with the compiler,
 *               so `export *` is followed;
 *   sources     the names `zabi-components/source/<Name>` answers: one per
 *               exported component, per layer, and `variant-utils`;
 *   bin         the keys of `bin` in package.json;
 *   strings     every key of `ZabiStrings`, the object `ZabiStringsProvider`
 *               takes, as `entry.key`.
 *
 * It works as tests/__snapshots__/theme-token-names.snap.json does for
 * tokens. A name on the list that is no longer in the source fails. A name in
 * the source that is not on the list fails too, until it is recorded with
 *
 *     npm run snapshot:surface
 *
 * which only ever adds. Taking a name off the list is a hand edit of the
 * snapshot file in a commit: a breaking change somebody signed off, and a
 * major (RELEASING.md § 2).
 *
 * What it does not see: a prop's type, default or meaning, the members of a
 * union, the signature of a function and the fields of an exported type.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshotFile = path.join(root, "tests/__snapshots__/public-surface.snap.json");

interface Surface {
    components: Record<string, string[]>;
    exports: string[];
    entries: string[];
    sources: string[];
    bin: string[];
    strings: string[];
}

const sorted = (names: Iterable<string>) => [...new Set(names)].sort();

/** Every exported interface under src/components, by name, with the names it extends. */
function interfaces(): Map<string, { members: string[]; parents: string[] }> {
    const found = new Map<string, { members: string[]; parents: string[] }>();
    const walk = (directory: string) => {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const file = path.join(directory, entry.name);
            if (entry.isDirectory()) walk(file);
            else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts")) {
                const source = ts.createSourceFile(file, fs.readFileSync(file, "utf-8"), ts.ScriptTarget.Latest, true);
                source.forEachChild((node) => {
                    if (!ts.isInterfaceDeclaration(node)) return;
                    found.set(node.name.text, {
                        members: node.members.flatMap((member) => (member.name && ts.isIdentifier(member.name) ? [member.name.text] : [])),
                        parents: (node.heritageClauses ?? []).flatMap((clause) => clause.types.map((type) => type.expression.getText(source))),
                    });
                });
            }
        }
    };
    walk(path.join(root, "src/components"));
    return found;
}

/** `entry.key` for every key of every entry of `ZabiStrings`. */
function stringKeys(): string[] {
    const all = interfaces();
    const file = path.join(root, "src/components/util/zabi-strings.ts");
    const source = ts.createSourceFile(file, fs.readFileSync(file, "utf-8"), ts.ScriptTarget.Latest, true);
    const membersOf = (name: string): string[] => {
        const declared = all.get(name);
        if (!declared) throw new Error(`ZabiStrings names ${name}, and no interface of that name is under src/components`);
        return [...declared.parents.flatMap(membersOf), ...declared.members];
    };
    const keys: string[] = [];
    source.forEachChild((node) => {
        if (!ts.isInterfaceDeclaration(node) || node.name.text !== "ZabiStrings") return;
        for (const member of node.members) {
            if (!ts.isPropertySignature(member) || !member.type || !ts.isIdentifier(member.name)) continue;
            // Each entry is `Partial<TheComponentsStrings>`.
            const type = member.type;
            const inner = ts.isTypeReferenceNode(type) && type.typeArguments?.length === 1 ? type.typeArguments[0] : type;
            const entry = member.name.text;
            const names = membersOf(inner.getText(source));
            if (names.length === 0) throw new Error(`ZabiStrings.${entry} has no keys`);
            keys.push(...names.map((name) => `${entry}.${name}`));
        }
    });
    return sorted(keys);
}

/**
 * The source file an entry of `exports` is built from, or null for one that
 * is not a module (a stylesheet, a JSON file). `dist/` mirrors
 * `src/components` (svelte-package), `dist/types` mirrors `src/types` (tsc),
 * and `dist/create-theme` is a copy of `create-theme/`, which has its
 * declarations beside it.
 */
function entrySource(target: unknown): string | null {
    if (typeof target !== "object" || target === null) return null;
    const built = (target as { types?: string; import?: string }).types;
    if (!built || !built.endsWith(".d.ts")) return null;
    const inDist = built.replace(/^\.\/dist\//, "").replace(/\.d\.ts$/, "");
    const candidates = inDist.startsWith("create-theme/")
        ? [`${inDist}.d.ts`]
        : inDist.startsWith("types/")
          ? [`src/${inDist}.ts`]
          : [`src/components/${inDist}.ts`];
    const found = candidates.find((file) => fs.existsSync(path.join(root, file)));
    if (!found) throw new Error(`exports: no source file found for ${built}`);
    return found;
}

/** `<path> <name>` for every name every module entry exports. */
function entryExports(exportsField: Record<string, unknown>): string[] {
    const files = Object.entries(exportsField).flatMap(([key, target]) => {
        const file = entrySource(target);
        return file ? [[key, path.join(root, file)] as const] : [];
    });
    const program = ts.createProgram(
        files.map(([, file]) => file),
        {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.ESNext,
            moduleResolution: ts.ModuleResolutionKind.Bundler,
            allowJs: true,
            noEmit: true,
            skipLibCheck: true,
            types: [],
        },
    );
    const checker = program.getTypeChecker();
    return sorted(
        files.flatMap(([key, file]) => {
            const source = program.getSourceFile(file);
            const symbol = source && checker.getSymbolAtLocation(source);
            if (!symbol) throw new Error(`exports: ${key} (${file}) is not a module`);
            const names = checker.getExportsOfModule(symbol).map((exported) => exported.getName());
            if (names.length === 0) throw new Error(`exports: ${key} exports nothing`);
            return names.map((name) => `${key} ${name}`);
        }),
    );
}

/** The names of the files in `dist/source`: what scripts/build-css.js writes one file for. */
function sourceNames(): string[] {
    const sources = componentSources() as Record<"components" | "layers" | "helpers", Record<string, unknown>>;
    return sorted([...Object.keys(sources.components), ...Object.keys(sources.layers), ...Object.keys(sources.helpers)]);
}

function currentSurface(): Surface {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf-8"));
    return {
        components: Object.fromEntries(
            agentComponents()
                .map((component) => [component.name, sorted(component.props.map((prop) => prop.name))] as const)
                .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        ),
        exports: sorted(Object.keys(manifest.exports)),
        entries: entryExports(manifest.exports),
        sources: sourceNames(),
        bin: sorted(Object.keys(manifest.bin)),
        strings: stringKeys(),
    };
}

/** One line per name, so a failure reads as a list of names. */
function flatten(surface: Surface): string[] {
    return [
        ...Object.keys(surface.components).map((name) => `component ${name}`),
        ...Object.entries(surface.components).flatMap(([name, props]) => props.map((prop) => `prop ${name}.${prop}`)),
        ...surface.exports.map((key) => `export ${key}`),
        ...surface.entries.map((key) => `entry ${key}`),
        ...surface.sources.map((key) => `source ${key}`),
        ...surface.bin.map((key) => `bin ${key}`),
        ...surface.strings.map((key) => `string ${key}`),
    ];
}

/** Everything in either, and nothing else: a refresh cannot drop a name. */
function union(recorded: Surface, current: Surface): Surface {
    const names = sorted([...Object.keys(recorded.components), ...Object.keys(current.components)]);
    return {
        components: Object.fromEntries(
            names.map((name) => [name, sorted([...(recorded.components[name] ?? []), ...(current.components[name] ?? [])])]),
        ),
        exports: sorted([...recorded.exports, ...current.exports]),
        entries: sorted([...(recorded.entries ?? []), ...current.entries]),
        sources: sorted([...(recorded.sources ?? []), ...current.sources]),
        bin: sorted([...recorded.bin, ...current.bin]),
        strings: sorted([...recorded.strings, ...current.strings]),
    };
}

const readSnapshot = (): Surface => JSON.parse(fs.readFileSync(snapshotFile, "utf-8"));

describe("the public surface only grows", () => {
    const current = currentSurface();

    if (process.env.UPDATE_SNAPSHOTS === "1") {
        const recorded: Surface = fs.existsSync(snapshotFile) ? readSnapshot() : { components: {}, exports: [], entries: [], sources: [], bin: [], strings: [] };
        fs.writeFileSync(snapshotFile, `${JSON.stringify(union(recorded, current), null, 2)}\n`, "utf-8");
    }

    const recorded = flatten(readSnapshot());
    const now = flatten(current);

    it("reads something from each part of the surface", () => {
        expect(Object.keys(current.components).length).toBeGreaterThan(100);
        expect(current.exports).toContain(".");
        // Components, functions, constants and types, from every module entry.
        for (const name of [". Button", ". ReturnFocusTarget", "./atoms Button", "./map MapView", "./map/support clusterMarkers", "./lib/variant-utils getVariantClasses", "./create-theme createTheme"]) {
            expect(current.entries, name).toContain(name);
        }
        expect(current.entries.filter((name) => name.startsWith("./types ")).length).toBeGreaterThan(50);
        expect(current.entries.filter((name) => name.startsWith("./color ")).length).toBeGreaterThan(0);
        expect(current.entries.filter((name) => name.startsWith("./lib/ssr-safe ")).length).toBeGreaterThan(0);
        // A source file for a component, a layer and the helper; none for an internal file.
        for (const name of ["Button", "MapView", "atoms", "variant-utils"]) expect(current.sources).toContain(name);
        expect(current.sources).not.toContain("TemporalField");
        expect(current.bin.length).toBeGreaterThan(0);
        expect(current.strings.length).toBeGreaterThan(100);
        expect(current.strings).toContain("common.close");
    });

    it("no recorded component, prop, export, bin or string key has been removed or renamed", () => {
        const gone = recorded.filter((name) => !now.includes(name));
        expect(gone, "removed or renamed: a breaking change. If it is meant, take the name out of the snapshot by hand").toEqual([]);
    });

    it("every name in the source is recorded", () => {
        const unrecorded = now.filter((name) => !recorded.includes(name));
        expect(unrecorded, "new names not recorded yet: run `npm run snapshot:surface`").toEqual([]);
    });

    it("the refresh adds and never drops", () => {
        const before: Surface = { components: { Button: ["class", "href"], Gone: ["a"] }, exports: ["./old"], entries: [". old"], sources: ["Old"], bin: ["one"], strings: ["x.y"] };
        const after: Surface = { components: { Button: ["class", "size"], New: ["b"] }, exports: ["./new"], entries: [". new"], sources: ["New"], bin: [], strings: [] };
        expect(union(before, after)).toEqual({
            components: { Button: ["class", "href", "size"], Gone: ["a"], New: ["b"] },
            exports: ["./new", "./old"],
            entries: [". new", ". old"],
            sources: ["New", "Old"],
            bin: ["one"],
            strings: ["x.y"],
        });
    });
});
