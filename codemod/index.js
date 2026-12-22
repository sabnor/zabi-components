/**
 * The codemods that ship with zabi-components, one per major version.
 * `zabi-codemod` (cli.js) is the command line over this.
 */

import fs from 'node:fs';
import v10 from './v10.js';
import { collectFiles } from './lib/files.js';

/** @type {Record<string, { name: string, description: string, transform: typeof import('./v10.js').transform }>} */
export const transforms = { v10 };

/**
 * Runs a transform over files and directories.
 *
 * @param {string} name                 A key of `transforms`.
 * @param {string[]} targets            Files or directories.
 * @param {{ write?: boolean, from?: string[] }} [options]
 *   `write: false` reads and reports only.
 * @returns {{ file: string, before: string, after: string, rewrites: any[], manual: any[], notes: any[], error?: string }[]}
 *   One entry per file that has something to report.
 */
export function run(name, targets, options = {}) {
    const chosen = transforms[name];
    if (!chosen) throw new Error(`Unknown transform "${name}". Known: ${Object.keys(transforms).join(', ')}`);
    const results = [];
    for (const file of collectFiles(targets)) {
        const before = fs.readFileSync(file, 'utf8');
        let result;
        try {
            result = chosen.transform(before, file, { from: options.from });
        } catch (error) {
            results.push({ file, before, after: before, rewrites: [], manual: [], notes: [], error: firstLine(error) });
            continue;
        }
        if (result.rewrites.length + result.manual.length + result.notes.length === 0) continue;
        if (options.write !== false && result.code !== before) fs.writeFileSync(file, result.code, 'utf8');
        results.push({ file, before, after: result.code, rewrites: result.rewrites, manual: result.manual, notes: result.notes });
    }
    return results;
}

const firstLine = (error) => String(error?.message ?? error).split('\n')[0];
