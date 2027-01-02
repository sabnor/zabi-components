#!/usr/bin/env node
/**
 * zabi-codemod — rewrites an app's source for a new major of zabi-components.
 *
 *   npx -p zabi-components@10 zabi-codemod v10 src
 *
 * The package is named because the bin is not a package of its own: in an app
 * that does not have 10.x installed, a bare `npx zabi-codemod` asks the registry
 * for a package called zabi-codemod.
 *
 * Exit codes: 0 done · 1 --check and something is still to do · 2 bad usage.
 */

import fs from 'node:fs';
import path from 'node:path';
import { run, transforms } from './index.js';

const HELP = `zabi-codemod: move an app to a new major version of zabi-components

Usage
  zabi-codemod <transform> <path> [<path> ...] [--dry | --check] [--from <specifier> ...]

Run it with the package named, so that npx does not look for a package called zabi-codemod:
  npx -p zabi-components@10 zabi-codemod v10 src

Transforms
${Object.values(transforms)
    .map((t) => `  ${t.name.padEnd(6)}${t.description}`)
    .join('\n')}

Options
  <path>              A directory or a file. Reads .svelte, .ts, .js and .css files; skips
                      node_modules, build output and directories whose name starts with a dot.
  --dry               Change nothing. Print each line that would change, before and after.
  --check             Change nothing. Exit 1 if a rewrite is pending or a line needs a change
                      by hand; exit 0 otherwise. For a pre-merge gate.
  --from <specifier>  Also treat imports from this module as imports from zabi-components,
                      for an app that re-exports the components (for example --from '$lib/ui').
  --help              This text.

What it reports
  rewritten           A prop renamed in place. The same value, the same meaning.
  by hand   (!)       A line it will not rewrite because the new prop is not a plain rename.
  to check  (?)       A spread ({...props}) on a component with renamed props: it cannot see
                      what the object carries. And a stylesheet whose theme has to be
                      looked at: primary buttons are neutral in 10.0. Does not affect
                      the exit code.

Only components imported from zabi-components are touched. Running it twice changes nothing more.
`;

function fail(message) {
    process.stderr.write(`zabi-codemod: ${message}\n\nRun zabi-codemod --help for usage.\n`);
    process.exit(2);
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    process.stdout.write(HELP);
    process.exit(args.length === 0 ? 2 : 0);
}

const flags = { dry: false, check: false };
const from = [];
const positional = [];
for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--dry' || arg === '--dry-run') flags.dry = true;
    else if (arg === '--check') flags.check = true;
    else if (arg === '--from') {
        if (!args[i + 1] || args[i + 1].startsWith('--')) fail('--from needs a module specifier');
        from.push(args[(i += 1)]);
    } else if (arg.startsWith('--from=')) from.push(arg.slice('--from='.length));
    else if (arg.startsWith('-')) fail(`unknown option ${arg}`);
    else positional.push(arg);
}

const [name, ...targets] = positional;
if (!transforms[name]) fail(`unknown transform "${name}". Known: ${Object.keys(transforms).join(', ')}`);
if (targets.length === 0) fail('name the directory or files to read, for example: npx -p zabi-components@10 zabi-codemod v10 src');
for (const target of targets) if (!fs.existsSync(target)) fail(`no such file or directory: ${target}`);

const write = !flags.dry && !flags.check;
const results = run(name, targets, { write, from });

const relative = (file) => {
    const fromHere = path.relative(process.cwd(), file);
    return fromHere && !fromHere.startsWith('..') ? fromHere : file;
};
const out = (text = '') => process.stdout.write(`${text}\n`);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

let rewrites = 0;
let changed = 0;
let manual = 0;
let notes = 0;
let unread = 0;

for (const result of results) {
    out(relative(result.file));
    if (result.error) {
        unread += 1;
        out(`  ? not read: ${result.error}`);
        out();
        continue;
    }
    if (result.rewrites.length > 0) changed += 1;
    rewrites += result.rewrites.length;
    manual += result.manual.length;
    notes += result.notes.length;

    const before = result.before.split('\n');
    const after = result.after.split('\n');
    const printed = new Set();
    for (const rewrite of result.rewrites) {
        out(`  ${String(rewrite.line).padStart(4)}  ${rewrite.component}: ${rewrite.from} → ${rewrite.to}`);
        // A rewrite never adds or removes a line break, so line n is line n in both.
        if (flags.dry && !printed.has(rewrite.line)) {
            const last = result.rewrites.findLast((other) => other.line === rewrite.line);
            if (last === rewrite) {
                printed.add(rewrite.line);
                out(`        - ${before[rewrite.line - 1].trim()}`);
                out(`        + ${after[rewrite.line - 1].trim()}`);
            }
        }
    }
    for (const item of result.manual) out(`  ! ${relative(result.file)}:${item.line}  ${item.component}: ${item.message}`);
    for (const item of result.notes) out(`  ? ${relative(result.file)}:${item.line}  ${item.component}: ${item.message}`);
    out();
}

const verb = write ? 'rewritten' : 'to rewrite';
out(
    `${count(rewrites, 'prop', 'props')} ${verb} in ${count(changed, 'file', 'files')}; ` +
        `${count(manual, 'line', 'lines')} to change by hand (!); ${count(notes, 'line', 'lines')} to check (?)` +
        (unread > 0 ? `; ${count(unread, 'file', 'files')} not read` : '') +
        '.',
);

if (flags.check && (rewrites > 0 || manual > 0)) process.exit(1);
