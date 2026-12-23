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

/** `$bindable(undefined)`, `$bindable<T>(undefined)` and `$bindable(void 0)`, as "file:line". */
function bindableUndefined(source: string, name: string): string[] {
    const found: string[] = [];
    const pattern = /\$bindable\s*(?:<[^()]*>)?\s*\(\s*(?:undefined|void 0)\s*\)/g;
    for (const match of source.matchAll(pattern)) found.push(`${name}:${source.slice(0, match.index).split("\n").length}`);
    return found;
}

describe("a bindable prop without a fallback", () => {
    it("the scan finds the three spellings, and not a real fallback or none", () => {
        const source = `<script lang="ts">
    let {
        value = $bindable(undefined),
        other = $bindable<string | undefined>(undefined),
        third = $bindable(void 0),
        fine = $bindable(),
        typed = $bindable<string>(),
        withFallback = $bindable(""),
    } = $props();
</script>`;
        expect(bindableUndefined(source, "Example.svelte")).toEqual(["Example.svelte:3", "Example.svelte:4", "Example.svelte:5"]);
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
