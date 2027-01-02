/**
 * Parsing and editing by position.
 *
 * The parser is Svelte's own (`svelte/compiler`), which an app that uses
 * zabi-components always has: `svelte` is a peer dependency. It gives every
 * tag, attribute and script node a start and an end in the source, so a
 * rewrite replaces exactly those characters and leaves the rest of the file,
 * its formatting and its line endings, as they were.
 */

import { parse } from 'svelte/compiler';

const MODULE_OPEN_TS = '<script lang="ts">';
const MODULE_OPEN_JS = '<script>';
const MODULE_CLOSE = '</script>';

/**
 * @param {string} source
 * @param {string} filename
 * @returns {{ ast: any, text: string, offset: number, tail: number }}
 *   `text` is what the positions in `ast` refer to; `offset` and `tail` are
 *   what was put around `source` to make it (zero for a .svelte file).
 */
export function parseFile(source, filename) {
    if (filename.endsWith('.svelte')) {
        return { ast: parse(source, { modern: true, filename }), text: source, offset: 0, tail: 0 };
    }
    // A .ts or .js module is parsed as the script of a component. Svelte
    // exports no module parser, and this one reads TypeScript. The opening
    // tag has no line break, so line numbers are those of the file.
    //
    // The script ends at the first "</script", also inside a string. One in
    // the module is hidden from the parser behind a character of the same
    // width, so every position still holds for the text as it was written.
    const hidden = source.replace(/<\/(?=script)/gi, '<_');
    const attempts = /\.[cm]?js$/.test(filename) ? [MODULE_OPEN_TS, MODULE_OPEN_JS] : [MODULE_OPEN_TS];
    let failure;
    for (const open of attempts) {
        try {
            const ast = parse(open + hidden + MODULE_CLOSE, { modern: true, filename });
            return { ast, text: open + source + MODULE_CLOSE, offset: open.length, tail: MODULE_CLOSE.length };
        } catch (error) {
            failure ??= error;
        }
    }
    throw failure;
}

/**
 * Calls `visit` for every node of the tree, parents first.
 * @param {any} node
 * @param {(node: any, parent: any) => void} visit
 */
export function walk(node, visit, parent = null, seen = new WeakSet()) {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
        for (const child of node) walk(child, visit, parent, seen);
        return;
    }
    const isNode = typeof node.type === 'string';
    if (isNode) visit(node, parent);
    for (const key of Object.keys(node)) {
        // The stylesheet has no component tags; metadata and loc are not syntax.
        if (key === 'css' || key === 'metadata' || key === 'loc' || key === 'comments') continue;
        walk(node[key], visit, isNode ? node : parent, seen);
    }
}

/**
 * @param {string} text
 * @param {{ start: number, end: number, replacement: string }[]} edits
 */
export function applyEdits(text, edits) {
    const ordered = [...edits].sort((a, b) => b.start - a.start);
    let previousStart = Infinity;
    let result = text;
    for (const edit of ordered) {
        if (edit.end > previousStart) throw new Error(`overlapping edits at ${edit.start}`);
        result = result.slice(0, edit.start) + edit.replacement + result.slice(edit.end);
        previousStart = edit.start;
    }
    return result;
}

/** 1-based line of a position. */
export function lineAt(text, position) {
    let line = 1;
    for (let i = text.indexOf('\n'); i !== -1 && i < position; i = text.indexOf('\n', i + 1)) line += 1;
    return line;
}
