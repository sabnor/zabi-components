// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render as renderOnServer } from "svelte/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

/**
 * The home page as the server sends it: what a visitor on a slow phone, a
 * search engine and a link preview get before any script runs.
 *
 * Compiled for the server, with no `document`. The shared Vitest config
 * resolves `svelte` with the `browser` condition, so the server runtime is
 * named by path.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

// SvelteKit's own modules load its browser client under this config. The page
// needs two things from them: the address it is served at, and asset paths.
vi.mock("$app/state", () => ({
    page: { url: new URL("https://preview.example.test/?brand=amber") },
}));
vi.mock("$app/paths", () => ({ asset: (file: string) => `/${file}` }));

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const exists = (file: string) => fs.existsSync(path.join(root, file));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf-8"));

/**
 * Words and claims the page, its title and description, and the package's
 * npm listing do not use, each with why. The pattern is matched against text
 * a reader can see or hear: tags are taken out first.
 */
const BANNED: { pattern: RegExp; why: string }[] = [
    { pattern: /\bstable\b/i, why: "three majors in a few months say otherwise" },
    { pattern: /\bfull(y)? RTL\b|\bRTL support\b/i, why: "no component is checked right to left" },
    { pattern: /\bcomplian(t|ce)\b|\bconforman(t|ce)\b|\bcertified\b|\baudit(s|ed)?\b|\bEAA\b/i, why: "a library cannot promise it and nobody has reviewed this one" },
    { pattern: /\btests? run in public\b/i, why: "there is no public CI" },
    { pattern: /\btested (on|with) (real |physical )?(phones?|devices?|screen readers?)\b/i, why: "no person has done either" },
    { pattern: /\bAI[- ]ready\b/i, why: "it says nothing a reader can check" },
    { pattern: /\baccessible (Svelte|components?|UI|library|by default)\b|\bfully accessible\b/i, why: "an adjective with nothing behind it: name the behaviour" },
    { pattern: /\bSvelte 5 (\+|and|&amp;|&) Tailwind( CSS)? (v)?4\b/i, why: "the baseline of the whole field, not a headline" },
    { pattern: /\b[\d,.]+\+? (unit |browser |e2e )?tests\b/i, why: "a count nobody outside can see run" },
    { pattern: /\bshadcn|\bbits ui\b|\bskeleton ui\b|\bflowbite\b|\bdaisyui\b|\bark ui\b|\bmelt ui\b/i, why: "no other library is named" },
    { pattern: /!(\s|$)/, why: "no exclamation marks" },
];

/** A count of components other than the rounded one: "97 components", "All 56 molecules". */
const RAW_COUNT = /\b(?!95\b)\d{2,3}\+? (Svelte 5 |Svelte )?(components|atoms|molecules|organisms)\b/i;

function violations(text: string): string[] {
    const found = BANNED.filter(({ pattern }) => pattern.test(text)).map(
        ({ pattern, why }) => `${pattern.exec(text)?.[0]}: ${why}`,
    );
    const count = RAW_COUNT.exec(text)?.[0];
    return count ? [...found, `${count}: a raw component count`] : found;
}

/** What a reader sees or hears: text and the attributes that are read out or listed. */
function readable_(html: string): string {
    const attributes = [...html.matchAll(/\s(?:content|alt|aria-label|title|placeholder)="([^"]*)"/g)].map(
        (match) => match[1],
    );
    const text = html
        .replace(/<script[\s\S]*?<\/script>/g, " ")
        .replace(/<style[\s\S]*?<\/style>/g, " ")
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<[^>]+>/g, " ");
    return `${text} ${attributes.join(" ")}`.replace(/\s+/g, " ");
}

let head = "";
let body = "";
let links: typeof import("../src/lib/marketing/v10-links");
let content: typeof import("../src/lib/marketing/content");

beforeAll(async () => {
    // Vite inlines this in the site build; the test config does not.
    vi.stubGlobal("__PKG_VERSION__", pkg.version);
    const { default: Page } = await import("../src/routes/+page.svelte");
    links = await import("../src/lib/marketing/v10-links");
    content = await import("../src/lib/marketing/content");
    const rendered = renderOnServer(Page);
    head = rendered.head;
    body = rendered.body;
    // The page imports most of the library: slow to compile when every test file runs at once.
}, 120_000);

