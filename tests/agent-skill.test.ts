// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

// vite.config.ts inlines the version into the site; the test config does not.
vi.hoisted(() => {
    (globalThis as { __PKG_VERSION__?: string }).__PKG_VERSION__ = "0.0.0-test";
});

import { ENTRY_FILE, PACKAGE_DOCS_DIR, packageDocs } from "../src/lib/agent-docs";
import { violations } from "./claims";

/**
 * The skill and the plugin manifests for people who use the library with a
 * coding agent: skills/zabi-components/SKILL.md, .claude-plugin/ and
 * .cursor-plugin/. They are installed from the repository
 * (`npx skills add sabnor/zabi-components`, `/plugin marketplace add`), not from
 * the npm package.
 *
 * The skill is a short pointer to the docs inside the package. Nothing builds
 * it from the source, so these tests hold it to the source instead: a rule it
 * states has to be a rule of AGENTS.md, a name it writes in code has to be in
 * the docs that ship, and a file it sends the agent to has to be in the
 * package. A manifest version that differs from package.json fails too.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");
const manifest = JSON.parse(read("package.json"));

const SKILL_DIR = "skills/zabi-components";
const skill = read(`${SKILL_DIR}/SKILL.md`);
const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(skill)?.[1] ?? "";
const body = skill.slice(skill.indexOf("\n---\n", 4) + 5);
const field = (name: string) => new RegExp(`^${name}:\\s*(.+)$`, "m").exec(frontmatter)?.[1]?.trim();

const docs = packageDocs({ version: manifest.version, packageFiles: manifest.files ?? [] });
const agents = docs[ENTRY_FILE];
const guide = (slug: string) => docs[`guides/${slug}.md`] ?? "";
/** Markdown with the bold marks out, so `**\`class\`** is` and `**\`class\` is**` read the same. */
const plain = (markdown: string) => markdown.replace(/\*\*/g, "").replace(/\s+/g, " ");

