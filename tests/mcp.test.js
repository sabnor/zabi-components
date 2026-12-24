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

/**
 * A project folder of its own, removed when the test ends: `files` under its root, by relative path.
 * A server started with `cwd` inside it sees what an app's coding agent would start it in.
 */
function projectFolder(t, files) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'zabi-mcp-project-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}
/** The files of an installed zabi-components at `version`, with docs that say which version they are. */
const installed = (version, prefix = '') => ({
  [`${prefix}node_modules/zabi-components/package.json`]: JSON.stringify({ name: 'zabi-components', version }),
  [`${prefix}node_modules/zabi-components/dist/docs/AGENTS.md`]: `# zabi-components ${version}\n\nThe rules of ${version}.\n`,
  [`${prefix}node_modules/zabi-components/dist/docs/components/Thing.md`]: `# Thing\n\nThe Thing of ${version}.\n`,
  [`${prefix}node_modules/zabi-components/dist/docs/catalog.json`]: JSON.stringify({
    name: 'zabi-components',
    version,
    components: [{ name: 'Thing', layer: 'atoms', description: 'A thing.', doc: 'components/Thing.md' }],
  }),
});

/** A running server and the client's side of the pipe. Stopped when the test ends. */
function start(t, args = [], options = {}) {
  const child = spawn(process.execPath, [cli, ...args], { stdio: ['pipe', 'pipe', 'pipe'], ...options });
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
  // One name for the server. A bin named after the package would make `npx zabi-components`
  // start it, and that name is then promised for the whole of 10.x.
  assert.deepEqual(Object.keys(manifest.bin).sort(), ['zabi-codemod', 'zabi-mcp', 'zabi-theme']);
  assert.ok(!('mcpName' in manifest), 'package.json has no mcpName: there is no MCP Registry entry');
  assert.ok(!fs.existsSync(path.join(projectRoot, 'server.json')), 'server.json is gone: no entry for the MCP Registry is kept');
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
/* Whose docs: the project's installed version, or the server's own    */
/* ------------------------------------------------------------------ */

const handshake = (server) => server.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test-client', version: '1.0.0' } });

test('started inside a project that has zabi-components installed, it serves the docs of that version', async (t) => {
  const project = projectFolder(t, { ...installed('10.4.2'), 'apps/web/src/routes/+page.svelte': '<h1>Hi</h1>\n' });
  // From the root of the project and from a folder deep inside it.
  for (const cwd of [project, path.join(project, 'apps', 'web', 'src', 'routes')]) {
    const server = start(t, [], { cwd });
    const { result } = await handshake(server);
    assert.equal(result.serverInfo.version, manifest.version, 'serverInfo.version is the server\'s own version');
    assert.equal(result.serverInfo.title, 'zabi-components 10.4.2 docs');
    assert.match(result.instructions, /^Documentation of zabi-components 10\.4\.2, the version installed in this project \(/);
    assert.ok(result.instructions.includes(path.join(project, 'node_modules', 'zabi-components')));
    assert.match(server.textOf(await server.call('get_rules')), /^# zabi-components 10\.4\.2\n/);
    assert.match(server.textOf(await server.call('get_component', { name: 'Thing' })), /The Thing of 10\.4\.2\./);
    assert.match(server.textOf(await server.call('list_components')), /^zabi-components 10\.4\.2: 1 of 1 components\./);
    const discovered = await server.request('server/discover', { _meta: modernMeta() });
    assert.match(discovered.result.instructions, /^Documentation of zabi-components 10\.4\.2, the version installed in this project/);
    assert.equal(discovered.result._meta['io.modelcontextprotocol/serverInfo'].title, 'zabi-components 10.4.2 docs');
  }
});

test('the nearest installed copy is the one: a workspace package before the root of the repository', async (t) => {
  const project = projectFolder(t, { ...installed('10.1.0'), ...installed('10.7.0', 'packages/app/'), 'packages/app/src/x.ts': '' });
  const inner = start(t, [], { cwd: path.join(project, 'packages', 'app', 'src') });
  assert.equal((await handshake(inner)).result.serverInfo.title, 'zabi-components 10.7.0 docs');
  const outer = start(t, [], { cwd: project });
  assert.equal((await handshake(outer)).result.serverInfo.title, 'zabi-components 10.1.0 docs');
});

test('the search stops at the project: the first folder with a package.json, and no copy above it is taken', async (t) => {
  // A copy above the project is somebody else's: a home folder's node_modules, another checkout around this one.
  const around = projectFolder(t, {
    ...installed('10.1.0'),
    'project/package.json': JSON.stringify({ name: 'an-app', private: true }),
    'project/src/routes/+page.svelte': '<h1>Hi</h1>\n',
  });
  for (const cwd of [path.join(around, 'project'), path.join(around, 'project', 'src', 'routes')]) {
    const server = start(t, [], { cwd });
    const { result } = await handshake(server);
    assert.equal(result.serverInfo.title, `zabi-components ${manifest.version} docs`, `from ${cwd}`);
    assert.match(result.instructions, /the version this server is part of: no zabi-components with docs is installed in /);
    assert.doesNotMatch(result.instructions, /10\.1\.0/);
  }
  // Above the project, the copy is the nearest one and is served.
  const outside = start(t, [], { cwd: around });
  assert.equal((await handshake(outside)).result.serverInfo.title, 'zabi-components 10.1.0 docs');

  // The folder with the package.json is still looked in: that is where an app's own copy is.
  const own = projectFolder(t, {
    ...installed('10.1.0'),
    ...installed('10.6.0', 'project/'),
    'project/package.json': JSON.stringify({ name: 'an-app', private: true }),
    'project/src/x.ts': '',
  });
  const inside = start(t, [], { cwd: path.join(own, 'project', 'src') });
  assert.equal((await handshake(inside)).result.serverInfo.title, 'zabi-components 10.6.0 docs');

  // A package.json that cannot be read as one is still the edge of a project.
  const odd = projectFolder(t, { ...installed('10.1.0'), 'project/package.json': 'not json', 'project/src/x.ts': '' });
  const third = start(t, [], { cwd: path.join(odd, 'project', 'src') });
  assert.equal((await handshake(third)).result.serverInfo.title, `zabi-components ${manifest.version} docs`);
});

test('in a git checkout the search goes up to the checkout\'s root, so a workspace package finds the hoisted copy', async (t) => {
  const repo = projectFolder(t, {
    ...installed('10.1.0'),
    'monorepo/.git/HEAD': 'ref: refs/heads/main\n',
    ...installed('10.5.0', 'monorepo/'),
    'monorepo/package.json': JSON.stringify({ name: 'root', private: true, workspaces: ['packages/*'] }),
    'monorepo/packages/app/package.json': JSON.stringify({ name: 'an-app', private: true }),
    'monorepo/packages/app/src/x.ts': '',
  });
  const inner = start(t, [], { cwd: path.join(repo, 'monorepo', 'packages', 'app', 'src') });
  assert.equal((await handshake(inner)).result.serverInfo.title, 'zabi-components 10.5.0 docs');

  // The checkout's root is the last folder looked in: the copy above it is not taken.
  const bare = projectFolder(t, {
    ...installed('10.1.0'),
    'monorepo/.git/HEAD': 'ref: refs/heads/main\n',
    'monorepo/packages/app/package.json': JSON.stringify({ name: 'an-app', private: true }),
    'monorepo/packages/app/src/x.ts': '',
  });
  const none = start(t, [], { cwd: path.join(bare, 'monorepo', 'packages', 'app', 'src') });
  assert.equal((await handshake(none)).result.serverInfo.title, `zabi-components ${manifest.version} docs`);
});

test('outside any project with the package, it serves its own docs and says so', async (t) => {
  const empty = projectFolder(t, { 'README.md': 'nothing here\n' });
  const server = start(t, [], { cwd: empty });
  const { result } = await handshake(server);
  assert.equal(result.serverInfo.title, `zabi-components ${manifest.version} docs`);
  assert.match(result.instructions, new RegExp(`^Documentation of zabi-components ${manifest.version.replaceAll('.', '\\.')}, the version this server is part of: no zabi-components with docs is installed in `));
  assert.ok(result.instructions.includes(empty));
  assert.match(server.textOf(await server.call('get_rules')), new RegExp(`^# zabi-components ${manifest.version.replaceAll('.', '\\.')}\\b`));
});

test('a folder named zabi-components that is another package, or a version without docs, is passed over', async (t) => {
  const other = projectFolder(t, {
    ...installed('10.4.2'),
    'node_modules/zabi-components/package.json': JSON.stringify({ name: 'not-zabi-components', version: '1.0.0' }),
  });
  const first = start(t, [], { cwd: other });
  assert.equal((await handshake(first)).result.serverInfo.title, `zabi-components ${manifest.version} docs`);

  // 9.x is installed: it carries no dist/docs. The server says whose docs these are, and that they are not the project's.
  const nine = projectFolder(t, { 'node_modules/zabi-components/package.json': JSON.stringify({ name: 'zabi-components', version: '9.2.0' }) });
  const second = start(t, [], { cwd: nine });
  const { result } = await handshake(second);
  assert.equal(result.serverInfo.title, `zabi-components ${manifest.version} docs`);
  assert.match(result.instructions, /This project has zabi-components 9\.2\.0 installed, which carries no docs: props and names may differ from what is installed\./);

  // Docs that cannot be served (no catalog) are passed over too, with a line on stderr.
  const broken = projectFolder(t, {
    'node_modules/zabi-components/package.json': JSON.stringify({ name: 'zabi-components', version: '10.9.9' }),
    'node_modules/zabi-components/dist/docs/AGENTS.md': '# Rules\n',
  });
  const third = start(t, [], { cwd: broken });
  assert.equal((await handshake(third)).result.serverInfo.title, `zabi-components ${manifest.version} docs`);
  assert.match(third.stderr(), /^zabi-mcp: the docs of the installed zabi-components cannot be served \(.*catalog\.json.*\); serving the server's own\.$/m);
});

test('--docs wins over an installed copy', async (t) => {
  const project = projectFolder(t, installed('10.4.2'));
  const dir = docsFolder(t, { 'AGENTS.md': '# Other rules\n', 'catalog.json': smallCatalog, 'components/Thing.md': '# Thing\n\nFrom --docs.\n' });
  const server = start(t, ['--docs', dir], { cwd: project });
  const { result } = await handshake(server);
  assert.equal(result.serverInfo.title, 'zabi-components 0.0.1 docs');
  assert.match(result.instructions, /^Documentation of zabi-components 0\.0\.1, from the folder given with --docs \(/);
  assert.equal(server.textOf(await server.call('get_rules')), '# Other rules\n');
});

test('--help says which docs it serves from the folder it is run in', (t) => {
  const help = (cwd, ...args) => spawnSync(process.execPath, [cli, ...args, '--help'], { encoding: 'utf8', input: '', cwd });
  const version = manifest.version.replaceAll('.', '\\.');

  const project = projectFolder(t, { ...installed('10.4.2'), 'package.json': JSON.stringify({ name: 'an-app' }), 'src/x.ts': '' });
  const inProject = help(path.join(project, 'src'));
  assert.equal(inProject.status, 0);
  assert.equal(inProject.stderr, '');
  assert.match(inProject.stdout, /\nStarted here, it serves\n {2}zabi-components 10\.4\.2, the version installed in this project \(.*node_modules[\\/]zabi-components\)\.\n/);

  const empty = projectFolder(t, { 'package.json': JSON.stringify({ name: 'an-app' }) });
  assert.match(help(empty).stdout, new RegExp(`\\nStarted here, it serves\\n {2}zabi-components ${version}, the version this server is part of: no zabi-components with docs is installed in `));

  const nine = projectFolder(t, { 'node_modules/zabi-components/package.json': JSON.stringify({ name: 'zabi-components', version: '9.2.0' }) });
  assert.match(help(nine).stdout, /Started here, it serves\n {2}zabi-components .* This project has zabi-components 9\.2\.0 installed, which carries no docs/);

  const dir = docsFolder(t, { 'AGENTS.md': '# Other rules\n', 'catalog.json': smallCatalog, 'components/Thing.md': '# Thing\n' });
  assert.match(help(project, '--docs', dir).stdout, /Started here, it serves\n {2}zabi-components 0\.0\.1, from the folder given with --docs \(/);
  // --help before --docs reads the folder too: the order of the flags does not change the answer.
  const before = spawnSync(process.execPath, [cli, '--help', '--docs', dir], { encoding: 'utf8', input: '', cwd: project });
  assert.match(before.stdout, /zabi-components 0\.0\.1, from the folder given with --docs \(/);

  // A folder that cannot be served: help is still help, exit 0, and says what is wrong.
  const broken = help(project, '--docs', path.join(project, 'nowhere'));
  assert.equal(broken.status, 0);
  assert.match(broken.stdout, /Started here, it serves\n {2}nothing: .*nowhere/);
  assert.match(broken.stdout, /Usage\n {2}zabi-mcp \[--docs <dir>\]/);
});

test('--help says whose docs are served, and where the search for an installed copy stops', () => {
  const { stdout } = run('--help');
  assert.match(stdout, /node_modules\/zabi-components/);
  assert.match(stdout, /the first folder that has a package\.json/);
  assert.match(stdout, /--docs <dir>/);
  assert.doesNotMatch(stdout, /npx -y zabi-components\b(?! zabi-mcp)/, '--help does not offer a bin named after the package');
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
  assert.deepEqual(Object.keys(schema.list_components.properties), ['query', 'layer']);
  assert.ok(!schema.list_components.required);
  assert.deepEqual(schema.get_component.required, ['name']);
  assert.deepEqual(Object.keys(schema.get_guide.properties), ['name']);
  assert.ok(!schema.get_guide.required);
  assert.deepEqual(Object.keys(schema.search_docs.properties), ['query', 'limit']);
  assert.deepEqual(schema.search_docs.required, ['query']);
  assert.deepEqual(schema.get_rules.properties, {});
});

test('list_components lists every component of the catalog, and filters by words and by layer', async (t) => {
  const server = start(t);
  const catalog = JSON.parse(fs.readFileSync(path.join(docsDir, 'catalog.json'), 'utf8'));
  const all = server.textOf(await server.call('list_components'));
  for (const component of catalog.components) assert.ok(all.includes(`- ${component.name}: `), `${component.name} is not listed`);
  assert.ok(all.startsWith(`zabi-components ${catalog.version}: ${catalog.components.length} of ${catalog.components.length} components.`));
  assert.match(all, /## atoms\n[\s\S]+## molecules\n[\s\S]+## organisms\n/);

  const sheets = server.textOf(await server.call('list_components', { query: 'bottom sheet' }));
  assert.match(sheets, /- BottomSheet: /);
  assert.doesNotMatch(sheets, /- Button: /);

  const atoms = server.textOf(await server.call('list_components', { layer: 'Atoms' }));
  assert.match(atoms, /## atoms/);
  assert.doesNotMatch(atoms, /## molecules|## organisms/);
  const expected = catalog.components.filter((component) => component.layer === 'atoms').length;
  assert.equal(atoms.split('\n').filter((line) => line.startsWith('- ')).length, expected);

  const none = await server.call('list_components', { query: 'zzzqqq' });
  assert.equal(none.isError, false);
  assert.match(server.textOf(none), /^No component matches "zzzqqq"\./);
  const near = server.textOf(await server.call('list_components', { query: 'Buton' }));
  assert.match(near, /Closest names: Button/);

  const wrongLayer = await server.call('list_components', { layer: 'widgets' });
  assert.equal(wrongLayer.isError, true);
  assert.equal(server.textOf(wrongLayer), 'No layer "widgets". Layers: atoms, molecules, organisms.');
  const inLayer = server.textOf(await server.call('list_components', { query: 'zzzqqq', layer: 'atoms' }));
  assert.match(inLayer, /^No component matches "zzzqqq" in atoms\./);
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

test('get_component: a component of the catalog whose file is missing says what to do next', async (t) => {
  const dir = docsFolder(t, { 'AGENTS.md': '# Rules\n', 'catalog.json': smallCatalog });
  const server = start(t, ['--docs', dir]);
  const result = await server.call('get_component', { name: 'thing' });
  assert.equal(result.isError, true);
  assert.equal(
    server.textOf(result),
    'The docs folder has no file for Thing (components/Thing.md). Call search_docs with the name, or check the folder given with --docs.',
  );
});

test('no tool description promises the installed version: the server may be serving its own docs', async (t) => {
  const server = start(t);
  const { tools } = (await server.request('tools/list')).result;
  for (const tool of tools) assert.doesNotMatch(tool.description, /\binstalled\b/, tool.name);
});

test('the descriptions that list the guides name form validation', async (t) => {
  const server = start(t);
  const { tools } = (await server.request('tools/list')).result;
  assert.match(tools.find((tool) => tool.name === 'get_guide').description, /form validation/);
  const { instructions } = (await server.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'c', version: '1' } })).result;
  assert.match(instructions, /form validation/);
  assert.ok(fs.existsSync(path.join(docsDir, 'guides', 'form-validation.md')), 'the guide the descriptions name is in dist/docs');
  assert.equal((await server.call('get_guide', { name: 'form-validation' })).isError, false);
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
  // An echoed name is cut: the answer to a request is not as long as the request.
  const longTool = await server.request('tools/call', { name: 'x'.repeat(5000), arguments: {} });
  assert.equal(longTool.error.message, `Unknown tool: ${'x'.repeat(80)}…`);
  const longMethod = await server.request(`tools/${'y'.repeat(5000)}`);
  assert.equal(longMethod.error.message, `Method not found: tools/${'y'.repeat(74)}…`);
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
    { jsonrpc: '2.0', id: null, method: 'tools/list', params: { _meta: modernMeta() } },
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

test('names that every object has are not methods and not tools, in either form of the protocol', async (t) => {
  const server = start(t);
  // A method table that is a plain object answers `constructor` with Object itself.
  const inherited = ['constructor', 'toString', '__proto__', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', '__defineGetter__'];
  for (const name of inherited) {
    const legacy = await server.request(name, {});
    assert.deepEqual(legacy.error, { code: -32601, message: `Method not found: ${name}` }, `${name}, handshake form`);
    assert.ok(!('result' in legacy));
    const modern = await server.request(name, { _meta: modernMeta() });
    assert.deepEqual(modern.error, { code: -32601, message: `Method not found: ${name}` }, `${name}, 2026-07-28`);
    assert.ok(!('result' in modern));

    for (const meta of [undefined, modernMeta()]) {
      const tool = await server.request('tools/call', { name, arguments: {}, ...(meta ? { _meta: meta } : {}) });
      assert.deepEqual(tool.error, { code: -32602, message: `Unknown tool: ${name}` }, `tool ${name}`);
      assert.ok(!('result' in tool));
    }
    // And they are not components, guides or resources either.
    const component = await server.call('get_component', { name });
    assert.equal(component.isError, true, `component ${name}`);
    const guide = await server.call('get_guide', { name });
    assert.equal(guide.isError, true, `guide ${name}`);
    const resource = await server.request('resources/read', { uri: `zabi-components://docs/${name}` });
    assert.equal(resource.error.code, -32002, `resource ${name}`);
  }
  // Arguments named like that are only arguments.
  const args = await server.call('get_component', JSON.parse('{"name":"Button","__proto__":{"name":"Modal"},"constructor":1}'));
  assert.match(server.textOf(args), /^# Button\n/);
  assert.deepEqual((await server.request('ping')).result, {});
});

test('an error with no id to answer to has no "id" at all, in both forms', async (t) => {
  // schema/2025-11-25/schema.ts and schema/2026-07-28/schema.ts of the specification:
  //   interface JSONRPCErrorResponse { jsonrpc; id?: RequestId; error }   with RequestId = string | number
  // so the member is left out. JSON-RPC 2.0 itself asks for `"id": null`, which no revision of MCP
  // allows; 2025-06-18 and earlier require an id (JSONRPCError.id: RequestId) and have no valid
  // form for this answer, and they get the same line.
  const server = start(t);
  const answer = async (line) => {
    server.write(line);
    return JSON.parse(await server.nextLine());
  };
  const cases = [
    ['{"jsonrpc":"2.0","id":1,"method":"ping"\n', -32700],
    ['{\n', -32700],
    [{ jsonrpc: '2.0', id: null, method: 'ping' }, -32600],
    [{ jsonrpc: '2.0', id: null, method: 'tools/list', params: { _meta: modernMeta() } }, -32600],
    [{ jsonrpc: '2.0', id: 1.5, method: 'tools/list', params: { _meta: modernMeta() } }, -32600],
    [{ jsonrpc: '2.0', id: [1], method: 'ping' }, -32600],
    [{ jsonrpc: '2.0', id: true }, -32600],
    ['[]\n', -32600],
    ['7\n', -32600],
  ];
  for (const [message, code] of cases) {
    const reply = await answer(message);
    assert.equal(reply.error.code, code, JSON.stringify(message));
    assert.deepEqual(Object.keys(reply).sort(), ['error', 'jsonrpc'], `${JSON.stringify(message)}: no "id" member, not even null`);
  }
  // Where the id can be used it is given back, also when the rest of the message cannot.
  for (const [message, id] of [
    [{ id: 41, method: 'ping' }, 41],
    [{ jsonrpc: '1.0', id: 'a', method: 'ping' }, 'a'],
    [{ jsonrpc: '2.0', id: 42 }, 42],
  ]) {
    const reply = await answer(message);
    assert.equal(reply.error.code, -32600);
    assert.equal(reply.id, id, JSON.stringify(message));
  }
});

test('ping is a method of the handshake versions only', async (t) => {
  // docs/specification/2026-07-28/changelog.mdx, item 5: "Remove `ping`, `logging/setLevel`, and
  // `notifications/roots/list_changed`" (SEP-2575); schema/2026-07-28/schema.ts has no PingRequest.
  // schema/2025-11-25/schema.ts and the three before it have `PingRequest { method: "ping" }`.
  const server = start(t);
  assert.deepEqual((await server.request('ping')).result, {});
  for (const version of LEGACY) {
    const reply = await server.request('ping', { _meta: { 'io.modelcontextprotocol/protocolVersion': version } });
    assert.deepEqual(reply.result, {}, version);
  }
  const modern = await server.request('ping', { _meta: modernMeta() });
  assert.deepEqual(modern.error, { code: -32601, message: 'Method not found: ping' });
});

test('a name or a query of any length is answered at once, and is not sent back whole', async (t) => {
  const server = start(t);
  const huge = 'Buton '.repeat(34_000); // about 200 000 characters
  assert.ok(huge.length > 200_000);
  const timed = async (name, args) => {
    const from = process.hrtime.bigint();
    const result = await server.call(name, args);
    return { result, text: server.textOf(result), ms: Number(process.hrtime.bigint() - from) / 1e6 };
  };
  for (const [name, args, key] of [
    ['get_component', { name: huge }, 'name'],
    ['get_guide', { name: huge }, 'name'],
    ['list_components', { query: huge }, 'query'],
    ['list_components', { layer: huge }, 'layer'],
    ['search_docs', { query: huge }, 'query'],
  ]) {
    const { result, text, ms } = await timed(name, args);
    assert.equal(result.isError, true, name);
    assert.equal(text, `"${key}" is ${huge.trim().length} characters long; the most is 200.`, name);
    assert.ok(ms < 1000, `${name} took ${Math.round(ms)} ms`);
  }
  // 200 characters is still a name, and what is sent back of it is its start.
  const atLimit = 'Q'.repeat(200);
  const unknown = await timed('get_component', { name: atLimit });
  assert.equal(unknown.text, `No component named "${'Q'.repeat(80)}…". Call list_components for every name.`);
  assert.ok(unknown.ms < 1000);
  const noGuide = await timed('get_guide', { name: atLimit });
  assert.ok(noGuide.text.startsWith(`No guide named "${'Q'.repeat(80)}…". Guides:`));
  const noMatch = await timed('list_components', { query: atLimit });
  assert.ok(noMatch.text.startsWith(`No component matches "${'Q'.repeat(80)}…".`));
  const noHit = await timed('search_docs', { query: atLimit });
  assert.ok(noHit.text.startsWith(`Nothing in the docs matches "${'Q'.repeat(80)}…".`));
  const noLayer = await timed('list_components', { layer: 'w'.repeat(200) });
  assert.ok(noLayer.text.startsWith(`No layer "${'w'.repeat(80)}…". Layers:`));

  // A resource address of that length is refused with its start.
  const resource = await server.request('resources/read', { uri: `zabi-components://docs/${huge}` });
  assert.equal(resource.error.code, -32002);
  assert.ok(JSON.stringify(resource).length < 400);
});

test('search_docs searches for the first 16 words of a query', async (t) => {
  const dir = docsFolder(t, {
    'AGENTS.md': '# Rules\n',
    'catalog.json': smallCatalog,
    'components/Thing.md': '# Thing\n\nseventeenthword only.\n',
    'guides/words.md': '# Words\n\nw01 w02 w03 w04 w05 w06 w07 w08 w09 w10 w11 w12 w13 w14 w15 w16\n',
  });
  const server = start(t, ['--docs', dir]);
  const sixteen = Array.from({ length: 16 }, (_, index) => `w${String(index + 1).padStart(2, '0')}`).join(' ');
  const text = server.textOf(await server.call('search_docs', { query: `${sixteen} seventeenthword` }));
  assert.match(text, /^1 result for /, 'the seventeenth word is not searched for, so the page that only has it is not a hit');
  assert.match(text, /guides\/words\.md/);
  assert.match(text, /Only the first 16 words were searched for\./);
  const few = server.textOf(await server.call('search_docs', { query: 'w01 seventeenthword' }));
  assert.match(few, /^2 results for /);
  assert.doesNotMatch(few, /first 16 words/);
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
