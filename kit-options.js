import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';

/**
 * What vite.config.ts (site, Storybook) and vitest.config.ts share.
 *
 * SvelteKit 3 reads its configuration from the `sveltekit()` Vite plugin and
 * stops with an error when a svelte.config.js exists, so what that file held
 * is `kitOptions`.
 *
 * @type {import('@sveltejs/kit/vite').Config}
 */
export const kitOptions = {
    preprocess: vitePreprocess(),
    adapter: adapter(),
    compilerOptions: {
        runes: true // Enable Svelte 5 runes
    }
};

/**
 * `$lib`, for Vite's `resolve.alias`; tsconfig.json has the same two paths.
 *
 * SvelteKit 3 no longer makes this alias. Its replacement, `#lib`, is an
 * `imports` entry in package.json, and this package.json is the one that is
 * published: `src/lib` (the docs site) is not in the package, so the entry
 * would ship pointing at nothing. SvelteKit's own `alias` option still works
 * but is deprecated and warns on every run.
 */
export const libAlias = {
    $lib: fileURLToPath(new URL('./src/lib', import.meta.url))
};
