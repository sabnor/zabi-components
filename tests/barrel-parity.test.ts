import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The root entry and the three layer entries are written by hand. Combobox was
 * in the root and missing from `zabi-components/molecules` for a whole release,
 * so an app importing from the layer could not get it. Every component is in
 * the root and in exactly one layer; the root alone also re-exports icons.
 */

const componentExports = (file: string) => {
    const source = readFileSync(file, "utf8");
    const found = new Map<string, string>();
    for (const match of source.matchAll(/export\s+\{\s*default\s+as\s+(\w+)\s*\}\s+from\s+['"]([^'"]+)['"]/g)) {
        found.set(match[1], match[2]);
    }
    return found;
};

const root = componentExports("src/components/index.ts");
const layers = ["atoms", "molecules", "organisms"].map(
    (layer) => [layer, componentExports(`src/components/${layer}/index.ts`)] as const,
);

describe("the root entry and the layer entries", () => {
    it("every component in the root is in its layer's entry", () => {
        const missing = [...root]
            .filter(([, path]) => !path.startsWith("@lucide/"))
            .filter(([name, path]) => {
                const layer = layers.find(([layerName]) => path.startsWith(`./${layerName}/`));
                return !layer || !layer[1].has(name);
            })
            .map(([name]) => name);
        expect(missing).toEqual([]);
    });

    it("every component in a layer's entry is in the root", () => {
        const missing = layers.flatMap(([, names]) => [...names.keys()]).filter((name) => !root.has(name));
        expect(missing).toEqual([]);
    });

    it("no component is in two layers", () => {
        const seen = new Map<string, number>();
        for (const [, names] of layers) for (const name of names.keys()) seen.set(name, (seen.get(name) ?? 0) + 1);
        expect([...seen].filter(([, count]) => count > 1).map(([name]) => name)).toEqual([]);
    });
});
