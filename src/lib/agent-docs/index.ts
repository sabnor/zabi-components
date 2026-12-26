/**
 * The agent-readable documentation: what `npm run build:lib` writes to
 * `dist/docs` and what the docs site serves as `llms.txt`, `llms-full.txt`,
 * `/components/{Name}.md` and `/docs/{guide}.md`.
 *
 * Loaded three ways, always through Vite, which is what makes `?raw` and
 * `import.meta.glob` work: by SvelteKit for the site's endpoints, by Vitest,
 * and by scripts/build-agent-docs.js for the package.
 */

import { componentsCatalog } from "../showcase/components-catalog";
import { allComponentDocs } from "../showcase/component-docs";
import { buildAgentComponents, type AgentComponent } from "./model";
import {
    packageLinks,
    rebaseLinks,
    renderCatalogJson,
    renderComponent,
    renderGuide,
    renderIndex,
    renderLlmsFullTxt,
    renderLlmsTxt,
    resolveLinks,
    siteLinks,
    type Guide,
} from "./render";

import entryTemplate from "./guides/entry.md?raw";
import gettingStarted from "./guides/getting-started.md?raw";
import theming from "./guides/theming.md?raw";
import strings from "./guides/strings.md?raw";
import overlays from "./guides/overlays.md?raw";
import forms from "./guides/forms.md?raw";
import formValidation from "./guides/form-validation.md?raw";
import mapWorker from "./guides/map-worker.md?raw";

export type { AgentComponent, AgentProp } from "./model";
export type { CatalogJson, Guide } from "./render";

// The options are repeated because Vite reads each call statically: they must be literals.
const sources = import.meta.glob<string>("/src/components/{atoms,molecules,organisms}/*.svelte", { query: "?raw", import: "default", eager: true });
const entries = import.meta.glob<string>(
    ["/src/components/index.ts", "/src/components/{atoms,molecules,organisms}/index.ts", "/src/components/map.ts"],
    { query: "?raw", import: "default", eager: true },
);
const variants = import.meta.glob<string>("/src/components/types/variants.ts", { query: "?raw", import: "default", eager: true });
const keyboard = import.meta.glob<string>("/docs/KEYBOARD_NAVIGATION.md", { query: "?raw", import: "default", eager: true });
/** Written for 10.0. A glob, so the docs build with or without the file. */
const migration = import.meta.glob<string>("/docs/MIGRATING-10.md", { query: "?raw", import: "default", eager: true });

/** Read as a document in the repository too, so it is written in `docs/`. */
const phoneApps = import.meta.glob<string>("/docs/PHONE-APPS.md", { query: "?raw", import: "default", eager: true });

/** The one-sentence summary under the H1 of `llms.txt`. */
export const SUMMARY =
    "A Svelte 5 component library styled with Tailwind CSS v4 design tokens: accessible components with TypeScript types, light and dark themes, and server-side rendering in SvelteKit.";

/** The folder in the package, relative to its root. */
export const PACKAGE_DOCS_DIR = "dist/docs";
export const ENTRY_FILE = "AGENTS.md";

/**
 * Exported components the docs catalogue has no entry for. Their props come
 * from the source; this is the sentence the catalogue would have given.
 * tests/agent-docs.test.ts fails when a name here gains a catalogue entry.
 */
export const UNCATALOGUED: Record<string, string> = {
    ListItem:
        "One row of a list, for a ul of your own when rows need a trailing badge, amount or control. A link with item.href, a button with onclick, otherwise plain content.",
    MapView:
        "A map with markers, lines and the viewer's position, drawn with maplibre-gl, which the app installs. It is exported from zabi-components/map only.",
};

let cached: AgentComponent[] | undefined;

export function agentComponents(): AgentComponent[] {
    cached ??= buildAgentComponents({
        catalog: componentsCatalog,
        componentDocs: allComponentDocs(),
        sources,
        entries,
        variants: Object.values(variants)[0] ?? "",
        keyboard: Object.values(keyboard)[0] ?? "",
    }).map((component) => (component.description ? component : { ...component, description: UNCATALOGUED[component.name] ?? "" }));
    return cached;
}

export function agentComponent(name: string): AgentComponent | undefined {
    return agentComponents().find((component) => component.name === name);
}

const GUIDES: Guide[] = [
    { slug: "getting-started", title: "Getting started", summary: "Install, the CSS entry points, with Tailwind or without, light and dark.", body: gettingStarted },
    { slug: "theming", title: "Theming", summary: "Role tokens for colour, radius and shadow, and the zabi-theme generator for a rebrand.", body: theming },
    { slug: "strings", title: "Texts and other languages", summary: "Replacing the built-in English once for the app with ZabiStringsProvider.", body: strings },
    { slug: "overlays", title: "Overlays", summary: "Modal, Drawer, sheets and menus: the open prop, onclose, asking before a close, closing on the browser's Back, and which one to use.", body: overlays },
    { slug: "forms", title: "Forms", summary: "Fields with their own label, hint and error, value props, and submitting.", body: forms },
    {
        slug: "form-validation",
        title: "Form validation",
        summary: "One form validated by a SvelteKit form action, by Superforms with Zod, and in the browser with Valibot.",
        body: formValidation,
    },
    {
        slug: "map-worker",
        title: "Setting up the map worker",
        summary: "MapView in SvelteKit with Vite: handing maplibre-gl its worker, in dev and in a build, the security policy, and how to see that it works.",
        body: mapWorker,
    },
    {
        slug: "phone-apps",
        title: "Phone apps",
        summary: "A static SvelteKit build in Capacitor: setup, ZabiPlatformProvider, deleting an account, a purchase screen, and what to try on an iPhone.",
        body: Object.values(phoneApps)[0] ?? "",
    },
];

