#!/usr/bin/env node
/**
 * Writes the agent-readable documentation into the package: dist/docs.
 *
 *   AGENTS.md              where things are, and the library's house rules
 *   index.md               every component, one line each, with its file
 *   components/{Name}.md   one component: import, props, snippets, callbacks, examples
 *   guides/*.md            getting started, theming, strings, overlays, forms, form validation
 *   catalog.json           the same component data as JSON
 *
 * A coding agent working in an app reads these from node_modules, so what it
 * reads is for the version that is installed.
 *
 * The content comes from src/lib/agent-docs, which is TypeScript and reads the
 * docs catalogue, the component sources and the guides with `?raw` imports.
 * Vite loads it here, with no config file and no plugins: the same module the
 * docs site uses for llms.txt, so the two cannot differ.
 *
 * Run: node scripts/build-agent-docs.js   (part of `npm run build:lib`)
 * scripts/verify-build.js generates again and compares with what is in dist.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createServer } from 'vite';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Folder in the package, relative to its root. Also in src/lib/agent-docs/index.ts. */
export const AGENT_DOCS_DIR = 'dist/docs';
export const AGENT_DOCS_ENTRY = 'AGENTS.md';

/**
 * Every file of dist/docs by relative path, generated from the sources.
 * @returns {Promise<Record<string, string>>}
 */
export async function generateAgentDocs() {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const server = await createServer({
        configFile: false,
        root,
        appType: 'custom',
        logLevel: 'error',
        server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true, include: [] },
    });
    try {
        const { packageDocs } = await server.ssrLoadModule('/src/lib/agent-docs/index.ts');
        return packageDocs({ version: manifest.version, packageFiles: manifest.files ?? [] });
    } finally {
        await server.close();
    }
}

/** Files under a folder, by path relative to it, with forward slashes. */
export function listFiles(directory, prefix = '') {
    if (!fs.existsSync(directory)) return [];
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
            ? listFiles(path.join(directory, entry.name), `${prefix}${entry.name}/`)
            : [`${prefix}${entry.name}`],
    );
}

export async function writeAgentDocs(outDir = path.join(root, AGENT_DOCS_DIR)) {
    const files = await generateAgentDocs();
    // A component removed from the library must not leave its file behind.
    fs.rmSync(outDir, { recursive: true, force: true });
    for (const [relative, content] of Object.entries(files)) {
        const file = path.join(outDir, relative);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, content);
    }
    return files;
}

const invokedDirectly = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (invokedDirectly) {
    const files = await writeAgentDocs();
    const names = Object.keys(files);
    const bytes = Object.values(files).reduce((sum, content) => sum + Buffer.byteLength(content), 0);
    const components = names.filter((name) => name.startsWith('components/')).length;
    console.log(`✓ ${AGENT_DOCS_DIR}: ${names.length} files (${components} components), ${(bytes / 1024).toFixed(0)} KB`);
}
