import { createRequire } from "node:module";
import { dirname, join } from "node:path";

/**
 * Svelte's server entry (`svelte/src/index-server.js`), which the package's
 * `exports` do not name. Found through module resolution rather than a
 * `node_modules/...` path, so it is found wherever svelte is installed: in
 * this checkout, or in a parent checkout's node_modules when the tests run
 * from a git worktree.
 */
export const svelteServerEntry = join(
    dirname(createRequire(import.meta.url).resolve("svelte/package.json")),
    "src/index-server.js",
);

/**
 * For SSR tests in a jsdom-less run, which swap `svelte` for its server build:
 *
 * ```ts
 * vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());
 * ```
 */
export const svelteOnServer = () => import(/* @vite-ignore */ svelteServerEntry);
