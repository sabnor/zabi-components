import fs from 'node:fs';
import path from 'node:path';
import { officialAddons } from 'sv';
import { expect } from 'vitest';
import addon, { ICONS, ICONS_RANGE, LIBRARY, LIBRARY_RANGE } from '../index.js';
import { setupTest } from './setup/suite.js';

/**
 * The add-on run by `sv` itself, with the test utilities of `sv/testing`: for
 * each kind below a real project is scaffolded from `sv`'s templates
 * (SvelteKit and plain Vite, JavaScript and TypeScript), the add-on is applied
 * with `add()`, and the tests read the files it left.
 *
 * Nothing is installed and no browser runs: what the add-on does is three
 * lines in two files.
 */

const write = (cwd, file, content) => {
    fs.mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
    fs.writeFileSync(path.join(cwd, file), content);
};
const setDependency = (cwd, name, range) => {
    const file = path.join(cwd, 'package.json');
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    manifest.devDependencies = { ...manifest.devDependencies, [name]: range };
    fs.writeFileSync(file, JSON.stringify(manifest, null, '\t'));
};

const OWN_STYLESHEET = '@import "tailwindcss";\n\n@theme {\n\t--color-brand: #123456;\n}\n';

/**
 * What each kind does to the scaffolded project before the add-on runs.
 * These projects have Tailwind already, so only this add-on is applied.
 */
const BEFORE = {
    // Tailwind set up by hand in src/app.css, with double quotes and a theme block of the app's own.
    'own-stylesheet': ({ cwd }) => {
        setDependency(cwd, 'tailwindcss', '^4.1.0');
        write(cwd, 'src/app.css', OWN_STYLESHEET);
    },
    // The app already has an icon package version and one of the two imports.
    'half-done': ({ cwd }) => {
        setDependency(cwd, 'tailwindcss', '^4.1.0');
        setDependency(cwd, ICONS, '^0.600.0');
        write(cwd, 'src/app.css', "@import 'tailwindcss';\n@import 'zabi-components/theme-only';\n");
    },
    // Tailwind is a dependency, and no stylesheet imports it.
    'no-import': ({ cwd }) => {
        setDependency(cwd, 'tailwindcss', '^4.1.0');
        write(cwd, 'src/app.css', 'body {\n\tmargin: 0;\n}\n');
    },
    // The compiled stylesheet for apps without Tailwind is already imported.
    'compiled-css': ({ cwd }) => {
        setDependency(cwd, 'tailwindcss', '^4.1.0');
        write(cwd, 'src/app.css', '@import "tailwindcss";\n@import "zabi-components/css";\n');
    },
    // The same stylesheet under its older name.
    'compiled-css-dist-path': ({ cwd }) => {
        setDependency(cwd, 'tailwindcss', '^4.1.0');
        write(cwd, 'src/app.css', '@import "tailwindcss";\n@import "zabi-components/dist/zabi-components.css";\n');
    },
    // The light theme is there under another of its names, in a project whose Tailwind range allows 3 and 4.
    'other-name': ({ cwd }) => {
        setDependency(cwd, 'tailwindcss', '^3.4.0 || ^4.0.0');
        write(cwd, 'src/app.css', '@import "tailwindcss";\n@import "zabi-components/theme-core";\n@import "zabi-components/source/Button";\n');
    },
    // Both are there under other names: the stylesheet is left as it is, and the packages are still added.
    'both-other-names': ({ cwd }) => {
        setDependency(cwd, 'tailwindcss', '^4.1.0');
        write(cwd, 'src/app.css', '@import "zabi-components/theme";\n@import "zabi-components/theme-dark";\n');
    },
};

// The official Tailwind add-on in the same run, as in `sv add tailwindcss zabi-components-sv`.
// (`sv add zabi-components-sv` alone, in a project without Tailwind, asks the CLI for that
// add-on through `dependsOn`. The CLI resolves that, `add()` does not, so the two are named here.)
const fresh = setupTest(
    { tailwindcss: officialAddons.tailwindcss, addon },
    {
        kinds: [{ type: 'with-tailwind-addon', options: { tailwindcss: { plugins: [] }, [addon.id]: {} } }],
        browser: false,
        install: false,
    },
);

const existing = setupTest(
    { addon },
    {
        kinds: Object.keys(BEFORE).map((type) => ({ type, options: { [addon.id]: {} } })),
        browser: false,
        install: false,
        preAdd: ({ addonTestCase, cwd }) => BEFORE[addonTestCase.kind.type]({ cwd }),
    },
);

const { test } = existing;
const testCases = [...fresh.testCases, ...existing.testCases];

