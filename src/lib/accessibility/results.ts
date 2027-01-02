import { componentsCatalog } from "../showcase/components-catalog";

import axeResults from "./axe-results.json";
import { AXE_OPEN_STATES, type AxeResults, type AxeScan } from "./axe-scan";
import keyboardCoverage from "./keyboard-coverage.json";

/**
 * What the accessibility page of the docs site shows, worked out from two
 * files and nothing else:
 *
 * - axe-results.json, written by `AXE_RECORD=1 npx playwright test
 *   playwright/axe.spec.ts` and compared with a fresh scan on every other
 *   run of that spec;
 * - keyboard-coverage.json, written by scripts/build-keyboard-coverage.js
 *   from the test files that exist.
 *
 * Nothing here is typed in by hand, so the page cannot say more than the
 * tests found. tests/accessibility-results.test.ts holds the page to this.
 */
export const results = axeResults as AxeResults;
export const keyboardTests = keyboardCoverage as Record<string, string[]>;

/** The two things nobody has done yet. One wording, used for every row. */
export const NOT_TESTED = "Not tested";

export interface RuleCount {
    rule: string;
    nodes: number;
    helpUrl?: string;
}

export interface ComponentRow {
    name: string;
    /** Scans made: the page in two colour schemes, and each open state in two. */
    scans: number;
    /** Open states that were scanned, by their label. */
    openStates: string[];
    /** Rules that failed, with the most elements any one scan found. Empty is a pass. */
    violations: RuleCount[];
    /** Rules left out for this component, each with a written reason on the page. */
    excluded: RuleCount[];
    /** Test files that press keys on this component. Empty: none exists. */
    keyboard: string[];
    screenReader: typeof NOT_TESTED;
    realPhone: typeof NOT_TESTED;
}

function worst(scans: AxeScan[], pick: (scan: AxeScan) => RuleCount[]): RuleCount[] {
    const byRule = new Map<string, RuleCount>();
    for (const scan of scans) {
        for (const found of pick(scan)) {
            const seen = byRule.get(found.rule);
            if (!seen || found.nodes > seen.nodes) byRule.set(found.rule, { ...found });
        }
    }
    return [...byRule.values()].sort((a, b) => a.rule.localeCompare(b.rule));
}

export function rowFor(name: string, scans: AxeScan[]): ComponentRow {
    return {
        name,
        scans: scans.length,
        openStates: AXE_OPEN_STATES.filter((state) => state.component === name).map((state) => state.label),
        violations: worst(scans, (scan) => scan.violations.map(({ rule, nodes, helpUrl }) => ({ rule, nodes, helpUrl }))),
        excluded: worst(scans, (scan) => scan.excluded),
        keyboard: keyboardTests[name] ?? [],
        screenReader: NOT_TESTED,
        realPhone: NOT_TESTED,
    };
}

/** One row for every component in the catalog, in catalog order. */
export const componentRows: ComponentRow[] = Object.values(componentsCatalog)
    .flat()
    .map((component) =>
        rowFor(component.name, results.components[component.name]?.scans ?? []),
    );

/** The site's own pages, scanned whole. */
export const pageRows: ComponentRow[] = Object.entries(results.pages).map(([path, entry]) => rowFor(path, entry.scans));

export const totals = {
    components: componentRows.length,
    scanned: componentRows.filter((row) => row.scans > 0).length,
    scans: [...componentRows, ...pageRows].reduce((sum, row) => sum + row.scans, 0),
    passing: componentRows.filter((row) => row.scans > 0 && row.violations.length === 0).length,
    failing: componentRows.filter((row) => row.violations.length > 0).length,
    withExclusions: componentRows.filter((row) => row.excluded.length > 0).length,
    openStates: AXE_OPEN_STATES.length,
    withKeyboardTest: componentRows.filter((row) => row.keyboard.length > 0).length,
};

/** Every failure axe still reports, by component or page. The page lists these; an empty list is said in words. */
export const knownFailures = [...componentRows, ...pageRows]
    .filter((row) => row.violations.length > 0)
    .map((row) => ({ where: row.name, violations: row.violations }));

/** What one cell of the axe column says. The page and its test both use this. */
export function axeCell(row: ComponentRow): string {
    if (row.scans === 0) return "Not scanned";
    if (row.violations.length > 0) {
        return `${row.violations.length === 1 ? "1 rule fails" : `${row.violations.length} rules fail`}: ${row.violations.map((found) => found.rule).join(", ")}`;
    }
    return row.excluded.length > 0 ? `Pass, with ${row.excluded.map((found) => found.rule).join(", ")} left out` : "Pass";
}