describe("the home page on the server", () => {
    it("has no document to lean on", () => {
        expect(typeof document).toBe("undefined");
    });

    it("has one h1, and it is the headline", () => {
        const h1 = [...body.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)];
        expect(h1).toHaveLength(1);
        expect(readable_(h1[0][1]).trim()).toBe(content.TAGLINE);
    });

    it("keeps its headings in order: no level is skipped on the way down", () => {
        const levels = [...body.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]));
        expect(levels[0]).toBe(1);
        for (let index = 1; index < levels.length; index += 1) {
            expect(levels[index] - levels[index - 1], `heading ${index + 1} of ${levels.join("")}`).toBeLessThanOrEqual(1);
        }
    });

    it("names every section by its heading", () => {
        const main = /<main[\s\S]*<\/main>/.exec(body)?.[0] ?? "";
        const labelled = [...main.matchAll(/<section[^>]*aria-labelledby="([^"]+)"/g)].map((match) => match[1]);
        expect(labelled.length).toBeGreaterThanOrEqual(10);
        for (const id of labelled) {
            expect(main, id).toMatch(new RegExp(`<h[12][^>]*id="${id}"`));
        }
    });

    it("has one primary action, with the same label and target each time, first and last", () => {
        const main = /<main[\s\S]*<\/main>/.exec(body)?.[0] ?? "";
        // The filled button look: every other link on the page is quieter.
        const filled = [...main.matchAll(/<a\s[^>]*class="[^"]*\bbg-action-primary\b[^"]*"[^>]*>([\s\S]*?)<\/a>/g)];
        expect(filled.map((match) => readable_(match[1]).trim())).toEqual(["Browse components", "Browse components"]);
        for (const match of filled) expect(match[0]).toContain('href="/components"');
        // The first comes before any section heading, the last after every one.
        const firstH2 = main.indexOf("<h2");
        const lastH2 = main.lastIndexOf("<h2");
        expect(filled[0].index).toBeLessThan(firstH2);
        expect(filled[1].index).toBeGreaterThan(lastH2);
        // The quick start's link says where it goes; it is not a second "Get started" action.
        expect(main).not.toMatch(/>\s*Get started\s*</);
        const guide = [...main.matchAll(/<a\s[^>]*href="\/docs"[^>]*>([\s\S]*?)<\/a>/g)].map((match) => readable_(match[1]).trim());
        expect(guide).toEqual(["Read the setup guide"]);
    });

    it("gives the install command as the quieter second action, in the opening and the closing", () => {
        expect(body.match(/<code[^>]*>npm install zabi-components<\/code>/g)).toHaveLength(2);
    });

    it("has a title, a description and sharing tags of its own", () => {
        const title = /<title>([^<]*)<\/title>/.exec(head)?.[1] ?? "";
        const description = /<meta name="description" content="([^"]*)"/.exec(head)?.[1] ?? "";
        expect(title).toContain("Zabi Components");
        expect(title.length).toBeLessThanOrEqual(60);
        expect(description.length).toBeGreaterThan(80);
        expect(description.length).toBeLessThanOrEqual(180);
        expect(head).toContain('<link rel="canonical" href="https://zabi-components.vercel.app/"');
        expect(head).toContain(`<meta property="og:title" content="${title}"`);
        expect(head).toContain(`<meta property="og:description" content="${description}"`);
        expect(head).toMatch(/<meta property="og:image" content="[^"]+\/og\.png"/);
        expect(head).toMatch(/<meta property="og:image:alt" content="[^"]+"/);
        expect(head).toContain('<meta name="twitter:card" content="summary_large_image"');
        expect(exists("static/og.png")).toBe(true);
    });

    it("says its claims in the markup: nothing waits for a script", () => {
        const text = readable_(body);
        for (const claim of [
            "One npm package.",
            "Three runtime dependencies",
            "declares SvelteKit 2 and 3 as peers",
            "--strict",
            "the built-in words",
            "44 by 44px",
            "No translations",
        ]) {
            expect(text, claim).toContain(claim);
        }
        // The live demos are in the first response too, so nothing moves when they start.
        expect(body).toContain('data-testid="phone-demo"');
        expect(body).toContain('data-testid="strings-demo"');
    });
});

