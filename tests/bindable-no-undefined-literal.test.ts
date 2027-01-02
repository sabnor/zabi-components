import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * No bindable prop is declared as `$bindable(undefined)`. Write `$bindable()`.
 *
 * The two mean the same to Svelte. They stop meaning the same when the
 * component's script goes through esbuild first, which is what
 * `vitePreprocess()` of `@sveltejs/vite-plugin-svelte` 3 does with a
 * `<script lang="ts">`, and version 3 is the only one SvelteKit 2.0 to 2.4
 * accept: esbuild rewrites `undefined` to `void 0`, Svelte no longer sees a
 * plain `undefined` and compiles a fallback that is worked out when needed,
 * and a prop with a fallback refuses `bind:value={undefined}`:
 * "props_invalid_value", thrown while the page hydrates, so nothing on it
 * answers. `<Select bind:value={choice}>` with nothing chosen yet did that.
 *
 * Found by the compatibility gate (`npm run test:compat`, profile `floor`).
 * The tools installed here leave the script to Svelte, so no test that
 * renders can see it: this one reads the sources.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function svelteFiles(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) return svelteFiles(file);
        return entry.name.endsWith(".svelte") ? [file] : [];
    });
}

/** Where the bracket opened at `open` is closed, or -1. `=>` is not a closing `>`. */
function closing(source: string, open: number): number {
    const pairs: Record<string, string> = { "(": ")", "<": ">", "[": "]", "{": "}" };
    const stack: string[] = [];
    for (let index = open; index < source.length; index++) {
        const character = source[index];
        if (character === '"' || character === "'" || character === "`") {
            // A text: on to the quote that ends it.
            let end = index + 1;
            while (end < source.length && source[end] !== character) end += source[end] === "\\" ? 2 : 1;
            index = end;
        } else if (character in pairs) stack.push(pairs[character]);
        else if (character === stack[stack.length - 1] && !(character === ">" && source[index - 1] === "=")) {
            stack.pop();
            if (stack.length === 0) return index;
        }
    }
    return -1;
}

/** `undefined` and `void 0` however they are written: `void(0)`, `(undefined)`, `undefined as T`. */
function isUndefined(argument: string): boolean {
    let text = argument
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "")
        .trim()
        .replace(/,$/, "")
        .trim();
    // `undefined as string | undefined`, `undefined satisfies T`
    text = text.replace(/^(.*?)\s+(?:as|satisfies)\s+[\s\S]+$/, "$1").trim();
    while (text.startsWith("(") && closing(text, 0) === text.length - 1) text = text.slice(1, -1).trim();
    return /^(?:undefined|void\s*\(?\s*[\w.]+\s*\)?)$/.test(text);
}

/**
 * `$bindable(undefined)`, `$bindable<T>(undefined)` and `$bindable(void 0)`, as "file:line".
 *
 * The type argument is read to its own closing bracket, so one with brackets
 * of its own (`$bindable<(() => void) | undefined>(undefined)`) is found too.
 */
function bindableUndefined(source: string, name: string): string[] {
    const found: string[] = [];
    for (const match of source.matchAll(/\$bindable\b/g)) {
        let at = match.index + match[0].length;
        const space = () => {
            while (/\s/.test(source[at] ?? "")) at++;
        };
        space();
        if (source[at] === "<") {
            const end = closing(source, at);
            if (end < 0) continue;
            at = end + 1;
            space();
        }
        if (source[at] !== "(") continue;
        const end = closing(source, at);
        if (end < 0) continue;
        if (isUndefined(source.slice(at + 1, end))) found.push(`${name}:${source.slice(0, match.index).split("\n").length}`);
    }
    return found;
}

describe("a bindable prop without a fallback", () => {
    it("the scan finds every spelling, and not a real fallback or none", () => {
        const source = `<script lang="ts">
    let {
        value = $bindable(undefined),
        other = $bindable<string | undefined>(undefined),
        third = $bindable(void 0),
        callback = $bindable<(() => void) | undefined>(undefined),
        nested = $bindable<Map<string, (value: number) => void> | undefined>(void 0),
        called = $bindable(void(0)),
        spaced = $bindable < string > ( undefined ),
        wrapped = $bindable((undefined)),
        cast = $bindable(undefined as string | undefined),
        commented = $bindable(/* nothing yet */ undefined),
        trailing = $bindable(
            undefined,
        ),
        fine = $bindable(),
        typed = $bindable<string>(),
        typedCallback = $bindable<(() => void) | undefined>(),
        withFallback = $bindable(""),
        aFunction = $bindable<() => void>(() => undefined),
        aText = $bindable("undefined"),
        aName = $bindable(undefinedValue),
        aList = $bindable<string[]>([]),
    } = $props();
</script>`;
        expect(bindableUndefined(source, "Example.svelte")).toEqual(
            [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((line) => `Example.svelte:${line}`),
        );
    });

    it("src/components has none", () => {
        const files = svelteFiles(path.join(root, "src/components"));
        expect(files.length).toBeGreaterThan(100);
        const found = files.flatMap((file) =>
            bindableUndefined(fs.readFileSync(file, "utf-8"), path.relative(root, file).split(path.sep).join("/")),
        );
        expect(found).toEqual([]);
    });
});
