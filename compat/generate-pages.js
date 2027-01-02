#!/usr/bin/env node
/**
 * Writes the component pages of the compatibility app.
 *
 * The pages are the docs site's own live examples: the file that draws every
 * example of `/components/{Name}` (src/routes/components/
 * ComponentShowcaseExampleDemos.svelte), the demos it uses and the load that
 * decides which examples a component has. They are checked code: the main
 * suite type-checks them and its browser tests press them. Nothing is listed
 * by hand here, so a component that gets a docs page gets a compat page.
 *
 * The one thing changed is where a component comes from. The site imports
 * `../../components/atoms/Button.svelte`; an app cannot. Every import that
 * leads into `src/components` is rewritten to the package's public entry
 * (`zabi-components`, or `zabi-components/map`), and the name has to be one
 * the public-surface snapshot records for that entry. A demo that needs
 * something the package does not export stops the run.
 *
 * Files outside `src/components` that the pages need (the catalogue, the
 * sample data) are copied to the same path under the app's `src`, so their
 * relative imports and `$lib` still lead to each other.
 *
 * Then coverage: every component the package exports has to be drawn by the
 * examples of a page, read from the sources (a `<Name` tag). The exceptions
 * are in coverage.json, each with a reason.
 *
 *   node compat/generate-pages.js --out <app dir> [--catalog <catalog.json>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..");
const src = path.join(repo, "src");
const componentsDir = path.join(src, "components");

/** The site files the pages start from. Everything else is found by following their imports. */
const ROOTS = ["routes/components/ComponentShowcaseExampleDemos.svelte", "routes/components/[name]/+page.ts"];

/** Files of the site's `static` folder that the examples point at (`/vite.svg`, `/og.png`), and the app's icon. */
const STATIC = ["favicon.png", "og.png", "vite.svg"];

const DEMOS = "routes/components/ComponentShowcaseExampleDemos.svelte";
const REGISTRY = "routes/components/demos/registry.ts";

/** The entries of the package an example may import from, the preferred one first. */
const ENTRIES = [".", "./map", "./types"];

/** `export * from` a file of the package: the entry that is built from that file. */
const WHOLE_MODULES = { "types/page.types.ts": "zabi-components/types" };

