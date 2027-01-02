import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The repository holds three more SvelteKit apps: `examples/form-validation`
 * (the code of the validation guide) and `compat/sveltekit-2` (the app of
 * `npm run test:compat`), both on SvelteKit 2 while the site and the tools are
 * on SvelteKit 3, and `examples/phone-app` (the code of docs/PHONE-APPS.md). Each is checked with its own tools, from its own
 * folder or from a copy. The root commands must not pick either up: their
 * configuration names packages the root does not install.
 *
 * - `npm run check`: svelte-check looks for every `svelte.config.js` and
 *   `vite.config.*` under the folder it runs in and loads them, whatever
 *   tsconfig.json includes. `--config ./vite.config.ts` makes it use the
 *   root's own and leave the ones below alone.
 * - tsconfig.json and vitest include only `src` and `tests`.
 * - `check-clean-tree` asks `git status`: what an install or a build of the
 *   example leaves has to be ignored.
 * - The scan for the published CSS: tests/theme-output.test.js.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");

describe("the root commands leave the example app and the compatibility app alone", () => {
    it("npm run check hands svelte-check the root's own Vite config", () => {
        const check: string = JSON.parse(read("package.json")).scripts.check;
        expect(check).toContain("svelte-check --tsconfig ./tsconfig.json --config ./vite.config.ts");
    });

    it("tsconfig.json includes files under src only", () => {
        const include: string[] = JSON.parse(read("tsconfig.json")).include;
        expect(include.length).toBeGreaterThan(0);
        expect(include.filter((pattern) => !pattern.startsWith("src/"))).toEqual([]);
    });

    it("vitest runs the files under tests only", () => {
        const include = /include:\s*\[([^\]]*)\]/.exec(read("vitest.config.ts"))?.[1] ?? "";
        expect(include.replace(/['"\s]/g, "").split(",").filter(Boolean)).toEqual(["tests/**/*.test.ts"]);
    });

    it("what an install, a check or a build leaves in any of them is ignored by git", () => {
        const example = read("examples/form-validation/.gitignore").split("\n");
        for (const line of ["node_modules", "/.svelte-kit", "/build", "/package-lock.json"]) expect(example).toContain(line);
        const phone = read("examples/phone-app/.gitignore").split("\n");
        for (const line of ["node_modules", "/.svelte-kit", "/build", "/ios", "/package-lock.json"]) expect(phone).toContain(line);
        const rootIgnore = read(".gitignore").split("\n");
        expect(rootIgnore).toContain("node_modules");
        expect(rootIgnore).toContain("/compat/.work/");
    });

    it("the compatibility app keeps its configuration under names no tool looks for", () => {
        const files = fs.readdirSync(path.join(root, "compat/sveltekit-2"));
        expect(files).toContain("_svelte.config.js");
        expect(files).toContain("_vite.config.ts");
        expect(files.filter((file) => /^(svelte|vite)\.config\./.test(file))).toEqual([]);
    });
});
