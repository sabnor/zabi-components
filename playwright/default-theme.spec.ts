import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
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
            <button class="bg-brand-solid" disabled>solid disabled</button>
            <button class="bg-action-primary text-action-primary" disabled>disabled</button>`;
        document.body.append(host);
        return Object.fromEntries(
            [...host.querySelectorAll("button, div:not(.zabi-theme-scope)")].flatMap((el) => [
                [el.textContent, getComputedStyle(el).backgroundColor],
                [`${el.textContent} label`, getComputedStyle(el).color],
            ]),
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
            expect(fills["solid disabled"]).toBe(fills.disabled);
        });

        test("the documented rule puts the brand on every button, in a themed subtree too", async ({ page }) => {
            const fills = await paint(page, dark, `:root { --zabi-brand-600: ${BRAND}; }\n${documentedRule()}`);
            for (const name of ["page", "scope", "light", "dark"]) expect(fills[name], name).toBe(BRAND);
        });

        test("the current page of a Pagination is the brand, its label readable", async ({ page }) => {
            await page.goto("/components/Pagination", { waitUntil: "load" });
            await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
            await page.evaluate((on) => document.documentElement.classList.toggle("dark", on), dark);
            const current = page.locator('main [data-page][aria-current="page"]').first();
            await expect(current).toHaveCSS("background-color", "rgb(67, 98, 255)");
            await expect(current).toHaveCSS("color", "rgb(255, 255, 255)");
            await current.hover();
            await expect(current).toHaveCSS("background-color", "rgb(49, 65, 247)");
        });

        test("a plain brand block keeps its fill under the pointer, a link in that look answers", async ({ page }) => {
            await page.goto("/components/Heading", { waitUntil: "load" });
            await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
            await page.evaluate((on) => {
                document.documentElement.classList.toggle("dark", on);
                const host = document.createElement("div");
                host.style.cssText = "position:fixed;inset:0;z-index:99999;background:white";
                host.innerHTML = ["bg-brand-solid on-brand", "bg-action-primary on-brand"]
                    .map((look, i) => `<div id="block${i}" class="${look} p-6">block</div><a id="link${i}" href="#x" class="${look} block p-6">link</a>`)
                    .join("");
                document.body.append(host);
            }, dark);
            for (const i of [0, 1]) {
                await page.locator(`#block${i}`).hover();
                await expect(page.locator(`#block${i}`)).toHaveCSS("background-color", "rgb(67, 98, 255)");
                await page.mouse.down();
                await expect(page.locator(`#block${i}`)).toHaveCSS("background-color", "rgb(67, 98, 255)");
                await page.mouse.up();
                await page.locator(`#link${i}`).hover();
                await expect(page.locator(`#link${i}`)).toHaveCSS("background-color", "rgb(49, 65, 247)");
            }
        });
    });
}

test("a generated theme keeps its buttons in a themed subtree: from the ramp, pinned and mirrored", async ({ page }) => {
    // The generator reads data its build writes, so the built one is what can be run.
    execFileSync(process.execPath, ["scripts/build-create-theme.js"]);
    const { createTheme } = await import(pathToFileURL("dist/create-theme/index.js").href);
    for (const options of [
        { brand: "#0a8f6a" },
        { brand: "#ffd54f", pin: true },
        { brand: "#ffd54f", pin: { brand: true, dark: "ramp" } },
        { brand: "#0a8f6a", darkPrimary: "mirror" },
        { brand: "#0a8f6a", overrides: { "--color-brand-solid": "#7a1fa2", "--color-action-primary": "var(--color-brand-solid)" } },
    ]) {
        const { css } = createTheme(options);
        const light = await paint(page, false, css);
        const dark = await paint(page, true, css);
        const name = JSON.stringify(options);
        expect(light.page, name).not.toBe("rgb(24, 24, 27)");
        for (const fills of [light, dark]) {
            expect(fills.scope, name).toBe(fills.page);
            expect(fills.light, name).toBe(light.page);
            expect(fills.dark, name).toBe(dark.page);
            expect(fills["scope label"], name).toBe(fills["page label"]);
            expect(fills["light label"], name).toBe(light["page label"]);
            expect(fills["dark label"], name).toBe(dark["page label"]);
        }
    }
});
