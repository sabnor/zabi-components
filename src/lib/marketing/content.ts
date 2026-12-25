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

/** The site's one line about the library: the home page headline, the footer and the sharing image. */
export const TAGLINE = "Svelte components built for phone screens, with checks you can run.";
/** A file in the repository, as a link to GitHub. */
export const repoFile = (file: string) => `${GITHUB_URL}/blob/main/${file}`;
/** A folder in the repository, as a link to GitHub. */
export const repoFolder = (folder: string) => `${GITHUB_URL}/tree/main/${folder}`;

export interface Layer {
    id: ComponentMetadata["category"];
    title: string;
    /** The link to the whole layer in the catalog. */
    allLabel: string;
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
        allLabel: "All atoms",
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
        allLabel: "All molecules",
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
        allLabel: "All organisms",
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
export const NEW_RELEASE = "10.0";

/**
 * Components added in the NEW_RELEASE line, in the order the site lists them.
 * A name that is not in the catalog yet is left out everywhere, so one can be
 * written here before its page exists and shows up the day it does.
 */
const NEW_COMPONENT_NAMES = ["MonthField", "CheckboxGroup", "CommandPalette", "ConnectionStatus", "CopyButton", "QrCode"];

/**
 * What the home page shows of NEW_RELEASE: the components above, and the
 * components that were there before and took something new. Each `added` is
 * what the changelog of that release says the component got.
 */
const ADDITIONS: { name: string; added: string }[] = [
    { name: "MonthField", added: "A component for a month and a year" },
    { name: "CheckboxGroup", added: "A component for checkboxes under one legend" },
    { name: "CommandPalette", added: "A component for a searchable list of commands in a dialog" },
    { name: "ConnectionStatus", added: "A component that says the connection is lost, and when it is back" },
    { name: "CopyButton", added: "A component that copies a text and says whether it worked" },
    { name: "QrCode", added: "A component that draws a QR code, dark on light in every theme" },
    { name: "Stepper", added: "A vertical layout, and steps that are links" },
    { name: "Modal", added: "presentation: a sheet on a phone, a dialog elsewhere" },
    { name: "LineChart", added: "A reference line, a dashed series, a text on a point" },
    { name: "BarChart", added: "Lying bars, a baseline, a second value per bar" },
    { name: "Textarea", added: "Sizes sm, md and lg, as on Input" },
    { name: "Dropdown", added: "onclose with the reason, and returnFocus" },
    { name: "SlideUp", added: "onclose with the reason, and portal" },
    { name: "BottomSheet", added: "titleContent and showClose" },
    { name: "Input", added: 'error takes a list, and required="mark" marks the field and leaves the check to the app' },
    { name: "FileUpload", added: "bind:files" },
    { name: "Alert", added: 'live="always": the live region stays while the alert is closed' },
    { name: "StickyActionBar", added: 'shortScreen="scroll": let go of a phone held sideways' },
    { name: "SortableList", added: "onreorder can refuse a move, and moveTo in a row" },
    { name: "Button", added: "unavailable: aria-disabled, and focus stays" },
    { name: "Heading", added: "fit: one line, in a smaller size where it has to be" },
    { name: "List", added: "ListItem actions: controls beside a row" },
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

export interface Addition {
    entry: CatalogEntry;
    /** What the component got in NEW_RELEASE, in a few words. */
    added: string;
}

/** The additions of NEW_RELEASE that have a page to link to, in the order the home page shows them. */
export const newAdditions: Addition[] = ADDITIONS.flatMap(({ name, added }) => {
    const entry = catalogEntries.find((candidate) => candidate.name === name);
    return entry ? [{ entry, added }] : [];
});

export interface Guarantee {
    title: string;
    body: string;
}

/** What the phone section says the components do, each naming where it happens. */
export const phoneBehaviours: Guarantee[] = [
    {
        title: "Safe areas",
        body: "AppShell, AppBar, BottomTabBar, BottomSheet and StickyActionBar keep clear of the notch and the home indicator.",
    },
    {
        title: "Touch targets",
        body: "On a touch screen a control can be pressed anywhere in an area of at least 44 by 44px, even when it looks smaller. With a mouse nothing changes.",
    },
    {
        title: "A control for every gesture",
        body: "A sheet can be dragged, and everything a drag does also has a button or a key.",
    },
    {
        title: "Lists open as sheets",
        body: "Select opens its list in a sheet on a touch screen narrower than 640px, and under the field everywhere else.",
    },
    {
        title: "Above the keyboard",
        body: "A sheet, drawer or dialog stays above the on-screen keyboard while you type in it.",
    },
    {
        title: "Reduced motion",
        body: "Sheets, toasts and reveals stop moving when the system asks for reduced motion.",
    },
];

/** What the library does not do, said where a visitor would otherwise assume it. */
export const limits: Guarantee[] = [
    {
        title: "No data grid",
        body: "Table is a styled table with sortable headers and row selection. It has no column definitions, filtering, column resizing or virtualization.",
    },
    {
        title: "No translations",
        body: "The built-in words are English. You supply them for any other language.",
    },
    {
        title: "Not tested by hand",
        body: "The checks are automated. Nobody has gone through the components with a screen reader or on a physical phone, and nobody outside the project has reviewed them.",
    },
    {
        title: "Right-to-left is partly checked",
        body: 'Browser tests run some components under dir="rtl", among them Stepper and the charts. Most have not been checked, and some styles still use left and right.',
    },
];

export const guarantees: Guarantee[] = [
    {
        title: "Labels and messages",
        body: "Input, Textarea and Select connect labels, hints and errors to the control in the markup (`for`, `aria-describedby`).",
    },
    {
        title: "Keyboard",
        body: "RadioGroup moves with the arrow keys, and Dropdown handles arrows, Home, End and Escape.",
    },
    {
        title: "Focus",
        body: "Modal keeps focus inside while open and returns it to the button that opened it, even when modals are nested.",
    },
    {
        title: "Server rendering",
        body: "Components render in SvelteKit on the server. Browser-only APIs are guarded so nothing reads window or document on the server.",
    },
    {
        title: "Types",
        body: "Props are typed with TypeScript, so your editor suggests variants, sizes and callbacks as you write.",
    },
    {
        title: "Dark mode",
        body: "Every semantic color token has a dark value. Add the dark class to the html element and the whole interface follows.",
    },
];

export const quickStart = [
    {
        title: "Install the package",
        language: "bash",
        copyLabel: "Copy install command",
        code: INSTALL_COMMAND,
    },
    {
        title: "Import the theme in your global CSS",
        language: "css",
        copyLabel: "Copy CSS imports",
        code: `@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";`,
    },
    {
        title: "Use a component",
        language: "svelte",
        copyLabel: "Copy component example",
        code: `<script lang="ts">
  import { Button, Input } from "zabi-components";
  let name = $state("");
</script>

<Input label="Name" bind:value={name} />
<Button onclick={() => console.log(name)}>Save</Button>`,
    },
];

/** The strings provider as an app would write it, shown beside the demo on the home page. */
export const stringsSnippet = `<script lang="ts">
  import { ZabiStringsProvider, type ZabiStrings } from "zabi-components";

  let { children } = $props();

  const sv: ZabiStrings = {
    common: { close: "Stäng" },
    pagination: {
      previous: "Föregående",
      next: "Nästa",
      status: (page, total) => \`Sida \${page} av \${total}\`,
    },
    fileUpload: { prompt: "Välj en fil eller släpp den här" },
    select: { placeholder: "Välj ett alternativ" },
  };
</script>

<ZabiStringsProvider strings={sv}>
  {@render children()}
</ZabiStringsProvider>`;

/**
 * The theme generator with its contrast gate on, as THEMING.md gives it. The
 * package is named because a reader of the home page may not have installed
 * it: a bare `npx zabi-theme` would then ask the registry for a package of
 * that name.
 */
export const THEME_COMMAND =
    'npx -p zabi-components zabi-theme --brand "#C17B00" --neutral "#78716c" --strict --out src/lib/brand.generated.css';
/** What the generator prints for a role pair below AA (THEMING.md, "Warnings"). */
export const THEME_WARNING =
    "zabi-theme: warning: light · on-brand label on primary: #2f1b00 on #9b6200 is 3.24:1, needs 4.5:1 (--color-on-brand on --color-action-primary)";
/** Lists the package's runtime dependencies from the registry. */
export const DEPENDENCIES_COMMAND = "npm view zabi-components dependencies";
