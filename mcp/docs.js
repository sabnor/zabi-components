/**
 * The documentation the server answers from: one folder of Markdown and a
 * catalog.json, as scripts/build-agent-docs.js writes them to dist/docs.
 *
 * Everything here reads. A file is served only if it was found by listing the
 * folder when the server started, so no name a client sends becomes a path.
 */

import fs from 'node:fs';
import path from 'node:path';

/** The docs folder cannot be used. The bin prints the message and exits 1. */
export class DocsError extends Error {}

/** The name of the package whose docs these are, and its place under a project's node_modules. */
export const PACKAGE_NAME = 'zabi-components';

/** The most words of a query that are searched for. The rest are left out, and the answer says so. */
export const SEARCH_TERMS_MAX = 16;

/**
 * The copy of the package a project has installed: the nearest
 * `node_modules/zabi-components` at or above `start` whose package.json has
 * that name. `docs` is its `dist/docs` when it carries an AGENTS.md there, and
 * undefined otherwise (9.x and earlier have no docs in the package).
 *
 * The search goes up to the project and no further. Inside a git checkout the
 * project is the checkout: the folder that holds `.git` is looked in and is
 * the last, so a workspace package finds the copy that is hoisted to the
 * repository's root. Outside one, the first folder that has a package.json is
 * the last. A copy above that belongs to something else (a home folder's
 * node_modules, a checkout around this one), and its docs would be served as
 * "the version installed in this project".
 *
 * @param {string} start A folder inside the project, usually the working directory.
 * @returns {{ root: string, version: string, docs: string | undefined } | undefined}
 */
export function findInstalledPackage(start) {
    const from = path.resolve(start);
    const checkout = checkoutRoot(from);
    for (let dir = from; ; dir = path.dirname(dir)) {
        const root = path.join(dir, 'node_modules', PACKAGE_NAME);
        try {
            const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
            if (manifest && manifest.name === PACKAGE_NAME) {
                const docs = path.join(root, 'dist', 'docs');
                return {
                    root,
                    version: typeof manifest.version === 'string' ? manifest.version : '',
                    docs: fs.existsSync(path.join(docs, ENTRY_FILE)) ? docs : undefined,
                };
            }
        } catch {
            // No package of that name at this level: look one up.
        }
        // The edge of the project: whatever is above it is not this project's.
        if (checkout === undefined ? fs.existsSync(path.join(dir, 'package.json')) : dir === checkout) return undefined;
        if (path.dirname(dir) === dir) return undefined;
    }
}

/** The nearest folder at or above `start` that holds `.git`, or undefined outside a checkout. */
function checkoutRoot(start) {
    for (let dir = start; ; dir = path.dirname(dir)) {
        if (fs.existsSync(path.join(dir, '.git'))) return dir;
        if (path.dirname(dir) === dir) return undefined;
    }
}

export const ENTRY_FILE = 'AGENTS.md';
export const INDEX_FILE = 'index.md';
export const CATALOG_FILE = 'catalog.json';

function listMarkdown(directory, prefix = '') {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        if (entry.isDirectory()) return listMarkdown(path.join(directory, entry.name), `${prefix}${entry.name}/`);
        return entry.isFile() && entry.name.endsWith('.md') ? [`${prefix}${entry.name}`] : [];
    });
}

/** Lowercase letters and digits only: "Bottom-Sheet.md" and "bottomsheet" are the same name. */
const fold = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');

