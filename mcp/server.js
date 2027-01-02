/**
 * The Model Context Protocol, as much of it as a read-only docs server needs,
 * over JSON-RPC 2.0. No dependency: `handle` takes one parsed message and
 * returns the messages to send back.
 *
 * Two eras of the protocol are served, told apart request by request
 * (specification 2026-07-28, "Versioning and Compatibility"):
 *
 *   modern  2026-07-28. No handshake: every request names its version and the
 *           client's capabilities in `params._meta`, `server/discover` reports
 *           what the server supports, and every result has a `resultType`.
 *   legacy  2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05. The client sends
 *           `initialize`, the server answers with the version both speak, and
 *           the requests that follow carry no version.
 *
 * The server keeps no state between requests in either era.
 *
 * `ping` is a method of the legacy era only. 2026-07-28 removed it
 * (docs/specification/2026-07-28/changelog.mdx in the specification's
 * repository, item 5, SEP-2575; schema/2026-07-28/schema.ts has no
 * PingRequest), so a request that names that version gets METHOD_NOT_FOUND.
 *
 * An error that has no request id to answer to (a line that is not JSON, a
 * message whose id is null, a fraction or an object) is sent without an `id`
 * member. schema/2025-11-25/schema.ts and schema/2026-07-28/schema.ts have
 *   interface JSONRPCErrorResponse { jsonrpc; id?: RequestId; error }
 * with `RequestId = string | number`: the member is optional and never null.
 * JSON-RPC 2.0 by itself asks for `"id": null` there, which no revision of
 * MCP allows. 2025-06-18 and earlier require the id (`JSONRPCError.id:
 * RequestId`) and so have no valid form for such an answer; the server does
 * not know which revision a client that sent no readable message speaks, and
 * sends the same line to all. tests/mcp.test.js pins both.
 */

import { ENTRY_FILE } from './docs.js';
import { TOOL_DEFINITIONS, callTool, echo } from './tools.js';

/** Newest first. */
export const MODERN_VERSIONS = ['2026-07-28'];
export const LEGACY_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
export const SUPPORTED_VERSIONS = [...MODERN_VERSIONS, ...LEGACY_VERSIONS];

export const PARSE_ERROR = -32700;
export const INVALID_REQUEST = -32600;
export const METHOD_NOT_FOUND = -32601;
export const INVALID_PARAMS = -32602;
export const INTERNAL_ERROR = -32603;
/** 2025-11-25 and earlier. From 2026-07-28 a resource that is not there is INVALID_PARAMS. */
export const LEGACY_RESOURCE_NOT_FOUND = -32002;
export const UNSUPPORTED_PROTOCOL_VERSION = -32022;

const META_VERSION = 'io.modelcontextprotocol/protocolVersion';
const META_CAPABILITIES = 'io.modelcontextprotocol/clientCapabilities';
const META_SERVER = 'io.modelcontextprotocol/serverInfo';
const META_SUBSCRIPTION = 'io.modelcontextprotocol/subscriptionId';

export const RESOURCE_PREFIX = 'zabi-components://docs/';

/** The docs do not change while the server runs; five minutes is how long a client may keep a list. */
const CACHE = { ttlMs: 300_000, cacheScope: 'public' };

/**
 * Where the docs come from, in words a model can act on. It is the first thing the instructions
 * say, because the answers are only right for the version they were written for.
 *
 * @param {object} docs
 * @param {{ kind: 'project' | 'own' | 'flag', path?: string, cwd?: string, installedWithoutDocs?: string }} source
 */
export function whoseDocs(docs, source) {
    const version = `${docs.name}${docs.version ? ` ${docs.version}` : ''}`;
    if (source.kind === 'project') return `Documentation of ${version}, the version installed in this project (${source.path}).`;
    if (source.kind === 'flag') return `Documentation of ${version}, from the folder given with --docs (${source.path}).`;
    if (source.installedWithoutDocs !== undefined) {
        return (
            `Documentation of ${version}, the version this server is part of. ` +
            `This project has ${docs.name} ${source.installedWithoutDocs} installed, which carries no docs: props and names may differ from what is installed.`
        );
    }
    return `Documentation of ${version}, the version this server is part of: no ${docs.name} with docs is installed in ${source.cwd ?? 'the folder it was started in'}, or above it up to the first folder that has a package.json.`;
}

