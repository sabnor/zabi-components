import { expect, test, type Page } from "@playwright/test";
import { failures, probeFixture, STRESS_WIDTHS, type LayoutFinding } from "./helpers/layout-probe";

/**
 * Layout quality under realistic content, not only "no overflow". Every
 * fixture of /chaos-lab/layout-stress is laid out at seven widths and run
 * through the layout probe (playwright/helpers/layout-probe.ts): an item
 * stranded on a line of its own when the line before had room, sideways
 * overflow, text cut off with no way to read it, and text squeezed until
 * its words break.
 *
 * Why it exists: the MultiSelect chips sat in a wrapping list inside the
 * wrapping field box, so the text field always took a line of its own once
 * the chips wrapped. Its test checked 4 chips at 320px for overflow only,
 * and that one state happened to leave 3px too little room for the field,
 * so the bug looked the same as the right layout there and passed.
 *
 * Findings that are not fixed yet are listed in KNOWN and run as
 * `test.fixme`, with the entry of the layout audit report that describes
 * them (layout-audit.md, written 2026-12-09; the anchors are its headings).
 * Fix one, delete its KNOWN entry, and its widths join the guard;
 * LAYOUT_STRESS_KNOWN=1 runs them all, to see which still reproduce.
 */

type Kind = LayoutFinding["kind"];

interface Known {
    fixture: string;
    widths: number[];
    kinds: Kind[];
    why: string;
    report: string;
}

const FIXTURES = [
    "multiselect-5",
    "multiselect-9",
    "chipgroup-12",
    "chipgroup-subgroups",
    "bulkbar-4",
    "bulkbar-rtl",
    "unsaved-actions",
    "pagination-50",
    "pagination-50-siblings",
    "breadcrumbs-7",
    "avatars-12",
    "tabs-8",
    "appbar-actions",
    "emptystate-3",
    "sticky-4",
    "header-variants",
    "rating-10",
    "codefield-8",
    "daterange",
    "stepper-6",
    "linechart-8",
    "badges-long",
    "alert-long",
    "sidebar-brand-long",
    "sidebar-footer-long",
    "sidebar-panel-long",
    "sidebar-search-long",
    "actionpanel-long",
    "topnavbar-long",
] as const;

const KNOWN: Known[] = [
    {
        fixture: "multiselect-5",
        widths: [280, 320, 390, 430],
        kinds: ["lonely-empty"],
        why: "MultiSelect: the text field takes a line of its own after wrapped chips (fixed on the popover branch)",
        report: "layout-audit.md#f1-multiselect-text-field-stranded-under-wrapped-chips",
    },
    {
        fixture: "multiselect-9",
        widths: [280, 430, 600, 768],
        kinds: ["lonely-empty"],
        why: "MultiSelect: the text field takes a line of its own after wrapped chips (fixed on the popover branch)",
        report: "layout-audit.md#f1-multiselect-text-field-stranded-under-wrapped-chips",
    },
];

/** Findings the probe makes that are what the component means to do. */
/** `detail`, when given, must match too: an allowance for one edge does not cover the other. */
const ALLOWED: Array<{ fixture: string; kind: Kind; path: RegExp; detail?: RegExp; reason: string }> = [
    {
        fixture: "rating-10",
        kind: "overflow",
        path: /rating-stars.*> label/,
        reason: "the 44px target of the first star is pulled 8px back so the glyph lines up with the label; Rating.svelte says why",
    },
    {
        fixture: "tabs-8",
        kind: "overflow",
        path: /flow-root.* > div(\[data-(fade-left|fade-right|fits|scrolls)\]|\.tabs-list)/,
        // From 4px before the start to exactly the end: the end is never passed.
        detail: /^reaches -4\.\.(\d+)px of a \1px container$/,
        reason: "the tabs' scroll box keeps 4px for the focus ring before the start, where it cannot scroll the page; Tabs.svelte says why",
    },
];

/** LAYOUT_STRESS_KNOWN=1 runs the KNOWN findings, to see which still reproduce. */
const known_ = process.env.LAYOUT_STRESS_KNOWN === "1" ? test : test.fixme;

