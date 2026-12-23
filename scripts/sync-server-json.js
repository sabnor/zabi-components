#!/usr/bin/env node
/**
 * Sets the two version fields of server.json to the version in package.json.
 *
 * server.json is what the MCP Registry is given (RELEASING.md § 3). Its
 * `version` and `packages[0].version` have to be the version of the npm
 * package it points at. This runs as the `version` script, so `npm version`
 * keeps the three in step; scripts/verify-build.js and tests/mcp.test.js fail
 * when they differ.
 *
 * Run: node scripts/sync-server-json.js          write
 *      node scripts/sync-server-json.js --check  exit 1 if it would change
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'server.json');

/** What is wrong between server.json and package.json, one sentence each. */
export function serverJsonProblems(manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')), server = JSON.parse(fs.readFileSync(file, 'utf8'))) {
    const problems = [];
    if (server.version !== manifest.version) problems.push(`server.json version is ${server.version}, package.json is ${manifest.version}`);
    for (const [index, entry] of (server.packages ?? []).entries()) {
        if (entry.version !== manifest.version) problems.push(`server.json packages[${index}].version is ${entry.version}, package.json is ${manifest.version}`);
        if (entry.identifier !== manifest.name) problems.push(`server.json packages[${index}].identifier is ${entry.identifier}, the package is ${manifest.name}`);
    }
    if (server.name !== manifest.mcpName) problems.push(`server.json name is ${server.name}, package.json mcpName is ${manifest.mcpName}`);
    return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    if (process.argv.includes('--check')) {
        const problems = serverJsonProblems(manifest);
        for (const problem of problems) console.error(`❌ ${problem}`);
        process.exit(problems.length ? 1 : 0);
    }
    const server = JSON.parse(fs.readFileSync(file, 'utf8'));
    server.version = manifest.version;
    for (const entry of server.packages ?? []) entry.version = manifest.version;
    fs.writeFileSync(file, `${JSON.stringify(server, null, 2)}\n`);
    console.log(`✓ server.json: ${manifest.version}`);
}
