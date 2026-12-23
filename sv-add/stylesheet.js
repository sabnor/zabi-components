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
 */

export const THEME_IMPORT = 'zabi-components/theme-only';
export const DARK_IMPORT = 'zabi-components/theme-dark-only';
/** The compiled stylesheet for apps without Tailwind. The guide: never next to the theme files. */
export const COMPILED_IMPORTS = ['zabi-components/css', 'zabi-components/dist/zabi-components.css'];

/** The same text with every comment blanked, line for line, so a commented-out import is not read as one. */
function withoutComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
}

/** `@import` rules of a stylesheet: what each imports, the quote it uses and the line its `;` is on. */
function readImports(css) {
    const masked = withoutComments(css);
    const found = [];
    const rule = /@import\s+(?:url\(\s*)?(["'])([^"']+)\1[^;]*;/g;
    for (let match = rule.exec(masked); match; match = rule.exec(masked)) {
        const end = match.index + match[0].length;
        const indent = /[ \t]*$/.exec(masked.slice(0, match.index))?.[0] ?? '';
        found.push({ specifier: match[2], quote: match[1], endLine: masked.slice(0, end).split('\n').length - 1, indent });
    }
    return found;
}

const isTailwind = (specifier) => specifier === 'tailwindcss' || specifier.startsWith('tailwindcss/');

/** True when the stylesheet imports Tailwind CSS the v4 way: `@import "tailwindcss"`. */
export function importsTailwind(css) {
    return readImports(css).some((entry) => isTailwind(entry.specifier));
}

/** True when the stylesheet uses the Tailwind CSS v3 directives: `@tailwind base`. */
export function usesTailwindDirectives(css) {
    return /(^|[\s;}])@tailwind\s+\w+/.test(withoutComments(css));
}

/** True when the stylesheet imports the compiled, Tailwind-free stylesheet of the library. */
export function importsCompiledCss(css) {
    return readImports(css).some((entry) => COMPILED_IMPORTS.includes(entry.specifier));
}

/**
 * The stylesheet with the two theme imports after Tailwind's.
 *
 * Returns `false` when there is nothing to do: both imports are there, or the
 * file does not import Tailwind (the caller says why and changes nothing). An
 * import that is already there stays where it is, and a second run changes
 * nothing.
 */
export function addThemeImports(css) {
    let imports = readImports(css);
    if (!imports.some((entry) => isTailwind(entry.specifier))) return false;

    const has = (specifier) => imports.some((entry) => entry.specifier === specifier);
    if (has(THEME_IMPORT) && has(DARK_IMPORT)) return false;

    const newline = css.includes('\r\n') ? '\r\n' : '\n';
    const lines = css.split(/\r?\n/);
    /** Puts one import on the line after the last import that matches. */
    const insertAfter = (matches, specifier) => {
        const anchor = imports.filter((entry) => matches(entry.specifier)).at(-1);
        lines.splice(anchor.endLine + 1, 0, `${anchor.indent}@import ${anchor.quote}${specifier}${anchor.quote};`);
        imports = readImports(lines.join('\n'));
    };

    if (!has(THEME_IMPORT)) insertAfter(isTailwind, THEME_IMPORT);
    if (!has(DARK_IMPORT)) insertAfter((specifier) => specifier === THEME_IMPORT, DARK_IMPORT);

    return lines.join(newline);
}
