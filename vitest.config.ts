import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { searchForWorkspaceRoot } from 'vite';
import { defineConfig } from 'vitest/config';
import { kitOptions, libAlias } from './kit-options.js';
import { brandThemes } from './vite-plugin-brand-themes.js';

/**
 * The node_modules folder the packages resolve from: this checkout's own, or a
 * parent checkout's when the tests run from a git worktree that has none.
 * Vite only loads files for the jsdom tests from allowed folders, and the
 * defaults name this checkout's node_modules only.
 */
const require = createRequire(import.meta.url);
const resolvedNodeModules = dirname(dirname(require.resolve('vitest/package.json')));

export default defineConfig({
    plugins: [sveltekit(kitOptions), svelteTesting(), brandThemes()],
    resolve: {
        alias: libAlias,
    },
    server: {
        fs: {
            // Setting allow drops Vite's default (the workspace root), so it is named again.
            allow: [searchForWorkspaceRoot(process.cwd()), resolvedNodeModules],
        },
    },
    test: {
        environment: 'jsdom',
        globals: false,
        include: ['tests/**/*.test.ts'],
        // Resolved from this file, as resolvedNodeModules is, so both name the
        // same folder. Left as a package name, Vitest looks from the folder
        // above this one first: in a worktree inside the main checkout that
        // has its own node_modules it found the main checkout's copy, which
        // the list above does not allow.
        setupFiles: [require.resolve('@testing-library/svelte/vitest'), './tests/vitest-setup.ts'],
        env: {
            STL_SKIP_AUTO_CLEANUP: 'true',
        },
    },
});
