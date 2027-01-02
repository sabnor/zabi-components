import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

import { readThemeMaps } from "../scripts/resolve-tokens.js";
import { themeScopeCss } from "../scripts/theme-scope.js";

/** The default theme of 10.0 as a browser paints it: what the unit tests can only read as text. */

// The package has these rules in its built files; the site, which reads src/app.css, has not.
const scope = themeScopeCss(readThemeMaps(readFileSync("src/app.css", "utf8")));

const BRAND = "rgb(0, 128, 94)";

/** The rule for brand buttons, as THEMING.md gives it. */
function documentedRule(): string {
    const block = /```css\n(\/\* after the theme imports \*\/[\s\S]*?)```/.exec(readFileSync("THEMING.md", "utf8"));
    if (!block) throw new Error("THEMING.md does not have the rule");
    return block[1];
}

async function paint(page: Page, dark: boolean, css = "") {
    await page.goto("/components/Heading", { waitUntil: "load" });
    await page.addStyleTag({ content: `*, *::before, *::after { transition: none !important; }\n${scope.light}\n${scope.dark}\n${css}` });
    return page.evaluate((on) => {
        document.documentElement.classList.toggle("dark", on);
        const host = document.createElement("div");
        host.innerHTML = `
            <button class="bg-action-primary text-action-primary">page</button>
            <div class="zabi-theme-scope"><button class="bg-action-primary text-action-primary">scope</button></div>
            <div class="zabi-theme-scope" data-theme="light"><button class="bg-action-primary text-action-primary">light</button></div>
            <div class="zabi-theme-scope" data-theme="dark"><button class="bg-action-primary text-action-primary">dark</button></div>
            <div class="bg-action-primary on-brand">old block</div>
            <div class="bg-brand-solid">solid</div>
            <button class="bg-action-primary text-on-brand" disabled>old disabled</button>
            <button class="bg-action-primary text-action-primary" disabled>disabled</button>`;
        document.body.append(host);
        return Object.fromEntries(
            [...host.querySelectorAll("button, div:not(.zabi-theme-scope)")].map((el) => [el.textContent, getComputedStyle(el).backgroundColor]),
        );
    }, dark);
}

for (const dark of [false, true]) {
    test.describe(`default theme, ${dark ? "dark" : "light"}`, () => {
        test("buttons are neutral, and a brand block written for 9 has the brand fill", async ({ page }) => {
            const fills = await paint(page, dark);
            expect(fills.page).toBe(dark ? "rgb(250, 250, 250)" : "rgb(24, 24, 27)");
            expect(fills.scope).toBe(fills.page);
            expect(fills.light).toBe("rgb(24, 24, 27)");
            expect(fills.dark).toBe("rgb(250, 250, 250)");
            expect(fills["old block"]).toBe(fills.solid);
            // A label that says on-brand does not take the disabled look away.
            expect(fills["old disabled"]).toBe(fills.disabled);
            expect(fills["old disabled"]).not.toBe(fills.solid);
        });

        test("the documented rule puts the brand on every button, in a themed subtree too", async ({ page }) => {
            const fills = await paint(page, dark, `:root { --zabi-brand-600: ${BRAND}; }\n${documentedRule()}`);
            for (const name of ["page", "scope", "light", "dark"]) expect(fills[name], name).toBe(BRAND);
        });
    });
}
