/**
 * The stylesheet edit of the add-on, as text in and text out. It imports
 * nothing, so it can be read and tested without `sv`.
 *
 * What it writes is what the library's getting-started guide prescribes for an
 * app with Tailwind CSS v4: the two theme files, imported after Tailwind.
 *
 *     @import "tailwindcss";
 *     @import "zabi-components/theme-only";
 *     @import "zabi-components/theme-dark-only";
 *
 * `theme-only` tells Tailwind to scan the package's components, so no
 * `@source` line is written.
 *
 * The package exports the same two files under other names, and a
 * stylesheet that has one of those has the file: LIGHT_IMPORTS and
 * DARK_IMPORTS list them, pair by pair. tests/sv-add.test.ts in the library's
 * repository holds the lists to `exports` in its package.json.
 */

/**
 * Every name the light theme has, and next to it in DARK_IMPORTS the dark file that goes with it.
 * The first pair is the one the add-on writes.
 */
export const LIGHT_IMPORTS = [
    'zabi-components/theme-only',
    'zabi-components/theme',
    'zabi-components/theme-core',
    'zabi-components/dist/zabi-components-theme-only.css',
    'zabi-components/dist/zabi-components-theme.css',
];
export const DARK_IMPORTS = [
    'zabi-components/theme-dark-only',
    'zabi-components/theme-dark',
    'zabi-components/theme-dark-core',
    'zabi-components/dist/zabi-components-theme-dark-only.css',
    'zabi-components/dist/zabi-components-theme-dark.css',
];
export const THEME_IMPORT = LIGHT_IMPORTS[0];
export const DARK_IMPORT = DARK_IMPORTS[0];
/** The theme files that start with `@import "tailwindcss"` themselves: a stylesheet with one of them imports Tailwind. */
const WITH_TAILWIND = [
    'zabi-components/theme',
    'zabi-components/theme-dark',
    'zabi-components/dist/zabi-components-theme.css',
    'zabi-components/dist/zabi-components-theme-dark.css',
];
/** The compiled stylesheet for apps without Tailwind. The guide: never next to the theme files. */
export const COMPILED_IMPORTS = ['zabi-components/css', 'zabi-components/dist/zabi-components.css'];

/**
 * The same text with every comment blanked, character for character, so a commented-out import
 * is not read as one. A `/*` inside a string (`content: "/*"`) is text: strings are stepped over,
 * with their escapes, and end at the line's end when they are not closed.
 */
function withoutComments(css) {
    let out = '';
    for (let i = 0; i < css.length; ) {
        const char = css[i];
        if (char === '"' || char === "'") {
            let end = i + 1;
            while (end < css.length && css[end] !== char && css[end] !== '\n') end += css[end] === '\\' ? 2 : 1;
            end = Math.min(end + 1, css.length);
            out += css.slice(i, end);
            i = end;
        } else if (char === '/' && css[i + 1] === '*') {
            const close = css.indexOf('*/', i + 2);
            const end = close === -1 ? css.length : close + 2;
            out += css.slice(i, end).replace(/[^\n\r]/g, ' ');
            i = end;
        } else {
            out += char;
            i += 1;
        }
    }
    return out;
}

/**
 * `@import` rules of a stylesheet: what each imports, the quote it uses, where it starts and
 * where its `;` ends (offsets in the text), and the indentation of its line.
 */