async function settle(page: Page) {
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

async function open(page: Page) {
    await page.goto("/chaos-lab/layout-stress");
    await expect(page.getByTestId("stress-hydrated")).toBeAttached({ timeout: 30_000 });
}

function report(found: LayoutFinding[]): string {
    return found.map((finding) => `${finding.kind}: ${finding.path}\n    ${finding.detail}`).join("\n");
}

async function problemsAt(page: Page, fixture: string, width: number, skip: Known[]): Promise<LayoutFinding[]> {
    await page.setViewportSize({ width, height: 900 });
    await settle(page);
    const found = failures(await probeFixture(page, fixture));
    return found.filter(
        (finding) =>
            !ALLOWED.some(
                (allow) =>
                    allow.fixture === fixture &&
                    allow.kind === finding.kind &&
                    allow.path.test(finding.path) &&
                    (!allow.detail || allow.detail.test(finding.detail)),
            ) &&
            !skip.some((known) => known.widths.includes(width) && known.kinds.includes(finding.kind)),
    );
}

test.describe("layout under stress content", () => {
    for (const fixture of FIXTURES) {
        const known = KNOWN.filter((entry) => entry.fixture === fixture);

        test(`${fixture}: nothing stranded, overflowing, cut off or squeezed`, async ({ page }) => {
            await open(page);
            for (const width of STRESS_WIDTHS) {
                const found = await problemsAt(page, fixture, width, known);
                expect(found, `${fixture} at ${width}px:\n${report(found)}`).toEqual([]);
            }
        });

        for (const entry of known) {
            known_(`${fixture} at ${entry.widths.join(", ")}px: ${entry.why} [${entry.report}]`, async ({ page }) => {
                await open(page);
                for (const width of entry.widths) {
                    const found = (await problemsAt(page, fixture, width, [])).filter((finding) => entry.kinds.includes(finding.kind));
                    expect(found, `${fixture} at ${width}px:\n${report(found)}`).toEqual([]);
                }
            });
        }
    }

    test("the page itself never scrolls sideways at any width", async ({ page }) => {
        await open(page);
        // The fixtures with a KNOWN finding are taken out of the page for this
        // test: their own tests name them.
        const overflowing = [...new Set(KNOWN.map((entry) => entry.fixture))];
        await page.evaluate((ids) => ids.forEach((id) => document.querySelector(`[data-stress="${id}"]`)?.remove()), overflowing);
        for (const width of STRESS_WIDTHS) {
            await page.setViewportSize({ width, height: 900 });
            await settle(page);
            const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            expect(sideways, `page at ${width}px`).toBeLessThanOrEqual(0);
        }
    });
});

/** What the fixes of the audit's findings promise, beyond the probe passing. */
test.describe("the fixes keep their promises", () => {
    test("Chip: a cut label has its whole text as a title, and a whole one has none", async ({ page }) => {
        await open(page);
        const long = page.locator('[data-stress="chipgroup-12"] span.truncate', { hasText: "Arbetsmiljö" });
        await page.setViewportSize({ width: 280, height: 900 });
        await expect(long).toHaveAttribute("title", "Arbetsmiljöverksinspektionsrapporten från lagerlokalen");
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(long).not.toHaveAttribute("title");
        await expect(page.locator('[data-stress="chipgroup-12"] [title]')).toHaveCount(0);
    });

    test("AvatarGroup: shows as many as fit, and the +N names how many it stands for", async ({ page }) => {
        await open(page);
        const group = page.locator('[data-stress="avatars-12"] ul');
        const more = group.locator("[data-avatar-more]");
        // 48px circles, 36px apart: seven circles fit 280px, the seventh the "+6".
        await page.setViewportSize({ width: 280, height: 900 });
        await expect(more).toHaveAttribute("aria-label", "and 6 more");
        await expect(group.locator("[data-avatar]")).toHaveCount(6);
        // Room for all twelve again: max={12} is the limit, and nothing is counted.
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(group.locator("[data-avatar]")).toHaveCount(12);
        await expect(more).toHaveCount(0);
    });

    test("AppBar: a cut title has its whole text as a title, and one that fits has none", async ({ page }) => {
        await open(page);
        const heading = page.locator('[data-stress="appbar-actions"] h1');
        await page.setViewportSize({ width: 390, height: 900 });
        await expect(heading).toHaveAttribute("title", "Arbetsmiljöverksinspektionsrapporten");
        // The heading's name is its text, read once: the title is not a second, different text.
        await expect(heading).toHaveAccessibleName("Arbetsmiljöverksinspektionsrapporten");
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(heading).not.toHaveAttribute("title");
    });
});

test.describe("the layout probe itself", () => {
    test("reports the nested-wrap pattern and passes its fix", async ({ page }) => {
        await open(page);
        await page.setViewportSize({ width: 430, height: 900 });
        await settle(page);
        await page.evaluate(() => {
            const make = (contents: boolean) => {
                const host = document.createElement("section");
                host.setAttribute("data-stress", contents ? "probe-fixed" : "probe-nested");
                host.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;width:400px">
                    <ul style="display:${contents ? "contents" : "flex"};flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none">
                        ${["Umeå", "Uppsala", "Göteborg", "Västerås", "Stockholm"].map((name) => `<li style="width:90px;height:28px">${name}</li>`).join("")}
                    </ul>
                    <input style="flex:1 1 0%;min-width:64px">
                </div>`;
                document.querySelector("main")!.append(host);
            };
            make(false);
            make(true);
        });
        const nested = failures(await probeFixture(page, "probe-nested"));
        expect(nested.map((finding) => finding.kind)).toEqual(["lonely-empty"]);
        const fixed = failures(await probeFixture(page, "probe-fixed"));
        expect(fixed).toEqual([]);
    });
});