export const MIGRATION_SLUG = "migrating-10";

/** The guides, with the 10.0 migration notes last when docs/MIGRATING-10.md exists. */
export function agentGuides(): Guide[] {
    const notes = Object.values(migration)[0];
    if (!notes) return GUIDES;
    return [
        ...GUIDES,
        {
            slug: MIGRATION_SLUG,
            title: /^#\s+(.+)$/m.exec(notes)?.[1] ?? "Migrating to 10.0",
            summary: "What 10.0 removes and the name that replaces each.",
            body: notes,
        },
    ];
}

/** The file the 10.0 migration notes are copied from, relative to the package root. */
export const MIGRATION_SOURCE = "docs/MIGRATING-10.md";

/**
 * The entry file. `migration` says where its row for the migration notes
 * points: at the copy among the guides, or at the file itself where that ships
 * in the package and a second copy would only be a second thing to read.
 */
function entryMarkdown(version: string, migration: "guide" | "file"): string {
    const hasMigration = agentGuides().some((guide) => guide.slug === MIGRATION_SLUG);
    const what = "Moving an app from 9.x to 10.0: each removed name and its replacement";
    const row =
        migration === "file"
            ? `| [../../${MIGRATION_SOURCE}](pkg:${MIGRATION_SOURCE}) | ${what} |\n`
            : `| [guides/${MIGRATION_SLUG}.md](guide:${MIGRATION_SLUG}) | ${what} |\n`;
    return entryTemplate
        .replaceAll("{{version}}", version)
        .replaceAll("{{componentCount}}", String(agentComponents().length))
        .replace("{{migrationRow}}", hasMigration ? row : "");
}

/** The guides written in `docs/`. */
const FROM_DOCS = new Set(["phone-apps", MIGRATION_SLUG]);

/** One written in `docs/` has links relative to that folder, which are re-pointed. */
function guideBody(guide: Guide, links: ReturnType<typeof siteLinks>): string {
    return FROM_DOCS.has(guide.slug) ? `${rebaseLinks(guide.body, "docs", links).trimEnd()}\n` : renderGuide(guide, links);
}

export interface PackageDocsOptions {
    version: string;
    /** The `files` list of package.json: a link to a file outside it goes to the repository. */
    packageFiles: string[];
}

/** Every file of `dist/docs`, by path relative to that folder. */
export function packageDocs({ version, packageFiles }: PackageDocsOptions): Record<string, string> {
    const listed = packageFiles.map((entry) => entry.replace(/^\.\//, "").replace(/\/$/, ""));
    const shipped = (path: string) =>
        /^(package\.json|readme(\.[^/]*)?|licen[cs]e(\.[^/]*)?)$/i.test(path) || listed.some((entry) => path === entry || path.startsWith(`${entry}/`));

    const components = agentComponents();
    // The notes ship as docs/MIGRATING-10.md when `files` lists them: then the entry links there.
    const migrationShips = shipped(MIGRATION_SOURCE);
    const files: Record<string, string> = {
        [ENTRY_FILE]: `${resolveLinks(entryMarkdown(version, migrationShips ? "file" : "guide"), packageLinks("", shipped)).trimEnd()}\n`,
        "index.md": renderIndex(components, version, packageLinks("", shipped)),
        "catalog.json": renderCatalogJson(components, version),
    };
    for (const guide of agentGuides()) {
        if (guide.slug === MIGRATION_SLUG && migrationShips) continue;
        files[`guides/${guide.slug}.md`] = guideBody(guide, packageLinks("guides", shipped));
    }
    for (const component of components) files[`components/${component.name}.md`] = renderComponent(component, packageLinks("components", shipped));
    return files;
}

/** One component's page as the site serves it, or undefined for an unknown name. */
export function siteComponentMarkdown(name: string, origin: string): string | undefined {
    const component = agentComponent(name);
    return component ? renderComponent(component, siteLinks(origin)) : undefined;
}

/** One guide as the site serves it, or undefined for an unknown slug. */
export function siteGuideMarkdown(slug: string, origin: string): string | undefined {
    const guide = agentGuides().find((candidate) => candidate.slug === slug);
    return guide ? guideBody(guide, siteLinks(origin)) : undefined;
}

export function llmsTxt(version: string, origin: string): string {
    return renderLlmsTxt({ components: agentComponents(), guides: agentGuides(), version, origin, summary: SUMMARY });
}

export function llmsFullTxt(version: string, origin: string): string {
    const links = siteLinks(origin);
    return renderLlmsFullTxt({
        components: agentComponents(),
        guides: agentGuides().map((guide) => ({ ...guide, body: guideBody(guide, links) })),
        entry: entryMarkdown(version, "guide"),
        version,
        origin,
        summary: SUMMARY,
    });
}