/** `import … from "…"` and `export … from "…"`, over several lines. */
const IMPORT = /\b(import|export)(\s+type)?\s+([\w\s{},*$]+?)\s+from\s+(["'])([^"']+)\4/g;

export class GenerateError extends Error {}

function resolveFile(base) {
    for (const candidate of [base, `${base}.ts`, `${base}.js`, `${base}.svelte`, path.join(base, "index.ts"), path.join(base, "index.js")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
    // `./x.js` written for a `./x.ts` source.
    if (base.endsWith(".js")) return resolveFile(base.slice(0, -3));
    return null;
}

/** The repo file an import leads to, or null for a package (`svelte`, `@lucide/svelte/…`, `./$types`). */
function target(specifier, fromFile) {
    if (specifier === "./$types" || specifier.startsWith("$app/")) return null;
    let base;
    if (specifier.startsWith("$lib/")) base = path.join(src, "lib", specifier.slice(5));
    else if (specifier.startsWith(".")) base = path.resolve(path.dirname(fromFile), specifier);
    else return null;
    const file = resolveFile(base);
    if (!file) throw new GenerateError(`${path.relative(repo, fromFile)} imports "${specifier}", which is not a file.`);
    return file;
}

/** `{ a, type B as C }` to [{ name: "a", local: "a", type: false }, …]. */
function namedImports(clause) {
    const inner = /\{([\s\S]*)\}/.exec(clause)?.[1];
    if (inner === undefined) return [];
    return inner
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
            const type = /^type\s+/.test(part);
            const [name, local] = part.replace(/^type\s+/, "").split(/\s+as\s+/);
            return { name, local: local ?? name, type };
        });
}

/**
 * One import of a file under src/components, as an import of the package.
 * `surface` is the set of `<entry> <name>` lines of the public-surface snapshot.
 *
 * A name the package does not export stops the run, unless coverage.json has
 * it under `notExported`: `copy` takes the helper's source file into the app
 * (what an app would have to write itself), `write` is the text an app writes
 * in place of the import. Both are gaps in the package, each with a reason.
 */
function publicImport(match, file, fromFile, context) {
    const { surface, notExported, problems, copies, used } = context;
    const [, keyword, typeOnly, clause] = match;
    const relative = path.relative(componentsDir, file).split(path.sep).join("/");
    const where = `${path.relative(repo, fromFile)} imports ${relative}`;
    const wanted = [];
    if (clause.trim() === "*" && WHOLE_MODULES[relative]) return `${keyword}${typeOnly ?? ""} * from "${WHOLE_MODULES[relative]}"`;
    if (relative.endsWith(".svelte") && !clause.trim().startsWith("{")) {
        const name = path.basename(relative, ".svelte");
        const local = clause.trim();
        if (!/^[A-Za-z_$][\w$]*$/.test(local)) {
            problems.push(`${where} in a form the generator does not read: "${clause.trim()}".`);
            return match[0];
        }
        wanted.push({ name, local, type: false });
    } else {
        if (!clause.trim().startsWith("{")) {
            problems.push(`${where} in a form the generator does not read: "${clause.trim()}".`);
            return match[0];
        }
        wanted.push(...namedImports(clause));
    }
    const lines = [];
    const byEntry = new Map();
    const spell = (item) => `${item.type ? "type " : ""}${item.name}${item.local === item.name ? "" : ` as ${item.local}`}`;
    for (const item of wanted) {
        const entry = ENTRIES.find((candidate) => surface.has(`${candidate} ${item.name}`));
        if (entry) {
            if (!byEntry.has(entry)) byEntry.set(entry, []);
            byEntry.get(entry).push(item);
            continue;
        }
        const key = `${relative} ${item.name}`;
        const gap = notExported[key];
        if (!gap) {
            problems.push(
                `${where} for "${item.name}", which the package does not export from "zabi-components", "zabi-components/map" or "zabi-components/types". ` +
                    `Export it, or name it under notExported in compat/coverage.json ("${key}").`,
            );
            continue;
        }
        used.add(key);
        if (gap.write) {
            if (item.local !== item.name) problems.push(`${where}: "${item.name}" is imported under another name, which notExported.write cannot follow.`);
            lines.push(gap.write);
        } else if (gap.copy) {
            if (relative.endsWith(".svelte")) problems.push(`coverage.json: "${key}" cannot be copied, it is a component.`);
            copies.push(file);
            lines.push(`${keyword}${typeOnly ?? ""} { ${spell(item)} } from "$lib/not-exported/${relative.replace(/\.(ts|js)$/, "")}"`);
        } else {
            problems.push(`coverage.json: "${key}" needs "copy": true or "write".`);
        }
    }
    for (const [entry, items] of byEntry) {
        const from = entry === "." ? "zabi-components" : `zabi-components/${entry.slice(2)}`;
        lines.unshift(`${keyword}${typeOnly ?? ""} { ${items.map(spell).join(", ")} } from "${from}"`);
    }
    return lines.join(";\n    ");
}

/** A helper the package keeps to itself, with the files it imports, for `src/lib/not-exported`. */
function copyHelper(file, files, problems) {
    const key = `lib/not-exported/${path.relative(componentsDir, file).split(path.sep).join("/")}`;
    if (files.has(key)) return;
    const source = fs.readFileSync(file, "utf8");
    files.set(key, source);
    for (const match of source.matchAll(IMPORT)) {
        const found = target(match[5], file);
        if (!found) continue;
        if (found.endsWith(".svelte") || !found.startsWith(componentsDir + path.sep)) {
            problems.push(`${path.relative(repo, file)} imports "${match[5]}", so it cannot be copied as a helper.`);
            continue;
        }
        copyHelper(found, files, problems);
    }
}

/** Follows the imports from the roots. Returns the files to write, by path under `src`. */
export function collect(surface, notExported = {}) {
    const files = new Map();
    const context = { surface, notExported, problems: [], copies: [], used: new Set() };
    const { problems } = context;
    const queue = ROOTS.map((root) => path.join(src, root));
    while (queue.length > 0) {
        const file = queue.pop();
        const key = path.relative(src, file).split(path.sep).join("/");
        if (files.has(key)) continue;
        const source = fs.readFileSync(file, "utf8");
        const rewritten = source.replace(IMPORT, (...match) => {
            const found = target(match[5], file);
            if (!found) return match[0];
            if (found.startsWith(componentsDir + path.sep)) return publicImport(match, found, file, context);
            if (!found.startsWith(src + path.sep)) {
                problems.push(`${key} imports "${match[5]}", which is outside src.`);
                return match[0];
            }
            queue.push(found);
            return match[0];
        });
        files.set(key, rewritten);
    }
    for (const file of context.copies) copyHelper(file, files, problems);
    for (const [key, gap] of Object.entries(notExported)) {
        if (!gap.reason) problems.push(`coverage.json: notExported "${key}" has no reason.`);
        if (!context.used.has(key)) problems.push(`coverage.json: notExported "${key}" is not imported by any example any more: remove the entry.`);
    }
    if (problems.length > 0) {
        throw new GenerateError(`The docs examples cannot be written against the package:\n${problems.map((line) => `  ${line}`).join("\n")}`);
    }
    return files;
}

/** Component tags in a piece of Svelte markup: `<Button`, `<Demo`. */
function tagsIn(source) {
    return new Set([...source.matchAll(/<([A-Z][A-Za-z0-9]*)\b/g)].map((match) => match[1]));
}

/** The local names a file imports from the package, by the exported name: `Bar as Foo` gives Foo → Bar. */
function packageNames(source) {
    const names = new Map();
    for (const match of source.matchAll(IMPORT)) {
        if (!/^zabi-components(\/map)?$/.test(match[5])) continue;
        for (const item of namedImports(match[3])) names.set(item.local, item.name);
    }
    return names;
}

/** The package components a file draws, with those of the local `.svelte` files it imports. */
function drawnBy(key, files, seen = new Set()) {
    const drawn = new Set();
    if (seen.has(key) || !files.has(key)) return drawn;
    seen.add(key);
    const source = files.get(key);
    const names = packageNames(source);
    const tags = tagsIn(source);
    for (const tag of tags) if (names.has(tag)) drawn.add(names.get(tag));
    for (const match of source.matchAll(IMPORT)) {
        if (!match[5].startsWith(".") || !match[5].endsWith(".svelte")) continue;
        const next = path.posix.normalize(path.posix.join(path.posix.dirname(key), match[5]));
        for (const name of drawnBy(next, files, seen)) drawn.add(name);
    }
    return drawn;
}

/**
 * What each page draws. A component with a demo in the registry is drawn by
 * that file; the others by their `{:else if component.name === "…"}` branch of
 * the examples file. What the file draws around every example (ComponentDemo)
 * is on every page that has an example.
 */
export function pagesDrawn(files) {
    const examples = files.get(DEMOS);
    const registry = files.get(REGISTRY) ?? "";
    const names = packageNames(examples);
    const marker = /\{:else if component\.name === "([^"]+)"\}/g;
    const marks = [...examples.matchAll(marker)];
    const firstBranch = marks.length > 0 ? marks[0].index : examples.length;
    const frame = new Set();
    const markupStart = examples.indexOf("</script>");
    for (const tag of tagsIn(examples.slice(markupStart, firstBranch))) if (names.has(tag)) frame.add(names.get(tag));

    const drawn = new Map();
    marks.forEach((mark, index) => {
        const end = index + 1 < marks.length ? marks[index + 1].index : examples.length;
        const own = drawn.get(mark[1]) ?? new Set();
        for (const tag of tagsIn(examples.slice(mark.index, end))) if (names.has(tag)) own.add(names.get(tag));
        drawn.set(mark[1], own);
    });

    // registry.ts: `import ButtonDemo from "./ButtonDemo.svelte"` and `Button: ButtonDemo,`.
    const demoFiles = new Map();
    for (const match of registry.matchAll(IMPORT)) {
        if (match[5].endsWith(".svelte")) demoFiles.set(match[3].trim(), path.posix.join("routes/components/demos", match[5]));
    }
    const table = /registry[^=]*=\s*\{([\s\S]*?)\n\};/.exec(registry)?.[1] ?? "";
    for (const row of table.matchAll(/^\s*([A-Za-z0-9]+)(?:\s*:\s*([A-Za-z0-9]+))?\s*,/gm)) {
        const file = demoFiles.get(row[2] ?? row[1]);
        if (file) drawn.set(row[1], drawnBy(file, files));
    }
    return { drawn, frame };
}

/**
 * The coverage of the exported components.
 *
 * `components` is the package's catalogue (name and number of examples). A
 * component is covered by its own page when one of its examples draws it,
 * and otherwise by the first page whose examples do (CardHeader on Card's).
 * `coverage` is coverage.json for the rest: `extra` names a page written by
 * hand in the app, `none` a component no page draws. Each has a reason.
 */
export function checkCoverage({ components, drawn, frame, coverage, exported, extraPages }) {
    const problems = [];
    const pages = [];
    const names = components.map((component) => component.name);
    for (const name of exported) if (!names.includes(name)) problems.push(`${name} is exported and the package's catalog.json does not have it.`);
    for (const name of names) if (!exported.includes(name)) problems.push(`${name} is in the package's catalog.json and not in the public-surface snapshot.`);

    const extra = coverage.extra ?? {};
    const none = coverage.none ?? {};
    for (const [name, entry] of [...Object.entries(extra), ...Object.entries(none)]) {
        if (!names.includes(name)) problems.push(`coverage.json names ${name}, which the package does not export.`);
        if (!entry.reason) problems.push(`coverage.json: ${name} has no reason.`);
    }

    const drawnOn = new Map();
    for (const component of components) {
        const own = new Set(component.examples > 0 ? [...(drawn.get(component.name) ?? []), ...frame] : []);
        drawnOn.set(component.name, own);
    }

    for (const component of components) {
        const { name } = component;
        const own = drawnOn.get(name);
        // The docs site has a page for a component that has an example, and so has the app.
        const route = component.examples > 0 ? `/components/${name}` : null;
        const page = { name, route, examples: component.examples, draws: [...own].sort(), covered: null };
        const elsewhere = names.find((other) => other !== name && drawnOn.get(other).has(name));
        if (own.has(name)) page.covered = route;
        else if (elsewhere) page.covered = `/components/${elsewhere}`;

        if (extra[name]) {
            const route = extra[name].route;
            if (!extraPages.includes(route)) problems.push(`coverage.json sends ${name} to ${route}, and the app has no such page.`);
            if (page.covered) problems.push(`coverage.json sends ${name} to ${route}, but ${page.covered} draws it: remove the entry.`);
            page.covered = route;
        } else if (none[name]) {
            if (page.covered) problems.push(`coverage.json says no page draws ${name}, but ${page.covered} does: remove the entry.`);
        } else if (!page.covered) {
            problems.push(
                `${name}: no example of the docs site draws a <${name}>. Give it a live example there, ` +
                    `or a page in compat/sveltekit-2/src/routes and an entry in compat/coverage.json.`,
            );
        }
        pages.push(page);
    }
    return { pages, problems };
}

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** Routes of the app that are written by hand: `/extra/MapView` for src/routes/extra/MapView/+page.svelte. */
function handWrittenPages(appSource) {
    const routes = [];
    const walk = (directory, route) => {
        if (!fs.existsSync(directory)) return;
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if (entry.isDirectory()) walk(path.join(directory, entry.name), `${route}/${entry.name}`);
            else if (entry.name === "+page.svelte") routes.push(route || "/");
        }
    };
    walk(path.join(appSource, "src/routes"), "");
    return routes;
}

