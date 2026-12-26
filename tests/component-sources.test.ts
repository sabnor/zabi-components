import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// @ts-expect-error a build script, in plain JavaScript
import { componentSources, SOURCE_LAYERS } from "../scripts/component-sources.js";

/**
 * `zabi-components/source/<Name>` is an import path an app writes, and 10.0
 * promises not to take one away. So there is a file for each component the
 * package exports and for nothing else: a file the components only use
 * between themselves (TemporalField, FieldMessages) may be renamed or merged
 * in a minor, and its classes still come with the component that draws it and
 * with its layer.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const sources = componentSources() as {
    components: Record<string, string[]>;
    internal: Record<string, string[]>;
    layers: Record<string, string[]>;
};

/** `export { default as Name } from './…/Name.svelte'` in an index file. */
function exportedComponents(file: string): string[] {
    const code = fs.readFileSync(path.join(root, file), "utf-8");
    return [...code.matchAll(/export\s*\{\s*default as (\w+)\s*\}\s*from\s*'[^']+\.svelte'/g)].map((match) => match[1]);
}

const INTERNAL = [
    "FieldMessages",
    "ListItemLeading",
    "MonthGrid",
    "PropsTable",
    "SelectionControl",
    "TemporalField",
    "TimeColumn",
    "ToasterToast",
    "TopNavbarSheetContent",
];

describe("per-component source files", () => {
    it("there is one for each component a layer index or ./map exports, and for no other file", () => {
        const exported = [
            ...SOURCE_LAYERS.flatMap((layer: string) => exportedComponents(`src/components/${layer}/index.ts`)),
            ...exportedComponents("src/components/map.ts"),
        ].sort();
        expect(Object.keys(sources.components).sort()).toEqual(exported);
        expect(exported).toContain("MapView");
        expect(exported.length).toBeGreaterThan(110);
    });

    it("the files components only use between themselves have none", () => {
        expect(Object.keys(sources.internal).sort()).toEqual(INTERNAL);
        for (const name of INTERNAL) expect(sources.components[name], name).toBeUndefined();
    });

    it("their classes still come with the component that draws them, and with the layer", () => {
        expect(sources.components.MonthField).toContain("atoms/TemporalField.svelte");
        expect(sources.components.MonthField).toContain("atoms/MonthGrid.svelte");
        expect(sources.components.Input).toContain("atoms/FieldMessages.svelte");
        expect(sources.layers.atoms).toContain("atoms/TemporalField.svelte");
        expect(sources.layers.molecules).toContain("molecules/ToasterToast.svelte");
        expect(sources.layers.organisms).toContain("organisms/TopNavbarSheetContent.svelte");
        for (const [name, paths] of Object.entries(sources.internal)) {
            for (const item of paths) {
                expect(Object.values(sources.layers).some((layer) => layer.includes(item)), `${name}: ${item}`).toBe(true);
            }
        }
    });
});
