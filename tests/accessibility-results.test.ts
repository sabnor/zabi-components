import { existsSync, readFileSync } from "node:fs";

import { cleanup, render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { keyboardCoverageText, KEYBOARD_COVERAGE_PATH } from "../scripts/build-keyboard-coverage.js";
import {
    AXE_EXCLUSIONS,
    AXE_OPEN_STATES,
    AXE_RESULTS_PATH,
    AXE_SCHEMES,
    AXE_SITE_PAGES,
    AXE_TAGS,
} from "../src/lib/accessibility/axe-scan";
import { NOT_TESTED, axeCell, componentRows, knownFailures, pageRows, results, totals } from "../src/lib/accessibility/results";
import { componentsCatalog } from "../src/lib/showcase/components-catalog";
import AccessibilityPage from "../src/routes/accessibility/+page.svelte";

// vite.config.ts defines this for the site; the page's footer reads it.
vi.hoisted(() => {
    (globalThis as Record<string, unknown>).__PKG_VERSION__ = "0.0.0";
});

// Outside SvelteKit there is no page store; the header and the footer read the address from it.
vi.mock("$app/stores", async () => {
    const { readable } = await import("svelte/store");
    return { page: readable({ url: new URL("https://zabi.dev/accessibility") }) };
});

/**
 * The accessibility page of the docs site says what was tested and what was
 * found. It may say only what the files say:
 *
 * - axe-results.json is what the browser scan found (playwright/axe.spec.ts
 *   fails when a fresh scan differs from it);
 * - keyboard-coverage.json is which components have a test that presses keys.
 *
 * These tests hold the page to both, and both to the catalog and the scan's
 * own settings, so a row cannot be missing, stale or kinder than the result.
 */
const catalog = Object.values(componentsCatalog)
    .flat()
    .map((component) => component.name);

const text = (element: Element | null | undefined) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

let page: HTMLElement;

describe("the results file", () => {
    it("is the one the scan writes, and was made with the rules the scan uses now", () => {
        expect(JSON.parse(readFileSync(AXE_RESULTS_PATH, "utf8"))).toEqual(results);
        expect(results.tags).toEqual([...AXE_TAGS]);
        expect(results.scanned).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(results.axe).toMatch(/^\d+\.\d+\.\d+$/);
        expect(results.browser).toMatch(/^chromium /i);
    });

    it("has every component of the catalog, each scanned in both colour schemes, and no other", () => {
        expect(Object.keys(results.components)).toEqual(catalog);
        for (const name of catalog) {
            const scans = results.components[name].scans;
            for (const scheme of AXE_SCHEMES) {
                expect(scans.filter((scan) => scan.state === "page" && scan.scheme === scheme), `${name}, ${scheme}`).toHaveLength(1);
            }
        }
    });

    it("has every open state the scan is set to make, in both colour schemes, and no other", () => {
        for (const name of catalog) {
            const want = AXE_OPEN_STATES.filter((state) => state.component === name).flatMap((state) =>
                AXE_SCHEMES.map((scheme) => `${state.label} ${scheme}`),
            );
            const have = results.components[name].scans
                .filter((scan) => scan.state !== "page")
                .map((scan) => `${scan.state} ${scan.scheme}`);
            expect(have.sort(), name).toEqual(want.sort());
        }
    });

    it("has the site's pages", () => {
        expect(Object.keys(results.pages).sort()).toEqual([...AXE_SITE_PAGES].sort());
        for (const path of AXE_SITE_PAGES) expect(results.pages[path].scans, path).toHaveLength(AXE_SCHEMES.length);
    });

    it("lists the exclusions the scan uses now, each with a reason, and each one left something out", () => {
        expect(results.exclusions).toEqual(AXE_EXCLUSIONS);
        for (const exclusion of AXE_EXCLUSIONS) {
            expect(exclusion.reason.length, `${exclusion.where} ${exclusion.rule}`).toBeGreaterThan(60);
            const scans = (results.components[exclusion.where] ?? results.pages[exclusion.where]).scans;
            const counted = scans.some((scan) => scan.excluded.some((left) => left.rule === exclusion.rule && left.nodes > 0));
            // An exclusion that no longer hides anything has to go.
            expect(counted, `${exclusion.where} ${exclusion.rule} excludes nothing`).toBe(true);
        }
    });

    it("counts nothing as left out that has no written exclusion", () => {
        for (const [where, entry] of [...Object.entries(results.components), ...Object.entries(results.pages)]) {
            for (const scan of entry.scans) {
                for (const left of scan.excluded) {
                    expect(
                        AXE_EXCLUSIONS.some((exclusion) => exclusion.where === where && exclusion.rule === left.rule),
                        `${where}: ${left.rule}`,
                    ).toBe(true);
                }
            }
        }
    });
});

describe("the keyboard list", () => {
    it("is what the script makes from the test files that exist today", () => {
        expect(readFileSync(KEYBOARD_COVERAGE_PATH, "utf8")).toBe(keyboardCoverageText());
    });

    it("names only catalog components, and only files that exist and press keys", () => {
        for (const row of componentRows) {
            for (const file of row.keyboard) {
                expect(existsSync(file), file).toBe(true);
                expect(readFileSync(file, "utf8"), file).toMatch(/keyboard\.(press|type|down)\(|\.(keyboard|tab)\(|\.press\(|keyDown\(/);
            }
        }
        expect(totals.withKeyboardTest).toBeLessThan(totals.components);
    });
});

describe("the page", () => {
    beforeEach(() => {
        page = render(AccessibilityPage).container;
    });

    afterEach(cleanup);

    it("has one row per component, in catalog order", () => {
        const rows = [...page.querySelectorAll("[data-results-table] tr[data-component]")];
        expect(rows.map((row) => row.getAttribute("data-component"))).toEqual(catalog);
    });

    it("says in each row what the results file says, no kinder", () => {
        for (const row of componentRows) {
            const element = page.querySelector(`tr[data-component="${row.name}"]`)!;
            const axe = text(element.querySelector('[data-cell="axe"]'));
            expect(axe.startsWith(axeCell(row)), `${row.name}: ${axe}`).toBe(true);
            // A pass is said only where every scan of the component found nothing.
            const clean = results.components[row.name].scans.every((scan) => scan.violations.length === 0);
            expect(axe.startsWith("Pass"), row.name).toBe(clean);
            for (const found of row.violations) expect(axe).toContain(found.rule);
            for (const state of row.openStates) expect(axe).toContain(state);

            const keyboard = element.querySelector('[data-cell="keyboard"]')!;
            const links = [...keyboard.querySelectorAll("a")].map((link) => link.getAttribute("href"));
            expect(links).toEqual(row.keyboard.map((file) => `https://github.com/sabnor/zabi-components/blob/main/${file}`));
            expect(text(keyboard).startsWith(row.keyboard.length ? "Has a test:" : "No test"), row.name).toBe(true);

            expect(element.querySelector("th a")!.getAttribute("href")).toBe(`/components/${row.name}`);
        }
    });

    it("says Not tested for the screen reader and the real phone in every row", () => {
        for (const cell of ["screen-reader", "real-phone"]) {
            const cells = [...page.querySelectorAll(`[data-results-table] [data-cell="${cell}"]`)];
            expect(cells).toHaveLength(catalog.length);
            expect(new Set(cells.map(text))).toEqual(new Set([NOT_TESTED]));
        }
    });

    it("shows the totals the rows add up to", () => {
        const total = (name: string) => Number(text(page.querySelector(`[data-total="${name}"]`)));
        expect(total("components")).toBe(catalog.length);
        expect(total("scanned")).toBe(catalog.length);
        expect(total("scans")).toBe(
            [...Object.values(results.components), ...Object.values(results.pages)].reduce((sum, entry) => sum + entry.scans.length, 0),
        );
        expect(total("failing")).toBe(componentRows.filter((row) => row.violations.length > 0).length);
        expect(total("withExclusions")).toBe(componentRows.filter((row) => row.excluded.length > 0).length);
        expect(total("withKeyboardTest")).toBe(componentRows.filter((row) => row.keyboard.length > 0).length);
    });

    it("lists every failure the file holds, and every exclusion with its reason", () => {
        const list = page.querySelector("[data-known-failures]")!;
        expect(Number(list.getAttribute("data-known-failures"))).toBe(knownFailures.length);
        for (const failure of knownFailures) {
            const item = text(page.querySelector(`[data-failure="${failure.where}"]`));
            for (const found of failure.violations) expect(item).toContain(found.rule);
        }
        const shown = [...page.querySelectorAll("[data-exclusion]")].map(text);
        expect(shown).toHaveLength(AXE_EXCLUSIONS.length);
        AXE_EXCLUSIONS.forEach((exclusion, index) => {
            expect(shown[index]).toContain(exclusion.where);
            expect(shown[index]).toContain(exclusion.rule);
            expect(shown[index]).toContain(exclusion.reason.replace(/\s+/g, " "));
        });
    });

    it("has the site's pages, and says which browser was used and that WebKit was not", () => {
        expect([...page.querySelectorAll("[data-pages-table] tr[data-page]")].map((row) => row.getAttribute("data-page"))).toEqual(
            pageRows.map((row) => row.name),
        );
        for (const row of pageRows) {
            expect(text(page.querySelector(`tr[data-page="${row.name}"] [data-cell="axe"]`))).toBe(axeCell(row));
        }
        const whole = text(page);
        expect(whole).toContain(results.axe);
        expect(whole).toContain(results.browser);
        expect(whole).toContain("Chromium only");
    });

    it("names the exported components it does not scan: the ones with no page on the site, and no other", async () => {
        // @ts-expect-error a build script, in plain JavaScript
        const { componentSources } = await import("../scripts/component-sources.js");
        const exported = Object.keys((componentSources() as { components: Record<string, unknown> }).components);
        const withoutPage = exported.filter((name) => !catalog.includes(name)).sort();
        expect(withoutPage).toEqual(["ListItem", "MapView"]);
        const said = page.querySelector("[data-not-scanned]")!;
        expect([...said.querySelectorAll("code")].map(text).sort()).toEqual(withoutPage);
        expect(text(said)).toContain(`${catalog.length} components that have a page on this site`);
        // And nothing in the catalog is missing from the package.
        expect(catalog.filter((name) => !exported.includes(name))).toEqual([]);
    });

    it("does not say the comparison runs by itself: it is run by hand, and is not part of publishing", () => {
        const whole = text(page);
        expect(whole).toContain("run by hand before a release");
        expect(whole).toContain("not part of the command that publishes the package");
        expect(whole).not.toContain("on every run");
        expect(whole).not.toContain("unnoticed");
    });

    it("claims nothing it cannot back: none of these words is on it", () => {
        const whole = text(page).toLowerCase();
        for (const word of ["compliant", "compliance", "certified", "audited", "audit", "eaa", "conforms", "guarantee"]) {
            expect(whole, word).not.toMatch(new RegExp(`\\b${word}\\b`));
        }
    });
});
