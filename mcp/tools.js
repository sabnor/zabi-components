/**
 * The tools of zabi-mcp. Their names and argument names are public: a client
 * keeps them in its configuration and a model calls them by name, so within a
 * major they are only added to.
 *
 * Every tool reads and returns text. A call that cannot be answered because
 * of what was asked (an unknown component, an empty query) is a tool result
 * with `isError`, worded so the model can correct the call.
 */

import { closest, ENTRY_FILE, SEARCH_TERMS_MAX } from './docs.js';

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const text = (value) => ({ content: [{ type: 'text', text: value }], isError: false });
const problem = (value) => ({ content: [{ type: 'text', text: value }], isError: true });

const SEARCH_DEFAULT = 8;
const SEARCH_MAX = 20;

/**
 * The longest a name or a query may be. No component, guide or search is longer, and what is done
 * with one (the closest names, a search of every section) costs more the longer it is.
 */
export const TEXT_ARGUMENT_MAX = 200;
/** How much of what the client sent is said back in an answer. */
export const ECHO_MAX = 80;

/** `value` as it is said back to the client: its start, when it is long. */
export const echo = (value) => {
    const text = String(value);
    return text.length > ECHO_MAX ? `${text.slice(0, ECHO_MAX)}…` : text;
};

/** An argument of the wrong type or size. Its message goes to the model. */
class ArgumentError extends Error {}

/**
 * A string argument, trimmed; undefined when absent. Throws a message for the model when it is not a
 * string or is longer than TEXT_ARGUMENT_MAX. Read with Object.hasOwn: an argument is only what was sent.
 */
function stringArgument(args, key) {
    const value = Object.hasOwn(args, key) ? args[key] : undefined;
    if (value === undefined || value === null) return undefined;
    if (typeof value !== 'string') throw new ArgumentError(`"${key}" must be a string.`);
    const trimmed = value.trim();
    if (trimmed.length > TEXT_ARGUMENT_MAX) {
        throw new ArgumentError(`"${key}" is ${trimmed.length} characters long; the most is ${TEXT_ARGUMENT_MAX}.`);
    }
    return trimmed || undefined;
}