function readImports(css) {
    const masked = withoutComments(css);
    const found = [];
    const rule = /@import\s+(?:url\(\s*)?(["'])([^"'\n]+)\1[^;]*;/g;
    for (let match = rule.exec(masked); match; match = rule.exec(masked)) {
        const indent = /[ \t]*$/.exec(masked.slice(0, match.index))?.[0] ?? '';
        found.push({ specifier: match[2], quote: match[1], start: match.index, end: match.index + match[0].length, indent });
    }
    return found;
}

const isPlainTailwind = (specifier) => specifier === 'tailwindcss' || specifier.startsWith('tailwindcss/');
const isTailwind = (specifier) => isPlainTailwind(specifier) || WITH_TAILWIND.includes(specifier);

/** True when the stylesheet imports Tailwind CSS the v4 way: `@import "tailwindcss"`, or a theme file that does. */
export function importsTailwind(css) {
    return readImports(css).some((entry) => isTailwind(entry.specifier));
}

/** True when the stylesheet uses the Tailwind CSS v3 directives: `@tailwind base`. */
export function usesTailwindDirectives(css) {
    return /(^|[\s;}])@tailwind\s+\w+/.test(withoutComments(css));
}

/** The compiled, Tailwind-free stylesheet of the library as this stylesheet imports it, or undefined. */
export function compiledImport(css) {
    return readImports(css).find((entry) => COMPILED_IMPORTS.includes(entry.specifier))?.specifier;
}

/** True when the stylesheet imports the compiled, Tailwind-free stylesheet of the library. */
export function importsCompiledCss(css) {
    return compiledImport(css) !== undefined;
}

/** The line ending of the line `offset` is on; of the line before it for the last line; `\n` in a file with none. */
function lineEndingAt(css, offset) {
    const next = css.indexOf('\n', offset);
    if (next !== -1) return css[next - 1] === '\r' ? '\r\n' : '\n';
    const previous = css.lastIndexOf('\n', offset - 1);
    return previous > 0 && css[previous - 1] === '\r' ? '\r\n' : '\n';
}

/** The text with `@import <specifier>;` right after the import `anchor`. */
function insertAfter(css, anchor, specifier) {
    const statement = `@import ${anchor.quote}${specifier}${anchor.quote};`;
    const masked = withoutComments(css);
    const lineEnd = /\r?\n/.exec(masked.slice(anchor.end));
    const restEnd = lineEnd ? anchor.end + lineEnd.index : css.length;
    if (masked.slice(anchor.end, restEnd).trim() !== '') {
        // Something follows on the same line, a rule perhaps: an @import after a rule is dropped by
        // the browser, so the new one goes right after the semicolon.
        return `${css.slice(0, anchor.end)} ${statement}${css.slice(anchor.end)}`;
    }
    // A line of its own, after whatever comment ends the anchor's line, with that line's ending.
    return `${css.slice(0, restEnd)}${lineEndingAt(css, anchor.end)}${anchor.indent}${statement}${css.slice(restEnd)}`;
}

/** The text with `@import <specifier>;` right before the import `anchor`. */
function insertBefore(css, anchor, specifier) {
    const statement = `@import ${anchor.quote}${specifier}${anchor.quote};`;
    const lineStart = css.lastIndexOf('\n', anchor.start - 1) + 1;
    if (css.slice(lineStart, anchor.start).trim() !== '') return `${css.slice(0, anchor.start)}${statement} ${css.slice(anchor.start)}`;
    return `${css.slice(0, anchor.start)}${statement}${lineEndingAt(css, anchor.start)}${anchor.indent}${css.slice(anchor.start)}`;
}

/**
 * The stylesheet with the two theme imports after Tailwind's.
 *
 * Returns `false` when there is nothing to do: a light and a dark theme file
 * are imported already, under any of their names; the compiled stylesheet is
 * imported, which stands in for both; or the file does not import Tailwind
 * (the caller says why and changes nothing). An import that is already there
 * stays where it is, and the one that is missing is the other of its pair
 * (`theme` gets `theme-dark`). Every line keeps its own ending, and a second
 * run changes nothing.
 */
export function addThemeImports(css) {
    const imports = readImports(css);
    if (!imports.some((entry) => isTailwind(entry.specifier))) return false;
    if (imports.some((entry) => COMPILED_IMPORTS.includes(entry.specifier))) return false;

    const light = imports.filter((entry) => LIGHT_IMPORTS.includes(entry.specifier)).at(-1);
    const dark = imports.find((entry) => DARK_IMPORTS.includes(entry.specifier));
    if (light && dark) return false;

    if (light) return insertAfter(css, light, DARK_IMPORTS[LIGHT_IMPORTS.indexOf(light.specifier)]);
    if (dark) return insertBefore(css, dark, LIGHT_IMPORTS[DARK_IMPORTS.indexOf(dark.specifier)]);

    const tailwind = imports.filter((entry) => isPlainTailwind(entry.specifier)).at(-1);
    const withLight = insertAfter(css, tailwind, THEME_IMPORT);
    const added = readImports(withLight).find((entry) => entry.specifier === THEME_IMPORT);
    return insertAfter(withLight, added, DARK_IMPORT);
}
