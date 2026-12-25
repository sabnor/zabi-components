/**
 * Markdown and JSON for the component records in `model.ts`.
 *
 * The same functions write the files in the npm package (`dist/docs`, links
 * relative to each file) and the pages the docs site serves (`llms.txt`,
 * `/components/{Name}.md`, links as full addresses). Only `LinkTargets` differs.
 */

import type { AgentComponent, AgentProp } from "./model";

export interface LinkTargets {
    component(name: string): string;
    guide(slug: string): string;
    /** A file at the package root or under it, such as `THEMING.md`. */
    file(path: string): string;
    /** The list of every component. */
    index(): string;
}

export interface Guide {
    slug: string;
    title: string;
    /** One line for the index. */
    summary: string;
    /** Markdown, with `component:`, `guide:` and `pkg:` link targets still in it. */
    body: string;
}

export const LAYER_TITLES: Record<string, string> = {
    atoms: "Atoms",
    molecules: "Molecules",
    organisms: "Organisms",
};

const GITHUB_BLOB = "https://github.com/sabnor/zabi-components/blob/main";

/** Links for a file in `dist/docs/{directory}` of the package. */
export function packageLinks(directory: "" | "components" | "guides", shipped: (path: string) => boolean): LinkTargets {
    const up = directory ? "../" : "./";
    return {
        component: (name) => (directory === "components" ? `./${name}.md` : `${up}components/${name}.md`),
        guide: (slug) => (directory === "guides" ? `./${slug}.md` : `${up}guides/${slug}.md`),
        // dist/docs is two folders below the package root.
        file: (path) => (shipped(path.split("#")[0]) ? `${directory ? "../" : ""}../../${path}` : `${GITHUB_BLOB}/${path}`),
        index: () => `${up}index.md`,
    };
}

/** Links for the pages the docs site serves. */
export function siteLinks(origin: string): LinkTargets {
    return {
        component: (name) => `${origin}/components/${name}.md`,
        guide: (slug) => `${origin}/docs/${slug}.md`,
        file: (path) => `${GITHUB_BLOB}/${path}`,
        index: () => `${origin}/llms.txt`,
    };
}

/** Replaces the `component:Name`, `guide:slug` and `pkg:path` targets a guide is written with. */
export function resolveLinks(markdown: string, links: LinkTargets): string {
    return markdown.replace(/\]\((component|guide|pkg|index):([^)#\s]*)(#[^)\s]*)?\)/g, (_, scheme: string, target: string, anchor = "") => {
        if (scheme === "component") return `](${links.component(target)}${anchor})`;
        if (scheme === "guide") return `](${links.guide(target)}${anchor})`;
        if (scheme === "index") return `](${links.index()})`;
        return `](${links.file(target + anchor)})`;
    });
}

/**
 * A document copied from `docs/` links relative to that folder. Each relative
 * link is pointed at the same file from where the copy is read.
 */
export function rebaseLinks(markdown: string, fromDirectory: string, links: LinkTargets): string {
    const fenced = markdown.split(/(```[\s\S]*?```)/);
    return fenced
        .map((part, index) =>
            index % 2 === 1
                ? part
                : part.replace(/\]\(\s*<?([^)\s>]+)>?((?:\s+"[^"]*")?)\s*\)/g, (whole, target: string, title: string) => {
                      if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) return whole;
                      const segments: string[] = [];
                      for (const segment of `${fromDirectory}/${target}`.split("/")) {
                          if (segment === "..") segments.pop();
                          else if (segment && segment !== ".") segments.push(segment);
                      }
                      return `](${links.file(segments.join("/"))}${title})`;
                  }),
        )
        .join("");
}

const cell = (text: string) => text.replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|").trim();
const code = (text: string) => (text ? `\`${cell(text).replace(/`/g, "'")}\`` : "");

function table(headers: string[], rows: string[][]): string {
    return [`| ${headers.join(" | ")} |`, `| ${headers.map(() => "---").join(" | ")} |`, ...rows.map((row) => `| ${row.join(" | ")} |`)].join("\n");
}

const nameCell = (prop: AgentProp) => `${code(prop.name)}${prop.required ? " (required)" : ""}`;

