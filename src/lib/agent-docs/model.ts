/**
 * One record per exported component, joined from the docs catalogue (prose,
 * examples), the component's source (bindable, defaults, undocumented props)
 * and the package's entry files (where it is imported from).
 *
 * Everything the generated Markdown, `catalog.json` and the site's `llms.txt`
 * say about a component comes from this record.
 */

import type { ComponentDoc, ComponentMetadata } from "../../types/page.types";
import { readSourceApi, readTypeAliases, resolveLiteralUnion, type SourceApi } from "./source-api";

export type AgentPropKind = "prop" | "snippet" | "callback";

export interface AgentProp {
    name: string;
    type: string;
    required: boolean;
    default?: string;
    bindable: boolean;
    description: string;
    kind: AgentPropKind;
}

export interface AgentExample {
    title: string;
    description: string;
    code: string;
    language: string;
}

export interface AgentComponent {
    name: string;
    /** `atoms`, `molecules` or `organisms`: the folder the source is in. */
    layer: string;
    description: string;
    /** Entry points that export it, the preferred one first. */
    importFrom: string[];
    props: AgentProp[];
    /** True when `class` is a prop, merged last through tailwind-merge. */
    acceptsClass: boolean;
    /** The element attributes passed on to the root, as the source types them. */
    passesOn?: string;
    variants: string[];
    examples: AgentExample[];
    whenToUse: string[];
    whenToAvoid: string[];
    /** The component's section of docs/KEYBOARD_NAVIGATION.md, if it has one. */
    keyboard?: string;
    /** Components of the same family (`Card`, `CardHeader`), and those its examples use or its description names. */
    related: string[];
    /** Slugs of the guides that apply: `overlays`, `forms`, `strings`. */
    guides: string[];
}

export interface AgentDocsInput {
    catalog: Record<string, ComponentMetadata[]>;
    componentDocs: ComponentDoc[];
    /** Raw `.svelte` sources by path, such as `/src/components/atoms/Button.svelte`. */
    sources: Record<string, string>;
    /** Raw entry files by path: `index.ts`, the three layer entries and `map.ts`. */
    entries: Record<string, string>;
    /** `src/components/types/variants.ts`. */
    variants: string;
    /** `docs/KEYBOARD_NAVIGATION.md`. */
    keyboard: string;
}

/** Entry file, relative to src/components, to the import path an app writes. */
const ENTRY_PATHS: [file: string, importPath: string][] = [
    ["index.ts", "zabi-components"],
    ["atoms/index.ts", "zabi-components/atoms"],
    ["molecules/index.ts", "zabi-components/molecules"],
    ["organisms/index.ts", "zabi-components/organisms"],
    ["map.ts", "zabi-components/map"],
];

const FORM_CONTROLS = new Set([
    "Form",
    "FormField",
    "Input",
    "Textarea",
    "NumberField",
    "CodeField",
    "Select",
    "Combobox",
    "MultiSelect",
    "Checkbox",
    "Radio",
    "RadioGroup",
    "CheckboxGroup",
    "Toggle",
    "Slider",
    "Rating",
    "SegmentedControl",
    "ChipGroup",
    "DateField",
    "TimeField",
    "MonthField",
    "DateRangeField",
    "FileUpload",
    "ImageUpload",
    "ColorPicker",
    "UnsavedChangesBar",
]);

function decodeEntities(code: string): string {
    return code
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&");
}

/** `export { default as Name } from './layer/Name.svelte'` → name and source path. */
function componentExports(entry: string): Map<string, string> {
    const found = new Map<string, string>();
    for (const match of entry.matchAll(/export\s+\{\s*default\s+as\s+(\w+)\s*\}\s+from\s+['"]([^'"]+)['"]/g)) {
        if (!match[2].startsWith("@")) found.set(match[1], match[2]);
    }
    return found;
}

