/**
 * Builds the MCP server into dist/mcp/.
 *
 * Like the codemod and the theme generator it is plain ESM that runs under
 * Node with nothing installed beside it, so there is nothing to compile: the
 * files in mcp/ are copied as they are. It imports only from `node:`.
 *
 * At run time it reads dist/docs, which scripts/build-agent-docs.js writes.
 *
 * scripts/verify-build.js fails the build if a file is missing or the bin
 * does not answer from dist, and tests/mcp.test.js tests the built copy.
 *
 * Run via `npm run build:mcp` (part of `npm run build:lib`).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const sourceDir = path.join(root, 'mcp');
const outDir = path.join(root, 'dist', 'mcp');

/** Everything the published server consists of. */
export const MCP_FILES = ['cli.js', 'server.js', 'tools.js', 'docs.js'];

function build() {
    fs.rmSync(outDir, { recursive: true, force: true });
    for (const file of MCP_FILES) {
        const target = path.join(outDir, file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(path.join(sourceDir, file), target);
    }
    fs.chmodSync(path.join(outDir, 'cli.js'), 0o755);
    console.log(`✓ Built MCP server: ${outDir} (${MCP_FILES.length} files)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