export function generate({ out, catalogFile, appSource = path.join(here, "sveltekit-2"), profile = null }) {
    const snapshot = readJson(path.join(repo, "tests/__snapshots__/public-surface.snap.json"));
    const surface = new Set(snapshot.entries);
    const coverage = readJson(path.join(here, "coverage.json"));
    const files = collect(surface, coverage.notExported ?? {});

    for (const [key, content] of files) {
        const file = path.join(out, "src", key);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, content);
    }

    fs.mkdirSync(path.join(out, "static"), { recursive: true });
    for (const name of STATIC) fs.copyFileSync(path.join(repo, "static", name), path.join(out, "static", name));

    const catalog = readJson(catalogFile);
    // The number of examples a page draws is the site's, from its own load; the manifest records the catalogue's
    // count only to tell a component with examples from one without.
    const components = catalog.components.map((component) => ({ name: component.name, examples: component.examples.length }));
    const { drawn, frame } = pagesDrawn(files);
    const extraPages = handWrittenPages(appSource);
    const { pages, problems } = checkCoverage({
        components,
        drawn,
        frame,
        coverage,
        exported: Object.keys(snapshot.components),
        extraPages,
    });
    if (problems.length > 0) {
        throw new GenerateError(`Exported components without a page:\n${problems.map((line) => `  ${line}`).join("\n")}`);
    }

    const manifest = {
        package: { name: catalog.name, version: catalog.version },
        // The profile the app is installed with, and what its first page says it is (`data-compat-app`):
        // compat/run.js reads that from each server it starts, to know the answer is this app's.
        profile,
        identity: `${catalog.name}@${catalog.version} ${profile ?? "no profile"}`,
        // One entry for each exported component: its page (none without an example) and the page that draws it.
        components: pages,
        pages: pages.filter((page) => page.route).map((page) => ({ name: page.name, route: page.route })),
        // The pages written by hand. Those under /kit need a server; the others are prerendered.
        handWritten: extraPages.filter((route) => !route.includes("[") && route !== "/").sort(),
        prerendered: extraPages.filter((route) => !route.includes("[") && route !== "/" && !route.startsWith("/kit")).sort(),
        files: [...files.keys()].sort(),
    };
    const manifestFile = path.join(out, "src/lib/compat-manifest.json");
    fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
    fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
    return manifest;
}

/** One line about a manifest, for the run's output. */
export function summary(manifest) {
    const all = manifest.components;
    const own = all.filter((page) => page.covered && page.covered === page.route).length;
    const elsewhere = all.filter((page) => page.covered?.startsWith("/components/") && page.covered !== page.route).length;
    const none = all.filter((page) => page.covered === null).length;
    const byHand = all.length - own - elsewhere - none;
    return (
        `${all.length} exported components: ${own} drawn by the examples of their own page, ` +
        `${elsewhere} by another component's examples, ${byHand} by a page written by hand, ${none} by none`
    );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const args = process.argv.slice(2);
    const value = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
    const out = value("--out");
    if (!out) {
        process.stderr.write("usage: node compat/generate-pages.js --out <app dir> [--catalog <catalog.json>]\n");
        process.exit(2);
    }
    try {
        const manifest = generate({
            out: path.resolve(out),
            catalogFile: path.resolve(value("--catalog") ?? path.join(repo, "dist/docs/catalog.json")),
        });
        process.stdout.write(`generate-pages: ${summary(manifest)}\n`);
    } catch (error) {
        if (!(error instanceof GenerateError)) throw error;
        process.stderr.write(`generate-pages: ${error.message}\n`);
        process.exit(1);
    }
}
