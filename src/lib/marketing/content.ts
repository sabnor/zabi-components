import { componentsCatalog } from "$lib/showcase/components-catalog";
import { getComponentDocByName } from "$lib/showcase/component-docs";
import type { ComponentMetadata } from "../../types/page.types";

export const INSTALL_COMMAND = "npm install zabi-components";
/** package.json's version, inlined by Vite, so the page cannot drift from the release. */
export const VERSION = __PKG_VERSION__;
/** Production origin, for canonical links, social cards and the sitemap. */
export const SITE_URL = "https://zabi-components.vercel.app";
export const SITE_NAME = "Zabi Components";
export const GITHUB_URL = "https://github.com/sabnor/zabi-components";
export const NPM_URL = "https://www.npmjs.com/package/zabi-components";
export const ISSUES_URL = `${GITHUB_URL}/issues`;
export const CHANGELOG_URL = `${GITHUB_URL}/blob/main/CHANGELOG.md`;
export const MIGRATING_URL = `${GITHUB_URL}/blob/main/docs/MIGRATING-10.md`;
/**
 * Storybook is built into static/storybook by `npm run build:site`, so it is a
 * file on this origin rather than a route. The explicit index.html makes the
 * link work on any static host, whether or not it serves directory indexes.
 */
export const STORYBOOK_URL = "/storybook/index.html";

export interface Layer {
    id: ComponentMetadata["category"];
    title: string;
    summary: string;
    names: string[];
    /** The names the home page shows for the layer; the catalog index lists them all. */
    featured: string[];
}

function namesFor(category: ComponentMetadata["category"]): string[] {
    return (componentsCatalog[category] ?? [])
        .map((component) => component.name)
        .sort((a, b) => a.localeCompare(b));
}

/**
 * A layer's best-known components, in the order given. A name that is not in
 * the catalog is left out, so the home page never links to a missing page.
 */
function featuredFor(category: ComponentMetadata["category"], wanted: string[]): string[] {
    const names = namesFor(category);
    return wanted.filter((name) => names.includes(name));
}

export const layers: Layer[] = [
    {
        id: "atoms",
        title: "Atoms",
        summary:
            "Single controls and text: buttons, inputs, number fields, checkboxes, badges, tables and tooltips.",
        names: namesFor("atoms"),
        featured: featuredFor("atoms", [
            "Button",
            "Input",
            "Checkbox",
            "Toggle",
            "Select",
            "Slider",
            "NumberField",
            "Badge",
            "Chip",
            "Avatar",
            "Card",
            "Table",
            "Tooltip",
            "Rating",
            "Progress",
            "Sparkline",
        ]),
    },
    {
        id: "molecules",
        title: "Molecules",
        summary:
            "Atoms combined into patterns: form fields, date ranges, file upload, pagination, modals, charts and toasts.",
        names: namesFor("molecules"),
        featured: featuredFor("molecules", [
            "Modal",
            "Drawer",
            "Dropdown",
            "Tabs",
            "Combobox",
            "MultiSelect",
            "Calendar",
            "DateRangeField",
            "FileUpload",
            "Pagination",
            "Breadcrumbs",
            "SegmentedControl",
            "RadioGroup",
            "AvatarGroup",
            "LineChart",
            "Toaster",
        ]),
    },
    {
        id: "organisms",
        title: "Organisms",
        summary:
            "Whole regions of an app: a top navigation bar, a sidebar with search and an account panel, and an app shell for phone layouts.",
        names: namesFor("organisms"),
        featured: namesFor("organisms"),
    },
];

/**
 * Where a layer's breadcrumb points. No page exists per layer, so this matches
 * the catalog sidebar, which opens the layer's first component.
 */
export function layerPath(id: ComponentMetadata["category"]): string {
    const first = componentsCatalog[id]?.[0];
    return first ? `/components/${first.name}?catalog=${id}` : "/components";
}

export const componentCount = layers.reduce(
    (total, layer) => total + layer.names.length,
    0,
);

/** The release line the "new" markers refer to, as it is written on the site. */
export const NEW_RELEASE = "9.1";

/**
 * Components added in the NEW_RELEASE line, in the order the site lists them.
 * A name that is not in the catalog yet is left out everywhere, so one can be
 * written here before its page exists and shows up the day it does.
 */
const NEW_COMPONENT_NAMES = [
    "FileUpload",
    "NumberField",
    "DateRangeField",
    "MultiSelect",
    "Pagination",
    "Breadcrumbs",
    "TableSortHeader",
    "TableSelectAll",
    "TableRowSelect",
    "TableBulkBar",
];

export interface CatalogEntry {
    name: string;
    category: ComponentMetadata["category"];
    description: string;
    isNew: boolean;
}

/** Every component in the catalog, by layer and then by name. */
export const catalogEntries: CatalogEntry[] = layers.flatMap((layer) =>
    (componentsCatalog[layer.id] ?? [])
        .map((component) => ({
            name: component.name,
            category: layer.id,
            // A migrated doc overrides the catalog text on the component's page.
            description:
                getComponentDocByName(component.name)?.description ??
                component.description,
            isNew: NEW_COMPONENT_NAMES.includes(component.name),
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
);

export const newComponents: CatalogEntry[] = NEW_COMPONENT_NAMES.flatMap(
    (name) => catalogEntries.find((entry) => entry.name === name) ?? [],
);

export interface Guarantee {
    title: string;
    body: string;
}

export const guarantees: Guarantee[] = [
    {
        title: "Labels and messages",
        body: "Input, Textarea and Select connect labels, hints and errors to the control, so screen readers read them together.",
    },
    {
        title: "Keyboard",
        body: "RadioGroup moves with the arrow keys, and Dropdown handles arrows, Home, End and Escape, so the keyboard work that is easy to skip is already done.",
    },
    {
        title: "Focus",
        body: "Modal keeps focus inside while open and returns it to the button that opened it, even when modals are nested.",
    },
    {
        title: "Server rendering",
        body: "Components render in SvelteKit on the server. Browser-only APIs are guarded so pages hydrate cleanly.",
    },
    {
        title: "Types",
        body: "Props are typed with TypeScript, so your editor suggests variants, sizes and callbacks as you write.",
    },
    {
        title: "Dark mode",
        body: "Every color token has a dark value. Add the dark class to the html element and the whole interface follows.",
    },
];

export const quickStart = [
    {
        title: "Install the package",
        language: "bash",
        code: INSTALL_COMMAND,
    },
    {
        title: "Import the theme in your global CSS",
        language: "css",
        code: `@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";`,
    },
    {
        title: "Use a component",
        language: "svelte",
        code: `<script lang="ts">
  import { Button, Input } from "zabi-components";
  let name = $state("");
</script>

<Input label="Name" bind:value={name} />
<Button onclick={() => console.log(name)}>Save</Button>`,
    },
];