describe("words the page does not use", () => {
    it("finds what it is meant to find", () => {
        expect(violations("A stable, fully accessible library with 116 components.")).toHaveLength(3);
        expect(violations("Tested on real phones and EAA compliant. 5,422 tests.")).toHaveLength(3);
        expect(violations("About 95 components. Not tested by a person with a screen reader.")).toEqual([]);
    });

    it("none is in the rendered page, its title, its description or its sharing tags", () => {
        expect(violations(readable_(head))).toEqual([]);
        expect(violations(readable_(body))).toEqual([]);
    });

    it("none is in the package's description or keywords", () => {
        expect(violations(pkg.description)).toEqual([]);
        expect(violations(pkg.keywords.join(", "))).toEqual([]);
        // A keyword is a topic to be found by, so "accessibility" may stay. A claim may not.
        for (const word of ["accessible", "wcag", "wcag-aa", "rtl", "ai", "ai-ready", "stable"]) {
            expect(pkg.keywords, word).not.toContain(word);
        }
    });
});

describe("links on the home page", () => {
    /** Every `href` in the page body, without duplicates. */
    const hrefs = () => [...new Set([...body.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map((match) => match[1]))];

    it("every link inside the site goes to a route, a component page or a built file", () => {
        const names = new Set(content.catalogEntries.map((entry) => entry.name));
        const groups = new Set(content.layers.map((layer) => `group-${layer.id}`));
        const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");
        const missing: string[] = [];
        const stale: string[] = [];

        const internal = hrefs().filter((href) => href.startsWith("/"));
        expect(internal.length).toBeGreaterThan(20);
        for (const href of internal) {
            const [pathname, hash] = href.split("#");
            const component = /^\/components\/([^/?]+)$/.exec(pathname)?.[1];
            const route = pathname === "/" ? "src/routes/+page.svelte" : `src/routes${pathname}/+page.svelte`;
            const found = component
                ? names.has(component)
                : exists(route) || exists(`src/routes${pathname}/+server.ts`) || exists(`static${pathname}`);

            if (links.V10_PENDING_PATHS.includes(pathname)) {
                if (found) stale.push(pathname);
                continue;
            }
            // Storybook is built into static/ by `npm run build:site`; it is not in a checkout.
            if (href === content.STORYBOOK_URL) continue;
            if (!found) {
                missing.push(href);
                continue;
            }
            if (!hash || component) continue;
            const anchored = pathname === "/components" ? groups.has(hash) : new RegExp(`id="${hash}"`).test(read(route));
            if (!anchored) missing.push(href);
        }
        expect(missing, "links that lead nowhere").toEqual([]);
        expect(stale, "these exist now: take them out of V10_PENDING_PATHS").toEqual([]);
    });

    it("every link to a file in the repository names a file that is there", () => {
        const prefix = `${content.GITHUB_URL}/blob/main/`;
        const files = hrefs()
            .filter((href) => href.startsWith(prefix))
            .map((href) => href.slice(prefix.length).split("#")[0]);
        expect(files.length).toBeGreaterThanOrEqual(4);
        const missing = files.filter((file) => !exists(file) && !links.V10_PENDING_FILES.includes(file));
        const stale = links.V10_PENDING_FILES.filter((file) => exists(file));
        expect(missing, "files that are not in the repository").toEqual([]);
        expect(stale, "these exist now: take them out of V10_PENDING_FILES").toEqual([]);
    });

    it("every link to a folder in the repository names a folder that is there", () => {
        const prefix = `${content.GITHUB_URL}/tree/main/`;
        const folders = hrefs().filter((href) => href.startsWith(prefix)).map((href) => href.slice(prefix.length));
        expect(folders).toContain("playwright");
        expect(folders.filter((folder) => !exists(folder))).toEqual([]);
    });

    it("the results page is described and linked exactly when the route is in the site", () => {
        const built = exists(`src/routes${links.A11Y_RESULTS_PATH}/+page.svelte`);
        expect(links.A11Y_RESULTS_LIVE, "the route exists: set A11Y_RESULTS_LIVE in v10-links.ts, and check the paragraph against the page").toBe(built);
        const linked = hrefs().includes(links.A11Y_RESULTS_PATH);
        expect(linked).toBe(links.A11Y_RESULTS_LIVE);
        const text = readable_(body);
        if (links.A11Y_RESULTS_LIVE) expect(text).toContain("automated and keyboard results");
        else expect(text).not.toContain("results");
        // Said either way: no person has done the manual part.
        expect(text).toContain("with a screen reader or on a physical phone");
    });

    it("every link that leaves the site says it opens a new tab, and is safe to", () => {
        const outside = [...body.matchAll(/<a\s[^>]*href="https?:[^"]+"[^>]*>[\s\S]*?<\/a>/g)].map((match) => match[0]);
        expect(outside.length).toBeGreaterThan(0);
        for (const link of outside) {
            expect(link).toContain('target="_blank"');
            expect(link).toMatch(/rel="[^"]*noopener[^"]*"/);
            expect(link).toContain("(opens in a new tab)");
        }
    });
});

describe("links that stand alone are 44px tall on the site", () => {
    const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");
    it.each([
        ["the component links of the accessibility table", "src/routes/accessibility/+page.svelte", /<a href="\/components\/\{row\.name\}" class="([^"]+)"/],
        ["the tile links of what is new on the home page", "src/lib/marketing/home/NewBento.svelte", /<a href=\{`\/components\/\$\{entry\.name\}`\} class="([^"]+)"/],
    ])("%s", (_name, file, pattern) => {
        const classes = pattern.exec(read(file))?.[1].split(/\s+/) ?? [];
        expect(classes).toEqual(expect.arrayContaining(["inline-flex", "min-h-11", "items-center"]));
    });
});