const read = (cwd, file) => fs.readFileSync(path.join(cwd, file), 'utf8');
const dependencies = (cwd) => JSON.parse(read(cwd, 'package.json')).dependencies ?? {};
const devDependencies = (cwd) => JSON.parse(read(cwd, 'package.json')).devDependencies ?? {};
const stylesheets = (cwd) => fs.globSync('src/**/*.css', { cwd }).map((file) => file.split(path.sep).join('/'));
/** Where `sv` puts the global stylesheet: next to the root layout in SvelteKit, `src/app.css` otherwise. */
const svStylesheet = (variant) => (variant.startsWith('kit') ? 'src/routes/layout.css' : 'src/app.css');

const only = (...kinds) => testCases.filter((testCase) => kinds.includes(testCase.kind.type));

test.for(only('with-tailwind-addon'))('$kind.type $variant: Tailwind from the official add-on, then the theme files', (testCase, ctx) => {
    const cwd = ctx.cwd(testCase);
    expect(dependencies(cwd)).toMatchObject({ [LIBRARY]: LIBRARY_RANGE, [ICONS]: ICONS_RANGE });
    expect(devDependencies(cwd).tailwindcss).toBeDefined();
    // The plain Vite template has rules of its own in src/app.css: the imports are the file's first lines.
    const lines = read(cwd, svStylesheet(testCase.variant)).split('\n');
    expect(lines.slice(0, 3)).toEqual(["@import 'tailwindcss';", "@import 'zabi-components/theme-only';", "@import 'zabi-components/theme-dark-only';"]);
    expect(lines.filter((line) => line.includes('zabi-components'))).toHaveLength(2);
});

test.for(only('own-stylesheet'))('$kind.type $variant: the imports go after Tailwind in the app\'s own stylesheet, in its quotes', (testCase, ctx) => {
    const cwd = ctx.cwd(testCase);
    expect(dependencies(cwd)).toMatchObject({ [LIBRARY]: LIBRARY_RANGE, [ICONS]: ICONS_RANGE });
    expect(read(cwd, 'src/app.css')).toBe(
        '@import "tailwindcss";\n@import "zabi-components/theme-only";\n@import "zabi-components/theme-dark-only";\n\n@theme {\n\t--color-brand: #123456;\n}\n',
    );
    // The project had Tailwind: the official add-on was not asked for, and wrote no second stylesheet.
    expect(stylesheets(cwd)).toEqual(['src/app.css']);
    expect(devDependencies(cwd)['@tailwindcss/vite']).toBeUndefined();
});

test.for(only('half-done'))('$kind.type $variant: adds only what is missing', (testCase, ctx) => {
    const cwd = ctx.cwd(testCase);
    expect(read(cwd, 'src/app.css')).toBe("@import 'tailwindcss';\n@import 'zabi-components/theme-only';\n@import 'zabi-components/theme-dark-only';\n");
    expect(dependencies(cwd)[LIBRARY]).toBe(LIBRARY_RANGE);
    // The icon package the app chose stays as it is.
    expect(dependencies(cwd)[ICONS]).toBeUndefined();
    expect(devDependencies(cwd)[ICONS]).toBe('^0.600.0');
});

test.for(only('other-name'))('$kind.type $variant: adds the dark file of the pair that is there', (testCase, ctx) => {
    const cwd = ctx.cwd(testCase);
    expect(read(cwd, 'src/app.css')).toBe(
        '@import "tailwindcss";\n@import "zabi-components/theme-core";\n@import "zabi-components/theme-dark-core";\n@import "zabi-components/source/Button";\n',
    );
    // A range that allows Tailwind 4 is not refused for also allowing 3.
    expect(dependencies(cwd)).toMatchObject({ [LIBRARY]: LIBRARY_RANGE, [ICONS]: ICONS_RANGE });
});

test.for(only('both-other-names'))('$kind.type $variant: a stylesheet that has both theme files keeps them, and the packages are added', (testCase, ctx) => {
    const cwd = ctx.cwd(testCase);
    expect(read(cwd, 'src/app.css')).toBe('@import "zabi-components/theme";\n@import "zabi-components/theme-dark";\n');
    expect(dependencies(cwd)).toMatchObject({ [LIBRARY]: LIBRARY_RANGE, [ICONS]: ICONS_RANGE });
});

test.for(only('no-import', 'compiled-css', 'compiled-css-dist-path'))('$kind.type $variant: stops and changes nothing', (testCase, ctx) => {
    const cwd = ctx.cwd(testCase);
    expect(dependencies(cwd)[LIBRARY]).toBeUndefined();
    expect(dependencies(cwd)[ICONS]).toBeUndefined();
    expect(read(cwd, 'src/app.css')).not.toContain('zabi-components/theme-only');
});

test('covers SvelteKit and plain Vite projects, in JavaScript and TypeScript', () => {
    expect([...new Set(testCases.map((testCase) => testCase.variant))].sort()).toEqual(['kit-js', 'kit-ts', 'vite-js', 'vite-ts']);
});