export const TOOLS = [
    {
        name: 'list_components',
        title: 'List components',
        description:
            'Lists the components of zabi-components, one line each: name and what it is for. The answer starts with the version the docs are for, which is the one the server\'s instructions name. Call it before choosing components for a screen, so that names are taken from the library and not guessed. Narrow the list with `query` (words that must all appear in the name or description) or `layer`. Then call get_component for each component you will use.',
        inputSchema: {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Words to look for in component names and descriptions, for example "date" or "bottom sheet". Every word must match.' },
                layer: { type: 'string', description: 'Keep one layer of the library: "atoms", "molecules" or "organisms".' },
            },
            additionalProperties: false,
        },
        annotations: READ_ONLY,
        run(docs, args) {
            const query = stringArgument(args, 'query');
            const layer = stringArgument(args, 'layer')?.toLowerCase();
            if (layer && !docs.layers.includes(layer)) {
                return problem(`No layer "${echo(layer)}". Layers: ${docs.layers.join(', ')}.`);
            }
            const words = (query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
            const found = docs.components.filter((component) => {
                if (layer && component.layer !== layer) return false;
                const haystack = `${component.name} ${component.description}`.toLowerCase();
                return words.every((word) => haystack.includes(word));
            });
            if (found.length === 0) {
                const near = query ? closest(query, docs.components.map((component) => component.name)) : [];
                return text(
                    `No component matches${query ? ` "${echo(query)}"` : ''}${layer ? ` in ${layer}` : ''}.` +
                        (near.length ? ` Closest names: ${near.join(', ')}.` : '') +
                        ' Call list_components with no arguments for every component, or search_docs to search the text of the docs.',
                );
            }
            const lines = [`${docs.name} ${docs.version}: ${found.length} of ${docs.components.length} components.`];
            for (const group of docs.layers.length ? docs.layers : ['']) {
                const members = found.filter((component) => component.layer === group);
                if (members.length === 0) continue;
                lines.push('', `## ${group || 'components'}`, '');
                for (const component of members) lines.push(`- ${component.name}: ${component.description}`);
            }
            lines.push('', 'Call get_component with a name for its import line, props, snippets, callbacks and examples.');
            return text(lines.join('\n'));
        },
    },
    {
        name: 'get_component',
        title: 'Get a component',
        description:
            'Returns the documentation of one zabi-components component as Markdown: the import line, every prop with its type, default and whether it is bindable, snippets, callbacks, examples and keyboard notes. Call it before writing or changing code that uses the component, and take prop names from it: they are those of the version this server serves, which its instructions name.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string', description: 'The component name as exported, for example "Button" or "BottomSheet". Letter case does not matter.' },
            },
            required: ['name'],
            additionalProperties: false,
        },
        annotations: READ_ONLY,
        run(docs, args) {
            const name = stringArgument(args, 'name');
            if (!name) return problem('"name" is required: the component name, for example "Button". Call list_components for the names.');
            const component = docs.findComponent(name);
            const markdown = component ? docs.read(component.path) : undefined;
            if (markdown !== undefined) return text(markdown);
            if (component) {
                return problem(
                    `The docs folder has no file for ${component.name} (${component.path}). Call search_docs with the name, or check the folder given with --docs.`,
                );
            }
            const near = closest(name, docs.components.map((candidate) => candidate.name));
            return problem(
                `No component named "${echo(name)}".${near.length ? ` Closest names: ${near.join(', ')}.` : ''} Call list_components for every name.`,
            );
        },
    },
    {
        name: 'get_guide',
        title: 'Get a guide',
        description:
            'Returns one guide of zabi-components as Markdown, or lists the guides when called without a name. The guides cover what no single component page does: installing and the CSS entry points, theming with role tokens and dark mode, replacing the built-in texts, overlays (`open` and `onclose`), forms, form validation (a SvelteKit form action, Superforms, a schema in the browser), and setting up the worker of the map library. Read the guide of the area you are working in once, before writing code in it.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string', description: 'The guide name from the list, for example "theming" or "forms". Leave it out to list the guides.' },
            },
            additionalProperties: false,
        },
        annotations: READ_ONLY,
        run(docs, args) {
            const name = stringArgument(args, 'name');
            const guides = docs.guides();
            const list = guides.map((guide) => `- ${guide.name}: ${guide.summary || guide.title}`).join('\n');
            if (!name) return text(guides.length ? `Guides of ${docs.name} ${docs.version}:\n\n${list}\n\nCall get_guide with one of these names.` : 'This docs folder has no guides.');
            const guide = docs.findGuide(name);
            if (guide) return text(docs.read(guide.path));
            return problem(`No guide named "${echo(name)}". Guides:\n\n${list}`);
        },
    },
    {
        name: 'search_docs',
        title: 'Search the docs',
        description:
            'Searches the text of the zabi-components docs (every component page, the guides and the rules) and returns the best matches with their path, section and an excerpt. Call it when you do not know which component or guide covers something: a prop name, a behaviour, a token, a word from an error. Open a hit with get_component, get_guide or get_rules.',
        inputSchema: {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Words to search for, for example "safe area", "onclose reason" or "error text under a field". Pages that have more of the words come first.' },
                limit: { type: 'integer', minimum: 1, maximum: SEARCH_MAX, default: SEARCH_DEFAULT, description: 'How many results to return.' },
            },
            required: ['query'],
            additionalProperties: false,
        },
        annotations: READ_ONLY,
        run(docs, args) {
            const query = stringArgument(args, 'query');
            if (!query) return problem('"query" is required: one or more words to search for.');
            const limit = Object.hasOwn(args, 'limit') ? args.limit : undefined;
            const wanted = limit === undefined || limit === null ? SEARCH_DEFAULT : limit;
            if (!Number.isInteger(wanted) || wanted < 1) return problem(`"limit" must be a whole number from 1 to ${SEARCH_MAX}.`);
            const { terms, cut, hits } = docs.search(query, Math.min(wanted, SEARCH_MAX));
            if (terms.length === 0) return problem(`"${echo(query)}" has no word of two or more letters or digits to search for.`);
            if (hits.length === 0) return text(`Nothing in the docs matches "${echo(query)}". Try fewer or other words, or call list_components.`);
            const lines = [
                `${hits.length} result${hits.length === 1 ? '' : 's'} for "${echo(query)}" in ${docs.name} ${docs.version}.` +
                    (cut ? ` Only the first ${SEARCH_TERMS_MAX} words were searched for.` : ''),
                '',
            ];
            hits.forEach((hit, index) => {
                const open = hit.path.startsWith('components/')
                    ? `get_component "${hit.title}"`
                    : hit.path.startsWith('guides/')
                      ? `get_guide "${hit.path.slice('guides/'.length, -'.md'.length)}"`
                      : hit.path === ENTRY_FILE
                        ? 'get_rules'
                        : `resource ${hit.path}`;
                lines.push(`${index + 1}. ${hit.path}${hit.section && hit.section !== hit.title ? ` § ${hit.section}` : ''} (${open})`);
                if (hit.excerpt) lines.push(`   ${hit.excerpt}`);
            });
            return text(lines.join('\n'));
        },
    },
    {
        name: 'get_rules',
        title: 'Get the rules',
        description:
            'Returns the rules of zabi-components (AGENTS.md), for the version this server serves: Svelte 5 syntax only, which entries to import from, `class`, `open`, lowercase callbacks, role tokens for colour, radius and shadow, texts through the provider, labels, the focus ring, icons. Call it once at the start of any task that writes or reviews code using zabi-components, before the other tools.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: READ_ONLY,
        run(docs) {
            return text(docs.read(ENTRY_FILE));
        },
    },
];

/** What `tools/list` returns: the definitions without the functions. */
export const TOOL_DEFINITIONS = TOOLS.map(({ run: _run, ...definition }) => definition);

/** By name, in a Map: a name every object has (`constructor`, `__proto__`) is not a tool. */
const TOOLS_BY_NAME = new Map(TOOLS.map((tool) => [tool.name, tool]));

/**
 * @returns The tool's result, or undefined when there is no tool of that name.
 */
export function callTool(docs, name, args) {
    const tool = TOOLS_BY_NAME.get(name);
    if (!tool) return undefined;
    try {
        return tool.run(docs, args);
    } catch (error) {
        if (error instanceof ArgumentError) return problem(error.message);
        throw error;
    }
}
