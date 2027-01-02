import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `--color-action-secondary-text` colours what is written on the secondary
 * fill, and until it is set nothing changes colour, in any scope.
 *
 * A custom property that refers to another is resolved where it is declared.
 * Declared on the root as `var(--color-headline)` the label would be the
 * page's headline on a brand block and in a subtree that sets a headline of
 * its own, so the token is left unset and each component has its fallback.
 *
 * The lab is /chaos-lab/secondary-label: the same controls in every scope,
 * beside a probe that paints each text role in the same place.
 */

/** [part, what in it carries the colour, the text role it falls back to] */
const PARTS: [part: string, target: string, role: string][] = [
    ["button", "", "headline"],
    ["link", "", "headline"],
    ["icon-button", "", "headline"],
    ["icon-button-on", "", "headline"],
    ["swipe", "button:last-of-type", "headline"],
    ["pull", "[data-pull-button]", "headline"],
    ["theme-toggle", "svg", "label"],
    ["theme-toggle-outline", "svg", "label"],
    ["segmented", "input:not(:checked) + *", "body"],
    ["image-upload", ".bg-action-secondary svg", "description"],
];
const UNSET = ["page", "dark", "dark-attribute", "theme-scope-dark", "on-brand", "on-accent", "on-fill", "surface-on-brand", "surface-on-accent", "own-headline"];
const LABEL = "rgb(59, 42, 0)";

async function colours(page: Page, scope: string): Promise<{ parts: Record<string, string>; roles: Record<string, string> }> {
    return page.locator(`[data-scope="${scope}"]`).evaluate((section, parts) => {
        const colour = (element: Element | null) => (element ? getComputedStyle(element).color : "missing");
        const read: Record<string, string> = {};
        for (const [part, target] of parts) {
            const host = section.querySelector(`[data-part="${part}"]`)!;
            const matches = target ? host.querySelectorAll(target) : [host];
            read[part] = colour(matches[matches.length - 1] ?? null);
        }
        const roles: Record<string, string> = {};
        for (const probe of section.querySelectorAll<HTMLElement>("[data-probe]")) roles[probe.dataset.probe!] = colour(probe);
        return { parts: read, roles };
    }, PARTS);
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const mode of ["light", "dark"] as const) {
    test.describe(`secondary label, ${mode} page`, () => {
        test.beforeEach(async ({ page }) => {
            await gotoHydrated(page, "/chaos-lab/secondary-label");
            if (mode === "dark") await page.evaluate(() => document.documentElement.classList.add("dark"));
            await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => undefined))));
        });

        test("unset, every label is the text role around it", async ({ page }) => {
            for (const scope of UNSET) {
                const { parts, roles } = await colours(page, scope);
                for (const [part, , role] of PARTS) expect(parts[part], `${scope}: ${part}`).toBe(roles[role]);
            }
        });

        test("set, it colours every label on the fill it was set with", async ({ page }) => {
            for (const scope of ["set", "set-dark", "set-around-accent"]) {
                const { parts } = await colours(page, scope);
                for (const [part] of PARTS) expect(parts[part], `${scope}: ${part}`).toBe(LABEL);
            }
            // Not where there is no secondary fill, and not a disabled one.
            const set = page.locator('[data-scope="set"]');
            const colourOf = (selector: string) => set.locator(selector).last().evaluate((element) => getComputedStyle(element).color);
            expect(await colourOf('[data-part="theme-toggle-ghost"] svg')).not.toBe(LABEL);
            expect(await colourOf('[data-part="segmented-text"] input:not(:checked) + *')).not.toBe(LABEL);
            expect(await colourOf('[data-part="disabled"]')).not.toBe(LABEL);
        });

        test("where the fill goes back to the library's, so does the label", async ({ page }) => {
            for (const scope of ["set-around-brand", "set-around-dark"]) {
                const { parts, roles } = await colours(page, scope);
                expect(parts.button, scope).toBe(roles.headline);
                expect(parts["icon-button"], scope).toBe(roles.headline);
            }
        });
    });
}