export function importLine(component: AgentComponent): string {
    return `import { ${component.name} } from "${component.importFrom[0] ?? "zabi-components"}";`;
}

const GUIDE_TITLES: Record<string, string> = {
    overlays: "Overlays: `open` and `onclose`",
    forms: "Forms",
    strings: "Texts and other languages",
};

export function renderComponent(component: AgentComponent, links: LinkTargets): string {
    const out: string[] = [`# ${component.name}`, ""];
    if (component.description) out.push(component.description, "");

    out.push("```ts", importLine(component), "```", "");
    const [, ...others] = component.importFrom;
    if (others.length > 0) out.push(`Also exported from ${others.map((path) => `\`${path}\``).join(" and ")}.`, "");
    if (component.importFrom[0] === "zabi-components/map") {
        out.push("Only this entry exports it. It needs `maplibre-gl`, which is the app's own dependency.", "");
        out.push(`MapLibre 6 also needs its worker's address, in dev and in a build: [Setting up the map worker](${links.guide("map-worker")}).`, "");
    }

    const props = component.props.filter((prop) => prop.kind === "prop");
    const snippets = component.props.filter((prop) => prop.kind === "snippet");
    const callbacks = component.props.filter((prop) => prop.kind === "callback");

    if (props.length > 0) {
        out.push(
            "## Props",
            "",
            table(
                ["Prop", "Type", "Default", "Bindable", "Description"],
                props.map((prop) => [nameCell(prop), code(prop.type), code(prop.default ?? ""), prop.bindable ? "yes" : "", cell(prop.description)]),
            ),
            "",
        );
    }
    if (snippets.length > 0) {
        out.push(
            "## Snippets",
            "",
            table(
                ["Snippet", "Type", "Description"],
                snippets.map((prop) => [nameCell(prop), code(prop.type), cell(prop.description)]),
            ),
            "",
        );
    }
    if (callbacks.length > 0) {
        out.push(
            "## Callbacks",
            "",
            table(
                ["Callback", "Type", "Description"],
                callbacks.map((prop) => [nameCell(prop), code(prop.type), cell(prop.description)]),
            ),
            "",
        );
    }

    const notes: string[] = [];
    if (component.acceptsClass) notes.push("`class` is merged last through tailwind-merge, so a utility you pass replaces the component's own.");
    if (component.passesOn) notes.push(`Other attributes are passed on to the element, typed as ${code(component.passesOn)}.`);
    if (notes.length > 0) out.push(notes.join(" "), "");

    if (component.variants.length > 0) {
        out.push("## Variants and states", "", component.variants.map((variant) => code(variant)).join(", "), "");
    }

    if (component.examples.length > 0) {
        out.push("## Examples", "");
        for (const example of component.examples) {
            out.push(`### ${example.title}`, "");
            if (example.description) out.push(example.description, "");
            out.push(`\`\`\`${example.language}`, example.code, "```", "");
        }
    }

    if (component.whenToUse.length > 0 || component.whenToAvoid.length > 0) {
        out.push("## When to use it", "");
        for (const line of component.whenToUse) out.push(`- ${line}`);
        if (component.whenToAvoid.length > 0) {
            out.push("", "Avoid it when:", "");
            for (const line of component.whenToAvoid) out.push(`- ${line}`);
        }
        out.push("");
    }

    if (component.keyboard) {
        // Copied from docs/KEYBOARD_NAVIGATION.md, so its links are relative to docs/.
        out.push("## Keyboard and accessibility", "", rebaseLinks(component.keyboard, "docs", links), "");
    }

    if (component.related.length > 0 || component.guides.length > 0) {
        out.push("## Related", "");
        for (const name of component.related) out.push(`- [${name}](${links.component(name)})`);
        for (const slug of component.guides) out.push(`- Guide: [${GUIDE_TITLES[slug] ?? slug}](${links.guide(slug)})`);
        out.push("");
    }

    return `${out.join("\n").trimEnd()}\n`;
}