describe("claims the page backs", () => {
    it("names SvelteKit 2 and 3 in the badge, and says which checks run on which", () => {
        const text = readable_(body);
        // The badge row: SvelteKit 2 and 3 stands between the Svelte badge and the Tailwind one.
        expect(text.replace(/\s+/g, " ")).toMatch(/Svelte 5\.43\.8 or newer\s+SvelteKit 2 and 3\s+Tailwind CSS 4/);
        expect(text).toContain("declares SvelteKit 2 and 3 as peers");
        // The badge is backed by the compatibility gate (npm run test:compat), and the page does not say
        // more than the gate does: the browser suite is SvelteKit 3's.
        expect(text.replace(/\s+/g, " ")).toContain(
            "The browser tests run on SvelteKit 3; on SvelteKit 2 the packed package is built, rendered and hydrated in a test app before a release.",
        );
        expect(pkg.scripts["test:compat"]).toBe("node compat/run.js");
        expect(exists("compat/sveltekit-2/package.json")).toBe(true);
    });

    it("gives no count of components in the hero or the description", () => {
        expect(readable_(head)).not.toMatch(/\b(about|over|more than)\s+\d+\b/i);
        expect(readable_(body)).not.toContain("About 95");
    });

    it("says what the current release added, under its number, and counts nothing", () => {
        expect(content.NEW_RELEASE).toBe(pkg.version.split(".").slice(0, 2).join("."));
        const text = readable_(body).replace(/\s+/g, " ");
        expect(text).toContain(`Added in ${content.NEW_RELEASE}`);
        expect(text).not.toContain("Added in 9.1");
        const section = body.slice(body.indexOf('aria-labelledby="new-title"'), body.indexOf('aria-labelledby="limits-title"'));
        expect(readable_(section)).not.toMatch(/\b(two|three|four|five|six|seven|eight|nine|ten|\d+) (new )?(components|additions|props)\b/i);
        // Every addition links to the page of its component, and each of the four it shows working is there.
        for (const { entry } of content.newAdditions) {
            expect(section, entry.name).toContain(`href="/components/${entry.name}"`);
        }
        const names = content.newAdditions.map(({ entry }) => entry.name);
        expect(names).toEqual(expect.arrayContaining(["MonthField", "CheckboxGroup", "Stepper", "Modal"]));
        // What the catalog marks as new is what the changelog of this release calls a new component.
        expect(content.newComponents.map((entry) => entry.name)).toEqual(["MonthField", "CheckboxGroup"]);
    });

    it("says of right-to-left what the browser tests back, and of labels what the markup does", () => {
        const limit = content.limits.find((item) => item.title.startsWith("Right-to-left"))!;
        expect(limit.title).toBe("Right-to-left is partly checked");
        for (const spec of ["playwright/stepper-vertical-links.spec.ts", "playwright/charts-additions.spec.ts"]) {
            expect(fs.readFileSync(path.join(root, spec), "utf-8"), spec).toMatch(/rtl/);
        }
        const labels = content.guarantees.find((item) => item.title === "Labels and messages")!;
        expect(labels.body).not.toMatch(/screen readers? read/i);
    });
});
