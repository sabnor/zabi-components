import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';
import { brandThemes } from './vite-plugin-brand-themes.js';

export default defineConfig({
    plugins: [sveltekit(), svelteTesting(), brandThemes()],
    test: {
        environment: 'jsdom',
        globals: false,
        include: ['tests/**/*.test.ts'],
        // A package name, not a path into node_modules: it resolves wherever the
        // package is installed, including a parent checkout's node_modules when
        // the tests run from a git worktree.
        setupFiles: ['@testing-library/svelte/vitest', './tests/vitest-setup.ts'],
        env: {
            STL_SKIP_AUTO_CLEANUP: 'true',
        },
    },
});
