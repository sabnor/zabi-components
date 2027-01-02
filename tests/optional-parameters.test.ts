import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "svelte/compiler";
import { describe, expect, it } from "vitest";

/**
 * No function in a component takes an optional parameter (`event?: MouseEvent`).
 *
 * Svelte 5.43.8, the lowest version the package allows, up to 5.56.3 take the
 * type off such a parameter and leave the question mark: with esrap 2.3 or
 * newer, which is what a fresh install of those versions gets today, the
 * component compiles to `function press(event?) {`, and the app does not
 * build. The Svelte installed here is newer and compiles them, so no test
 * that compiles can see it: this one reads the sources.
 *
 * Write `event: MouseEvent | undefined = undefined` instead. A type may keep
 * its optional members and parameters (`(page?: number) => void`): types are
 * removed whole.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function svelteFiles(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) return svelteFiles(file);
        return entry.name.endsWith(".svelte") ? [file] : [];
    });
}

type Node = { type?: string; params?: Node[]; parameters?: Node[]; optional?: boolean; name?: string; left?: Node; start?: number };

const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

/** "file:line name" for every optional parameter of a function or a snippet in the source. */
function optionalParameters(source: string, name: string): string[] {
    const found: string[] = [];
    const seen = new Set<unknown>();
    const visit = (node: unknown) => {
        if (!node || typeof node !== "object" || seen.has(node)) return;
        seen.add(node);
        if (Array.isArray(node)) return node.forEach(visit);
        const { type, params, parameters } = node as Node;
        // A type is removed whole, whatever is in it.
        if (typeof type === "string" && type.startsWith("TS")) return;
        const own = FUNCTIONS.has(type ?? "") ? params : type === "SnippetBlock" ? parameters : undefined;
        for (const parameter of own ?? []) {
            const binding = parameter.type === "AssignmentPattern" ? parameter.left! : parameter;
            if (binding.optional) {
                const line = source.slice(0, binding.start).split("\n").length;
                found.push(`${name}:${line} ${binding.name ?? "(pattern)"}`);
            }
        }
        for (const value of Object.values(node)) visit(value);
    };
    visit(parse(source, { modern: true, filename: name }));
    // In the order of the file: the script is read after the markup.
    const line = (entry: string) => Number(/:(\d+) /.exec(entry)![1]);
    return found.sort((a, b) => line(a) - line(b));
}

describe("optional parameters in components", () => {
    it("the scan finds them in a function, an arrow function, a method and a snippet, and not in a type", () => {
        const source = `<script lang="ts">
    type Callback = (page?: number) => void;
    interface Props { onpress?: (event?: MouseEvent) => void }
    let { onpress }: Props = $props();
    function declared(event?: MouseEvent) {}
    const arrow = (current?: HTMLElement) => current;
    const object = { method(value?: string) {} };
    function fine(event: MouseEvent | undefined = undefined, other: Callback | undefined = undefined) {}
</script>

{#snippet row(label?: string)}{label}{/snippet}
<button onclick={(event?: MouseEvent) => declared(event)}>x</button>`;
        expect(optionalParameters(source, "Example.svelte")).toEqual([
            "Example.svelte:5 event",
            "Example.svelte:6 current",
            "Example.svelte:7 value",
            "Example.svelte:11 label",
            "Example.svelte:12 event",
        ]);
    });

    it.each(["src/components", "src/lib"])("%s has none", (directory) => {
        const files = svelteFiles(path.join(root, directory));
        expect(files.length).toBeGreaterThan(directory === "src/components" ? 100 : 10);
        const found = files.flatMap((file) =>
            optionalParameters(fs.readFileSync(file, "utf-8"), path.relative(root, file).split(path.sep).join("/")),
        );
        expect(found).toEqual([]);
    });
});
