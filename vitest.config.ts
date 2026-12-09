import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { searchForWorkspaceRoot } from 'vite';
import { defineConfig } from 'vitest/config';
import { brandThemes } from './vite-plugin-brand-themes.js';

/**
 * The node_modules folder the packages resolve from: this checkout's own, or a
 * parent checkout's when the tests run from a git worktree that has none.
 * Vite only loads files for the jsdom tests from allowed folders, and the
 * defaults name this checkout's node_modules only.
 */
const resolvedNodeModules = dirname(
    dirname(createRequire(import.meta.url).resolve('vitest/package.json')),
);

export default defineConfig({
    plugins: [sveltekit(), svelteTesting(), brandThemes()],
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
        // A package name, not a path into node_modules, so it resolves wherever
        // the package is installed (see resolvedNodeModules above).
        setupFiles: ['@testing-library/svelte/vitest', './tests/vitest-setup.ts'],
        env: {
            STL_SKIP_AUTO_CLEANUP: 'true',
        },
    },
});
