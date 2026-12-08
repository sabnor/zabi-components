import path from "node:path";
import { describe, expect, it } from "vitest";

// @ts-expect-error plain JS module
import { watchIgnored } from "../watch-ignore.js";

const p = (...parts: string[]) => path.join(path.sep, ...parts);

describe("watchIgnored", () => {
    it("main checkout: ignores its .claude folder and the worktrees below it", () => {
        const root = p("work", "zabi");
        const ignored = watchIgnored(root);
        expect(typeof ignored).toBe("function");
        expect(ignored(path.join(root, ".claude"))).toBe(true);
        expect(ignored(path.join(root, ".claude", "worktrees", "a", ".svelte-kit", "tsconfig.json"))).toBe(true);
        expect(ignored(path.join(root, "src", "app.css"))).toBe(false);
        expect(ignored(path.join(root, ".claude-other", "x"))).toBe(false);
    });

    it("a checkout inside .claude/worktrees still watches its own files", () => {
        const root = p("work", "zabi", ".claude", "worktrees", "agent-1");
        const ignored = watchIgnored(root);
        expect(ignored(path.join(root, "src", "routes", "+page.svelte"))).toBe(false);
        expect(ignored(path.join(root, ".claude", "x"))).toBe(false);
    });

    it("glob characters in the root path do not break it", () => {
        const root = p("work", "zabi [v2] (copy) {a,b}");
        const ignored = watchIgnored(root);
        expect(ignored(path.join(root, ".claude", "worktrees", "a", "f.ts"))).toBe(true);
        expect(ignored(path.join(root, "src", "f.ts"))).toBe(false);
    });
});
