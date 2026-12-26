#!/usr/bin/env node
/**
 * zabi-mcp — a Model Context Protocol server for the docs of zabi-components.
 *
 *   npx -y -p zabi-components zabi-mcp
 *
 * It speaks MCP over stdin and stdout (the stdio transport) and answers from
 * the Markdown a zabi-components package carries in dist/docs. Which package:
 * the one installed in the project it is started in (the nearest
 * node_modules/zabi-components at or above the working directory, up to the
 * root of the git checkout, or outside one the first folder that has a
 * package.json), so what a coding agent reads is for
 * the version the app has; without one, the package this file is part of.
 * --docs names another folder and wins over both. The server says which it is
 * in its instructions and in the title of serverInfo, and --help says which
 * it would be from the folder it is run in.
 *
 * It opens no connection and writes no file. Nothing but protocol messages
 * goes to stdout; anything said to a person goes to stderr.
 *
 * Exit codes: 0 the client closed stdin (also --help, --version) · 1 the docs
 * folder cannot be read · 2 bad usage.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DocsError, findInstalledPackage, loadDocs } from './docs.js';
import { createServer, SUPPORTED_VERSIONS, whoseDocs } from './server.js';
import { TOOLS } from './tools.js';

const here = path.dirname(fileURLToPath(import.meta.url));

/** @param {string} serving What it serves from the folder it is run in, in a sentence. */
const help = (serving) => `zabi-mcp: the docs of zabi-components as a Model Context Protocol server

Usage
  zabi-mcp [--docs <dir>]

A coding agent starts it and talks to it over stdin and stdout. Run it with the package named,
so that npx does not look for a package called zabi-mcp:
  npx -y -p zabi-components zabi-mcp

Whose docs it serves
  1. The folder given with --docs.
  2. The zabi-components the project has installed: the nearest node_modules/zabi-components
     at or above the folder it is started in. The search stops at the root of the git checkout,
     or outside one at the first folder that has a package.json: a copy above the project is
     not the project's. A version without docs (9.x and earlier) is passed over.
  3. The package this command is part of.
The server tells the client which, with the version, in its instructions.

Started here, it serves
  ${serving}

Tools
${TOOLS.map((tool) => `  ${tool.name.padEnd(17)}${tool.title}`).join('\n')}

Options
  --docs <dir>   Serve this docs folder, whatever is installed. It needs an AGENTS.md and a
                 catalog.json in the shape the package writes.
  --version      Print the version of the package and exit.
  --help         This text.

It reads the files of the docs folder, its own package.json and the package.json of the
installed zabi-components. It opens no network connection and writes no file. Protocol versions: ${SUPPORTED_VERSIONS.join(', ')}.

Exit codes
  0  The client closed stdin. Also --help and --version.
  1  The docs folder cannot be read.
  2  Bad usage.
`;

const log = (line) => process.stderr.write(`zabi-mcp: ${line}\n`);

function fail(message) {
    process.stderr.write(`zabi-mcp: ${message}\n\nRun zabi-mcp --help for usage.\n`);
    process.exit(2);
}

/** The package this file is part of: the nearest package.json above it that has a name. */
function packageInfo() {
    for (let dir = here, up = 0; up < 4; dir = path.dirname(dir), up += 1) {
        try {
            const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
            if (manifest.name && manifest.version) return { name: manifest.name, version: manifest.version };
        } catch {
            // No package.json at this level: look one up.
        }
    }
    return { name: 'zabi-components', version: '0.0.0' };
}

