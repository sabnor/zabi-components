import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The `data-*` attributes the docs tell an app to write, select on or look
 * for. CHANGELOG.md promises not to rename or remove a "documented data
 * attribute" in 10.x, and points at the two tables under "Data attributes" in
 * THEMING.md for which ones that is.
 *
 * Each row of those tables is tied here to the source that writes the
 * attribute (a component's markup) or reads it (a selector in the theme or in
 * a component). The list in the guide and the list in this file have to be
 * the same, so a row cannot be added to the promise without a check, and an
 * attribute cannot leave the source while the guide still names it.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");

/** attribute → the source files that have to keep it, and how it appears there. */
const WRITTEN_BY_THE_APP: Record<string, { files: string[]; as: (name: string) => RegExp }> = {
    "data-theme": { files: ["src/app.css"], as: (name) => new RegExp(`^\\[${name}="light"\\]`, "m") },
    "data-materials": { files: ["src/app.css"], as: (name) => new RegExp(`\\[${name}="opaque"\\]`) },
    "data-touch-targets": { files: ["src/app.css"], as: (name) => new RegExp(`\\[${name}="always"\\]`) },
    "data-required-marks": { files: ["src/app.css"], as: (name) => new RegExp(`\\[${name}="none"\\]`) },
    "data-zabi-reveal": { files: ["src/app.css"], as: (name) => new RegExp(`\\[${name}="(rise|fade|scale)"\\]`) },
    "data-zabi-entrance": { files: ["src/app.css"], as: (name) => new RegExp(`\\[${name}="(rise|fade|scale)"\\]`) },
    "data-label": { files: ["src/components/atoms/Table.svelte"], as: (name) => new RegExp(`attr\\(${name}\\)`) },
    "data-sheet-no-drag": { files: ["src/components/util/sheet-drag.ts"], as: (name) => new RegExp(`"[^"\\n]*\\[${name}\\][^"\\n]*"`) },
};

/** An attribute in a component's markup, on a line of its own or in its tag: `data-x`, `data-x="…"` or `data-x={…}`. */
const inMarkup = (name: string) => new RegExp(`^\\s+(<[a-z]+ [^\\n]*)?${name}(=["{]|\\s*$|[ >])`, "m");

const WRITTEN_BY_A_COMPONENT: Record<string, string[]> = {
    "data-scrolled-under": [
        "src/components/molecules/AppBar.svelte",
        "src/components/organisms/TopNavbar.svelte",
        "src/components/molecules/BottomTabBar.svelte",
        "src/components/molecules/StickyActionBar.svelte",
    ],
    "data-bar-edge": ["src/components/molecules/BottomTabBar.svelte", "src/components/molecules/StickyActionBar.svelte"],
    "data-scrolled-top": ["src/components/organisms/AppShell.svelte"],
    "data-scrolled-bottom": ["src/components/organisms/AppShell.svelte"],
    "data-navigation-placement": ["src/components/organisms/AppShell.svelte"],
    "data-app-shell-scroller": ["src/components/organisms/AppShell.svelte"],
    "data-paused": ["src/components/molecules/ToasterToast.svelte"],
    "data-skeleton": ["src/components/atoms/Skeleton.svelte"],
    "data-invalid": [
        "src/components/atoms/PickerField.svelte",
        "src/components/atoms/SelectionControl.svelte",
        "src/components/molecules/CheckboxGroup.svelte",
        "src/components/molecules/ChipGroup.svelte",
    ],
    // Which field marks what is in tests/field-text-attributes.test.ts.
    "data-field-label": [
        "src/components/atoms/CodeField.svelte",
        "src/components/atoms/Input.svelte",
        "src/components/atoms/PickerField.svelte",
        "src/components/atoms/Rating.svelte",
        "src/components/atoms/Select.svelte",
        "src/components/atoms/Slider.svelte",
        "src/components/atoms/Textarea.svelte",
        "src/components/molecules/CheckboxGroup.svelte",
        "src/components/molecules/ChipGroup.svelte",
        "src/components/molecules/DateRangeField.svelte",
        "src/components/molecules/FileUpload.svelte",
        "src/components/molecules/FormField.svelte",
        "src/components/molecules/ImageUpload.svelte",
        "src/components/molecules/MultiSelect.svelte",
        "src/components/molecules/RadioGroup.svelte",
    ],
    "data-field-choice": [
        "src/components/atoms/SelectionControl.svelte",
        "src/components/atoms/Toggle.svelte",
        "src/components/molecules/RadioGroup.svelte",
    ],
    "data-field-hint": [
        "src/components/atoms/FieldMessages.svelte",
        "src/components/atoms/Slider.svelte",
        "src/components/molecules/FormField.svelte",
    ],
};

/** The attributes named in the first column of the table that follows `intro` in the guide's section. */
function documented(intro: string): string[] {
    const guide = read("THEMING.md");
    const start = guide.indexOf("### Data attributes");
    expect(start, "THEMING.md has no “Data attributes” section").toBeGreaterThan(-1);
    const section = guide.slice(start, guide.indexOf("\n---", start));
    const from = section.indexOf(intro);
    expect(from, `no table introduced by “${intro}”`).toBeGreaterThan(-1);
    const rows = section
        .slice(from + intro.length)
        .trimStart()
        .split("\n\n")[0]
        .split("\n")
        .slice(2);
    return rows.flatMap((row) => [...row.split("|")[1].matchAll(/`(data-[a-z-]+)`/g)].map((match) => match[1]));
}

describe("documented data attributes", () => {
    it("the guide lists the attributes an app writes, and this file checks each", () => {
        expect(documented("Written by the app, read by the library:").sort()).toEqual(Object.keys(WRITTEN_BY_THE_APP).sort());
    });

    it("the guide lists the attributes a component writes, and this file checks each", () => {
        expect(documented("Written by a component:").sort()).toEqual(Object.keys(WRITTEN_BY_A_COMPONENT).sort());
    });

    it.each(Object.entries(WRITTEN_BY_THE_APP))("%s is still read by the library", (name, { files, as }) => {
        for (const file of files) expect(as(name).test(read(file)), `${file} no longer reads ${name}`).toBe(true);
    });

    it.each(Object.entries(WRITTEN_BY_A_COMPONENT))("%s is still written by its component", (name, files) => {
        for (const file of files) expect(inMarkup(name).test(read(file)), `${file} no longer writes ${name}`).toBe(true);
    });

    it("the promise in the changelog and in RELEASING.md points at the list", () => {
        for (const file of ["CHANGELOG.md", "RELEASING.md"]) {
            expect(read(file).includes("THEMING.md#data-attributes"), `${file} does not link to the list`).toBe(true);
        }
    });
});
