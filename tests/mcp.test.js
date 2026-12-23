import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { MCP_FILES } from '../scripts/build-mcp.js';

/**
 * The MCP server, tested as it ships: built into dist/mcp/ and started from
 * there under plain Node, with a client that writes the protocol to its stdin
 * and reads its stdout.
 *
 * `npm run test:mcp`, not vitest: the published artefact only exists after a
 * build, and this file makes its own copy of the server. The docs it serves
 * are those of dist/docs; they are generated here when the folder is not
 * there, and otherwise used as `npm run build:lib` left them.
 */

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(projectRoot, 'dist', 'mcp');
const docsDir = path.join(projectRoot, 'dist', 'docs');
const cli = path.join(distDir, 'cli.js');
const manifest = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));

const built = spawnSync(process.execPath, ['scripts/build-mcp.js'], { cwd: projectRoot, encoding: 'utf8' });
assert.equal(built.status, 0, `build-mcp failed:\n${built.stdout}\n${built.stderr}`);
if (!fs.existsSync(path.join(docsDir, 'AGENTS.md'))) {
  const docs = spawnSync(process.execPath, ['scripts/build-agent-docs.js'], { cwd: projectRoot, encoding: 'utf8' });
  assert.equal(docs.status, 0, `build-agent-docs failed:\n${docs.stdout}\n${docs.stderr}`);
}

const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const MODERN = '2026-07-28';
const TOOL_NAMES = ['list_components', 'get_component', 'get_guide', 'search_docs', 'get_rules'];
const modernMeta = (version = MODERN) => ({
  'io.modelcontextprotocol/protocolVersion': version,
  'io.modelcontextprotocol/clientInfo': { name: 'test-client', version: '1.0.0' },
  'io.modelcontextprotocol/clientCapabilities': {},
});

const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', input: '' });

/** A running server and the client's side of the pipe. Stopped when the test ends. */
function start(t, args = []) {
  const child = spawn(process.execPath, [cli, ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
  const lines = [];
  const waiting = [];
  let buffer = '';
  let stderr = '';
  let id = 0;
  child.stdout.setEncoding('utf8').on('data', (chunk) => {
    buffer += chunk;
    for (let end = buffer.indexOf('\n'); end !== -1; end = buffer.indexOf('\n')) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      const waiter = waiting.shift();
      if (waiter) waiter(line);
      else lines.push(line);
    }
  });
  child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
  const exited = new Promise((resolve) => child.on('exit', (code, signal) => resolve({ code, signal })));
  t.after(() => child.kill());

  /** The next line the server writes, as text. */
  const nextLine = () =>
    new Promise((resolve, reject) => {
      if (lines.length) return resolve(lines.shift());
      const timer = setTimeout(() => reject(new Error(`no answer within 15 s. stderr:\n${stderr}`)), 15_000);
      waiting.push((line) => {
        clearTimeout(timer);
        resolve(line);
      });
    });
  const write = (message) => child.stdin.write(typeof message === 'string' ? message : `${JSON.stringify(message)}\n`);
  /** Sends a request and returns the parsed line that answers it. */
  const request = async (method, params) => {
    id += 1;
    write({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) });
    const reply = JSON.parse(await nextLine());
    assert.equal(reply.id, id, `the answer to ${method} carries its id`);
    assert.equal(reply.jsonrpc, '2.0');
    return reply;
  };
  const call = async (name, args_) => (await request('tools/call', { name, ...(args_ === undefined ? {} : { arguments: args_ }) })).result;
  const textOf = (result) => {
    assert.equal(result.content.length, 1);
    assert.equal(result.content[0].type, 'text');
    return result.content[0].text;
  };
  /** Closes stdin, as a client does to stop the server, and waits for it to go. */
  const close = async () => {
    child.stdin.end();
    const status = await exited;
    return { ...status, stderr, unread: [...lines], partial: buffer };
  };
  return { child, write, request, call, textOf, nextLine, close, stderr: () => stderr };
}

/** A docs folder of its own, removed when the test ends. */
function docsFolder(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zabi-mcp-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}
const smallCatalog = JSON.stringify({
  name: 'zabi-components',
  version: '0.0.1',
  components: [{ name: 'Thing', layer: 'atoms', description: 'A thing.', doc: 'components/Thing.md' }],
});

/* ------------------------------------------------------------------ */
/* The build and the package                                           */
/* ------------------------------------------------------------------ */

test('the build puts every server file in dist, and the bin can be run', () => {
  for (const file of MCP_FILES) assert.ok(fs.existsSync(path.join(distDir, file)), `missing dist/mcp/${file}`);
  const inSource = fs.readdirSync(path.join(projectRoot, 'mcp'), { recursive: true }).filter((f) => f.endsWith('.js'));
  assert.deepEqual(inSource.map((f) => f.split(path.sep).join('/')).sort(), [...MCP_FILES].sort());
  assert.ok(fs.readFileSync(cli, 'utf8').startsWith('#!/usr/bin/env node'));
  assert.ok(fs.statSync(cli).mode & 0o111, 'cli.js is not executable');
  assert.equal(manifest.bin['zabi-mcp'], './dist/mcp/cli.js');
  // `npx zabi-components` has to start the same server: it is what a client that
  // reads server.json runs, and npx only finds a bin named after the package.
  assert.equal(manifest.bin['zabi-components'], './dist/mcp/cli.js');
});