const args = process.argv.slice(2);
/** @type {string | undefined} The folder given with --docs. */
let docsDir;
/** --help is answered once every argument is read: what it says depends on --docs, wherever that is written. */
let wantsHelp = false;
for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') wantsHelp = true;
    else if (arg === '--version' || arg === '-v') {
        process.stdout.write(`${packageInfo().version}\n`);
        process.exit(0);
    } else if (arg === '--docs') {
        if (!args[i + 1] || args[i + 1].startsWith('--')) fail('--docs needs a folder');
        docsDir = path.resolve(args[(i += 1)]);
    } else if (arg.startsWith('--docs=')) {
        if (arg.length === '--docs='.length) fail('--docs needs a folder');
        docsDir = path.resolve(arg.slice('--docs='.length));
    } else if (arg.startsWith('-')) fail(`unknown option ${arg}`);
    else fail(`unexpected argument ${arg}`);
}

const ownDocs = path.join(here, '..', 'docs');

/** The docs to serve and where they were found: --docs, then the project's installed copy, then the server's own. */
function resolveDocs() {
    if (docsDir !== undefined) return { docs: loadDocs(docsDir), source: { kind: 'flag', path: docsDir } };
    const cwd = process.cwd();
    const installed = findInstalledPackage(cwd);
    if (installed?.docs && fs.realpathSync(installed.docs) !== realpathOrSelf(ownDocs)) {
        try {
            return { docs: loadDocs(installed.docs), source: { kind: 'project', path: installed.root } };
        } catch (error) {
            if (!(error instanceof DocsError)) throw error;
            log(`the docs of the installed zabi-components cannot be served (${error.message}); serving the server's own.`);
        }
    }
    // The installed copy is this very package (the usual case under npx in a project): its docs are the project's.
    if (installed?.docs && fs.realpathSync(installed.docs) === realpathOrSelf(ownDocs)) {
        return { docs: loadDocs(ownDocs), source: { kind: 'project', path: installed.root } };
    }
    return {
        docs: loadDocs(ownDocs),
        source: { kind: 'own', cwd, ...(installed && !installed.docs ? { installedWithoutDocs: installed.version } : {}) },
    };
}

function realpathOrSelf(target) {
    try {
        return fs.realpathSync(target);
    } catch {
        return target;
    }
}

let docs;
let source;
try {
    ({ docs, source } = resolveDocs());
} catch (error) {
    if (!(error instanceof DocsError)) throw error;
    if (wantsHelp) {
        // Help is still help when the folder cannot be served, and says that it cannot.
        process.stdout.write(help(`nothing: ${error.message}`));
        process.exit(0);
    }
    log(error.message);
    process.exit(1);
}

if (wantsHelp) {
    process.stdout.write(help(whoseDocs(docs, source).replace(/^Documentation of /, '')));
    process.exit(0);
}

const server = createServer(docs, packageInfo(), source);

// One message per line, and none with a line break in it. JSON.stringify escapes \n and \r; U+2028 and
// U+2029 are legal raw in JSON but end a line for some readers (Node's readline is one), so they are escaped too.
const send = (message) => process.stdout.write(`${JSON.stringify(message).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')}\n`);

// A client that goes away without closing stdin first leaves a closed pipe behind.
process.stdout.on('error', (error) => {
    if (error.code === 'EPIPE') process.exit(0);
    throw error;
});

function receive(line) {
    const trimmed = line.trim();
    if (!trimmed) return;
    let message;
    try {
        message = JSON.parse(trimmed);
    } catch (error) {
        send(server.parseError(error.message));
        return;
    }
    for (const reply of server.handle(message, log)) send(reply);
}

let pending = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
    pending += chunk;
    for (let end = pending.indexOf('\n'); end !== -1; end = pending.indexOf('\n')) {
        const line = pending.slice(0, end);
        pending = pending.slice(end + 1);
        receive(line);
    }
});
// End of input is the client's way of stopping the server. Nothing is left to keep the
// process alive, so it exits with 0 once what is still being written has been written.
process.stdin.on('end', () => {
    receive(pending);
    pending = '';
});

if (process.stdin.isTTY) {
    log(`serving the docs of ${docs.name} ${docs.version} and waiting for MCP messages on stdin.`);
    log('A coding agent starts this command; there is nothing to type here. Ctrl+D stops it. See --help.');
}
