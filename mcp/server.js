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
 */

import { ENTRY_FILE } from './docs.js';
import { TOOL_DEFINITIONS, callTool } from './tools.js';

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

const INSTRUCTIONS =
    'Documentation of the zabi-components version installed in this project (Svelte 5 components styled with Tailwind CSS v4 tokens). ' +
    'Call get_rules once before writing code that uses the library. Pick components with list_components, and call get_component for each one before using it: ' +
    'take prop names, types and defaults from its answer, not from memory or from another library. get_guide covers theming, texts, overlays and forms; search_docs finds a prop or a behaviour by words. ' +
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
 * @param {{ name: string, version: string }} info
 */
export function createServer(docs, info) {
    const serverInfo = { name: info.name, title: 'zabi-components docs', version: info.version };
    const capabilities = { tools: {}, resources: {} };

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

    /** Methods of both eras. `modern` is true when the request named a modern version. */
    const methods = {
        'tools/list': () => ({ cacheable: true, result: { tools: TOOL_DEFINITIONS } }),

        'tools/call': (params) => {
            if (typeof params.name !== 'string') throw new RpcError(INVALID_PARAMS, 'tools/call needs params.name: the name of the tool');
            const args = params.arguments ?? {};
            if (!isObject(args)) throw new RpcError(INVALID_PARAMS, 'tools/call params.arguments must be an object');
            const result = callTool(docs, params.name, args);
            if (!result) throw new RpcError(INVALID_PARAMS, `Unknown tool: ${params.name}`);
            return { result };
        },

        'resources/list': () => ({ cacheable: true, result: { resources: resources() } }),

        'resources/templates/list': () => ({ cacheable: true, result: { resourceTemplates: [] } }),

        'resources/read': (params, modern) => {
            if (typeof params.uri !== 'string') throw new RpcError(INVALID_PARAMS, 'resources/read needs params.uri');
            const relative = params.uri.startsWith(RESOURCE_PREFIX) ? params.uri.slice(RESOURCE_PREFIX.length) : undefined;
            const body = relative === undefined ? undefined : docs.read(relative);
            if (body === undefined) throw new RpcError(modern ? INVALID_PARAMS : LEGACY_RESOURCE_NOT_FOUND, 'Resource not found', { uri: params.uri });
            return { cacheable: true, result: { contents: [{ uri: params.uri, mimeType: 'text/markdown', text: body }] } };
        },
    };

    const legacyOnly = {
        initialize: (params) => {
            if (typeof params.protocolVersion !== 'string') throw new RpcError(INVALID_PARAMS, 'initialize needs params.protocolVersion');
            // The version asked for when it is one of the handshake versions; otherwise the newest of them.
            const protocolVersion = LEGACY_VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : LEGACY_VERSIONS[0];
            return { result: { protocolVersion, capabilities, serverInfo, instructions: INSTRUCTIONS } };
        },
        ping: () => ({ result: {} }),
    };

    const modernOnly = {
        'server/discover': () => ({ cacheable: true, result: { supportedVersions: SUPPORTED_VERSIONS, capabilities, instructions: INSTRUCTIONS } }),
    };

    function dispatch(message) {
        const { id, method } = message;
        const params = message.params ?? {};
        if (!isObject(params)) throw new RpcError(INVALID_PARAMS, 'params must be an object');
        const meta = isObject(params._meta) ? params._meta : {};
        const version = meta[META_VERSION];
        const modernMethod = method in modernOnly || method === 'subscriptions/listen';

        let modern = false;
        if (method !== 'initialize' && (version !== undefined || modernMethod)) {
            if (typeof version !== 'string') {
                throw new RpcError(INVALID_PARAMS, `${method} needs params._meta["${META_VERSION}"]`, { supported: SUPPORTED_VERSIONS });
            }
            if (MODERN_VERSIONS.includes(version)) modern = true;
            else if (modernMethod || !LEGACY_VERSIONS.includes(version)) {
                throw new RpcError(UNSUPPORTED_PROTOCOL_VERSION, 'Unsupported protocol version', { supported: SUPPORTED_VERSIONS, requested: version });
            }
            if (modern && !isObject(meta[META_CAPABILITIES])) {
                throw new RpcError(INVALID_PARAMS, `${method} needs params._meta["${META_CAPABILITIES}"]`);
            }
        }

        if (modern && method === 'subscriptions/listen') {
            // Nothing here changes while the server runs, so no notification type is agreed to
            // and the request stays open, as the pattern has it, until the client goes away.
            return [{ jsonrpc: '2.0', method: 'notifications/subscriptions/acknowledged', params: { _meta: { [META_SUBSCRIPTION]: id }, notifications: {} } }];
        }

        const handler = methods[method] ?? (modern ? modernOnly[method] : legacyOnly[method]);
        if (!handler) throw new RpcError(METHOD_NOT_FOUND, `Method not found: ${method}`);
        const { result, cacheable } = handler(params, modern);
        if (!modern) return [{ jsonrpc: '2.0', id, result }];
        return [{ jsonrpc: '2.0', id, result: { resultType: 'complete', ...result, ...(cacheable ? CACHE : {}), _meta: { [META_SERVER]: serverInfo } } }];
    }

    function one(message, log) {
        if (!isObject(message) || message.jsonrpc !== '2.0') {
            return [{ jsonrpc: '2.0', error: { code: INVALID_REQUEST, message: 'Not a JSON-RPC 2.0 message' } }];
        }
        const hasId = 'id' in message;
        if (typeof message.method !== 'string') {
            // A response to a request this server never made, or nothing recognisable.
            if ('result' in message || 'error' in message) return [];
            return [{ jsonrpc: '2.0', ...(isValidId(message.id) ? { id: message.id } : {}), error: { code: INVALID_REQUEST, message: 'The message has no method' } }];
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
            log(`${message.method} failed: ${error?.stack ?? error}`);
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
