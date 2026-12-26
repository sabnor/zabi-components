import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

// vite.config.ts inlines the version into the site; the test config does not,
// and the endpoints below read it when they are imported.
vi.hoisted(() => {
    (globalThis as { __PKG_VERSION__?: string }).__PKG_VERSION__ = "0.0.0-test";
});

import {
    ENTRY_FILE,
    MIGRATION_SLUG,
    MIGRATION_SOURCE,
    UNCATALOGUED,
    agentComponents,
    agentGuides,
    llmsFullTxt,
    llmsTxt,
    packageDocs,
    siteComponentMarkdown,
    siteGuideMarkdown,
    type CatalogJson,
} from "../src/lib/agent-docs";
import { readSourceApi, resolveLiteralUnion } from "../src/lib/agent-docs/source-api";
import { rebaseLinks, packageLinks, siteLinks } from "../src/lib/agent-docs/render";
import { componentsCatalog } from "../src/lib/showcase/components-catalog";
import { GET as getComponent, entries as componentEntries } from "../src/routes/components/[name].md/+server";
import { GET as getGuide, entries as guideEntries } from "../src/routes/docs/[guide].md/+server";
import { GET as getLlms } from "../src/routes/llms.txt/+server";
import { GET as getLlmsFull } from "../src/routes/llms-full.txt/+server";

/**
 * The documentation for coding agents: `dist/docs` in the package, and
 * `llms.txt` with its Markdown pages on the site. Both are generated from the
 * docs catalogue and the component sources by src/lib/agent-docs.
 *
 * tests/catalog-accuracy.test.ts holds the catalogue to the source. These hold
 * the generated files to the catalogue and to the package: a component with no
 * file, a prop left out of a table, a link to a file that does not ship and a
 * name 10.0 removed are each a failure here, not a wrong answer in an app.
 *
 * `npm run build:lib` writes the files, and scripts/verify-build.js compares
 * what is in dist with a fresh run of the generator.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf-8"));
const ORIGIN = "https://zabi-components.vercel.app";

const components = agentComponents();
const byName = new Map(components.map((component) => [component.name, component]));
const files = packageDocs({ version: manifest.version, packageFiles: manifest.files });
const paths = Object.keys(files);
const catalogued = Object.values(componentsCatalog).flat();

/** `export { default as Name } from "./layer/Name.svelte"` in an entry file. */
function exportedComponents(file: string): string[] {
    const source = fs.readFileSync(path.join(root, "src/components", file), "utf-8");
    return [...source.matchAll(/export\s+\{\s*default\s+as\s+(\w+)\s*\}\s+from\s+['"](\.[^'"]+)['"]/g)].map((match) => match[1]);
}

const exported = [...new Set(["index.ts", "atoms/index.ts", "molecules/index.ts", "organisms/index.ts", "map.ts"].flatMap(exportedComponents))];

/** Fenced code blocks of a Markdown text. */
const fences = (markdown: string) => [...markdown.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match) => match[1]);
/** The same, each with the language its fence names. */
const fencedBlocks = (markdown: string) => [...markdown.matchAll(/```([^\n]*)\n([\s\S]*?)```/g)].map((match) => ({ language: match[1].trim(), code: match[2] }));
const withoutFences = (markdown: string) => markdown.replace(/```[\s\S]*?```/g, "");

