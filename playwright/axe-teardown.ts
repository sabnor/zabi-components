import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
    AXE_EXCLUSIONS,
    AXE_RESULTS_PATH,
    AXE_TAGS,
    AXE_VIEWPORT,
    scanKey,
    type AxeResults,
    type AxeScan,
} from "../src/lib/accessibility/axe-scan";
import { componentsCatalog } from "../src/lib/showcase/components-catalog";

/**
 * Writes the axe results file after a recording run
 * (`AXE_RECORD=1 npx playwright test playwright/axe.spec.ts`).
 *
 * The tests run in several workers, so each one leaves what it found as a
 * file of its own here and this puts them together. A run of some of the
 * tests replaces those scans and keeps the others, so one component can be
 * scanned again after a fix. Components that have left the catalog are
 * dropped. The date changes only when a result does.
 *
 * Without AXE_RECORD it does nothing.
 */

/** Inside Playwright's output folder, which is emptied when a run starts. */
export const AXE_FRAGMENTS = join("test-results", "axe-fragments");

interface Fragment {
    kind: "components" | "pages";
    name: string;
    category?: string;
    scan: AxeScan;
    axe: string;
    browser: string;
}

function sortScans(scans: AxeScan[]): AxeScan[] {
    const order = (scan: AxeScan) => `${scan.state === "page" ? "0" : "1"} ${scanKey(scan)}`;
    // Light before dark: the order they are named in everywhere else.
    return [...scans].sort((a, b) =>
        a.state === b.state ? (a.scheme === "light" ? -1 : 1) : order(a).localeCompare(order(b)),
    );
}

export default function axeTeardown(): void {
    if (process.env.AXE_RECORD !== "1" || !existsSync(AXE_FRAGMENTS)) return;
    const fragments = readdirSync(AXE_FRAGMENTS)
        .filter((file) => file.endsWith(".json"))
        .map((file) => JSON.parse(readFileSync(join(AXE_FRAGMENTS, file), "utf8")) as Fragment);
    if (fragments.length === 0) return;

    const before = existsSync(AXE_RESULTS_PATH) ? readFileSync(AXE_RESULTS_PATH, "utf8") : "";
    const results: AxeResults = before
        ? (JSON.parse(before) as AxeResults)
        : { scanned: "", axe: "", browser: "", tags: [], viewport: { ...AXE_VIEWPORT }, components: {}, pages: {}, exclusions: [] };

    for (const fragment of fragments) {
        const group = results[fragment.kind] as Record<string, { category?: string; scans: AxeScan[] }>;
        const entry = (group[fragment.name] ??= { scans: [] });
        entry.scans = [
            ...entry.scans.filter((scan) => scanKey(scan) !== scanKey(fragment.scan)),
            fragment.scan,
        ];
    }

    // The catalog's order, so the file reads as the site does and a diff stays small.
    const catalog = Object.values(componentsCatalog).flat();
    const components: AxeResults["components"] = {};
    for (const component of catalog) {
        const entry = results.components[component.name];
        if (entry) components[component.name] = { category: component.category, scans: sortScans(entry.scans) };
    }
    const pages: AxeResults["pages"] = {};
    for (const path of Object.keys(results.pages).sort()) {
        pages[path] = { scans: sortScans(results.pages[path].scans) };
    }

    const next: AxeResults = {
        scanned: results.scanned,
        axe: fragments[0].axe,
        browser: fragments[0].browser,
        tags: [...AXE_TAGS],
        viewport: { ...AXE_VIEWPORT },
        components,
        pages,
        exclusions: AXE_EXCLUSIONS,
    };
    const text = (value: AxeResults) => `${JSON.stringify(value, null, 4)}\n`;
    if (text(next) === before) return;
    next.scanned = new Date().toISOString().slice(0, 10);
    writeFileSync(AXE_RESULTS_PATH, text(next));
    console.log(`axe: ${fragments.length} scans written to ${AXE_RESULTS_PATH}.`);
}