const instructionsFor = (docs, source) =>
    `${whoseDocs(docs, source)} ` +
    'The library is Svelte 5 components styled with Tailwind CSS v4 tokens. ' +
    'Call get_rules once before writing code that uses the library. Pick components with list_components, and call get_component for each one before using it: ' +
    'take prop names, types and defaults from its answer, not from memory or from another library. get_guide covers theming, texts, overlays, forms and form validation; search_docs finds a prop or a behaviour by words. ' +
    'A link in an answer is a file path: components/{Name}.md is get_component, guides/{name}.md is get_guide.';

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

class RpcError extends Error {
    constructor(code, message, data) {
        super(message);
        this.code = code;
        this.data = data;
    }
}

/**
 * @param {object} docs What loadDocs in docs.js returns.
 * @param {{ name: string, version: string }} info The package the server is part of.
 * @param {{ kind: 'project' | 'own' | 'flag', path?: string, cwd?: string, installedWithoutDocs?: string }} [source]
 *   Where `docs` were found. `version` in serverInfo is the server's; its title and the instructions say whose docs these are.
 */
export function createServer(docs, info, source = { kind: 'own' }) {
    const serverInfo = { name: info.name, title: `${docs.name}${docs.version ? ` ${docs.version}` : ''} docs`, version: info.version };
    const capabilities = { tools: {}, resources: {} };
    const INSTRUCTIONS = instructionsFor(docs, source);

    const resources = () =>
        docs.paths.map((relative) => {
            const component = docs.components.find((candidate) => candidate.path === relative);
            const guide = relative.startsWith('guides/') ? docs.guides().find((candidate) => candidate.path === relative) : undefined;
            const description =
                component?.description ||
                guide?.title ||
                (relative === ENTRY_FILE ? 'Where things are, and the rules of the library.' : relative === 'index.md' ? 'Every component with a one-line description.' : undefined);
            return {
                uri: `${RESOURCE_PREFIX}${relative}`,
                name: relative,
                title: component?.name ?? guide?.title ?? relative,
                ...(description ? { description } : {}),
                mimeType: 'text/markdown',
            };
        });

    /**
     * Methods of both eras. `modern` is true when the request named a modern version.
     * The tables are Maps: looked up in a plain object, `constructor` and `toString` are methods too.
     */
    const methods = new Map(Object.entries({
        'tools/list': () => ({ cacheable: true, result: { tools: TOOL_DEFINITIONS } }),

        'tools/call': (params) => {
            if (typeof params.name !== 'string') throw new RpcError(INVALID_PARAMS, 'tools/call needs params.name: the name of the tool');
            const args = params.arguments ?? {};
            if (!isObject(args)) throw new RpcError(INVALID_PARAMS, 'tools/call params.arguments must be an object');
            const result = callTool(docs, params.name, args);
            if (!result) throw new RpcError(INVALID_PARAMS, `Unknown tool: ${echo(params.name)}`);
            return { result };
        },

        'resources/list': () => ({ cacheable: true, result: { resources: resources() } }),

        'resources/templates/list': () => ({ cacheable: true, result: { resourceTemplates: [] } }),

        'resources/read': (params, modern) => {
            if (typeof params.uri !== 'string') throw new RpcError(INVALID_PARAMS, 'resources/read needs params.uri');
            const relative = params.uri.startsWith(RESOURCE_PREFIX) ? params.uri.slice(RESOURCE_PREFIX.length) : undefined;
            const body = relative === undefined ? undefined : docs.read(relative);
            if (body === undefined) throw new RpcError(modern ? INVALID_PARAMS : LEGACY_RESOURCE_NOT_FOUND, 'Resource not found', { uri: echo(params.uri) });
            return { cacheable: true, result: { contents: [{ uri: params.uri, mimeType: 'text/markdown', text: body }] } };
        },
    }));

    const legacyOnly = new Map(Object.entries({
        initialize: (params) => {
            if (typeof params.protocolVersion !== 'string') throw new RpcError(INVALID_PARAMS, 'initialize needs params.protocolVersion');
            // The version asked for when it is one of the handshake versions; otherwise the newest of them.
            const protocolVersion = LEGACY_VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : LEGACY_VERSIONS[0];
            return { result: { protocolVersion, capabilities, serverInfo, instructions: INSTRUCTIONS } };
        },
        // Not in 2026-07-28: see the top of this file.
        ping: () => ({ result: {} }),
    }));

    const modernOnly = new Map(Object.entries({
        'server/discover': () => ({ cacheable: true, result: { supportedVersions: SUPPORTED_VERSIONS, capabilities, instructions: INSTRUCTIONS } }),
    }));

    function dispatch(message) {
        const { id, method } = message;
        const params = message.params ?? {};
        if (!isObject(params)) throw new RpcError(INVALID_PARAMS, 'params must be an object');
        const meta = isObject(params._meta) ? params._meta : {};
        const version = meta[META_VERSION];
        const modernMethod = modernOnly.has(method) || method === 'subscriptions/listen';

        let modern = false;
        if (method !== 'initialize' && (version !== undefined || modernMethod)) {
            if (typeof version !== 'string') {
                throw new RpcError(INVALID_PARAMS, `${echo(method)} needs params._meta["${META_VERSION}"]`, { supported: SUPPORTED_VERSIONS });
            }
            if (MODERN_VERSIONS.includes(version)) modern = true;
            else if (modernMethod || !LEGACY_VERSIONS.includes(version)) {
                throw new RpcError(UNSUPPORTED_PROTOCOL_VERSION, 'Unsupported protocol version', { supported: SUPPORTED_VERSIONS, requested: echo(version) });
            }
            if (modern && !isObject(meta[META_CAPABILITIES])) {
                throw new RpcError(INVALID_PARAMS, `${echo(method)} needs params._meta["${META_CAPABILITIES}"]`);
            }
        }

        if (modern && method === 'subscriptions/listen') {
            // Nothing here changes while the server runs, so no notification type is agreed to
            // and the request stays open, as the pattern has it, until the client goes away.
            return [{ jsonrpc: '2.0', method: 'notifications/subscriptions/acknowledged', params: { _meta: { [META_SUBSCRIPTION]: id }, notifications: {} } }];
        }

        const handler = methods.get(method) ?? (modern ? modernOnly : legacyOnly).get(method);
        if (!handler) throw new RpcError(METHOD_NOT_FOUND, `Method not found: ${echo(method)}`);
        const { result, cacheable } = handler(params, modern);
        if (!modern) return [{ jsonrpc: '2.0', id, result }];
        return [{ jsonrpc: '2.0', id, result: { resultType: 'complete', ...result, ...(cacheable ? CACHE : {}), _meta: { [META_SERVER]: serverInfo } } }];
    }

    function one(message, log) {
        // The id of an error: the request's when it has one that can be used, and no member at all
        // when it has not (never null: see the top of this file).
        const idOf = (value) => (isObject(value) && Object.hasOwn(value, 'id') && isValidId(value.id) ? { id: value.id } : {});
        if (!isObject(message) || message.jsonrpc !== '2.0') {
            return [{ jsonrpc: '2.0', ...idOf(message), error: { code: INVALID_REQUEST, message: 'Not a JSON-RPC 2.0 message' } }];
        }
        const hasId = Object.hasOwn(message, 'id');
        if (typeof message.method !== 'string') {
            // A response to a request this server never made, or nothing recognisable.
            if (Object.hasOwn(message, 'result') || Object.hasOwn(message, 'error')) return [];
            return [{ jsonrpc: '2.0', ...idOf(message), error: { code: INVALID_REQUEST, message: 'The message has no method' } }];
        }
        if (!hasId) return []; // A notification: initialized, cancelled. Nothing to do and nothing to answer.
        if (!isValidId(message.id)) {
            return [{ jsonrpc: '2.0', error: { code: INVALID_REQUEST, message: 'A request id must be a string or an integer' } }];
        }
        try {
            return dispatch(message);
        } catch (error) {
            if (error instanceof RpcError) {
                return [{ jsonrpc: '2.0', id: message.id, error: { code: error.code, message: error.message, ...(error.data === undefined ? {} : { data: error.data }) } }];
            }
            log(`${echo(message.method)} failed: ${error?.stack ?? error}`);
            return [{ jsonrpc: '2.0', id: message.id, error: { code: INTERNAL_ERROR, message: `Internal error: ${error?.message ?? error}` } }];
        }
    }

    return {
        /**
         * @param {unknown} message One parsed JSON value from the client.
         * @param {(line: string) => void} [log]
         * @returns {unknown[]} What to send back, each to be written on a line of its own.
         */
        handle(message, log = () => {}) {
            if (!Array.isArray(message)) return one(message, log);
            // A batch, which only 2025-03-26 has. Answered as one array, as that revision asks.
            if (message.length === 0) return [{ jsonrpc: '2.0', error: { code: INVALID_REQUEST, message: 'Empty batch' } }];
            const replies = message.flatMap((entry) => one(entry, log));
            return replies.length ? [replies] : [];
        },

        /** The answer to a line that is not JSON. */
        parseError(detail) {
            return { jsonrpc: '2.0', error: { code: PARSE_ERROR, message: `Parse error: ${detail}` } };
        },
    };
}

const isValidId = (id) => typeof id === 'string' || (typeof id === 'number' && Number.isInteger(id));
