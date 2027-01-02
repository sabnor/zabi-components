import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * context7.json tells Context7 which files of the repository are documentation
 * and which rules to hand to an agent with them. Context7 skips a field it does
 * not know and an entry that is not valid, and drops every rule when one is
 * rejected, without telling the repository. The limits below are those of its
 * schema (upstash/context7, packages/mcp/schema/context7.json, read 2026-12-23).
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(fs.readFileSync(path.join(root, "context7.json"), "utf-8"));
const tracked = (file: string) => fs.existsSync(path.join(root, file));

describe("context7.json", () => {
    it("has only fields the schema has", () => {
        const known = ["$schema", "projectTitle", "description", "folders", "excludeFolders", "excludeFiles", "rules", "previousVersions"];
        expect(Object.keys(config).filter((key) => !known.includes(key))).toEqual([]);
        expect(config.$schema).toBe("https://context7.com/schema/context7.json");
    });

    it("names and describes the library within the limits", () => {
        expect(config.projectTitle).toBe("zabi-components");
        expect(config.description.length).toBeGreaterThanOrEqual(10);
        expect(config.description.length).toBeLessThanOrEqual(500);
    });

    it("excludes folders that exist, and leaves the Markdown docs in", () => {
        for (const folder of config.excludeFolders) expect(tracked(folder), folder).toBe(true);
        expect(new Set(config.excludeFolders).size).toBe(config.excludeFolders.length);
        const excluded = (file: string) =>
            config.excludeFolders.some((folder: string) => file === folder || file.startsWith(`${folder}/`)) ||
            config.excludeFiles.includes(path.basename(file));
        // What an app developer reads.
        for (const file of [
            "README.md",
            "THEMING.md",
            "THEME.md",
            "docs/MIGRATING-10.md",
            "docs/theme-imports.md",
            "docs/lucide-icons.md",
            "src/lib/agent-docs/guides/getting-started.md",
            "src/lib/agent-docs/guides/theming.md",
            "src/lib/agent-docs/guides/forms.md",
            "src/lib/agent-docs/guides/overlays.md",
            "src/lib/agent-docs/guides/strings.md",
        ]) {
            expect(tracked(file), file).toBe(true);
            expect(excluded(file), file).toBe(false);
        }
        // What only this repository reads.
        for (const file of ["RELEASING.md", "CHANGELOG.md", "docs/GAPS.md", "src/lib/agent-docs/guides/entry.md", "tests/fixtures/x.html", "src/stories/Introduction.mdx"]) {
            expect(excluded(file), file).toBe(true);
        }
    });

    it("gives file names, not paths, in excludeFiles", () => {
        for (const file of config.excludeFiles) expect(file).toMatch(/^[^/\\]+$/);
    });

    it("keeps each rule to one line of 5 to 200 characters", () => {
        expect(config.rules.length).toBeGreaterThan(0);
        for (const rule of config.rules) {
            expect(rule.length, rule).toBeGreaterThanOrEqual(5);
            expect(rule.length, rule).toBeLessThanOrEqual(200);
            expect(rule).not.toMatch(/\n/);
        }
    });

    it("states rules that AGENTS.md states", () => {
        const entry = fs.readFileSync(path.join(root, "src/lib/agent-docs/guides/entry.md"), "utf-8");
        for (const word of ["on:click", "className", "isOpen", "onClose", "bg-surface-raised", "rounded-control", "ZabiStringsProvider", "aria-label", "outline-none", "@lucide/svelte"]) {
            expect(entry, word).toContain(word);
            expect(config.rules.join("\n"), word).toContain(word);
        }
    });
});