function distance(a, b) {
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const row = [i];
        for (let j = 1; j <= b.length; j += 1) {
            row[j] = Math.min(row[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        previous = row;
    }
    return previous[b.length];
}

/** Up to five of `names` that look like `wanted`, the nearest first. */
export function closest(wanted, names) {
    const target = fold(wanted);
    if (!target) return [];
    return names
        .map((name) => {
            const candidate = fold(name);
            const contains = candidate.includes(target) || target.includes(candidate);
            return { name, contains, edits: distance(target, candidate) };
        })
        .filter(({ contains, edits }) => contains || edits <= Math.max(2, Math.floor(target.length / 3)))
        .sort((a, b) => Number(b.contains) - Number(a.contains) || a.edits - b.edits || a.name.localeCompare(b.name))
        .slice(0, 5)
        .map(({ name }) => name);
}

/** The first heading of a Markdown file and the first line of prose under it. */
function titleAndSummary(markdown, fallback) {
    const lines = markdown.split('\n');
    const heading = lines.find((line) => /^#\s+/.test(line));
    let fenced = false;
    let prose = '';
    for (const line of lines.slice(heading ? lines.indexOf(heading) + 1 : 0)) {
        const trimmed = line.trim();
        if (trimmed.startsWith('```')) fenced = !fenced;
        else if (!fenced && trimmed && !/^(#|\||<|-{3,})/.test(trimmed)) {
            prose = trimmed;
            break;
        }
    }
    return {
        title: heading ? heading.replace(/^#\s+/, '').trim() : fallback,
        summary: prose.length > 200 ? `${prose.slice(0, 199).trimEnd()}…` : prose,
    };
}

/** What AGENTS.md says each guide holds: the second cell of the row that links to it. */
function guideNotes(entry) {
    const notes = new Map();
    for (const line of entry.split('\n')) {
        const row = /^\|[^|]*\bguides\/([^/)\s|]+)\.md[^|]*\|\s*([^|]+?)\s*\|\s*$/.exec(line);
        if (row && !notes.has(row[1])) notes.set(row[1], row[2]);
    }
    return notes;
}

/** A Markdown file as sections: the text before the first heading, then one per heading. */
function sections(markdown) {
    const out = [{ heading: '', lines: [] }];
    let fenced = false;
    for (const line of markdown.split('\n')) {
        if (/^\s*```/.test(line)) fenced = !fenced;
        const heading = !fenced && /^#{1,6}\s+/.test(line) ? line.replace(/^#{1,6}\s+/, '').trim() : null;
        if (heading !== null) out.push({ heading, lines: [] });
        else out[out.length - 1].lines.push(line);
    }
    return out.map(({ heading, lines }) => ({ heading, lines, folded: `${heading}\n${lines.join('\n')}`.toLowerCase() }));
}

function count(haystack, needle, cap) {
    let found = 0;
    for (let at = haystack.indexOf(needle); at !== -1 && found < cap; at = haystack.indexOf(needle, at + needle.length)) found += 1;
    return found;
}

function excerpt(section, terms) {
    const line = section.lines.find((candidate) => terms.some((term) => candidate.toLowerCase().includes(term))) ?? section.lines.find((candidate) => candidate.trim()) ?? '';
    const text = line.replace(/\s+/g, ' ').trim();
    if (text.length <= 260) return text;
    const at = Math.min(...terms.map((term) => text.toLowerCase().indexOf(term)).filter((index) => index !== -1), text.length);
    const from = Math.max(0, (at === text.length ? 0 : at) - 90);
    return `${from > 0 ? '…' : ''}${text.slice(from, from + 250).trim()}${from + 250 < text.length ? '…' : ''}`;
}

/**
 * @param {string} directory The docs folder.
 * @returns The docs, read on demand. Throws DocsError when the folder is not one.
 */
export function loadDocs(directory) {
    let root;
    let paths;
    let catalog;
    try {
        root = fs.realpathSync(directory);
        paths = listMarkdown(root).sort();
    } catch (error) {
        throw new DocsError(`cannot read the docs folder ${directory}: ${error.code ?? error.message}`);
    }
    if (!paths.includes(ENTRY_FILE)) throw new DocsError(`${directory} has no ${ENTRY_FILE}: it is not a zabi-components docs folder`);
    try {
        catalog = JSON.parse(fs.readFileSync(path.join(root, CATALOG_FILE), 'utf8'));
    } catch (error) {
        throw new DocsError(`cannot read ${CATALOG_FILE} in ${directory}: ${error.code ?? error.message}`);
    }
    if (!catalog || !Array.isArray(catalog.components)) throw new DocsError(`${CATALOG_FILE} in ${directory} has no "components" list`);

    const known = new Set(paths);
    const cache = new Map();
    /** The text of a listed file. */
    const read = (relative) => {
        if (!known.has(relative)) return undefined;
        if (!cache.has(relative)) cache.set(relative, fs.readFileSync(path.join(root, relative), 'utf8'));
        return cache.get(relative);
    };

    const components = catalog.components
        .filter((component) => component && typeof component.name === 'string')
        .map((component) => ({
            name: component.name,
            layer: typeof component.layer === 'string' ? component.layer : '',
            description: typeof component.description === 'string' ? component.description : '',
            path: typeof component.doc === 'string' ? component.doc : `components/${component.name}.md`,
        }));
    const layers = [...new Set(components.map((component) => component.layer).filter(Boolean))];

    const guidePaths = paths.filter((relative) => /^guides\/[^/]+\.md$/.test(relative));
    let guideList;
    const guides = () => {
        if (!guideList) {
            const notes = guideNotes(read(ENTRY_FILE));
            guideList = guidePaths.map((relative) => {
                const name = relative.slice('guides/'.length, -'.md'.length);
                const { title, summary } = titleAndSummary(read(relative), name);
                return { name, path: relative, title, summary: notes.get(name) ?? summary };
            });
        }
        return guideList;
    };

    let searchIndex;
    const indexed = () => {
        searchIndex ??= paths
            .filter((relative) => relative !== INDEX_FILE)
            .map((relative) => {
                const component = components.find((candidate) => candidate.path === relative);
                const text = read(relative);
                return {
                    path: relative,
                    title: component ? component.name : titleAndSummary(text, relative).title,
                    lead: `${relative} ${component ? `${component.name} ${component.description}` : ''}`.toLowerCase(),
                    sections: sections(text),
                };
            });
        return searchIndex;
    };

    return {
        name: typeof catalog.name === 'string' ? catalog.name : 'zabi-components',
        version: typeof catalog.version === 'string' ? catalog.version : '',
        paths,
        read,
        components,
        layers,
        guides,

        /** A component by name, in any letter case, with or without `.md` or the folder. */
        findComponent(name) {
            const wanted = fold(String(name).replace(/\.md$/i, '').replace(/^.*\//, ''));
            return components.find((component) => fold(component.name) === wanted);
        },

        findGuide(name) {
            const wanted = fold(String(name).replace(/\.md$/i, '').replace(/^.*\//, ''));
            return guides().find((guide) => fold(guide.name) === wanted);
        },

        /** Files that mention the words of `query`, the best first, one section each. */
        search(query, limit) {
            const words = [...new Set(String(query).toLowerCase().split(/[^a-z0-9]+/).filter((term) => term.length > 1))];
            // Every word is looked for in every section of every file: a query of thousands of words is cut.
            const terms = words.slice(0, SEARCH_TERMS_MAX);
            const cut = words.length > terms.length;
            if (terms.length === 0) return { terms, cut, hits: [] };
            const whole = fold(query);
            const hits = [];
            for (const doc of indexed()) {
                const matched = new Set();
                let best = null;
                let bestScore = 0;
                let total = 0;
                for (const section of doc.sections) {
                    let score = 0;
                    const heading = section.heading.toLowerCase();
                    for (const term of terms) {
                        const found = count(section.folded, term, 5);
                        if (found === 0) continue;
                        matched.add(term);
                        score += found + (heading.includes(term) ? 3 : 0);
                    }
                    total += score;
                    if (score > bestScore) [best, bestScore] = [section, score];
                }
                const inLead = terms.filter((term) => doc.lead.includes(term));
                for (const term of inLead) matched.add(term);
                if (matched.size === 0) continue;
                const exact = fold(doc.title) === whole ? 40 : 0;
                hits.push({
                    path: doc.path,
                    title: doc.title,
                    section: best?.heading ?? '',
                    excerpt: excerpt(best ?? doc.sections[0], terms),
                    matched: matched.size,
                    score: exact + inLead.length * 10 + bestScore + total * 0.1,
                });
            }
            hits.sort((a, b) => b.matched - a.matched || b.score - a.score || a.path.localeCompare(b.path));
            return { terms, cut, hits: hits.slice(0, limit) };
        },
    };
}
