import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { readsBeforeDeclared } from "./derived-order.scan";

/**
 * No value in a component's script is worked out from a name declared below it.
 *
 *     const classes = $derived(asDrawer ? "hidden lg:flex" : "flex");
 *     const asDrawer = $derived(mobile === "drawer");
 *
 * In a browser that works: a derived is worked out when it is first read,
 * which is in the markup, after the whole script has run. On the server,
 * Svelte 5.43.8 (the lowest version the package allows) up to 5.51.5 compile
 * a derived to a plain `const` holding its value, in the order of the file,
 * so the first line reads `asDrawer` before it exists: "Cannot access
 * 'asDrawer' before initialization", and the page is a 500. Svelte 5.52.0 and
 * newer keep a derived lazy on the server too.
 *
 * The Svelte installed here is newer, so no test that renders can see it:
 * this one reads the sources, as tests/optional-parameters.test.ts does. The
 * compatibility gate (`npm run test:compat`, profile `floor`) renders every
 * component on Svelte 5.43.8 and is where it was found: Select and
 * SidebarShell did not render on the server there.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function svelteFiles(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) return svelteFiles(file);
        return entry.name.endsWith(".svelte") ? [file] : [];
    });
}

const describeFinding = (found: ReturnType<typeof readsBeforeDeclared>) =>
    found.map((entry) => `${entry.file}:${entry.line} ${entry.name} reads ${entry.reads}${entry.through ? ` through ${entry.through}()` : ""}`);

describe("a value in a component's script reads only what is declared above it", () => {
    it("the scan finds a derived, a derived.by, a plain value and a read through a function, and not a function that is only held", () => {
        const source = `<script lang="ts">
    import { onMount } from "svelte";
    let { mobile, size = fallback }: { mobile?: string; size?: Size } = $props();
    type Size = "sm" | "md";
    const fallback: Size = "md";
    const display = $derived(asDrawer ? "hidden lg:flex" : "flex");
    const classes = $derived.by(() => {
        return [isEmpty() && "placeholder", pad()].filter((item) => item !== hidden);
    });
    const heldOnly = $derived(() => PAD[size]);
    function pad() { return PAD[size]; }
    const label = text.toUpperCase();
    $effect(() => { console.log(text); });
    onMount(() => { console.log(text); });
    const asDrawer = $derived(mobile === "drawer");
    const isEmpty = $derived(() => mobile === undefined);
    const hidden = "hidden";
    const PAD = { sm: "pe-9", md: "pe-10" } as const;
    const text = "x";
    const fine = $derived(asDrawer && isEmpty() ? PAD.sm : text);
</script>

<p class={heldOnly()}>{display}</p>`;
        expect(describeFinding(readsBeforeDeclared(source, "Example.svelte"))).toEqual([
            "Example.svelte:3 mobile, size reads fallback",
            "Example.svelte:6 display reads asDrawer",
            "Example.svelte:7 classes reads isEmpty",
            "Example.svelte:7 classes reads PAD through pad()",
            "Example.svelte:7 classes reads hidden",
            "Example.svelte:12 label reads text",
        ]);
    });

    it.each(["src/components", "src/routes/components", "src/lib"])("%s has none", (directory) => {
        const files = svelteFiles(path.join(root, directory));
        expect(files.length).toBeGreaterThan(directory === "src/components" ? 100 : 5);
        const found = files.flatMap((file) =>
            readsBeforeDeclared(fs.readFileSync(file, "utf-8"), path.relative(root, file).split(path.sep).join("/")),
        );
        expect(describeFinding(found)).toEqual([]);
    });
});
