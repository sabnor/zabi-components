import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// @ts-expect-error a plain script of the compatibility gate, without types
import { checkCoverage, collect, pagesDrawn } from "../compat/generate-pages.js";

/**
 * The pages of the SvelteKit 2 compatibility app (`npm run test:compat`, RELEASING.md § 1).
 *
 * The app draws the docs site's live examples, with every import of a component rewritten to an import of
 * the package, and compat/coverage.json names a page written by hand for each exported component no example
 * draws. The gate itself checks this against the built package; that takes minutes. This is the same check
 * against the sources, so a new component without a page, or an example that imports something the package
 * does not export, fails here first.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const json = (file: string) => JSON.parse(fs.readFileSync(path.join(root, file), "utf-8"));

type Page = { name: string; route: string | null; covered: string | null };
type Result = { pages: Page[]; problems: string[] };

const base = {
    components: [
        { name: "Card", examples: 2 },
        { name: "CardHeader", examples: 0 },
        { name: "Orphan", examples: 0 },
    ],
    drawn: new Map([["Card", new Set(["Card", "CardHeader"])]]),
    frame: new Set<string>(),
    exported: ["Card", "CardHeader", "Orphan"],
    extraPages: ["/extra/Orphan"],
};

describe("the coverage check of the compatibility app", () => {
    it("fails for an exported component that no page draws", () => {
        const result: Result = checkCoverage({ ...base, coverage: {} });
        expect(result.problems).toHaveLength(1);
        expect(result.problems[0]).toContain("Orphan: no example of the docs site draws a <Orphan>");
    });

    it("takes a component drawn by its own page, by another component's page, or by a page written by hand", () => {
        const coverage = { extra: { Orphan: { route: "/extra/Orphan", reason: "no example" } } };
        const result: Result = checkCoverage({ ...base, coverage });
        expect(result.problems).toEqual([]);
        expect(result.pages.map((page) => [page.name, page.route, page.covered])).toEqual([
            ["Card", "/components/Card", "/components/Card"],
            ["CardHeader", null, "/components/Card"],
            ["Orphan", null, "/extra/Orphan"],
        ]);
    });

    it("fails for an exception without a reason, without its page, that is no longer needed, or for a name that is not exported", () => {
        const problems = (coverage: object) => (checkCoverage({ ...base, coverage }) as Result).problems.join("\n");
        expect(problems({ extra: { Orphan: { route: "/extra/Orphan" } } })).toContain("Orphan has no reason");
        expect(problems({ extra: { Orphan: { route: "/extra/Gone", reason: "r" } } })).toContain("the app has no such page");
        expect(problems({ extra: { Orphan: { route: "/extra/Orphan", reason: "r" }, CardHeader: { route: "/extra/Orphan", reason: "r" } } })).toContain(
            "/components/Card draws it: remove the entry",
        );
        expect(problems({ none: { Orphan: { reason: "r" }, Nothing: { reason: "r" } } })).toContain("Nothing, which the package does not export");
        expect(problems({ none: { Orphan: { reason: "r" } } })).toBe("");
    });

    it("fails for a component the catalogue and the public surface do not both have", () => {
        const result: Result = checkCoverage({ ...base, exported: ["Card", "CardHeader", "Orphan", "New"], coverage: { none: { Orphan: { reason: "r" } } } });
        expect(result.problems.join("\n")).toContain("New is exported and the package's catalog.json does not have it");
    });
});

describe("the sources the compatibility app is made from", () => {
    const snapshot = json("tests/__snapshots__/public-surface.snap.json");
    const coverage = json("compat/coverage.json");
    // Throws, with the list, when an example imports what the package does not export and coverage.json
    // has no entry for it under `notExported`.
    const files: Map<string, string> = collect(new Set(snapshot.entries), coverage.notExported ?? {});

    it("no copied file imports from src/components: each import is one of the package", () => {
        expect(files.size).toBeGreaterThan(50);
        const inside = [...files].filter(([key, content]) => !key.startsWith("lib/not-exported/") && /from\s+"[^"]*\/components\/(atoms|molecules|organisms|util|types)\//.test(content));
        expect(inside.map(([key]) => key)).toEqual([]);
    });

    it("every exported component is drawn by an example or has a page written by hand", () => {
        const exported: string[] = Object.keys(snapshot.components);
        const { drawn, frame } = pagesDrawn(files);
        const routes: string[] = [];
        const walk = (directory: string, route: string) => {
            for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
                if (entry.isDirectory()) walk(path.join(directory, entry.name), `${route}/${entry.name}`);
                else if (entry.name === "+page.svelte") routes.push(route || "/");
            }
        };
        walk(path.join(root, "compat/sveltekit-2/src/routes"), "");
        // The gate takes the number of examples from the built catalogue; here a component has a page when
        // the examples file or the registry has something for it.
        const components = exported.map((name) => ({ name, examples: drawn.has(name) ? 1 : 0 }));
        const result: Result = checkCoverage({ components, drawn, frame, coverage, exported, extraPages: routes });
        expect(result.problems).toEqual([]);
        expect(result.pages.filter((page) => !page.covered).map((page) => page.name)).toEqual(Object.keys(coverage.none ?? {}));
    });
});
