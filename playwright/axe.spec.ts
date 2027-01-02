import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import {
    AXE_EXCLUSIONS,
    AXE_OPEN_STATES,
    AXE_RESULTS_PATH,
    AXE_SCHEMES,
    AXE_SITE_PAGES,
    AXE_TAGS,
    AXE_VIEWPORT,
    scanKey,
    type AxeOpenState,
    type AxeResults,
    type AxeScan,
    type AxeScheme,
    type AxeViolation,
} from "../src/lib/accessibility/axe-scan";
import { componentsCatalog } from "../src/lib/showcase/components-catalog";
import { AXE_FRAGMENTS } from "./axe-teardown";
import { gotoHydrated } from "./helpers/hydration";

/**
 * axe-core on every component page of the docs site, in light and in dark,
 * and on the overlays in their open state (the list is AXE_OPEN_STATES).
 *
 * What it found is kept in src/lib/accessibility/axe-results.json, which the
 * accessibility page of the site draws its table from. So this spec has two
 * ways to run:
 *
 * - As part of the suite it scans and compares with that file. A finding the
 *   file does not have fails, and so does a finding the file has that is
 *   gone: the published table is then wrong in one direction or the other.
 * - `AXE_RECORD=1 npx playwright test playwright/axe.spec.ts` scans and
 *   writes the file instead (playwright/axe-teardown.ts merges what each
 *   test found). Read the diff before committing it: a new violation is
 *   something to fix, not something to record.
 *
 * axe finds what a machine can find: missing names, roles that do not fit,
 * contrast, and so on. It says nothing about whether a screen reader user
 * can do the task. The accessibility page says the same.
 *
 * A component page is scanned inside `main`; the site's header, catalog and
 * footer are the same on every page and are covered by the site pages at the
 * end, which are scanned whole.
 */

const RECORD = process.env.AXE_RECORD === "1";

const recorded: AxeResults | null = (() => {
    try {
        return JSON.parse(readFileSync(AXE_RESULTS_PATH, "utf8")) as AxeResults;
    } catch {
        return null;
    }
})();

const components = Object.values(componentsCatalog)
    .flat()
    .map((component) => ({ name: component.name, category: component.category }));

async function useScheme(page: Page, scheme: AxeScheme): Promise<void> {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    // The site's boot script reads this and sets the `dark` class.
    await page.addInitScript((theme) => localStorage.setItem("theme", theme), scheme);
}

async function expectScheme(page: Page, scheme: AxeScheme): Promise<void> {
    await expect
        .poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")))
        .toBe(scheme === "dark");
}

