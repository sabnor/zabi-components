#!/usr/bin/env node
/**
 * Writes the version of package.json into the other files that state it.
 *
 * SYNCED_FILES is the list. Today it is the two plugin manifests,
 * .claude-plugin/plugin.json and .cursor-plugin/plugin.json, which describe
 * the skill in skills/zabi-components to Claude Code and to Cursor. A file
 * that states the version goes on the list, not into a script of its own.
 * (sv-add/package.json is not one: the add-on has a version of its own, and
 * tests/sv-add.test.ts holds its major to the library's.)
 *
 * It is the `version` script of package.json, with --stage: `npm version
 * <bump>` runs it after it has written package.json and before it commits,
 * so the commit and the tag it makes carry these files. With
 * --no-git-tag-version nothing is committed, and the files are left staged
 * next to package.json.
 *
 *   node scripts/sync-versions.js           write
 *   node scripts/sync-versions.js --stage   write, then `git add` the files
 *   node scripts/sync-versions.js --check   exit 1 if a file states another version; writes nothing
 *
 * tests/sync-versions.test.ts runs all three, and `npm version`, in a copy.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Relative to the root of the repository. Each has one top-level `"version": "…"`. */
export const SYNCED_FILES = ['.claude-plugin/plugin.json', '.cursor-plugin/plugin.json'];

const VERSION_RE = /("version":\s*")([^"]*)(")/;

const defaultRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const versionOf = (root) => JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;

/** What is out of step under `root`, one sentence for each file. Empty when nothing is. */
export function versionProblems(root = defaultRoot) {
    const version = versionOf(root);
    const problems = [];
    for (const file of SYNCED_FILES) {
        const stated = VERSION_RE.exec(fs.readFileSync(path.join(root, file), 'utf8'))?.[2];
        if (stated === undefined) problems.push(`${file} has no "version"`);
        else if (stated !== version) problems.push(`${file} states ${stated}, package.json is ${version}`);
    }
    return problems;
}

/**
 * Writes the version into each file. Only the value changes, so a file keeps its own layout.
 * @returns The files that were changed. Throws when one has no version to set.
 */
export function syncVersions(root = defaultRoot) {
    const version = versionOf(root);
    const changed = [];
    for (const file of SYNCED_FILES) {
        const target = path.join(root, file);
        const text = fs.readFileSync(target, 'utf8');
        if (!VERSION_RE.test(text)) throw new Error(`${file} has no "version" to set`);
        const next = text.replace(VERSION_RE, `$1${version}$3`);
        if (next === text) continue;
        fs.writeFileSync(target, next);
        changed.push(file);
    }
    return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const flags = process.argv.slice(2);
    const unknown = flags.find((flag) => flag !== '--check' && flag !== '--stage');
    if (unknown) {
        process.stderr.write(`sync-versions: unknown option ${unknown}. Options: --check, --stage.\n`);
        process.exit(2);
    }
    if (flags.includes('--check')) {
        const problems = versionProblems();
        for (const problem of problems) process.stderr.write(`sync-versions: ${problem}. Run node scripts/sync-versions.js.\n`);
        process.exit(problems.length ? 1 : 0);
    }
    try {
        for (const file of syncVersions()) process.stdout.write(`sync-versions: ${file} is now ${versionOf(defaultRoot)}\n`);
    } catch (error) {
        process.stderr.write(`sync-versions: ${error.message}.\n`);
        process.exit(1);
    }
    if (flags.includes('--stage')) {
        const inRepository = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: defaultRoot, encoding: 'utf8' });
        // `error` is set when the command could not be run at all: then there is no status and no answer to read.
        if (inRepository.error) {
            const why = inRepository.error.code === 'ENOENT' ? 'git was not found on the PATH' : `git could not be run (${inRepository.error.message})`;
            process.stderr.write(`sync-versions: ${why}, so the files are written and not staged.\n`);
        } else if (inRepository.status !== 0) {
            process.stderr.write('sync-versions: this folder is not a git repository, so the files are written and not staged.\n');
        } else {
            const added = spawnSync('git', ['add', '--', ...SYNCED_FILES], { cwd: defaultRoot, encoding: 'utf8' });
            if (added.error || added.status !== 0) {
                process.stderr.write(`sync-versions: git add failed:\n${added.error ? added.error.message : added.stderr}\n`);
                process.exit(1);
            }
        }
    }
}