/** `### AppShell, AppBar and BottomTabBar` sections, keyed by each component named. */
function keyboardSections(markdown: string): Map<string, string> {
    const sections = new Map<string, string>();
    const start = markdown.indexOf("## Component-Specific Patterns");
    if (start === -1) return sections;
    const rest = markdown.slice(start + 1);
    const end = rest.search(/\n## /);
    const part = end === -1 ? rest : rest.slice(0, end);
    for (const block of part.split(/\n### /).slice(1)) {
        const newline = block.indexOf("\n");
        const heading = block.slice(0, newline).trim();
        const body = block
            .slice(newline + 1)
            .replace(/\n---\s*$/, "")
            .trim();
        for (const name of heading.split(/,\s*|\s+and\s+/)) {
            if (/^[A-Z]\w+$/.test(name)) sections.set(name, body);
        }
    }
    return sections;
}

function isFunctionType(type: string): boolean {
    return /=>|\bFunction\b|EventHandler|\bfunction\b/.test(type);
}

function kindOf(name: string, type: string): AgentPropKind {
    if (/\bSnippet\b/.test(type)) return "snippet";
    if (/^on[a-z]/.test(name) && isFunctionType(type)) return "callback";
    return "prop";
}

/** Catalogue defaults are sometimes written with their quotes; the tables add their own. */
const unquote = (value: string) => value.replace(/^(["'])(.*)\1$/, "$2");

/** The catalogue's default, unless it is empty or the dash it uses for "none". */
function stated(value: string | undefined): string | undefined {
    const text = value?.trim();
    return text && !/^[—–-]$/.test(text) ? unquote(text) : undefined;
}

function mergeProps(entry: ComponentMetadata | undefined, api: SourceApi, aliases: Record<string, string>): AgentProp[] {
    const sourceByName = new Map(api.props.map((prop) => [prop.name, prop]));
    const allAliases = { ...aliases, ...api.aliases };
    const props: AgentProp[] = [];
    const seen = new Set<string>();

    for (const documented of entry?.props ?? []) {
        const source = sourceByName.get(documented.name);
        seen.add(documented.name);
        // The catalogue often says `string` where the source has a union of
        // literals. The values are what a reader needs, so they are written out.
        const union = source ? resolveLiteralUnion(source.type, allAliases) : "";
        const vague = /^(string|String)$/.test(documented.type.trim());
        const type = vague && /["']/.test(union) ? union : documented.type;
        props.push({
            name: documented.name,
            type,
            required: documented.required,
            default: stated(documented.defaultValue) ?? source?.defaultValue,
            bindable: source?.bindable ?? false,
            description: documented.description,
            kind: kindOf(documented.name, `${type} ${source?.type ?? ""}`),
        });
    }

    // Props the source declares and the catalogue does not describe: listed
    // with the source's own type and comment, so the table is the whole API.
    for (const source of api.props) {
        if (seen.has(source.name) || source.name === "class") continue;
        const type = resolveLiteralUnion(source.type, allAliases);
        props.push({
            name: source.name,
            type,
            required: !source.optional,
            default: source.defaultValue,
            bindable: source.bindable,
            description: source.doc ?? "",
            kind: kindOf(source.name, type),
        });
    }
    return props;
}

export function buildAgentComponents(input: AgentDocsInput): AgentComponent[] {
    const catalogEntries = new Map<string, ComponentMetadata>();
    for (const list of Object.values(input.catalog)) for (const entry of list) catalogEntries.set(entry.name, entry);
    const docs = new Map(input.componentDocs.map((doc) => [doc.name, doc]));
    const aliases = readTypeAliases(input.variants);
    const keyboard = keyboardSections(input.keyboard);

    const entryFile = (file: string) => {
        const key = Object.keys(input.entries).find((path) => path.endsWith(`/components/${file}`));
        return key ? input.entries[key] : "";
    };
    const exported = ENTRY_PATHS.map(([file, importPath]) => ({ importPath, names: componentExports(entryFile(file)) }));

    // Every component any entry exports, with the source file it comes from.
    const sourcePaths = new Map<string, string>();
    for (const { names } of exported) {
        for (const [name, path] of names) {
            if (!sourcePaths.has(name)) sourcePaths.set(name, path.replace(/^\.\.?\//, ""));
        }
    }
    const sourceFor = (name: string) => {
        const key = Object.keys(input.sources).find((path) => path.endsWith(`/${name}.svelte`));
        return key ? { path: key, code: input.sources[key] } : undefined;
    };

    const names = [...sourcePaths.keys()];
    const mentions = (text: string, self: string) =>
        names.filter(
            (name) =>
                name !== self &&
                // As a tag in an example, or as a capitalised word in the
                // middle of a sentence: "Table" at the start of one is as
                // likely the noun as the component.
                (new RegExp(`<${name}[\\s/>]`).test(text) || new RegExp(`[a-z,;(]\\s${name}\\b(?![-(])`).test(text)),
        );

    /** `Card` and `CardHeader`, `Table` and `TableSortHeader`: a name that continues another. */
    const family = (self: string) =>
        names.filter((name) => name !== self && (new RegExp(`^${self}[A-Z]`).test(name) || new RegExp(`^${name}[A-Z]`).test(self)));

    const components = names.map((name): AgentComponent => {
        const entry = catalogEntries.get(name);
        const doc = docs.get(name);
        const source = sourceFor(name);
        const api = source ? readSourceApi(source.code) : { props: [], rest: false, aliases: {} };
        const layer = /\/(atoms|molecules|organisms)\//.exec(source?.path ?? "")?.[1] ?? entry?.category ?? "";

        const examples: AgentExample[] = [];
        const addExample = (example: { title: string; description?: string; code: string; language?: string }) => {
            const code = decodeEntities(example.code).trim();
            if (examples.some((existing) => existing.code === code)) return;
            examples.push({ title: example.title, description: example.description ?? "", code, language: example.language ?? "svelte" });
        };
        if (doc) [doc.defaultExample, ...(doc.examples ?? [])].forEach(addExample);
        (entry?.examples ?? []).forEach(addExample);

        const props = mergeProps(entry, api, aliases);
        const guides: string[] = [];
        if (props.some((prop) => prop.name === "open" && prop.bindable)) guides.push("overlays");
        if (FORM_CONTROLS.has(name)) guides.push("forms");
        if (props.some((prop) => prop.name === "strings" || /Label$/.test(prop.name))) guides.push("strings");

        const prose = [doc?.description, entry?.description, ...examples.map((example) => `${example.description}\n${example.code}`)]
            .filter(Boolean)
            .join("\n");

        return {
            name,
            layer,
            description: doc?.description ?? entry?.description ?? "",
            importFrom: exported.filter(({ names: exportedNames }) => exportedNames.has(name)).map(({ importPath }) => importPath),
            props,
            acceptsClass: api.props.some((prop) => prop.name === "class"),
            passesOn: api.rest ? api.inherits : undefined,
            variants: doc?.variantsStates ?? entry?.variants ?? [],
            examples,
            whenToUse: doc?.guidelines?.whenToUse ?? [],
            whenToAvoid: doc?.guidelines?.whenToAvoid ?? [],
            keyboard: keyboard.get(name),
            related: [...new Set([...family(name), ...mentions(prose, name)])],
            guides,
        };
    });

    return components.sort((a, b) => a.name.localeCompare(b.name));
}
