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
 * union, and what an entry point exports besides components.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshotFile = path.join(root, "tests/__snapshots__/public-surface.snap.json");

interface Surface {
    components: Record<string, string[]>;
    exports: string[];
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

function currentSurface(): Surface {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf-8"));
    return {
        components: Object.fromEntries(
            agentComponents()
                .map((component) => [component.name, sorted(component.props.map((prop) => prop.name))] as const)
                .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        ),
        exports: sorted(Object.keys(manifest.exports)),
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
        bin: sorted([...recorded.bin, ...current.bin]),
        strings: sorted([...recorded.strings, ...current.strings]),
    };
}

const readSnapshot = (): Surface => JSON.parse(fs.readFileSync(snapshotFile, "utf-8"));

describe("the public surface only grows", () => {
    const current = currentSurface();

    if (process.env.UPDATE_SNAPSHOTS === "1") {
        const recorded: Surface = fs.existsSync(snapshotFile) ? readSnapshot() : { components: {}, exports: [], bin: [], strings: [] };
        fs.writeFileSync(snapshotFile, `${JSON.stringify(union(recorded, current), null, 2)}\n`, "utf-8");
    }

    const recorded = flatten(readSnapshot());
    const now = flatten(current);

    it("reads something from each part of the surface", () => {
        expect(Object.keys(current.components).length).toBeGreaterThan(100);
        expect(current.exports).toContain(".");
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
        const before: Surface = { components: { Button: ["class", "href"], Gone: ["a"] }, exports: ["./old"], bin: ["one"], strings: ["x.y"] };
        const after: Surface = { components: { Button: ["class", "size"], New: ["b"] }, exports: ["./new"], bin: [], strings: [] };
        expect(union(before, after)).toEqual({
            components: { Button: ["class", "href", "size"], Gone: ["a"], New: ["b"] },
            exports: ["./new", "./old"],
            bin: ["one"],
            strings: ["x.y"],
        });
    });
});