/** A fade that is half way gives a contrast that no one sees for longer than a frame. */
async function settle(page: Page): Promise<void> {
    await page.evaluate(async () => {
        const finite = document
            .getAnimations()
            .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
        await Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
}

async function open(page: Page, state: AxeOpenState): Promise<void> {
    const scope = state.anywhere ? page : page.locator("main");
    const name = state.control.name;
    const control = scope
        .getByRole(state.control.role, name === undefined ? {} : { name, exact: typeof name === "string" })
        .first();
    await control.scrollIntoViewIfNeeded();
    if (state.action === "press") await control.click();
    else if (state.action === "focus") await control.focus();
    else {
        await control.focus();
        await page.keyboard.type(state.action.type);
    }
    await expect(
        page.locator(state.expect).filter({ visible: true }).first(),
        `${state.component}: ${state.label}`,
    ).toBeVisible();
}

async function analyse(
    page: Page,
    scan: { state: string; scheme: AxeScheme },
    options: { where: string; include?: string[] },
): Promise<{ scan: AxeScan; axe: string }> {
    await settle(page);
    let builder = new AxeBuilder({ page }).withTags([...AXE_TAGS]);
    for (const selector of options.include ?? []) builder = builder.include(selector);
    const found = await builder.analyze();

    const exclusions = AXE_EXCLUSIONS.filter((exclusion) => exclusion.where === options.where);
    const violations: AxeViolation[] = [];
    const excluded: AxeScan["excluded"] = [];
    for (const violation of found.violations) {
        let nodes = violation.nodes.length;
        const waived = exclusions.filter((exclusion) => exclusion.rule === violation.id);
        if (waived.length > 0) {
            let left = 0;
            for (const node of violation.nodes) {
                const target = node.target[0];
                const matches =
                    typeof target === "string" &&
                    (await page.evaluate(
                        ([selector, list]) => {
                            const element = document.querySelector(selector as string);
                            return !!element && (list as string[]).some((waiver) => element.matches(waiver));
                        },
                        [target, waived.map((exclusion) => exclusion.selector)] as const,
                    ));
                if (!matches) left += 1;
            }
            if (left < nodes) excluded.push({ rule: violation.id, nodes: nodes - left });
            nodes = left;
        }
        if (nodes === 0) continue;
        violations.push({
            rule: violation.id,
            impact: (violation.impact ?? "minor") as AxeViolation["impact"],
            help: violation.help,
            helpUrl: violation.helpUrl.replace(/\?.*$/, ""),
            nodes,
        });
    }
    const byRule = (a: { rule: string }, b: { rule: string }) => a.rule.localeCompare(b.rule);
    return {
        scan: { ...scan, violations: violations.sort(byRule), excluded: excluded.sort(byRule) },
        axe: found.testEngine.version,
    };
}

/** Record mode files the scan for the teardown to merge; otherwise it is held against the file. */
function settleResult(
    kind: "components" | "pages",
    name: string,
    category: string | undefined,
    result: { scan: AxeScan; axe: string },
    browser: string,
): void {
    const { scan } = result;
    if (RECORD) {
        mkdirSync(AXE_FRAGMENTS, { recursive: true });
        const file = `${kind}-${name.replace(/[^A-Za-z0-9]+/g, "_")}-${scan.state.replace(/\W+/g, "_")}-${scan.scheme}.json`;
        writeFileSync(
            join(AXE_FRAGMENTS, file),
            JSON.stringify({ kind, name, category, scan, axe: result.axe, browser }),
        );
        return;
    }
    const held = recorded?.[kind][name]?.scans.find((entry) => scanKey(entry) === scanKey(scan));
    const how = `Run AXE_RECORD=1 npx playwright test playwright/axe.spec.ts and read the diff of ${AXE_RESULTS_PATH}.`;
    expect(held, `${name} (${scanKey(scan)}) is not in ${AXE_RESULTS_PATH}. ${how}`).toBeTruthy();
    const brief = (entry: AxeScan) => ({
        violations: entry.violations.map((violation) => `${violation.rule} (${violation.nodes})`),
        excluded: entry.excluded.map((waived) => `${waived.rule} (${waived.nodes})`),
    });
    expect(
        brief(scan),
        `${name} (${scanKey(scan)}): axe finds something other than what ${AXE_RESULTS_PATH} says, ` +
            `so the published table is wrong. A new violation is a bug to fix. ${how}`,
    ).toEqual(brief(held!));
}

test.describe("axe: component pages", () => {
    // The record is Chromium's. Another engine is compared with it but never writes it.
    test.skip(({ browserName }) => RECORD && browserName !== "chromium", "The results file is recorded in Chromium.");
    test.use({ viewport: AXE_VIEWPORT });

    for (const scheme of AXE_SCHEMES) {
        for (const component of components) {
            test(`${component.name}, page, ${scheme}`, async ({ page, browser }) => {
                await useScheme(page, scheme);
                await gotoHydrated(page, `/components/${component.name}`);
                await expectScheme(page, scheme);
                const result = await analyse(
                    page,
                    { state: "page", scheme },
                    { where: component.name, include: ["main"] },
                );
                settleResult("components", component.name, component.category, result, browserLabel(browser));
            });
        }

        for (const state of AXE_OPEN_STATES) {
            const category = components.find((component) => component.name === state.component)?.category;
            test(`${state.component}, ${state.label}, ${scheme}`, async ({ page, browser }) => {
                if (state.viewport) await page.setViewportSize(state.viewport);
                await useScheme(page, scheme);
                await gotoHydrated(page, `/components/${state.component}`);
                await expectScheme(page, scheme);
                await open(page, state);
                const result = await analyse(
                    page,
                    { state: state.label, scheme },
                    // The site's phone menu is part of the header, outside `main`.
                    { where: state.component, include: state.anywhere ? [state.expect] : ["main", state.expect] },
                );
                settleResult("components", state.component, category, result, browserLabel(browser));
            });
        }
    }
});

test.describe("axe: site pages", () => {
    test.skip(({ browserName }) => RECORD && browserName !== "chromium", "The results file is recorded in Chromium.");
    test.use({ viewport: AXE_VIEWPORT });

    for (const scheme of AXE_SCHEMES) {
        for (const path of AXE_SITE_PAGES) {
            test(`${path}, ${scheme}`, async ({ page, browser }) => {
                await useScheme(page, scheme);
                await gotoHydrated(page, path);
                await expectScheme(page, scheme);
                const result = await analyse(page, { state: "page", scheme }, { where: path });
                settleResult("pages", path, undefined, result, browserLabel(browser));
            });
        }
    }
});

test("every open state and every exclusion names something that is scanned", () => {
    const names = new Set(components.map((component) => component.name));
    expect(AXE_OPEN_STATES.filter((state) => !names.has(state.component))).toEqual([]);
    const scanned = new Set<string>([...names, ...AXE_SITE_PAGES]);
    expect(AXE_EXCLUSIONS.filter((exclusion) => !scanned.has(exclusion.where))).toEqual([]);
});

function browserLabel(browser: { browserType(): { name(): string }; version(): string }): string {
    const name = browser.browserType().name();
    return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${browser.version().split(".")[0]}`;
}