test('the server imports nothing but node:fs, node:path, node:url and its own files, and has no call that writes or connects', () => {
  for (const file of MCP_FILES) {
    const source = fs.readFileSync(path.join(projectRoot, 'mcp', file), 'utf8');
    const imports = [...source.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((match) => match[1]);
    for (const specifier of imports) {
      assert.ok(['node:fs', 'node:path', 'node:url'].includes(specifier) || /^\.\/[a-z]+\.js$/.test(specifier), `${file} imports ${specifier}`);
    }
    assert.doesNotMatch(source, /\bimport\s*\(|\brequire\s*\(/, `${file} loads a module at run time`);
    assert.doesNotMatch(source, /\b(writeFile|appendFile|createWriteStream|mkdir|rmSync|unlink|rename|copyFile|fetch|child_process)\b/, `${file} writes, deletes, connects or starts a process`);
  }
});

test('server.json names this package at this version, and package.json carries its name', () => {
  const server = JSON.parse(fs.readFileSync(path.join(projectRoot, 'server.json'), 'utf8'));
  assert.equal(server.$schema, 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json');
  assert.equal(server.name, 'io.github.sabnor/zabi-components');
  assert.equal(manifest.mcpName, server.name, 'the registry checks package.json "mcpName" against the name in server.json');
  assert.match(server.name, /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
  assert.equal(server.version, manifest.version, 'server.json "version" is not the package version: run node scripts/sync-server-json.js');
  assert.equal(server.packages.length, 1);
  const [pkg] = server.packages;
  assert.equal(pkg.registryType, 'npm');
  assert.equal(pkg.identifier, manifest.name);
  assert.equal(pkg.version, manifest.version, 'server.json packages[0].version is not the package version: run node scripts/sync-server-json.js');
  assert.deepEqual(pkg.transport, { type: 'stdio' });
  assert.ok(server.description.length >= 1 && server.description.length <= 100, `description is ${server.description.length} characters; the registry takes 100`);
  assert.equal(server.repository.url, 'https://github.com/sabnor/zabi-components');
  assert.equal(server.repository.source, 'github');
});

/* ------------------------------------------------------------------ */
/* Flags and exit codes                                                */
/* ------------------------------------------------------------------ */

test('--help prints usage to stdout and exits 0', () => {
  for (const flag of ['--help', '-h']) {
    const result = run(flag);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Usage\n {2}zabi-mcp \[--docs <dir>\]/);
    for (const name of TOOL_NAMES) assert.ok(result.stdout.includes(name), `--help does not name ${name}`);
    assert.match(result.stdout, /Exit codes\n {2}0 .*\n {2}1 .*\n {2}2 /);
    assert.equal(result.stderr, '');
  }
});

test('--version prints the package version and exits 0', () => {
  for (const flag of ['--version', '-v']) {
    const result = run(flag);
    assert.equal(result.status, 0);
    assert.equal(result.stdout, `${manifest.version}\n`);
  }
});

test('bad usage exits 2 and says so on stderr, with nothing on stdout', () => {
  for (const args of [['--nope'], ['serve'], ['--docs'], ['--docs', '--help'], ['--docs=']]) {
    const result = run(...args);
    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stdout, '', args.join(' '));
    assert.match(result.stderr, /^zabi-mcp: .+\n\nRun zabi-mcp --help for usage\.\n$/);
  }
});

test('a docs folder that cannot be served exits 1', (t) => {
  const missing = run('--docs', path.join(os.tmpdir(), 'zabi-mcp-no-such-folder'));
  assert.equal(missing.status, 1);
  assert.equal(missing.stdout, '');
  assert.match(missing.stderr, /^zabi-mcp: cannot read the docs folder /);

  const noEntry = run('--docs', docsFolder(t, { 'catalog.json': smallCatalog }));
  assert.equal(noEntry.status, 1);
  assert.match(noEntry.stderr, /has no AGENTS\.md/);

  const noCatalog = run('--docs', docsFolder(t, { 'AGENTS.md': '# Rules\n' }));
  assert.equal(noCatalog.status, 1);
  assert.match(noCatalog.stderr, /cannot read catalog\.json/);

  const badCatalog = run(`--docs=${docsFolder(t, { 'AGENTS.md': '# Rules\n', 'catalog.json': '{"components":3}' })}`);
  assert.equal(badCatalog.status, 1);
  assert.match(badCatalog.stderr, /has no "components" list/);
});

/* ------------------------------------------------------------------ */
/* The handshake of 2025-11-25 and earlier                             */
/* ------------------------------------------------------------------ */

test('initialize, initialized, ping: the handshake of the current handshake version', async (t) => {
  const server = start(t);
  const reply = await server.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test-client', version: '1.0.0' } });
  assert.equal(reply.result.protocolVersion, '2025-11-25');
  assert.deepEqual(reply.result.capabilities, { tools: {}, resources: {} });
  assert.equal(reply.result.serverInfo.name, 'zabi-components');
  assert.equal(reply.result.serverInfo.version, manifest.version);
  assert.match(reply.result.instructions, /get_rules/);
  assert.ok(!('resultType' in reply.result), 'a handshake answer has no resultType: that field is 2026-07-28');

  // A notification gets no answer: the next line is the answer to the ping.
  server.write({ jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.deepEqual((await server.request('ping')).result, {});
  server.write({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 1 } });
  assert.deepEqual((await server.request('ping')).result, {});
});

test('version negotiation: a version the server has is answered with itself, any other with the newest handshake version', async (t) => {
  const server = start(t);
  const negotiate = async (protocolVersion) =>
    (await server.request('initialize', { protocolVersion, capabilities: {}, clientInfo: { name: 'test-client', version: '1.0.0' } })).result.protocolVersion;
  for (const version of LEGACY) assert.equal(await negotiate(version), version);
  // An older client than any revision, and a newer one than any.
  assert.equal(await negotiate('2024-10-07'), '2025-11-25');
  assert.equal(await negotiate('2099-01-01'), '2025-11-25');
  // 2026-07-28 has no initialize; a client that sends one all the same is offered the handshake it can have.
  assert.equal(await negotiate(MODERN), '2025-11-25');
  const bad = await server.request('initialize', { capabilities: {} });
  assert.equal(bad.error.code, -32602);
});

test('a client of the oldest revision can list and call tools', async (t) => {
  const server = start(t);
  await server.request('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'old', version: '0' } });
  server.write({ jsonrpc: '2.0', method: 'notifications/initialized' });
  const list = await server.request('tools/list');
  assert.deepEqual(list.result.tools.map((tool) => tool.name), TOOL_NAMES);
  assert.ok(!('ttlMs' in list.result));
  assert.match(server.textOf(await server.call('get_rules')), /^# zabi-components /);
});

test('a batch, which 2025-03-26 has, is answered with one array', async (t) => {
  const server = start(t);
  server.write([
    { jsonrpc: '2.0', id: 'a', method: 'ping' },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 'b', method: 'nope' },
  ]);
  const replies = JSON.parse(await server.nextLine());
  assert.deepEqual(replies.map((reply) => reply.id), ['a', 'b']);
  assert.deepEqual(replies[0].result, {});
  assert.equal(replies[1].error.code, -32601);
  server.write('[]\n');
  assert.equal(JSON.parse(await server.nextLine()).error.code, -32600);
});

/* ------------------------------------------------------------------ */
/* 2026-07-28: no handshake, the version on every request              */
/* ------------------------------------------------------------------ */

test('server/discover reports the versions, the capabilities and the server', async (t) => {
  const server = start(t);
  const { result } = await server.request('server/discover', { _meta: modernMeta() });
  assert.equal(result.resultType, 'complete');
  assert.deepEqual(result.supportedVersions, [MODERN, ...LEGACY]);
  assert.deepEqual(result.capabilities, { tools: {}, resources: {} });
  assert.equal(result._meta['io.modelcontextprotocol/serverInfo'].name, 'zabi-components');
  assert.equal(result._meta['io.modelcontextprotocol/serverInfo'].version, manifest.version);
  assert.ok(Number.isInteger(result.ttlMs) && result.ttlMs >= 0);
  assert.equal(result.cacheScope, 'public');
  assert.match(result.instructions, /get_component/);
});

test('requests of 2026-07-28 work with no handshake before them, and their results say so', async (t) => {
  const server = start(t);
  const list = await server.request('tools/list', { _meta: modernMeta() });
  assert.equal(list.result.resultType, 'complete');
  assert.deepEqual(list.result.tools.map((tool) => tool.name), TOOL_NAMES);
  assert.equal(list.result.cacheScope, 'public');
  assert.ok(list.result.ttlMs >= 0);
  assert.ok(list.result._meta['io.modelcontextprotocol/serverInfo']);

  const called = await server.request('tools/call', { name: 'get_component', arguments: { name: 'Button' }, _meta: modernMeta() });
  assert.equal(called.result.resultType, 'complete');
  assert.equal(called.result.isError, false);
  assert.ok(!('ttlMs' in called.result), 'a tool result carries no caching hint');
  assert.match(called.result.content[0].text, /^# Button\n/);

  const resources = await server.request('resources/list', { _meta: modernMeta() });
  assert.equal(resources.result.resultType, 'complete');
  assert.ok(resources.result.ttlMs >= 0);
  const read = await server.request('resources/read', { uri: 'zabi-components://docs/AGENTS.md', _meta: modernMeta() });
  assert.equal(read.result.cacheScope, 'public');
  assert.match(read.result.contents[0].text, /^# zabi-components /);
});

test('a version the server does not have is refused with the list of those it has', async (t) => {
  const server = start(t);
  for (const method of ['server/discover', 'tools/list', 'tools/call']) {
    const reply = await server.request(method, { _meta: modernMeta('2031-01-01') });
    assert.equal(reply.error.code, -32022, method);
    assert.deepEqual(reply.error.data, { supported: [MODERN, ...LEGACY], requested: '2031-01-01' });
  }
  // server/discover is not a method of the handshake versions.
  const old = await server.request('server/discover', { _meta: modernMeta('2025-11-25') });
  assert.equal(old.error.code, -32022);
});

test('a 2026-07-28 request without its required fields is -32602; ping is not a method of that version', async (t) => {
  const server = start(t);
  const bare = await server.request('server/discover');
  assert.equal(bare.error.code, -32602);
  assert.deepEqual(bare.error.data.supported, [MODERN, ...LEGACY]);
  const noCapabilities = await server.request('tools/list', { _meta: { 'io.modelcontextprotocol/protocolVersion': MODERN } });
  assert.equal(noCapabilities.error.code, -32602);
  const notAString = await server.request('tools/list', { _meta: { 'io.modelcontextprotocol/protocolVersion': 20260728 } });
  assert.equal(notAString.error.code, -32602);
  const ping = await server.request('ping', { _meta: modernMeta() });
  assert.equal(ping.error.code, -32601);
  const initialize = await server.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'c', version: '1' }, _meta: modernMeta() });
  assert.equal(initialize.result.protocolVersion, '2025-11-25', 'initialize is always the handshake');
});

test('subscriptions/listen is acknowledged with nothing agreed to: nothing here changes', async (t) => {
  const server = start(t);
  server.write({ jsonrpc: '2.0', id: 'sub-1', method: 'subscriptions/listen', params: { _meta: modernMeta(), notifications: { toolsListChanged: true } } });
  const acknowledged = JSON.parse(await server.nextLine());
  assert.equal(acknowledged.method, 'notifications/subscriptions/acknowledged');
  assert.ok(!('id' in acknowledged));
  assert.equal(acknowledged.params._meta['io.modelcontextprotocol/subscriptionId'], 'sub-1');
  assert.deepEqual(acknowledged.params.notifications, {});
  assert.equal((await server.request('tools/list', { _meta: modernMeta() })).result.tools.length, TOOL_NAMES.length);
});

/* ------------------------------------------------------------------ */
/* The tools                                                           */
/* ------------------------------------------------------------------ */

test('tools/list: five tools, each with a schema, a description and the read-only hint', async (t) => {
  const server = start(t);
  const { tools } = (await server.request('tools/list')).result;
  assert.deepEqual(tools.map((tool) => tool.name), TOOL_NAMES);
  for (const tool of tools) {
    assert.match(tool.name, /^[a-z_]+$/);
    assert.ok(tool.description.length > 80, `${tool.name} needs a description a model can choose by`);
    assert.ok(tool.title);
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.annotations.destructiveHint, false);
    assert.equal(tool.annotations.openWorldHint, false);
    assert.ok(!('run' in tool));
  }
  const schema = Object.fromEntries(tools.map((tool) => [tool.name, tool.inputSchema]));
  assert.deepEqual(Object.keys(schema.list_components.properties), ['query', 'category']);
  assert.ok(!schema.list_components.required);
  assert.deepEqual(schema.get_component.required, ['name']);
  assert.deepEqual(Object.keys(schema.get_guide.properties), ['name']);
  assert.ok(!schema.get_guide.required);
  assert.deepEqual(Object.keys(schema.search_docs.properties), ['query', 'limit']);
  assert.deepEqual(schema.search_docs.required, ['query']);
  assert.deepEqual(schema.get_rules.properties, {});
});

test('list_components lists every component of the catalog, and filters by words and by category', async (t) => {
  const server = start(t);
  const catalog = JSON.parse(fs.readFileSync(path.join(docsDir, 'catalog.json'), 'utf8'));
  const all = server.textOf(await server.call('list_components'));
  for (const component of catalog.components) assert.ok(all.includes(`- ${component.name}: `), `${component.name} is not listed`);
  assert.ok(all.startsWith(`zabi-components ${catalog.version}: ${catalog.components.length} of ${catalog.components.length} components.`));
  assert.match(all, /## atoms\n[\s\S]+## molecules\n[\s\S]+## organisms\n/);

  const sheets = server.textOf(await server.call('list_components', { query: 'bottom sheet' }));
  assert.match(sheets, /- BottomSheet: /);
  assert.doesNotMatch(sheets, /- Button: /);

  const atoms = server.textOf(await server.call('list_components', { category: 'Atoms' }));
  assert.match(atoms, /## atoms/);
  assert.doesNotMatch(atoms, /## molecules|## organisms/);
  const expected = catalog.components.filter((component) => component.layer === 'atoms').length;
  assert.equal(atoms.split('\n').filter((line) => line.startsWith('- ')).length, expected);

  const none = await server.call('list_components', { query: 'zzzqqq' });
  assert.equal(none.isError, false);
  assert.match(server.textOf(none), /^No component matches "zzzqqq"\./);
  const near = server.textOf(await server.call('list_components', { query: 'Buton' }));
  assert.match(near, /Closest names: Button/);

  const wrongCategory = await server.call('list_components', { category: 'widgets' });
  assert.equal(wrongCategory.isError, true);
  assert.match(server.textOf(wrongCategory), /Categories: atoms, molecules, organisms\./);
});

test('get_component returns the Markdown file of the component, by name in any letter case', async (t) => {
  const server = start(t);
  const onDisk = fs.readFileSync(path.join(docsDir, 'components', 'Button.md'), 'utf8');
  for (const name of ['Button', 'button', ' BUTTON ', 'Button.md', 'components/Button.md']) {
    const result = await server.call('get_component', { name });
    assert.equal(result.isError, false, name);
    assert.equal(server.textOf(result), onDisk, name);
  }
  assert.match(onDisk, /import \{ Button \} from "zabi-components";/);
  assert.match(onDisk, /\| Prop \| Type \| Default \| Bindable \| Description \|/);
  const sheet = server.textOf(await server.call('get_component', { name: 'bottom-sheet' }));
  assert.match(sheet, /^# BottomSheet\n/);
});

test('get_component: an unknown name is a tool error that names the closest components', async (t) => {
  const server = start(t);
  const typo = await server.call('get_component', { name: 'Buton' });
  assert.equal(typo.isError, true);
  assert.match(server.textOf(typo), /^No component named "Buton"\. Closest names: Button[,.]/);
  const partial = server.textOf(await server.call('get_component', { name: 'Sheet' }));
  assert.match(partial, /Closest names: .*BottomSheet/);
  const nothing = await server.call('get_component', { name: 'Zzzzqqqq' });
  assert.equal(nothing.isError, true);
  assert.equal(server.textOf(nothing), 'No component named "Zzzzqqqq". Call list_components for every name.');
  for (const args of [{}, { name: '' }, { name: '   ' }, undefined]) {
    const missing = await server.call('get_component', args);
    assert.equal(missing.isError, true);
    assert.match(server.textOf(missing), /^"name" is required/);
  }
  const wrongType = await server.call('get_component', { name: 7 });
  assert.equal(wrongType.isError, true);
  assert.equal(server.textOf(wrongType), '"name" must be a string.');
  // A name is looked up in the catalog and never used as a path.
  const escape = await server.call('get_component', { name: '../../package.json' });
  assert.equal(escape.isError, true);
});

test('get_guide lists the guides without a name and returns one with a name', async (t) => {
  const server = start(t);
  const guides = fs.readdirSync(path.join(docsDir, 'guides')).map((file) => file.replace(/\.md$/, ''));
  assert.ok(guides.includes('theming') && guides.includes('forms'));
  const list = server.textOf(await server.call('get_guide'));
  for (const name of guides) assert.match(list, new RegExp(`^- ${name}: .+$`, 'm'));
  assert.equal(server.textOf(await server.call('get_guide', {})), list);

  const theming = await server.call('get_guide', { name: 'theming' });
  assert.equal(theming.isError, false);
  assert.equal(server.textOf(theming), fs.readFileSync(path.join(docsDir, 'guides', 'theming.md'), 'utf8'));
  assert.match(server.textOf(theming), /role/i);
  assert.equal(server.textOf(await server.call('get_guide', { name: 'guides/Theming.md' })), server.textOf(theming));

  const unknown = await server.call('get_guide', { name: 'colours' });
  assert.equal(unknown.isError, true);
  assert.match(server.textOf(unknown), /^No guide named "colours"\. Guides:\n\n- /);
});

test('search_docs ranks pages by the words they have, and says how to open each hit', async (t) => {
  const server = start(t);
  const sheet = server.textOf(await server.call('search_docs', { query: 'bottom sheet' }));
  assert.match(sheet, /^\d+ results? for "bottom sheet" in zabi-components /);
  assert.match(sheet.split('\n')[2], /^1\. components\/BottomSheet\.md .*\(get_component "BottomSheet"\)$/);
  assert.match(sheet.split('\n')[3], /^ {3}\S/, 'a hit has an excerpt under it');

  const reason = server.textOf(await server.call('search_docs', { query: 'onclose reason' }));
  assert.match(reason, /guides\/overlays\.md.*\(get_guide "overlays"\)/);

  const rules = server.textOf(await server.call('search_docs', { query: 'tailwind-merge className', limit: 20 }));
  assert.match(rules, /AGENTS\.md.*\(get_rules\)/);
  assert.doesNotMatch(rules, /^\d+\. index\.md/m, 'the index is a list of everything and is left out of the search');

  const limited = server.textOf(await server.call('search_docs', { query: 'button', limit: 3 }));
  assert.equal(limited.split('\n').filter((line) => /^\d+\. /.test(line)).length, 3);
  const capped = server.textOf(await server.call('search_docs', { query: 'button', limit: 500 }));
  assert.equal(capped.split('\n').filter((line) => /^\d+\. /.test(line)).length, 20);
  const byDefault = server.textOf(await server.call('search_docs', { query: 'button' }));
  assert.equal(byDefault.split('\n').filter((line) => /^\d+\. /.test(line)).length, 8);
  for (const line of byDefault.split('\n')) assert.ok(line.length < 400, 'an excerpt is cut to a few lines');

  const nothing = await server.call('search_docs', { query: 'zzzqqqxxx' });
  assert.equal(nothing.isError, false);
  assert.match(server.textOf(nothing), /^Nothing in the docs matches "zzzqqqxxx"\./);
  for (const args of [{}, { query: '' }, { query: '?' }, { query: 'button', limit: 0 }, { query: 'button', limit: 2.5 }, { query: 'button', limit: 'many' }, { query: ['button'] }]) {
    assert.equal((await server.call('search_docs', args)).isError, true, JSON.stringify(args));
  }
});

test('get_rules returns AGENTS.md', async (t) => {
  const server = start(t);
  const rules = await server.call('get_rules');
  assert.equal(rules.isError, false);
  assert.equal(server.textOf(rules), fs.readFileSync(path.join(docsDir, 'AGENTS.md'), 'utf8'));
  assert.match(server.textOf(rules), /## House rules/);
  assert.equal(server.textOf(await server.call('get_rules', {})), server.textOf(rules));
});

/* ------------------------------------------------------------------ */
/* Resources                                                           */
/* ------------------------------------------------------------------ */

test('resources: every Markdown file of the docs folder is listed and can be read', async (t) => {
  const server = start(t);
  const { resources } = (await server.request('resources/list')).result;
  const onDisk = fs.readdirSync(docsDir, { recursive: true }).map((f) => f.split(path.sep).join('/')).filter((f) => f.endsWith('.md'));
  assert.deepEqual(resources.map((resource) => resource.name).sort(), onDisk.sort());
  for (const resource of resources) {
    assert.equal(resource.uri, `zabi-components://docs/${resource.name}`);
    assert.equal(resource.mimeType, 'text/markdown');
    assert.ok(resource.title);
  }
  assert.ok(resources.find((resource) => resource.name === 'components/Button.md').description.length > 10);

  const read = await server.request('resources/read', { uri: 'zabi-components://docs/components/Button.md' });
  assert.deepEqual(read.result.contents, [
    { uri: 'zabi-components://docs/components/Button.md', mimeType: 'text/markdown', text: fs.readFileSync(path.join(docsDir, 'components', 'Button.md'), 'utf8') },
  ]);
  assert.deepEqual((await server.request('resources/templates/list')).result, { resourceTemplates: [] });
});

test('resources/read: a uri that is not in the list is not found, whatever it points at', async (t) => {
  const server = start(t);
  for (const uri of [
    'zabi-components://docs/components/Nope.md',
    'zabi-components://docs/catalog.json',
    'zabi-components://docs/../../package.json',
    'zabi-components://docs/%2e%2e/%2e%2e/package.json',
    'file:///etc/passwd',
    '/etc/passwd',
    'zabi-components://docs/',
  ]) {
    const legacy = await server.request('resources/read', { uri });
    assert.equal(legacy.error.code, -32002, uri);
    assert.equal(legacy.error.message, 'Resource not found');
    const modern = await server.request('resources/read', { uri, _meta: modernMeta() });
    assert.equal(modern.error.code, -32602, uri);
  }
  assert.equal((await server.request('resources/read', {})).error.code, -32602);
});

/* ------------------------------------------------------------------ */
/* Errors of the protocol                                              */
/* ------------------------------------------------------------------ */

test('protocol errors carry the JSON-RPC codes', async (t) => {
  const server = start(t);
  assert.equal((await server.request('prompts/list')).error.code, -32601);
  assert.equal((await server.request('tools/nope')).error.code, -32601);
  const unknownTool = await server.request('tools/call', { name: 'delete_everything', arguments: {} });
  assert.equal(unknownTool.error.code, -32602);
  assert.equal(unknownTool.error.message, 'Unknown tool: delete_everything');
  assert.equal((await server.request('tools/call', {})).error.code, -32602);
  assert.equal((await server.request('tools/call', { name: 'get_rules', arguments: 'none' })).error.code, -32602);
  assert.equal((await server.request('tools/call', { name: 'get_rules', arguments: ['a'] })).error.code, -32602);

  const invalid = async (message) => {
    server.write(message);
    return JSON.parse(await server.nextLine());
  };
  for (const message of [
    { id: 1, method: 'ping' },
    { jsonrpc: '1.0', id: 1, method: 'ping' },
    { jsonrpc: '2.0', id: null, method: 'ping' },
    { jsonrpc: '2.0', id: 1.5, method: 'ping' },
    { jsonrpc: '2.0', id: {}, method: 'ping' },
    { jsonrpc: '2.0', id: 9 },
    '"just a string"\n',
    '42\n',
    'null\n',
  ]) {
    const reply = await invalid(message);
    assert.equal(reply.error.code, -32600, JSON.stringify(message));
  }
  assert.equal((await invalid({ jsonrpc: '2.0', id: 3, method: 'ping', params: [1] })).error.code, -32602);

  // A response is not something a client sends a server; it is dropped without an answer.
  server.write({ jsonrpc: '2.0', id: 77, result: {} });
  server.write({ jsonrpc: '2.0', id: 78, error: { code: -1, message: 'x' } });
  assert.deepEqual((await server.request('ping')).result, {});
});

test('a line that is not JSON is answered with -32700, and the server goes on', async (t) => {
  const server = start(t);
  for (const line of ['{"jsonrpc":"2.0","id":1,"method":"ping"', 'hello', '{', '{"jsonrpc":"2.0",}', '\u0000']) {
    server.write(`${line}\n`);
    const reply = JSON.parse(await server.nextLine());
    assert.equal(reply.jsonrpc, '2.0');
    assert.equal(reply.error.code, -32700, line);
    assert.match(reply.error.message, /^Parse error: /);
    assert.ok(!('id' in reply), 'the id of a line that could not be read is not known');
  }
  // Blank lines and Windows line ends are not messages and not errors.
  server.write('\n\r\n   \n');
  server.write('{"jsonrpc":"2.0","id":"crlf","method":"ping"}\r\n');
  assert.equal(JSON.parse(await server.nextLine()).id, 'crlf');
  assert.match(server.textOf(await server.call('get_rules')), /House rules/);
});

/* ------------------------------------------------------------------ */
/* The pipe                                                            */
/* ------------------------------------------------------------------ */

test('a message cut across writes is put together, and two in one write are both answered', async (t) => {
  const server = start(t);
  const message = JSON.stringify({ jsonrpc: '2.0', id: 'split', method: 'tools/call', params: { name: 'get_guide', arguments: { name: 'thémïng — 主题' } } });
  const bytes = Buffer.from(`${message}\n`);
  // Cut inside a multi-byte character.
  const cut = bytes.indexOf(Buffer.from('é')) + 1;
  server.child.stdin.write(bytes.subarray(0, cut));
  await new Promise((resolve) => setTimeout(resolve, 50));
  server.child.stdin.write(bytes.subarray(cut));
  const reply = JSON.parse(await server.nextLine());
  assert.equal(reply.id, 'split');
  assert.match(reply.result.content[0].text, /^No guide named "thémïng — 主题"\./);

  server.write('{"jsonrpc":"2.0","id":"one","method":"ping"}\n{"jsonrpc":"2.0","id":"two","method":"ping"}\n');
  assert.equal(JSON.parse(await server.nextLine()).id, 'one');
  assert.equal(JSON.parse(await server.nextLine()).id, 'two');
});

test('an answer of more than 1 MB is one valid line, and the server goes on after it', async (t) => {
  // Line breaks, quotes, a backslash, the two line separators JSON allows raw, and characters outside ASCII.
  const paragraph = 'A line with "quotes", a back\\slash, a tab\t, \u2028 and \u2029, ünïcödé, 日本語 and 🎉.\n\n```svelte\n<Button onclick={save}>Save</Button>\n```\n\n';
  const big = `# Big\n\n${paragraph.repeat(Math.ceil((1024 * 1024) / Buffer.byteLength(paragraph)) + 1)}`;
  assert.ok(Buffer.byteLength(big) > 1024 * 1024);
  const dir = docsFolder(t, {
    'AGENTS.md': '# Rules\n\n| File | What it holds |\n|---|---|\n| [guides/big.md](./guides/big.md) | A large guide |\n',
    'catalog.json': smallCatalog,
    'components/Thing.md': '# Thing\n\nA thing.\n',
    'guides/big.md': big,
  });
  const server = start(t, ['--docs', dir]);
  assert.equal(server.textOf(await server.call('get_guide')), 'Guides of zabi-components 0.0.1:\n\n- big: A large guide\n\nCall get_guide with one of these names.');

  server.write({ jsonrpc: '2.0', id: 'big', method: 'tools/call', params: { name: 'get_guide', arguments: { name: 'big' } } });
  const line = await server.nextLine();
  assert.ok(Buffer.byteLength(line) > 1024 * 1024, 'the answer is over 1 MB');
  assert.ok(!/[\n\r\u2028\u2029]/.test(line), 'a message has no line break in it, of any kind');
  const reply = JSON.parse(line);
  assert.equal(reply.id, 'big');
  assert.equal(reply.result.content[0].text, big);

  const resource = await server.request('resources/read', { uri: 'zabi-components://docs/guides/big.md' });
  assert.equal(resource.result.contents[0].text, big);
  assert.deepEqual((await server.request('ping')).result, {});
  assert.match(server.textOf(await server.call('search_docs', { query: 'quotes' })), /guides\/big\.md/);
  assert.match(server.textOf(await server.call('get_component', { name: 'thing' })), /^# Thing/);
  const status = await server.close();
  assert.equal(status.code, 0);
});

test('closing stdin stops the server with exit 0, after everything asked has been answered', async (t) => {
  const server = start(t);
  await server.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'c', version: '1' } });
  // Asked and closed at once: the answers are still written, the largest files included.
  const names = ['Button', 'Modal', 'Table', 'Select', 'Input'];
  for (const [index, name] of names.entries()) {
    server.write({ jsonrpc: '2.0', id: `c${index}`, method: 'tools/call', params: { name: 'get_component', arguments: { name } } });
  }
  // The last message has no line end; end of input ends it.
  server.child.stdin.write('{"jsonrpc":"2.0","id":"last","method":"ping"}');
  const status = await server.close();
  assert.equal(status.code, 0);
  assert.equal(status.signal, null);
  assert.equal(status.stderr, '', 'nothing is logged in a session without a fault');
  assert.equal(status.partial, '', 'the output ends with a line end');
  const replies = status.unread.map((line) => JSON.parse(line));
  assert.deepEqual(replies.map((reply) => reply.id), ['c0', 'c1', 'c2', 'c3', 'c4', 'last']);
  for (const [index, name] of names.entries()) assert.ok(replies[index].result.content[0].text.startsWith(`# ${name}\n`));
});

test('stdin closed before anything is sent: exit 0 and nothing written', () => {
  const result = run();
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});

test('nothing but protocol messages reaches stdout, whatever is sent', () => {
  const input = [
    '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"c","version":"1"}}}',
    '{"jsonrpc":"2.0","method":"notifications/initialized"}',
    'not json',
    '{"jsonrpc":"2.0","id":2,"method":"tools/list"}',
    '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_component","arguments":{"name":"Nope"}}}',
    '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"nope"}}',
    '{"jsonrpc":"2.0","id":5,"method":"resources/list"}',
    '',
  ].join('\n');
  const result = spawnSync(process.execPath, [cli], { encoding: 'utf8', input });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.ok(result.stdout.endsWith('\n'));
  const lines = result.stdout.slice(0, -1).split('\n');
  assert.equal(lines.length, 6);
  for (const line of lines) {
    const message = JSON.parse(line);
    assert.equal(message.jsonrpc, '2.0');
    assert.ok('result' in message || 'error' in message);
  }
});

/* ------------------------------------------------------------------ */
/* The docs that tell people how to start it                           */
/* ------------------------------------------------------------------ */

test('the docs start the server with the package named, never as a bare npx zabi-mcp', () => {
  // `npx zabi-mcp` in a project without zabi-components asks the registry for a package of that
  // name, and this command sits in an editor's configuration. RELEASING.md § 3, step 0.
  const files = ['README.md', 'CHANGELOG.md', 'src/lib/agent-docs/guides/entry.md', 'mcp/cli.js', 'docs/MIGRATING-10.md'];
  const command = ['-y', '-p', 'zabi-components', 'zabi-mcp'];
  let shown = 0;
  for (const file of files) {
    const text = fs.readFileSync(path.join(projectRoot, file), 'utf8');
    // npx, then options and package names only, then the command.
    for (const match of text.matchAll(/\bnpx((?:[ \t]+(?:-\S+|zabi-components\S*))*)[ \t]+zabi-mcp\b/g)) {
      assert.deepEqual([...match[1].trim().split(/\s+/).filter(Boolean), 'zabi-mcp'], command, `${file}: "${match[0]}" does not name the package`);
      shown += 1;
    }
    for (const match of text.matchAll(/"args":\s*\[([^\]]*)\]/g)) {
      if (!match[1].includes('zabi-mcp')) continue;
      assert.deepEqual(JSON.parse(`[${match[1]}]`), command, `${file}: ${match[0]}`);
      shown += 1;
    }
  }
  assert.ok(shown >= 6, `expected the command in the README, the changelog, AGENTS.md and --help; found it ${shown} times`);
  // The README's configuration blocks are JSON a reader pastes.
  const readme = fs.readFileSync(path.join(projectRoot, 'README.md'), 'utf8');
  const section = readme.slice(readme.indexOf('### MCP server'), readme.indexOf('The docs site serves the same content'));
  const blocks = [...section.matchAll(/```json\n([\s\S]*?)```/g)].map((match) => JSON.parse(match[1]));
  assert.equal(blocks.length, 2);
  for (const block of blocks) assert.deepEqual(block.mcpServers['zabi-components'].args, command);
  for (const name of TOOL_NAMES) assert.ok(section.includes(`\`${name}\``), `the README does not name ${name}`);
});
