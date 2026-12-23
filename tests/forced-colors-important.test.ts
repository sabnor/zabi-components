import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

/**
 * A colour set for forced colours has to win over the role class beside it.
 *
 * The role classes of src/app.css (`text-headline`, `border-border`, `bg-card`)
 * are written by hand, and in src/app.css and in `zabi-components/css` they are
 * outside the cascade layers. A Tailwind utility is inside one, so
 * `text-headline forced-colors:text-[HighlightText]` keeps the headline
 * colour, which forced colours then turn into the page's text colour: the
 * active option of MultiSelect was that colour on the Highlight fill. With the
 * important modifier (`forced-colors:text-[color:HighlightText]!`) the utility
 * wins wherever the role class is.
 *
 * Two rules, read from the sources since no jsdom test sees a cascade:
 * - a forced-colours text colour is always important: the text class of an
 *   element is often on another line of the same class list;
 * - a forced-colours border or background colour is important when the same
 *   string names a hand-written class of that property.
 *
 * A third rule, for a fill with text on it. With forced colours Chromium
 * paints a box of the page's colour behind every run of text, so a class list
 * that fills an element with `Highlight` and writes its text in
 * `HighlightText` showed the text on that box, not on the fill (and as a
 * solid box where the two colours are the same). The element has to say
 * `forced-color-adjust-none` in the same string, as the `<style>` blocks of
 * SegmentedControl and Calendar say `forced-color-adjust: none`.
 *
 * playwright/multi-select.spec.ts and playwright/command-palette.spec.ts read
 * the colours in a browser with forced colours on, and count the painted
 * pixels of the active row.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function sourceFiles(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(file);
        return /\.(svelte|ts)$/.test(entry.name) ? [file] : [];
    });
}

/** The classes src/app.css writes by hand outside a layer, by the property they set. */
function handWritten(css: string): Record<"bg" | "border", Set<string>> {
    const found = { bg: new Set<string>(), border: new Set<string>() };
    postcss.parse(css).each((node) => {
        if (node.type !== "rule") return;
        const props = new Set<string>();
        node.walkDecls((decl) => void props.add(decl.prop));
        for (const selector of node.selectors) {
            const name = /^\.([\w-]+)$/.exec(selector.trim())?.[1];
            if (!name) continue;
            if (props.has("background-color") || props.has("background")) found.bg.add(name);
            if (props.has("border-color")) found.border.add(name);
        }
    });
    return found;
}

const FORCED = /(?<![\w-])((?:[\w-]+(?:\[[^\]\s]*\])?:)*forced-colors:(?:[\w-]+(?:\[[^\]\s]*\])?:)*(text|bg|border)-\[[^\]\s]*\])(!?)/g;
const STRING = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g;

function notImportant(source: string, name: string, classes: Record<"bg" | "border", Set<string>>): string[] {
    const found: string[] = [];
    for (const literal of source.matchAll(STRING)) {
        const names = new Set(literal[0].slice(1, -1).split(/\s+/));
        for (const match of literal[0].matchAll(FORCED)) {
            const [, utility, property, important] = match;
            if (important) continue;
            // `text-[length:…]` and the like set no colour.
            if (/-\[(length|size):/.test(utility)) continue;
            const beside = property === "text" ? true : [...names].some((other) => classes[property as "bg" | "border"].has(other));
            if (beside) found.push(`${name}:${source.slice(0, literal.index).split("\n").length} ${utility}`);
        }
    }
    return found;
}

/** Class lists that fill with Highlight and write HighlightText without opting out of the box behind text. */
function fillWithoutOptOut(source: string, name: string): string[] {
    const found: string[] = [];
    for (const literal of source.matchAll(STRING)) {
        const text = literal[0].slice(1, -1);
        const names = text.split(/\s+/);
        const fills = names.some((one) => /forced-colors:(?:[\w-]+(?:\[[^\]\s]*\])?:)*bg-\[(?:color:)?Highlight\]!?$/.test(one));
        const writes = names.some((one) => /forced-colors:(?:[\w-]+(?:\[[^\]\s]*\])?:)*text-\[(?:color:)?HighlightText\]!?$/.test(one));
        if (fills && writes && !names.includes("forced-color-adjust-none")) {
            found.push(`${name}:${source.slice(0, literal.index).split("\n").length}`);
        }
    }
    return found;
}

describe("a colour for forced colours beside a role class", () => {
    const classes = handWritten(fs.readFileSync(path.join(root, "src/app.css"), "utf-8"));

    it("src/app.css writes role classes outside the layers", () => {
        expect(classes.border.has("border-border")).toBe(true);
        expect(classes.bg.has("bg-card")).toBe(true);
    });

    it("the scan finds a text colour anywhere and a border or fill beside a role class, and takes the important ones", () => {
        const source = [
            'const a = "text-headline forced-colors:text-[HighlightText]";',
            'const b = "forced-colors:text-[color:GrayText]!";',
            'const c = "border border-border forced-colors:border-[CanvasText]";',
            'const d = "border border-transparent forced-colors:border-[color:ButtonBorder]";',
            'const e = "bg-card forced-colors:has-[:checked]:bg-[Highlight]";',
            'const f = "bg-card forced-colors:bg-[Highlight]! border-border forced-colors:border-[CanvasText]!";',
            'const g = "disabled:forced-colors:text-[color:GrayText]";',
        ].join("\n");
        expect(notImportant(source, "Example.svelte", classes)).toEqual([
            "Example.svelte:1 forced-colors:text-[HighlightText]",
            "Example.svelte:3 forced-colors:border-[CanvasText]",
            "Example.svelte:5 forced-colors:has-[:checked]:bg-[Highlight]",
            "Example.svelte:7 disabled:forced-colors:text-[color:GrayText]",
        ]);
    });

    it("src/components has none that a role class would beat", () => {
        const files = sourceFiles(path.join(root, "src/components"));
        expect(files.length).toBeGreaterThan(100);
        const found = files.flatMap((file) => notImportant(fs.readFileSync(file, "utf-8"), path.relative(root, file).split(path.sep).join("/"), classes));
        expect(found).toEqual([]);
    });

    it("the scan finds a Highlight fill with HighlightText that does not opt out of the box behind text", () => {
        const source = [
            'const a = "bg-card forced-colors:bg-[Highlight] forced-colors:text-[color:HighlightText]!";',
            'const b = "forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[color:HighlightText]!";',
            'const c = "forced-colors:bg-[Highlight]";',
            'const d = "forced-colors:text-[color:HighlightText]!";',
            'const e = "forced-colors:bg-[color:Highlight]! forced-colors:has-[:checked]:text-[HighlightText]!";',
        ].join("\n");
        expect(fillWithoutOptOut(source, "Example.svelte")).toEqual(["Example.svelte:1", "Example.svelte:5"]);
    });

    it("src/components has no Highlight fill with text on it that keeps the box behind the text", () => {
        const files = sourceFiles(path.join(root, "src/components"));
        const found = files.flatMap((file) => fillWithoutOptOut(fs.readFileSync(file, "utf-8"), path.relative(root, file).split(path.sep).join("/")));
        expect(found).toEqual([]);
        // The two that have such a row: the scan reads them.
        for (const name of ["molecules/CommandPalette.svelte", "molecules/MultiSelect.svelte"]) {
            const source = fs.readFileSync(path.join(root, "src/components", name), "utf-8");
            expect(source).toMatch(/forced-color-adjust-none forced-colors:bg-\[Highlight\] forced-colors:text-\[color:HighlightText\]!/);
        }
    });
});