/** `- [Button](…): description` for every component, under a heading per layer. */
export function renderComponentList(components: AgentComponent[], links: LinkTargets, heading = "##"): string {
    const out: string[] = [];
    for (const layer of ["atoms", "molecules", "organisms"]) {
        const inLayer = components.filter((component) => component.layer === layer);
        if (inLayer.length === 0) continue;
        out.push(`${heading} ${LAYER_TITLES[layer]}`, "");
        for (const component of inLayer) {
            out.push(`- [${component.name}](${links.component(component.name)})${component.description ? `: ${component.description}` : ""}`);
        }
        out.push("");
    }
    return out.join("\n").trimEnd();
}

export function renderIndex(components: AgentComponent[], version: string, links: LinkTargets): string {
    return [
        `# zabi-components ${version}: components`,
        "",
        `${components.length} components. Each line is the component, its description and its file. A file has the import line, every prop with type, default and whether it is bindable, snippets, callbacks and examples.`,
        "",
        renderComponentList(components, links),
        "",
    ].join("\n");
}

export interface CatalogJson {
    name: "zabi-components";
    version: string;
    components: Array<
        Pick<AgentComponent, "name" | "layer" | "description" | "props" | "variants" | "examples" | "related"> & {
            /** `{ name, from }`: `from` lists every entry that exports it, the preferred one first. */
            import: { name: string; from: string[] };
            /** Its Markdown file, relative to this JSON file. */
            doc: string;
        }
    >;
}

export function renderCatalogJson(components: AgentComponent[], version: string): string {
    const catalog: CatalogJson = {
        name: "zabi-components",
        version,
        components: components.map((component) => ({
            name: component.name,
            layer: component.layer,
            description: component.description,
            import: { name: component.name, from: component.importFrom },
            doc: `components/${component.name}.md`,
            props: component.props,
            variants: component.variants,
            examples: component.examples,
            related: component.related,
        })),
    };
    return `${JSON.stringify(catalog, null, 2)}\n`;
}

export function renderGuide(guide: Guide, links: LinkTargets): string {
    return `${resolveLinks(guide.body, links).trimEnd()}\n`;
}

/** The site's `llms.txt`, in the llmstxt.org shape: H1, a blockquote, then sections of links. */
export function renderLlmsTxt(options: { components: AgentComponent[]; guides: Guide[]; version: string; origin: string; summary: string }): string {
    const links = siteLinks(options.origin);
    const out = [
        "# Zabi Components",
        "",
        `> ${options.summary}`,
        "",
        `This index is for version ${options.version}. Every link below is plain Markdown. The same files ship inside the npm package, for the version that is installed, at \`node_modules/zabi-components/dist/docs/\`: start with \`AGENTS.md\` there.`,
        "",
        "## Guides",
        "",
        ...options.guides.map((guide) => `- [${guide.title}](${links.guide(guide.slug)}): ${guide.summary}`),
        "",
        renderComponentList(options.components, links),
        "",
        "## Optional",
        "",
        `- [Everything in one file](${options.origin}/llms-full.txt): the guides and every component page, concatenated`,
        `- [Theming guide](${links.file("THEMING.md")}): the full token reference`,
        `- [Changelog](${links.file("CHANGELOG.md")}): what changed in each version`,
        `- [Component pages](${options.origin}/components): the same components with live examples, as HTML`,
        "",
    ];
    return out.join("\n");
}

/** Headings one level down, outside code fences, so a document can sit under another's heading. */
function demote(markdown: string): string {
    return markdown
        .split(/(```[\s\S]*?```)/)
        .map((part, index) => (index % 2 === 1 ? part : part.replace(/^(#{1,5}) /gm, "#$1 ")))
        .join("");
}

export function renderLlmsFullTxt(options: { components: AgentComponent[]; guides: Guide[]; entry: string; version: string; origin: string; summary: string }): string {
    const links = siteLinks(options.origin);
    const out = [
        "# Zabi Components",
        "",
        `> ${options.summary}`,
        "",
        `Version ${options.version}. This file is the guides and every component page in one. The index with a link to each is ${options.origin}/llms.txt.`,
        "",
        demote(resolveLinks(options.entry, links)).trimEnd(),
        "",
        ...options.guides.flatMap((guide) => [demote(renderGuide(guide, links)).trimEnd(), ""]),
        ...options.components.flatMap((component) => [demote(renderComponent(component, links)).trimEnd(), ""]),
    ];
    return out.join("\n");
}
