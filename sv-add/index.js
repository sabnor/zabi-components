/**
 * `npx sv add zabi-components-sv`: sets up zabi-components in a Svelte project
 * that uses Tailwind CSS v4.
 *
 * It does what the library's getting-started guide says to do by hand, and
 * nothing else:
 *
 *   1. adds `zabi-components` to dependencies, at the major this add-on is for;
 *   2. adds `@lucide/svelte`, the icon package, at the range the library
 *      depends on, unless the app already has it;
 *   3. imports the two theme files after Tailwind in the global stylesheet.
 *
 * The add-on API is `sv`'s (https://svelte.dev/docs/cli/community). This file
 * imports only `sv`, which the CLI provides, ./stylesheet.js and ./range.js: a community
 * add-on's own dependencies are not installed when it runs, and with none
 * there is nothing to bundle.
 */
import fs from 'node:fs';
import path from 'node:path';
import { defineAddon } from 'sv';
import { highestMajor } from './range.js';
import { addThemeImports, compiledImport, importsTailwind, usesTailwindDirectives } from './stylesheet.js';

const manifest = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/** The library, at the major this add-on has: 10.x.y of the add-on installs `^10.0.0`. */
export const LIBRARY = 'zabi-components';
export const LIBRARY_RANGE = `^${manifest.version.split('.')[0]}.0.0`;
/** The icon package, at the range `zabi-components` itself depends on, so the app and the library use one copy. */
export const ICONS = '@lucide/svelte';
export const ICONS_RANGE = '>=0.544.0 <1.0.0';

const GETTING_STARTED = 'https://zabi-components.vercel.app/docs/getting-started.md';

const readIfFile = (cwd, file) => {
    const target = path.resolve(cwd, file);
    return fs.existsSync(target) && fs.statSync(target).isFile() ? fs.readFileSync(target, 'utf8') : undefined;
};

/**
 * The stylesheet that imports Tailwind: the one `sv` itself writes to, then
 * `src/app.css`, then any other stylesheet under the source folder.
 * `text` is undefined when no file imports Tailwind.
 */
export function findStylesheet({ cwd, file, directory }) {
    const first = [...new Set([file.stylesheet, `${directory.src}/app.css`])];
    const others = fs
        .globSync(`${directory.src}/**/*.css`, { cwd })
        .map((found) => found.split(path.sep).join('/'))
        .filter((found) => !first.includes(found))
        .sort();
    const read = [...first, ...others].map((candidate) => ({ file: candidate, text: readIfFile(cwd, candidate) })).filter((entry) => entry.text !== undefined);
    return {
        tailwind: read.find((entry) => importsTailwind(entry.text)),
        compiled: read.map((entry) => ({ ...entry, specifier: compiledImport(entry.text) })).find((entry) => entry.specifier !== undefined),
        directives: read.find((entry) => usesTailwindDirectives(entry.text)),
    };
}

export default defineAddon({
    id: 'zabi-components',
    name: 'Zabi Components',
    shortDescription: 'Svelte 5 components for apps used on phones',
    homepage: 'https://zabi-components.vercel.app',
    options: {},

    setup: ({ dependencyVersion, dependsOn, runsAfter, unsupported }) => {
        const svelte = dependencyVersion('svelte');
        if (svelte && highestMajor(svelte) < 5) unsupported('zabi-components needs Svelte 5: its components use runes and snippets.');

        const tailwind = dependencyVersion('tailwindcss');
        if (tailwind && highestMajor(tailwind) < 4) {
            unsupported(`The theme files need Tailwind CSS v4, and this project has ${tailwind}. Without Tailwind v4, set the library up by hand with its compiled stylesheet: ${GETTING_STARTED}`);
        }
        // A project that has Tailwind keeps its own set-up. One that has none gets the official add-on first.
        if (tailwind) runsAfter('tailwindcss');
        else dependsOn('tailwindcss', { plugins: [] });
    },

    run: ({ sv, cancel, cwd, file, directory, dependencyVersion }) => {
        const found = findStylesheet({ cwd, file, directory });

        if (found.compiled) {
            return cancel(`${found.compiled.file} imports the compiled stylesheet "${found.compiled.specifier}". An app with Tailwind imports the two theme files instead, never both: remove that import and run this again.`);
        }
        if (!found.tailwind) {
            return cancel(
                found.directives
                    ? `${found.directives.file} uses the Tailwind CSS v3 "@tailwind" directives. The theme files need Tailwind CSS v4 (@import "tailwindcss"). See ${GETTING_STARTED}`
                    : `No stylesheet under ${directory.src}/ imports Tailwind CSS (@import "tailwindcss"). Add that import to the app's global stylesheet and run this again, or set the library up without Tailwind: ${GETTING_STARTED}`,
            );
        }

        sv.dependency(LIBRARY, LIBRARY_RANGE);
        if (!dependencyVersion(ICONS)) sv.dependency(ICONS, ICONS_RANGE);
        sv.file(found.tailwind.file, addThemeImports);
    },

    nextSteps: () => [
        'Use a component: import { Button } from "zabi-components"',
        'On phones, add viewport-fit=cover to the viewport meta tag in src/app.html, so bars keep clear of the notch',
        `Getting started: ${GETTING_STARTED}`,
        'For a coding agent: node_modules/zabi-components/dist/docs/AGENTS.md',
    ],
});
