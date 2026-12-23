#!/usr/bin/env node
/**
 * Writes the version of package.json into the plugin manifests.
 *
 * .claude-plugin/plugin.json and .cursor-plugin/plugin.json describe the
 * skill in skills/zabi-components to Claude Code and to Cursor. Each states a
 * version, and tests/agent-skill.test.ts fails when one differs from
 * package.json. This runs as the `version` script, so `npm version <bump>`
 * changes all three files in one step.
 *
 * Run by hand after editing the version any other way:
 *   node scripts/sync-plugin-versions.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

for (const file of ['.claude-plugin/plugin.json', '.cursor-plugin/plugin.json']) {
    const target = path.join(root, file);
    const text = fs.readFileSync(target, 'utf8');
    // Only the value changes, so the file keeps its own layout.
    const next = text.replace(/("version":\s*")[^"]*(")/, `$1${version}$2`);
    if (next === text) {
        if (!text.includes(`"version": "${version}"`)) {
            process.stderr.write(`sync-plugin-versions: ${file} has no "version" to set.\n`);
            process.exit(1);
        }
        continue;
    }
    fs.writeFileSync(target, next);
    process.stdout.write(`sync-plugin-versions: ${file} is now ${version}\n`);
}