const listed: string[] = (manifest.files ?? []).map((entry: string) => entry.replace(/^\.\//, "").replace(/\/$/, ""));
const ships = (file: string) => listed.some((entry) => file === entry || file.startsWith(`${entry}/`));

function section(title: string): string {
    const start = body.indexOf(`## ${title}\n`);
    if (start === -1) return "";
    const end = body.indexOf("\n## ", start + 1);
    return body.slice(start, end === -1 ? undefined : end);
}

/**
 * Each rule of "Rules in brief", by its bold lead, with the words of the
 * source it repeats. `in` is the file of dist/docs that has them.
 */
const RULES: Record<string, { in: string; has: string[] }> = {
    "Svelte 5 only.": { in: ENTRY_FILE, has: ["Svelte 5 only.", "`onclick={handler}`, never `on:click`", "never in a slot"] },
    "Import from the package entries": { in: ENTRY_FILE, has: ["Import from the package entries", "Never import from `zabi-components/dist/...` in app code"] },
    "`class` is the styling prop": { in: ENTRY_FILE, has: ["`class` is the styling prop on every component", "There is no `className`"] },
    "`open` is the open state of every overlay": { in: ENTRY_FILE, has: ["`open` is the open state of every overlay", "`bind:open`", "There is no `isOpen` prop"] },
    "Callbacks are lowercase": { in: ENTRY_FILE, has: ["Callbacks are lowercase", "`onClose` is not a prop and is never called"] },
    "Accessible names use the attribute name": { in: ENTRY_FILE, has: ["Accessible names use the attribute name", "not `ariaLabel`"] },
    "Colours are role tokens, not raw values.": { in: ENTRY_FILE, has: ["Colours are role tokens, not raw values.", "A role is already the right colour in light and in dark"] },
    "Radius and shadow are by role too": { in: ENTRY_FILE, has: ["Radius and shadow are by role too"] },
    "Texts go through the provider.": { in: ENTRY_FILE, has: ["Texts go through the provider.", "with `ZabiStringsProvider`, not prop by prop"] },
    "Label every control.": { in: ENTRY_FILE, has: ["Label every control.", "Pass `label` to a field", "`hint` and `error` props for the text under a field"] },
    "Keep the focus ring.": { in: ENTRY_FILE, has: ["Keep the focus ring.", "Do not add `outline-none`"] },
    Icons: { in: ENTRY_FILE, has: ["one file per icon", 'import House from "@lucide/svelte/icons/house"', "Do not import from the `@lucide/svelte` barrel"] },
};

/** What the skill says beyond AGENTS.md's rules, each with the shipped file that says it. */
const ALSO_STATED: { says: string; in: string; has: string }[] = [
    // Not a house rule of AGENTS.md by name: it is the first step of its "How to use these files".
    { says: "Look in `index.md` before you write a control, a dialog, a list row or a layout shell by hand.", in: ENTRY_FILE, has: "pick components by description. Do not guess a component or a prop from another library." },
    { says: "A field's `onchange` is called with one object, `{ value }`.", in: "guides/forms.md", has: "`onchange` is called with one object, `{ value }`" },
    { says: "so no `@source` line is needed", in: "guides/getting-started.md", has: "so no `@source` line is needed" },
    { says: "Without these imports components render unstyled.", in: "guides/getting-started.md", has: "Without these imports components render unstyled." },
    { says: "Do not import `zabi-components/css` in an app that also runs Tailwind.", in: "guides/getting-started.md", has: "Do not import `zabi-components/css` in an app that also runs Tailwind" },
    { says: "role classes need no `dark:` variant", in: "guides/theming.md", has: "prefer role classes, which need no variant" },
];

/**
 * Code the skill writes that the package's docs do not: names of this file's
 * own subject, and the server another package entry provides.
 */
const NOT_IN_DOCS: Record<string, string> = {
    "package.json": "the app's own file",
    "README.md": "a file at the package root",
    "node_modules/zabi-components/docs/MIGRATING-10.md": "a path, checked with the other paths below",
    "node_modules/zabi-components/dist/docs/components/{Name}.md": "a path, checked with the other paths below",
    "--dry": "checked as part of the command below",
    "zabi-mcp": "the optional MCP server: a bin of the package, not a file of dist/docs",
    list_components: "a tool of zabi-mcp",
    get_component: "a tool of zabi-mcp",
    get_guide: "a tool of zabi-mcp",
    search_docs: "a tool of zabi-mcp",
    get_rules: "a tool of zabi-mcp",
};

describe("the skill file", () => {
    it("has the frontmatter the skills CLI and Claude Code read: name and description", () => {
        expect(field("name")).toBe(path.basename(SKILL_DIR));
        expect(field("name")).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        const description = field("description") ?? "";
        expect(description.length).toBeGreaterThan(80);
        expect(description.length).toBeLessThanOrEqual(1024);
    });

    it("says when to load it, and when not to", () => {
        const description = field("description") ?? "";
        expect(description).toMatch(/Svelte 5 or SvelteKit app/);
        expect(description).toMatch(/`zabi-components` in its package\.json/);
        expect(description).toMatch(/Not for React, Vue or any other framework/);
    });

    it("stays short: the details are in the package", () => {
        expect(skill.split("\n").length).toBeLessThanOrEqual(120);
    });

    it("sends the agent to the docs of the installed version first, and over memory", () => {
        expect(body).toContain(`node_modules/zabi-components/${PACKAGE_DOCS_DIR}/${ENTRY_FILE}`);
        expect(body).toMatch(/Prefer those files to what you remember of the library/);
    });

    it("uses none of the words the home page and the npm listing may not use", () => {
        expect(violations(skill)).toEqual([]);
    });
});

describe("what the skill states is in the docs that ship", () => {
    const rules = section("Rules in brief");
    const leads = [...rules.matchAll(/^- \*\*(.+?)\*\*/gm)].map((match) => match[1]);

    it("has a rules section, and every rule in it is one this file knows the source of", () => {
        expect(leads.length).toBeGreaterThan(5);
        expect(leads.filter((lead) => !(lead in RULES))).toEqual([]);
        expect(Object.keys(RULES).filter((lead) => !leads.includes(lead))).toEqual([]);
    });

    it.each(Object.entries(RULES))("rule %j is a rule of AGENTS.md", (_lead, source) => {
        const text = plain(docs[source.in] ?? "");
        expect(source.has.filter((words) => !text.includes(plain(words)))).toEqual([]);
    });

    it.each(ALSO_STATED)("$says is said by $in", ({ says, in: file, has }) => {
        expect(plain(body)).toContain(plain(says));
        expect(plain(docs[file] ?? "")).toContain(plain(has));
    });

    it("writes no name in code that the shipped docs do not have", () => {
        const shipped = [...Object.values(docs), read("README.md"), read("docs/MIGRATING-10.md")].join("\n");
        const spans = new Set([...body.replace(/```[\s\S]*?```/g, "").matchAll(/`([^`\n]+)`/g)].map((match) => match[1]));
        const unknown = [...spans].filter((span) => !shipped.includes(span) && !(span in NOT_IN_DOCS));
        expect(unknown).toEqual([]);
        // An exception that is no longer written is taken off the list.
        expect(Object.keys(NOT_IN_DOCS).filter((span) => !spans.has(span))).toEqual([]);
    });

    it("gives the CSS imports of the getting-started guide, in its order", () => {
        const imports = (text: string) => [...text.matchAll(/^@import "[^"]+";$/gm)].map((match) => match[0]);
        const start = guide("getting-started");
        const withTailwind = start.slice(start.indexOf("## CSS: with Tailwind"), start.indexOf("## CSS: without Tailwind"));
        expect(imports(withTailwind).length).toBe(3);
        expect(imports(section("Set-up, if the app is new to the library"))).toEqual(imports(withTailwind));
    });

    it("gives the codemod command as the migration notes do, naming the package", () => {
        const commands = [...section("Upgrading").matchAll(/^npx .+$/gm)].map((match) => match[0]);
        expect(commands).toEqual(["npx -p zabi-components@10 zabi-codemod v10 src --dry", "npx -p zabi-components@10 zabi-codemod v10 src"]);
        const notes = read("docs/MIGRATING-10.md");
        for (const command of commands) expect(notes).toContain(command);
        expect(manifest.bin["zabi-codemod"]).toBeDefined();
        // tests/codemod-command.test.ts keeps the bare form out of every file, this one included.
        expect(skill).not.toMatch(/npx\s+zabi-codemod\b/);
    });
});

describe("every file the skill names is in the package", () => {
    const PACKAGE = "node_modules/zabi-components/";
    const DOCS = `${PACKAGE}${PACKAGE_DOCS_DIR}/`;
    const named = [...new Set([...body.matchAll(/`([^`\n]+)`/g)].map((match) => match[1]))];
    /** `{Name}` stands for a component: Button is one in every version. */
    const real = (file: string) => file.replace("{Name}", "Button");

    const inDocs = [
        ...named.filter((span) => span.startsWith(DOCS)).map((span) => span.slice(DOCS.length)),
        ...named.filter((span) => /^(guides\/|components\/)?[\w{}-]+\.(md|json)$/.test(span) && !["package.json", "README.md"].includes(span)),
    ].filter(Boolean);
    const atRoot = named.filter((span) => span.startsWith(PACKAGE) && !span.startsWith(DOCS)).map((span) => span.slice(PACKAGE.length));

    it("names the entry file, the index, the catalogue, a component file and the guides", () => {
        expect(inDocs).toEqual(expect.arrayContaining([ENTRY_FILE, "index.md", "catalog.json", "components/{Name}.md", "guides/getting-started.md", "guides/forms.md"]));
    });

    it("every file of dist/docs it names is one the build writes", () => {
        expect(inDocs.filter((file) => !(real(file) in docs))).toEqual([]);
    });

    it("every other package file it names ships and exists", () => {
        expect(atRoot.length).toBeGreaterThan(0);
        expect(atRoot.filter((file) => !ships(file) || !fs.existsSync(path.join(root, file)))).toEqual([]);
    });

    // dist is not in the repository: this half runs once `npm run build:lib` has written it.
    const built = path.join(root, PACKAGE_DOCS_DIR);
    it.skipIf(!fs.existsSync(path.join(built, ENTRY_FILE)))("and each is on disk in dist/docs after a build", () => {
        expect(inDocs.filter((file) => !fs.existsSync(path.join(built, real(file))))).toEqual([]);
    });
});

describe("the plugin manifests", () => {
    const marketplace = JSON.parse(read(".claude-plugin/marketplace.json"));
    const claude = JSON.parse(read(".claude-plugin/plugin.json"));
    const cursor = JSON.parse(read(".cursor-plugin/plugin.json"));

    it("carry the version of package.json", () => {
        expect(claude.version).toBe(manifest.version);
        expect(cursor.version).toBe(manifest.version);
    });

    it("the marketplace offers one plugin, the repository root, where skills/ is", () => {
        expect(marketplace.name).toBe("zabi-components");
        expect(marketplace.owner?.name).toBeTruthy();
        expect(marketplace.plugins).toHaveLength(1);
        expect(marketplace.plugins[0].name).toBe(claude.name);
        expect(marketplace.plugins[0].source).toBe("./");
        expect(fs.existsSync(path.join(root, "skills", claude.name, "SKILL.md"))).toBe(true);
    });

    it("the plugin is the repository root: one skill, and no commands, agents or hooks beside it", () => {
        // A plugin's source is a folder, and here it is the whole repository (`source: "./"`). Whatever sits
        // in `commands/`, `agents/` or `hooks/` at the root would be installed with the skill, and a second
        // folder under `skills/` would be a second skill.
        const skills = fs.readdirSync(path.join(root, "skills"), { withFileTypes: true });
        expect(skills.map((entry) => entry.name)).toEqual(["zabi-components"]);
        expect(skills[0].isDirectory()).toBe(true);
        for (const folder of ["commands", "agents", "hooks"]) {
            expect(fs.existsSync(path.join(root, folder)), `${folder}/ at the root of the repository`).toBe(false);
        }
    });

    it("the Cursor manifest points at the skills folder", () => {
        expect(cursor.name).toBe(claude.name);
        expect(fs.existsSync(path.join(root, cursor.skills, "zabi-components", "SKILL.md"))).toBe(true);
    });

    it("say nothing the home page may not say", () => {
        const texts = [marketplace.description, marketplace.plugins[0].description, claude.description, cursor.description];
        expect(texts.flatMap((text) => violations(text))).toEqual([]);
    });

    it("point at the repository and the site of package.json", () => {
        for (const plugin of [claude, cursor]) {
            expect(manifest.repository.url).toContain(plugin.repository.replace("https://", ""));
            expect(plugin.homepage).toBe(manifest.homepage);
            expect(plugin.license).toBe(manifest.license);
        }
    });
});

describe("none of it is in the npm package", () => {
    it("files lists no skill, plugin or add-on folder", () => {
        const outside = ["skills", ".claude-plugin", ".cursor-plugin", "sv-add"];
        expect(listed.filter((entry) => outside.some((folder) => entry === folder || entry.startsWith(`${folder}/`)))).toEqual([]);
    });
});

describe("the README tells a user how to install the skill", () => {
    const readme = read("README.md");
    const start = readme.indexOf("## For coding agents");
    const part = readme.slice(start, readme.indexOf("\n## ", start + 1));

    it("with the skills CLI and with the Claude Code marketplace", () => {
        expect(start).toBeGreaterThan(-1);
        expect(part).toContain("npx skills add sabnor/zabi-components");
        expect(part).toContain("/plugin marketplace add sabnor/zabi-components");
        expect(part).toContain("/plugin install zabi-components@zabi-components");
    });
});