/** The heading ids GitHub and npm give a Markdown file. */
function headingIds(markdown: string): Set<string> {
    return new Set(
        [...withoutFences(markdown).matchAll(/^#{1,6}\s+(.+)$/gm)].map((match) =>
            match[1]
                .trim()
                .toLowerCase()
                .replace(/[^\p{L}\p{N}\s_-]/gu, "")
                .replace(/\s/g, "-"),
        ),
    );
}

/** Attributes of a component tag: `name`, `name=…`, `bind:name`, `{name}`; a spread and an `{@attach}` are skipped. */
const BRACES = String.raw`\{(?:[^{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*\}`;
const TAG = new RegExp(String.raw`<([A-Z]\w+)\b((?:[^>"'{}]|"[^"]*"|'[^']*'|${BRACES})*)>`, "g");
const ATTRIBUTE = new RegExp(String.raw`(?:^|\s)(?:(bind:)?([A-Za-z][\w-]*)(?:=(?:"[^"]*"|'[^']*'|${BRACES}))?|\{(\w+)\}|${BRACES})`, "g");
/** What a component that passes the rest on takes besides its own props: the element's attributes. */
const ELEMENT_ATTRIBUTE =
    /^(aria-[a-z]+|data-[a-z-]+|on[a-z]+|id|type|placeholder|disabled|name|autocomplete|style|role|title|href|tabindex|required|value|min|max|step|inputmode|rows|maxlength|lang|dir|for|target|rel|pattern|readonly|enctype)$/;

/**
 * The names written as a component tag in a block of code: `<Name …>`.
 *
 * A type argument reads the same (`$state<Signup>()`,
 * `querySelector<HTMLElement>(…)`), and follows a word, `$` or `.`. Such a
 * match is passed over only where it is script: inside `<script>` of a
 * Svelte block, or anywhere in a TypeScript or JavaScript block. In markup
 * it is a tag whatever comes before it, so `text<Inptu />` is still read.
 */
function componentTags(code: string, language: string): string[] {
    const allScript = /^(ts|js|typescript|javascript)$/.test(language);
    const scripts = [...code.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map((match) => [match.index, match.index + match[0].length] as const);
    const inScript = (index: number) => allScript || scripts.some(([from, to]) => index >= from && index < to);
    const names: string[] = [];
    for (const tag of code.matchAll(TAG)) {
        if (inScript(tag.index) && /[\w$.]/.test(code[tag.index - 1] ?? "")) continue;
        names.push(tag[1]);
    }
    return names;
}

/** Each attribute on a known component in the code that is not a prop of it, or is bound and not bindable. */
function wrongAttributes(code: string): string[] {
    const wrong: string[] = [];
    for (const tag of code.matchAll(TAG)) {
        const component = byName.get(tag[1]);
        if (!component) continue;
        for (const match of tag[2].matchAll(ATTRIBUTE)) {
            const name = match[2] ?? match[3];
            if (!name || name === "this") continue;
            const prop = component.props.find((candidate) => candidate.name === name);
            if (match[1] && !prop?.bindable) wrong.push(`<${tag[1]} bind:${name}> is not bindable`);
            else if (!prop && !(name === "class" ? component.acceptsClass : component.passesOn && ELEMENT_ATTRIBUTE.test(name))) {
                wrong.push(`<${tag[1]} ${name}> is not a prop`);
            }
        }
    }
    return wrong;
}

describe("the component records", () => {
    it("there is one for every component an entry of the package exports", () => {
        expect(exported.length).toBeGreaterThan(100);
        expect(exported.filter((name) => !byName.has(name))).toEqual([]);
        expect(components.map((component) => component.name).filter((name) => !exported.includes(name))).toEqual([]);
    });

    it("each has a description, a layer and an entry to import it from", () => {
        expect(components.filter((component) => !component.description).map((component) => component.name)).toEqual([]);
        expect(components.filter((component) => !["atoms", "molecules", "organisms"].includes(component.layer)).map((component) => component.name)).toEqual([]);
        expect(components.filter((component) => component.importFrom.length === 0).map((component) => component.name)).toEqual([]);
    });

    it("the import path is an export of the package", () => {
        const used = new Set(components.flatMap((component) => component.importFrom));
        for (const importPath of used) {
            const key = importPath === "zabi-components" ? "." : importPath.replace("zabi-components", ".");
            expect(manifest.exports[key], importPath).toBeTruthy();
        }
        expect(byName.get("MapView")?.importFrom).toEqual(["zabi-components/map"]);
        expect(byName.get("Button")?.importFrom).toEqual(["zabi-components", "zabi-components/atoms"]);
    });

    it("a description written here is only for a component the catalogue does not have", () => {
        const inCatalogue = new Set(catalogued.map((entry) => entry.name));
        expect(Object.keys(UNCATALOGUED).filter((name) => inCatalogue.has(name))).toEqual([]);
        expect(Object.keys(UNCATALOGUED).filter((name) => !byName.has(name))).toEqual([]);
    });

    it("every prop the catalogue documents is there, with the catalogue's description", () => {
        const missing: string[] = [];
        let count = 0;
        for (const entry of catalogued) {
            const names = new Map(byName.get(entry.name)?.props.map((prop) => [prop.name, prop]));
            for (const prop of entry.props) {
                count += 1;
                if (names.get(prop.name)?.description !== prop.description) missing.push(`${entry.name}.${prop.name}`);
            }
        }
        expect(count).toBeGreaterThan(1000);
        expect(missing).toEqual([]);
    });
});

describe("what is read from the source", () => {
    const sources = new Map<string, string>();
    for (const layer of ["atoms", "molecules", "organisms"]) {
        for (const file of fs.readdirSync(path.join(root, "src/components", layer))) {
            if (file.endsWith(".svelte")) sources.set(file.slice(0, -7), fs.readFileSync(path.join(root, "src/components", layer, file), "utf-8"));
        }
    }

    it("every exported component parses to at least one prop", () => {
        // Guards the reader: an empty parse would drop `bindable` and every
        // undocumented prop without a failure anywhere else.
        const empty = exported.filter((name) => readSourceApi(sources.get(name) ?? "").props.length === 0);
        expect(empty).toEqual([]);
    });

    it("every prop the source declares is in the record", () => {
        const missing: string[] = [];
        for (const name of exported) {
            const record = new Set(byName.get(name)?.props.map((prop) => prop.name));
            for (const prop of readSourceApi(sources.get(name) ?? "").props) {
                if (prop.name !== "class" && !record.has(prop.name)) missing.push(`${name}.${prop.name}`);
            }
        }
        expect(missing).toEqual([]);
    });

    it("bindable is the source's $bindable", () => {
        const expected: string[] = [];
        const actual: string[] = [];
        for (const name of exported) {
            const source = sources.get(name) ?? "";
            for (const match of source.matchAll(/^\s*(?:"([^"]+)"|([A-Za-z_$][\w$]*))\s*(?::\s*\w+\s*)?=\s*\$bindable\b/gm)) {
                expected.push(`${name}.${match[1] ?? match[2]}`);
            }
            for (const prop of byName.get(name)?.props ?? []) if (prop.bindable) actual.push(`${name}.${prop.name}`);
        }
        expect(expected.length).toBeGreaterThan(40);
        expect(actual.sort()).toEqual(expected.sort());
    });

    it("reads defaults, optional members, JSDoc and what the rest is typed as", () => {
        const api = readSourceApi(`<script lang="ts">
            type Size = "sm" | "md";
            type Props = Omit<HTMLAttributes<HTMLDivElement>, "class"> & {
                /** Whether it is shown. */
                open?: boolean;
                "aria-label"?: string;
                size?: Size;
                tone?:
                    | "info"
                    | "danger";
                onclose?: (detail: { reason: "escape" | "backdrop" }) => void;
                title: string
                count?: number
            };
            let {
                open = $bindable<Exclude<Props["open"], undefined>>(false),
                "aria-label": ariaLabelProp,
                size = "md",
                tone,
                onclose,
                title,
                count = 3,
                class: className = "",
                ...rest
            }: Props = $props();
        </script>`);
        expect(api.rest).toBe(true);
        expect(api.inherits).toBe('Omit<HTMLAttributes<HTMLDivElement>, "class">');
        expect(api.props).toEqual([
            { name: "open", type: "boolean", optional: true, doc: "Whether it is shown.", bindable: true, defaultValue: "false" },
            { name: "aria-label", type: "string", optional: true, doc: undefined, bindable: false, defaultValue: undefined },
            { name: "size", type: "Size", optional: true, doc: undefined, bindable: false, defaultValue: "md" },
            { name: "tone", type: '"info" | "danger"', optional: true, doc: undefined, bindable: false, defaultValue: undefined },
            { name: "onclose", type: '(detail: { reason: "escape" | "backdrop" }) => void', optional: true, doc: undefined, bindable: false, defaultValue: undefined },
            { name: "title", type: "string", optional: false, doc: undefined, bindable: false, defaultValue: undefined },
            { name: "count", type: "number", optional: true, doc: undefined, bindable: false, defaultValue: "3" },
        ]);
        expect(resolveLiteralUnion("Size", api.aliases)).toBe('"sm" | "md"');
        expect(resolveLiteralUnion("Size | Snippet", api.aliases)).toBe("Size | Snippet");
    });

    it("writes a union of literals out where the catalogue only says string", () => {
        const variant = byName.get("Button")?.props.find((prop) => prop.name === "variant");
        expect(variant?.type).toMatch(/["']primary["'] \| /);
        expect(variant?.type).toMatch(/["']tonal["']/);
    });

    it("sorts props into props, snippets and callbacks", () => {
        const modal = byName.get("Modal");
        const kind = (name: string) => modal?.props.find((prop) => prop.name === name)?.kind;
        expect(kind("open")).toBe("prop");
        expect(kind("footer")).toBe("snippet");
        expect(kind("onclose")).toBe("callback");
        // A colour, not a handler, although its name starts with "on".
        expect(byName.get("Card")?.props.find((prop) => prop.name === "onFill")?.kind).toBe("prop");
    });
});

describe("the files in the package", () => {
    it("has the entry file, the index, the JSON catalogue and the guides", () => {
        expect(paths).toEqual(expect.arrayContaining([ENTRY_FILE, "index.md", "catalog.json"]));
        for (const slug of ["getting-started", "theming", "strings", "overlays", "forms", "form-validation", "map-worker", "phone-apps"]) expect(paths).toContain(`guides/${slug}.md`);
        expect(files[ENTRY_FILE]).toContain(`zabi-components ${manifest.version}`);
        expect(files[ENTRY_FILE]).not.toMatch(/\{\{\w+\}\}/);
    });

    it("has a file and an index line for every exported component, and no other component file", () => {
        expect(exported.filter((name) => !paths.includes(`components/${name}.md`))).toEqual([]);
        expect(paths.filter((file) => file.startsWith("components/")).length).toBe(exported.length);
        expect(exported.filter((name) => !files["index.md"].includes(`- [${name}](./components/${name}.md): `))).toEqual([]);
    });

    it("every prop of every component is a row of its file", () => {
        const missing: string[] = [];
        let rows = 0;
        for (const component of components) {
            const text = files[`components/${component.name}.md`];
            for (const prop of component.props) {
                rows += 1;
                if (!text.includes(`\n| \`${prop.name}\`${prop.required ? " (required)" : ""} | `)) missing.push(`${component.name}.${prop.name}`);
            }
        }
        expect(rows).toBeGreaterThan(1200);
        expect(missing).toEqual([]);
    });

    it("a component file has the import line, and says so when a prop is bindable", () => {
        const modal = files["components/Modal.md"];
        expect(modal.startsWith("# Modal\n")).toBe(true);
        expect(modal).toContain('import { Modal } from "zabi-components";');
        expect(modal).toMatch(/\| `open` \| `boolean` \| `false` \| yes \| /);
        expect(modal).toContain("## Snippets");
        expect(modal).toContain("## Callbacks");
        expect(modal).toContain("## Examples");
        expect(modal).toContain("## Keyboard and accessibility");
        expect(modal).toContain("- Guide: [Overlays: `open` and `onclose`](../guides/overlays.md)");
        expect(files["components/MapView.md"]).toContain('import { MapView } from "zabi-components/map";');
    });

    it("every example of the catalogue is in the component's file, readable", () => {
        const missing: string[] = [];
        for (const entry of catalogued) {
            const text = files[`components/${entry.name}.md`];
            for (const example of entry.examples) {
                const code = example.code.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
                if (!text.includes(code)) missing.push(`${entry.name}/${example.title}`);
            }
            expect(text, entry.name).not.toMatch(/&lt;|&gt;/);
        }
        expect(missing).toEqual([]);
    });

    it("table cells hold no line break and no bare pipe", () => {
        for (const component of components) {
            const text = withoutFences(files[`components/${component.name}.md`]);
            for (const line of text.split("\n").filter((row) => row.startsWith("| `"))) {
                const cells = line.replace(/\\\|/g, "").split("|").length - 2;
                expect([3, 5], `${component.name}: ${line.slice(0, 80)}`).toContain(cells);
            }
        }
    });

    it("every relative link leads to a generated file or a file that ships, and every anchor to a heading", () => {
        const listed: string[] = manifest.files;
        const shipped = (file: string) => /^(README\.md|LICENSE|package\.json)$/.test(file) || listed.some((entry) => file === entry || file.startsWith(`${entry}/`));
        const dead: string[] = [];
        let checked = 0;
        for (const [file, text] of Object.entries(files)) {
            if (!file.endsWith(".md")) continue;
            for (const match of withoutFences(text).matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
                const target = match[1];
                if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue;
                checked += 1;
                const [relative, anchor] = target.split("#");
                // Where the link lands, from the package root: the docs are in dist/docs.
                const resolved = path.posix.normalize(path.posix.join("dist/docs", path.posix.dirname(file), relative));
                if (resolved.startsWith("dist/docs/")) {
                    if (!(resolved.slice("dist/docs/".length) in files)) dead.push(`${file}: ${target}`);
                } else if (resolved.startsWith("..") || !shipped(resolved) || !fs.existsSync(path.join(root, resolved))) {
                    dead.push(`${file}: ${target}`);
                } else if (anchor && !headingIds(fs.readFileSync(path.join(root, resolved), "utf-8")).has(anchor)) {
                    dead.push(`${file}: ${target} (no such heading)`);
                }
            }
        }
        expect(checked).toBeGreaterThan(200);
        expect(dead).toEqual([]);
    });

    it("no link is left in the form the guides are written in", () => {
        for (const [file, text] of Object.entries(files)) {
            if (file.endsWith(".md")) expect(text, file).not.toMatch(/\]\((component|guide|pkg|index):/);
        }
    });

    it("dist ships, so the docs do, and catalog.json can be imported", () => {
        expect(manifest.files).toContain("dist");
        expect(manifest.exports["./catalog.json"]).toBe("./dist/docs/catalog.json");
    });
});

describe("catalog.json", () => {
    const catalog: CatalogJson = JSON.parse(files["catalog.json"]);

    it("has the shape the entry file documents", () => {
        expect(catalog.name).toBe("zabi-components");
        expect(catalog.version).toBe(manifest.version);
        expect(catalog.components.length).toBe(exported.length);
        for (const component of catalog.components) {
            expect(Object.keys(component).sort(), component.name).toEqual(
                ["description", "doc", "examples", "import", "layer", "name", "props", "related", "variants"].sort(),
            );
            expect(component.import.name).toBe(component.name);
            expect(component.import.from.length).toBeGreaterThan(0);
            expect(paths, component.name).toContain(component.doc);
            for (const prop of component.props) {
                expect(["prop", "snippet", "callback"]).toContain(prop.kind);
                expect(typeof prop.bindable).toBe("boolean");
                expect(typeof prop.required).toBe("boolean");
                expect(typeof prop.type).toBe("string");
                expect(typeof prop.description).toBe("string");
            }
            for (const example of component.examples) expect(example.code).not.toMatch(/&lt;|&gt;/);
            for (const name of component.related) expect(byName.has(name), `${component.name} → ${name}`).toBe(true);
        }
    });

    it("the entry file names every key of it", () => {
        const documented = files[ENTRY_FILE];
        for (const key of ["name", "version", "components", "layer", "description", "import", "doc", "props", "variants", "examples", "related"]) {
            expect(documented, key).toMatch(new RegExp(`\\b${key}: `));
        }
        for (const key of ["type", "required", "default", "bindable", "kind"]) expect(documented).toMatch(new RegExp(`\\b${key}\\??: `));
    });
});

/**
 * 10.0 removed these names (CHANGELOG.md, § Breaking). The catalogue is held to
 * the source, so a removed prop cannot be a row; an example or a sentence that
 * still uses one is what this catches. The migration notes are left out: naming
 * the old names is their job.
 */
describe("names that 10.0 removed", () => {
    const REMOVED_CALLBACKS = [
        "onEmptyStateAction",
        "onOptionClick",
        "onLogout",
        "onThemeToggle",
        "onProfileClick",
        "onThemeModeChange",
        "onAccount",
        "onClose",
        "onNavigate",
        "onSearchClick",
        "onSelect",
    ];
    const REMOVED_PROPS = ["isOpen", "className", "ariaLabel", "ariaLabelledby", "isFullWidth"];
    const texts: [string, string][] = [
        ...Object.entries(files).filter(([file]) => file !== `guides/${MIGRATION_SLUG}.md`),
        ["llms.txt", llmsTxt(manifest.version, ORIGIN)],
    ];

    it("none is used as an attribute or listed as a prop, in any file", () => {
        const found: string[] = [];
        for (const [file, text] of texts) {
            for (const name of [...REMOVED_PROPS, ...REMOVED_CALLBACKS]) {
                const used = new RegExp(`(?:bind:${name}\\b|[\\s{]${name}=[{"']|\\| \`${name}\`|"name": "${name}")`);
                if (used.test(text)) found.push(`${file}: ${name}`);
            }
        }
        expect(found).toEqual([]);
    });

    it("no component file names a removed callback or alias at all", () => {
        const found: string[] = [];
        for (const [file, text] of texts) {
            if (!file.startsWith("components/")) continue;
            for (const name of [...REMOVED_CALLBACKS, "className", "ariaLabel", "ariaLabelledby", "isFullWidth"]) {
                if (new RegExp(`\\b${name}\\b`).test(text)) found.push(`${file}: ${name}`);
            }
        }
        expect(found).toEqual([]);
    });

    it("an attribute on a component in an example is a prop of it, and bind: only on a bindable one", () => {
        // `onSubmit` on a component whose prop is `onsubmit` is never called,
        // and `fields={…}` on a Form that takes children does nothing.
        const wrong: string[] = [];
        let examples = 0;
        for (const component of components) {
            for (const example of component.examples) {
                examples += 1;
                for (const problem of wrongAttributes(example.code)) wrong.push(`${component.name}/${example.title}: ${problem}`);
            }
        }
        expect(examples).toBeGreaterThan(250);
        expect(wrong).toEqual([]);
    });
});

describe("the guides", () => {
    const guides = agentGuides().filter((guide) => guide.slug !== MIGRATION_SLUG);

    it("an attribute on a component in an example is a prop of it, and bind: only on a bindable one", () => {
        const wrong: string[] = [];
        let tags = 0;
        for (const guide of [...guides, { slug: ENTRY_FILE, body: files[ENTRY_FILE] }]) {
            for (const { language, code } of fencedBlocks(guide.body)) {
                for (const name of componentTags(code, language)) {
                    tags += 1;
                    if (!byName.has(name)) wrong.push(`${guide.slug}: <${name}> is not a component`);
                }
                for (const problem of wrongAttributes(code)) wrong.push(`${guide.slug}: ${problem}`);
            }
        }
        expect(tags).toBeGreaterThan(20);
        expect(wrong).toEqual([]);
    });

    it("a type argument is passed over in script only: a misspelt tag in markup is read whatever is before it", () => {
        const svelte = [
            '<script lang="ts">',
            "    let saved = $state<Signup>();",
            "    const first = form.querySelector<HTMLElement>('input');",
            "</script>",
            "",
            "<p>Name<Inptu label=\"Name\" /></p>",
            "{#if open}<Buton>Save</Buton>{/if}",
            "<p>Total: $<Badg>3</Badg> items.<Chp>New</Chp></p>",
        ].join("\n");
        expect(componentTags(svelte, "svelte")).toEqual(["Inptu", "Buton", "Badg", "Chp"]);
        // The same in a block with no script at all.
        expect(componentTags("<p>Name<Inptu /></p>", "svelte")).toEqual(["Inptu"]);
        // A TypeScript block is script throughout.
        expect(componentTags("const first = form.querySelector<HTMLElement>('input');\nlet saved = $state<Signup>();", "ts")).toEqual([]);
        // A tag at the start of a line of script is not a type argument: it is still read.
        expect(componentTags('<script lang="ts">\n    const a = 1;\n</script>\n<Input label="Name" />', "svelte")).toEqual(["Input"]);
    });

    it("a component a guide links to exists, and so does a guide", () => {
        for (const guide of [...guides, { slug: ENTRY_FILE, body: fs.readFileSync(path.join(root, "src/lib/agent-docs/guides/entry.md"), "utf-8") }]) {
            for (const match of guide.body.matchAll(/\]\(component:(\w+)\)/g)) expect(byName.has(match[1]), `${guide.slug} → ${match[1]}`).toBe(true);
            for (const match of guide.body.matchAll(/\]\(guide:([\w-]+)\)/g)) {
                expect([...guides.map((other) => other.slug), MIGRATION_SLUG], `${guide.slug} → ${match[1]}`).toContain(match[1]);
            }
        }
    });

    it("a component named in a guide's prose exists", () => {
        // Names in the tables of "which one" and "choosing a control".
        const named = new Set<string>();
        for (const guide of guides) {
            for (const match of withoutFences(guide.body).matchAll(/\b([A-Z][a-z]+(?:[A-Z][a-z]+)+)\b/g)) named.add(match[1]);
        }
        const known = new Set([...byName.keys(), "SvelteKit", "JavaScript", "TypeScript", "ZabiStrings", "ZabiCommonStrings", "MapLibre", "ButtonVariant", "WebKit", "CodeBlock", "SystemBars", "ImpactStyle", "NotificationType", "VoiceOver"]);
        expect([...named].filter((name) => !known.has(name))).toEqual([]);
    });

    it("a token a guide names is declared by the theme", () => {
        const theme = fs.readFileSync(path.join(root, "src/app.css"), "utf-8");
        const missing: string[] = [];
        for (const guide of guides) {
            for (const match of guide.body.matchAll(/--(?:color|zabi|radius|shadow|font)-[a-z0-9-]*[a-z0-9]/g)) {
                // `--color-<family>` and `--zabi-brand-*` are patterns, not tokens.
                if (/^-?[<*]/.test(guide.body.slice(match.index + match[0].length))) continue;
                if (!theme.includes(`${match[0]}:`)) missing.push(`${guide.slug}: ${match[0]}`);
            }
        }
        expect(missing).toEqual([]);
    });

    it("a CSS import a guide names is an export of the package", () => {
        for (const guide of guides) {
            for (const match of guide.body.matchAll(/["`](zabi-components(?:\/[a-z-]+)+)["`]/g)) {
                expect(manifest.exports[match[1].replace("zabi-components", ".")], `${guide.slug}: ${match[1]}`).toBeTruthy();
            }
        }
    });

    it("the code of the form validation guide is the code of the example app that was run", () => {
        // A block that follows a line holding only a path in backticks is that file of examples/form-validation.
        const guide = guides.find((candidate) => candidate.slug === "form-validation")!;
        const example = path.join(root, "examples/form-validation");
        const blocks = [...guide.body.matchAll(/^`(src\/[^`\n]+)`\n\n```\w+\n([\s\S]*?)```/gm)];
        const shown = blocks.map((block) => block[1]);
        for (const [, file, code] of blocks) expect(code, file).toBe(fs.readFileSync(path.join(example, file), "utf-8"));
        // Every page, action and module the pages import is shown: nothing the reader needs is left in the example alone.
        const needed = fs
            .readdirSync(example, { recursive: true, encoding: "utf-8" })
            .map((file) => file.split(path.sep).join("/"))
            .filter((file) => /^src\/(lib\/|routes\/[^/]+\/)[^/]+\.(ts|svelte)$/.test(file));
        expect([...shown].sort()).toEqual(needed.sort());
    });

    it("the code of the phone apps guide is the code of the example app", () => {
        // As above: a block under a line that holds only a path is that file of examples/phone-app.
        const guide = guides.find((candidate) => candidate.slug === "phone-apps")!;
        const blocks = [...guide.body.matchAll(/^`([\w./+-]+)`\n\n```\w+\n([\s\S]*?)```$/gm)];
        expect(blocks.length).toBe(10);
        for (const [, file, code] of blocks) expect(code, file).toBe(fs.readFileSync(path.join(root, "examples/phone-app", file), "utf-8"));
    });

    it("the house rules name the conventions of 10.0", () => {
        const entry = files[ENTRY_FILE];
        for (const rule of ["`class`", "`open`", "Callbacks are lowercase", "role tokens", "ZabiStringsProvider", "`aria-label"]) expect(entry).toContain(rule);
    });
});

describe("the migration notes", () => {
    const exists = fs.existsSync(path.join(root, MIGRATION_SOURCE));
    const ships = (manifest.files as string[]).includes(MIGRATION_SOURCE);

    it("are linked from the entry file when docs/MIGRATING-10.md exists, and not asked for when it does not", () => {
        expect(/MIGRATING-10\.md|migrating-10\.md/.test(files[ENTRY_FILE])).toBe(exists);
        expect(agentGuides().some((guide) => guide.slug === MIGRATION_SLUG)).toBe(exists);
    });

    it("are not copied into the package's docs when the file itself ships: the entry links to it", () => {
        // Without the file in `files`, the copy among the guides is the only one in the package.
        expect(paths.includes(`guides/${MIGRATION_SLUG}.md`)).toBe(exists && !ships);
        if (exists && ships) expect(files[ENTRY_FILE]).toContain(`](../../${MIGRATION_SOURCE})`);

        const withoutIt = packageDocs({ version: manifest.version, packageFiles: (manifest.files as string[]).filter((file) => file !== MIGRATION_SOURCE) });
        expect(`guides/${MIGRATION_SLUG}.md` in withoutIt).toBe(exists);
        if (exists) {
            expect(withoutIt[ENTRY_FILE]).toContain(`](./guides/${MIGRATION_SLUG}.md)`);
            // A link in the copy to a file that ships is relative; one to a file that does not goes to the repository.
            expect(withoutIt[`guides/${MIGRATION_SLUG}.md`]).not.toMatch(/\]\(\.\.\/[A-Z]/);
        }
    });

    it("are a guide on the site", () => {
        expect(siteGuideMarkdown(MIGRATION_SLUG, ORIGIN) !== undefined).toBe(exists);
        expect(llmsTxt(manifest.version, ORIGIN).includes(`${ORIGIN}/docs/${MIGRATION_SLUG}.md`)).toBe(exists);
    });

    it("a copied document's relative links are re-pointed from where the copy is", () => {
        const shipped = (file: string) => ["CHANGELOG.md", "THEMING.md", "docs/theme-imports.md"].includes(file);
        const source = "[a](../CHANGELOG.md#unreleased) [b](./theme-imports.md) [c](GAPS.md) [d](https://example.com) [e](#top)\n```md\n[f](../X.md)\n```";
        expect(rebaseLinks(source, "docs", packageLinks("guides", shipped))).toBe(
            "[a](../../../CHANGELOG.md#unreleased) [b](../../../docs/theme-imports.md) [c](https://github.com/sabnor/zabi-components/blob/main/docs/GAPS.md) [d](https://example.com) [e](#top)\n```md\n[f](../X.md)\n```",
        );
        expect(rebaseLinks("[a](../CHANGELOG.md)", "docs", siteLinks(ORIGIN))).toBe("[a](https://github.com/sabnor/zabi-components/blob/main/CHANGELOG.md)");
    });
});

describe("llms.txt", () => {
    const text = llmsTxt(manifest.version, ORIGIN);
    const lines = text.split("\n");

    it("is in the llmstxt.org shape: an H1, a blockquote, then sections of links", () => {
        expect(lines[0]).toBe("# Zabi Components");
        expect(lines[2].startsWith("> ")).toBe(true);
        expect(lines.filter((line) => line.startsWith("# ")).length).toBe(1);
        const sections = lines.filter((line) => line.startsWith("## ")).map((line) => line.slice(3));
        expect(sections).toEqual(["Guides", "Atoms", "Molecules", "Organisms", "Optional"]);
        // Under a section there are only list items, each a link with an optional note.
        const firstSection = lines.findIndex((line) => line.startsWith("## "));
        for (const line of lines.slice(firstSection)) {
            if (line === "" || line.startsWith("## ")) continue;
            expect(line).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)\s]+\)(: .+)?$/);
        }
    });

    it("lists every exported component and every guide", () => {
        expect(exported.filter((name) => !text.includes(`- [${name}](${ORIGIN}/components/${name}.md)`))).toEqual([]);
        for (const guide of agentGuides()) expect(text).toContain(`(${ORIGIN}/docs/${guide.slug}.md)`);
    });

    it("every link on the site leads to a route that answers it", async () => {
        const routes = path.join(root, "src/routes");
        const links = [...text.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)].map((match) => match[1]);
        const onSite = links.filter((link) => link.startsWith(ORIGIN)).map((link) => link.slice(ORIGIN.length));
        expect(onSite.length).toBeGreaterThan(exported.length);
        const unanswered: string[] = [];
        for (const link of onSite) {
            const component = /^\/components\/(\w+)\.md$/.exec(link);
            const guide = /^\/docs\/([\w-]+)\.md$/.exec(link);
            if (component) {
                if (siteComponentMarkdown(component[1], ORIGIN) === undefined) unanswered.push(link);
            } else if (guide) {
                if (siteGuideMarkdown(guide[1], ORIGIN) === undefined) unanswered.push(link);
            } else if (!fs.existsSync(path.join(routes, link, "+server.ts")) && !fs.existsSync(path.join(routes, link, "+page.svelte"))) {
                unanswered.push(link);
            }
        }
        expect(unanswered).toEqual([]);
        expect(fs.existsSync(path.join(routes, "components/[name].md/+server.ts"))).toBe(true);
        expect(fs.existsSync(path.join(routes, "docs/[guide].md/+server.ts"))).toBe(true);
    });

    it("every link to the repository leads to a file that is in it", () => {
        const blob = "https://github.com/sabnor/zabi-components/blob/main/";
        const everything = [text, llmsFullTxt(manifest.version, ORIGIN)].join("\n");
        const targets = new Set([...everything.matchAll(/\]\((https:\/\/github\.com\/sabnor\/zabi-components\/blob\/main\/[^)\s#]+)/g)].map((match) => match[1].slice(blob.length)));
        expect(targets.size).toBeGreaterThan(1);
        expect([...targets].filter((file) => !fs.existsSync(path.join(root, file)))).toEqual([]);
    });

    it("llms-full.txt holds every guide and every component under one H1", () => {
        const full = llmsFullTxt(manifest.version, ORIGIN);
        expect(withoutFences(full).split("\n").filter((line) => line.startsWith("# ")).length).toBe(1);
        for (const name of exported) expect(full, name).toContain(`\n## ${name}\n`);
        for (const guide of agentGuides()) expect(full).toContain(`\n## ${/^#\s+(.+)$/m.exec(guide.body)?.[1]}\n`);
        expect(full).not.toMatch(/\]\((component|guide|pkg|index):/);
        // Links in it are full addresses: the file is read far from the site.
        expect(withoutFences(full)).not.toMatch(/\]\(\.{1,2}\//);
    });
});

describe("the site's endpoints", () => {
    const call = (handler: unknown, params: Record<string, string> = {}) => (handler as (event: { params: Record<string, string> }) => Response | Promise<Response>)({ params });

    it("serve llms.txt and llms-full.txt as text", async () => {
        const index = await call(getLlms);
        expect(index.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
        expect((await index.text()).startsWith("# Zabi Components\n")).toBe(true);
        const full = await call(getLlmsFull);
        expect(full.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
        expect((await full.text()).length).toBeGreaterThan(100_000);
    });

    it("serve a component and a guide as Markdown, and prerender every one", async () => {
        const modal = await call(getComponent, { name: "Modal" });
        expect(modal.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
        const markdown = await modal.text();
        expect(markdown.startsWith("# Modal\n")).toBe(true);
        expect(markdown).toContain(`(${ORIGIN}/components/`);
        expect((await (await call(getGuide, { guide: "forms" })).text()).startsWith("# Forms\n")).toBe(true);

        expect(((await componentEntries()) as { name: string }[]).map((entry) => entry.name).sort()).toEqual([...exported].sort());
        expect(((await guideEntries()) as { guide: string }[]).map((entry) => entry.guide)).toEqual(agentGuides().map((guide) => guide.slug));
    });

    it("answer 404 for a name that is not there", () => {
        expect(() => call(getComponent, { name: "Nope" })).toThrow();
        expect(() => call(getGuide, { guide: "nope" })).toThrow();
    });
});
