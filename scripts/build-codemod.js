/**
 * Builds the codemods into dist/codemod/.
 *
 * Like the theme generator, a codemod is plain ESM that runs under Node in an
 * app's project, so there is nothing to compile: the files in codemod/ are
 * copied as they are. Its one import from outside is `svelte/compiler`, which
 * the app has (svelte is a required peer dependency).
 *
 * scripts/verify-build.js fails the build if a file is missing or the bin does
 * not run from dist, and tests/codemod.test.js tests the built copy.
 *
 * Run via `npm run build:codemod` (part of `npm run build:lib`).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const sourceDir = path.join(root, 'codemod');
const outDir = path.join(root, 'dist', 'codemod');

/** Everything the published codemod consists of. */
export const CODEMOD_FILES = ['cli.js', 'index.js', 'v10.js', 'lib/source.js', 'lib/files.js'];

function build() {
    fs.rmSync(outDir, { recursive: true, force: true });
    for (const file of CODEMOD_FILES) {
        const target = path.join(outDir, file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(path.join(sourceDir, file), target);
    }
    fs.chmodSync(path.join(outDir, 'cli.js'), 0o755);
    console.log(`✓ Built codemod: ${outDir} (${CODEMOD_FILES.length} files)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
