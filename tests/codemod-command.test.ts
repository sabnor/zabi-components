import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * `zabi-codemod` is a bin of zabi-components from 10.0, not a package. In an
 * app that does not have 10.x installed, which is every app the migration
 * guide is written for, `npx zabi-codemod …` finds no local bin and asks the
 * registry for a package called `zabi-codemod`: whatever is published under
 * that name would then be downloaded and run. The form that names the package
 * cannot do that:
 *
 *     npx -p zabi-components@10 zabi-codemod v10 src
 *
 * No file a reader copies a command from may show the bare form.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BARE = /npx\s+zabi-codemod\b/;
const SAFE = "npx -p zabi-components@10 zabi-codemod";

/** Lines that name the bare form to say what it does, or when it is safe. */
const ALLOWED: Record<string, string[]> = {
    // After the upgrade the bin is in node_modules/.bin and npx finds it there.
    "docs/MIGRATING-10.md": ["After the upgrade it is `npx zabi-codemod v10 src`."],
    "codemod/cli.js": [" * that does not have 10.x installed, a bare `npx zabi-codemod` asks the registry"],
    "src/lib/marketing/v10-links.ts": [" * `npx zabi-codemod` there would look for a package of that name."],
};

const SKIP = new Set(["node_modules", "dist", ".git", ".svelte-kit", ".claude", ".vercel", "storybook-static", "static", "test-results", "playwright-report"]);
const TEXT = /\.(md|mdx|svelte|ts|js|mjs|json|txt|html)$/;

function files(directory: string, found: string[] = []): string[] {
    for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
        if (SKIP.has(entry.name)) continue;
        const relative = path.posix.join(directory, entry.name);
        if (entry.isDirectory()) files(relative, found);
        else if (TEXT.test(entry.name) && entry.name !== "package-lock.json") found.push(relative);
    }
    return found;
}

describe("the codemod command in the docs", () => {
    const all = files(".").filter((file) => file !== "tests/codemod-command.test.ts");

    it("is never the bare `npx zabi-codemod`, which would fetch a package of that name", () => {
        const unsafe = all.flatMap((file) =>
            fs
                .readFileSync(path.join(root, file), "utf-8")
                .split("\n")
                .map((line, index) => ({ file, line, at: `${file}:${index + 1}` }))
                .filter(({ line }) => BARE.test(line) && !(ALLOWED[file] ?? []).includes(line))
                .map(({ at, line }) => `${at}  ${line.trim()}`),
        );
        expect(unsafe).toEqual([]);
    });

    it("every allowed line is still there, so the list does not outlive what it excuses", () => {
        for (const [file, lines] of Object.entries(ALLOWED)) {
            const text = fs.readFileSync(path.join(root, file), "utf-8").split("\n");
            for (const line of lines) expect(text.includes(line), `${file}: ${line}`).toBe(true);
        }
    });

    it.each(["README.md", "CHANGELOG.md", "docs/MIGRATING-10.md", "codemod/cli.js", "src/lib/marketing/v10-links.ts"])(
        "%s gives the form that names the package",
        (file) => {
            expect(fs.readFileSync(path.join(root, file), "utf-8").includes(SAFE), file).toBe(true);
        },
    );
});
