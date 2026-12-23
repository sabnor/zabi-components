import fs from 'fs';
import os from 'os';
import { findLucideBarrelImports } from './lucide-barrel.js';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { spawnSync } from 'child_process';
import { findDeadPackageLinks } from './check-package-links.js';
import {
  GENERATOR_FILES,
  THEME_DATA_FILE,
  buildThemeData,
  renderThemeData,
} from './build-create-theme.js';
import { CODEMOD_FILES } from './build-codemod.js';
import { MCP_FILES } from './build-mcp.js';
import { serverJsonProblems } from './sync-server-json.js';
import { componentSources } from './component-sources.js';
import { AGENT_DOCS_DIR, AGENT_DOCS_ENTRY, generateAgentDocs, listFiles } from './build-agent-docs.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.join(__dirname, '../dist');

// Required theme files that should be generated
const requiredThemeFiles = [
  'zabi-components-theme.css',
  'zabi-components-theme-only.css',
  'zabi-components-theme-dark.css',
  'zabi-components-theme-dark-only.css',
  // G8: the same two without the `@source` line and the scope, and the scope by itself.
  'zabi-components-theme-core.css',
  'zabi-components-theme-dark-core.css',
  'zabi-components-theme-scope.css'
];

// Required component files
const requiredComponentFiles = [
  'zabi-components.css',
  'zabi-components-colors.css',
  'index.js',
  'index.d.ts'
];

// Maximum reasonable file sizes (in bytes) - prevent empty or corrupted files
const maxFileSizes = {
  'zabi-components-theme.css': 50000, // ~50KB
  'zabi-components-theme-only.css': 50000,
  // The dark block is published twice: once for .dark / [data-theme="dark"]
  // and once for [data-theme="auto"] inside a media query.
  'zabi-components-theme-dark.css': 45000, // ~45KB
  'zabi-components-theme-dark-only.css': 45000,
  'zabi-components.css': 500000, // ~500KB
  'zabi-components-colors.css': 45000, // ~45KB (the dark tokens appear twice, as above)
  'index.js': 10000, // ~10KB
  'index.d.ts': 8000 // ~8KB (grew with the new Sidebar/Tabs/Select/Toggle props)
};

// Minimum file sizes (in bytes) - ensure files have content
const minFileSizes = {
  'zabi-components-theme.css': 1000,
  'zabi-components-theme-only.css': 1000,
  'zabi-components-theme-dark.css': 500,
  'zabi-components-theme-dark-only.css': 500,
  'zabi-components-theme-core.css': 1000,
  'zabi-components-theme-dark-core.css': 500,
  'zabi-components-theme-scope.css': 500,
  'zabi-components.css': 10000,
  'zabi-components-colors.css': 500,
  'index.js': 100,
  'index.d.ts': 100
};

function verifyFile(fileName, isRequired = true) {
  const filePath = path.join(distDir, fileName);
  
  if (!fs.existsSync(filePath)) {
    if (isRequired) {
      console.error(`❌ Required file missing: ${fileName}`);
      return false;
    } else {
      console.warn(`⚠️  Optional file missing: ${fileName}`);
      return true; // Optional files don't fail the build
    }
  }

  const stats = fs.statSync(filePath);
  const fileSize = stats.size;

  // Check minimum size
  if (minFileSizes[fileName] && fileSize < minFileSizes[fileName]) {
    console.error(`❌ File too small (may be empty): ${fileName} (${fileSize} bytes, expected at least ${minFileSizes[fileName]} bytes)`);
    return false;
  }

  // Check maximum size
  if (maxFileSizes[fileName] && fileSize > maxFileSizes[fileName]) {
    console.warn(`⚠️  File larger than expected: ${fileName} (${fileSize} bytes, expected at most ${maxFileSizes[fileName]} bytes)`);
    // Don't fail, just warn
  }

  // Basic content validation
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Check for CSS files
  if (fileName.endsWith('.css')) {
    // Check for basic CSS structure
    if (content.trim().length === 0) {
      console.error(`❌ CSS file is empty: ${fileName}`);
      return false;
    }
    
    // Check for @theme in theme files
    if (fileName.includes('theme') && !fileName.includes('dark') && !fileName.includes('scope')) {
      if (!content.includes('@theme')) {
        console.error(`❌ Theme file missing @theme block: ${fileName}`);
        return false;
      }
    }
    
    // Check for .dark in dark theme files
    if (fileName.includes('dark')) {
      if (!content.includes('.dark')) {
        console.error(`❌ Dark theme file missing .dark class: ${fileName}`);
        return false;
      }
    }
  }

  // Check for JS/TS files
  if (fileName.endsWith('.js') || fileName.endsWith('.d.ts')) {
    if (content.trim().length === 0) {
      console.error(`❌ File is empty: ${fileName}`);
      return false;
    }
  }

  console.log(`✓ ${fileName} verified (${(fileSize / 1024).toFixed(2)} KB)`);
  return true;
}

/**
 * The theme generator: `zabi-components/create-theme` and the `zabi-theme` bin.
 *
 * It has to run from dist/ under plain Node, so it is run here, not only
 * looked for. Its default-theme data is rebuilt from src/app.css and the
 * contrast pair list and compared with what is in dist: a generator checking
 * an app's brand against an older theme would report the wrong contrast.
 */
function verifyThemeGenerator() {
  const dir = path.join(distDir, 'create-theme');
  let ok = true;
  const fail = (message) => {
    console.error(`❌ ${message}`);
    ok = false;
  };

  for (const file of [...GENERATOR_FILES, THEME_DATA_FILE]) {
    if (!fs.existsSync(path.join(dir, file))) fail(`Theme generator file missing: create-theme/${file}`);
  }
  if (!ok) return false;

  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  const bin = packageJson.bin?.['zabi-theme'];
  const cli = path.join(dir, 'cli.js');
  if (!bin || path.resolve(__dirname, '..', bin) !== cli) {
    fail(`package.json bin "zabi-theme" must point at ./dist/create-theme/cli.js (found ${bin})`);
  }
  if (!fs.readFileSync(cli, 'utf8').startsWith('#!/usr/bin/env node')) fail('create-theme/cli.js has no node shebang');
  for (const subpath of ['./create-theme', './color']) {
    if (!packageJson.exports?.[subpath]) fail(`Missing export in package.json: ${subpath}`);
  }
  if (!packageJson.dependencies?.culori) {
    fail('culori must be a dependency, not a devDependency: the published theme generator imports it at runtime');
  }

  const expected = renderThemeData(buildThemeData());
  if (fs.readFileSync(path.join(dir, THEME_DATA_FILE), 'utf8') !== expected) {
    fail('create-theme/theme-data.js is stale: it differs from src/app.css + scripts/contrast-pairs.js. Run npm run build:create-theme.');
  }

  const run = spawnSync(process.execPath, [cli, '--brand', '#0026EA', '--strict'], { encoding: 'utf8' });
  if (run.status !== 0) {
    fail(`zabi-theme --brand "#0026EA" --strict exited ${run.status}:\n${run.stderr}`);
  } else if (!/--zabi-brand-600:\s*#[0-9a-f]{6};/.test(run.stdout)) {
    fail('zabi-theme ran but printed no --zabi-brand-600 declaration');
  }

  // The colour helpers are their own subpath and are imported by name from the
  // generator too: both must load from dist, and give the same ramp.
  const colour = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import * as c from ${JSON.stringify(pathToFileURL(path.join(dir, 'color.js')).href)};` +
        `import { createTheme, generateBrandRamp } from ${JSON.stringify(pathToFileURL(path.join(dir, 'index.js')).href)};` +
        "const names = ['generateBrandRamp', 'closestStep', 'getContrastRatio', 'readableOn', 'meetsAA'];" +
        "if (names.some((n) => typeof c[n] !== 'function')) throw new Error('color.js is missing an export');" +
        "if (generateBrandRamp !== c.generateBrandRamp) throw new Error('index.js does not re-export color.js');" +
        "if (c.generateBrandRamp('#0026EA')[600] !== createTheme({ brand: '#0026EA' }).tokens['--zabi-brand-600']) throw new Error('generateBrandRamp differs from createTheme');",
    ],
    { encoding: 'utf8' },
  );
  if (colour.status !== 0) fail(`create-theme/color.js did not load or disagrees with createTheme:\n${colour.stderr}`);

  if (ok) console.log('✓ Theme generator verified (files, bin, fresh theme data, runs from dist)');
  return ok;
}

/**
 * The codemods: the `zabi-codemod` bin. Like the theme generator it runs from
 * dist/ under plain Node in an app's project, so it is run here from dist,
 * on a file with one prop to rename.
 */
function verifyCodemod() {
  const dir = path.join(distDir, 'codemod');
  let ok = true;
  const fail = (message) => {
    console.error(`❌ ${message}`);
    ok = false;
  };

  for (const file of CODEMOD_FILES) {
    if (!fs.existsSync(path.join(dir, file))) fail(`Codemod file missing: codemod/${file}`);
  }
  if (!ok) return false;

  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  const bin = packageJson.bin?.['zabi-codemod'];
  const cli = path.join(dir, 'cli.js');
  if (!bin || path.resolve(__dirname, '..', bin) !== cli) {
    fail(`package.json bin "zabi-codemod" must point at ./dist/codemod/cli.js (found ${bin})`);
  }
  if (!fs.readFileSync(cli, 'utf8').startsWith('#!/usr/bin/env node')) fail('codemod/cli.js has no node shebang');
  if (!packageJson.peerDependencies?.svelte || packageJson.peerDependenciesMeta?.svelte?.optional !== false) {
    fail('svelte must be a required peer dependency: the published codemod parses with svelte/compiler');
  }

  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'zabi-codemod-verify-'));
  try {
    const file = path.join(scratch, 'Page.svelte');
    fs.writeFileSync(file, "<script>\n  import { Modal } from 'zabi-components';\n</script>\n\n<Modal isOpen />\n");
    const check = spawnSync(process.execPath, [cli, 'v10', scratch, '--check'], { encoding: 'utf8' });
    if (check.status !== 1) fail(`zabi-codemod v10 --check exited ${check.status} with a rename pending (expected 1):\n${check.stderr}`);
    const run = spawnSync(process.execPath, [cli, 'v10', scratch], { encoding: 'utf8' });
    if (run.status !== 0) fail(`zabi-codemod v10 exited ${run.status}:\n${run.stderr}`);
    else if (!fs.readFileSync(file, 'utf8').includes('<Modal open />')) fail('zabi-codemod v10 ran but did not rewrite isOpen to open');
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }

  if (ok) console.log('✓ Codemod verified (files, bin, runs from dist)');
  return ok;
}

/**
 * The MCP server: the `zabi-mcp` bin. It runs from dist/ under plain Node and
 * answers from dist/docs, so it is started here from dist and asked for one
 * component over its stdin. Call this after the docs have been verified.
 *
 * server.json, which the MCP Registry is given, has to name this version.
 */
function verifyMcp() {
  const dir = path.join(distDir, 'mcp');
  let ok = true;
  const fail = (message) => {
    console.error(`❌ ${message}`);
    ok = false;
  };

  for (const file of MCP_FILES) {
    if (!fs.existsSync(path.join(dir, file))) fail(`MCP server file missing: mcp/${file}`);
  }
  if (!ok) return false;

  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  const cli = path.join(dir, 'cli.js');
  // `zabi-components` as well: npx finds a bin by the package's name, and that is what a client reading server.json runs.
  for (const name of ['zabi-mcp', packageJson.name]) {
    const bin = packageJson.bin?.[name];
    if (!bin || path.resolve(__dirname, '..', bin) !== cli) fail(`package.json bin "${name}" must point at ./dist/mcp/cli.js (found ${bin})`);
  }
  if (!fs.readFileSync(cli, 'utf8').startsWith('#!/usr/bin/env node')) fail('mcp/cli.js has no node shebang');
  for (const problem of serverJsonProblems(packageJson)) fail(`${problem}. Run node scripts/sync-server-json.js.`);

  const input = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'verify-build', version: '0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_component', arguments: { name: 'Button' } } },
  ]
    .map((message) => JSON.stringify(message))
    .join('\n');
  const run = spawnSync(process.execPath, [cli], { encoding: 'utf8', input: `${input}\n` });
  if (run.status !== 0) fail(`zabi-mcp exited ${run.status}:\n${run.stderr}`);
  else {
    try {
      const [initialized, called] = run.stdout.trim().split('\n').map((line) => JSON.parse(line));
      if (initialized.result?.serverInfo?.version !== packageJson.version) fail(`zabi-mcp says it is ${initialized.result?.serverInfo?.version}, package.json is ${packageJson.version}`);
      if (!called.result?.content?.[0]?.text?.startsWith('# Button')) fail('zabi-mcp get_component "Button" did not return the Button docs');
    } catch (error) {
      fail(`zabi-mcp wrote something that is not a protocol message: ${error.message}`);
    }
  }

  if (ok) console.log('✓ MCP server verified (files, bins, server.json, answers from dist)');
  return ok;
}

/**
 * The documentation for coding agents: dist/docs.
 *
 * It is generated, and it states a version, so what is in dist has to be what
 * the generator writes from this checkout: the same files with the same bytes.
 * A file left from an earlier build (a component since removed) fails too,
 * since an agent would read it as part of this version.
 */
async function verifyAgentDocs() {
  const dir = path.join(__dirname, '..', AGENT_DOCS_DIR);
  let ok = true;
  const fail = (message) => {
    console.error(`❌ ${message}`);
    ok = false;
  };

  const expected = await generateAgentDocs();
  const expectedNames = Object.keys(expected).sort();
  const found = listFiles(dir).sort();
  if (found.length === 0) {
    fail(`${AGENT_DOCS_DIR} is missing. Run node scripts/build-agent-docs.js.`);
    return false;
  }

  const missing = expectedNames.filter((name) => !found.includes(name));
  const extra = found.filter((name) => !expectedNames.includes(name));
  const stale = expectedNames.filter(
    (name) => found.includes(name) && fs.readFileSync(path.join(dir, name), 'utf8') !== expected[name],
  );
  if (missing.length > 0) fail(`${AGENT_DOCS_DIR} lacks ${missing.length} file(s): ${missing.slice(0, 5).join(', ')}`);
  if (extra.length > 0) fail(`${AGENT_DOCS_DIR} has ${extra.length} file(s) the generator does not write: ${extra.slice(0, 5).join(', ')}`);
  if (stale.length > 0) fail(`${AGENT_DOCS_DIR} is stale in ${stale.length} file(s): ${stale.slice(0, 5).join(', ')}. Run node scripts/build-agent-docs.js.`);

  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  if (!expectedNames.includes(AGENT_DOCS_ENTRY)) fail(`The generator writes no ${AGENT_DOCS_ENTRY}`);
  if (packageJson.exports?.['./catalog.json'] !== `./${AGENT_DOCS_DIR}/catalog.json`) {
    fail(`package.json export "./catalog.json" must point at ./${AGENT_DOCS_DIR}/catalog.json`);
  }
  if (ok) {
    const catalog = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json'), 'utf8'));
    if (catalog.version !== packageJson.version) {
      fail(`catalog.json is for ${catalog.version}, package.json is ${packageJson.version}`);
    }
    const componentFiles = expectedNames.filter((name) => name.startsWith('components/'));
    if (catalog.components.length !== componentFiles.length) {
      fail(`catalog.json has ${catalog.components.length} components, ${AGENT_DOCS_DIR}/components has ${componentFiles.length} files`);
    }
    if (ok) {
      console.log(`✓ ${AGENT_DOCS_DIR} matches the generator (${expectedNames.length} files, ${componentFiles.length} components, version ${catalog.version})`);
    }
  }
  return ok;
}

function verifyPackageExports() {
  const packageJsonPath = path.join(__dirname, '../package.json');
  const docsPath = path.join(__dirname, '../docs/theme-imports.md');
  if (!fs.existsSync(packageJsonPath)) {
    console.error('❌ package.json not found');
    return false;
  }
  if (!fs.existsSync(docsPath)) {
    console.error('❌ docs/theme-imports.md not found');
    return false;
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const exports = packageJson.exports || {};
  const docsContent = fs.readFileSync(docsPath, 'utf8');

  // Canonical export paths that must exist.
  const requiredExports = [
    './theme',
    './theme-only',
    './theme-dark',
    './theme-dark-only',
    './theme-core',
    './theme-dark-core',
    './theme-scope',
    './source/*',
    './colors',
    './css'
  ];

  let allExportsValid = true;
  for (const exportPath of requiredExports) {
    if (!exports[exportPath]) {
      console.error(`❌ Missing export in package.json: ${exportPath}`);
      allExportsValid = false;
    } else if (exportPath.includes('*')) {
      // A pattern: its files are checked one by one in verifySourceFiles.
      if (exports[exportPath] !== './dist/source/*.css') {
        console.error(`❌ Export ${exportPath} must point at ./dist/source/*.css (found ${exports[exportPath]})`);
        allExportsValid = false;
      }
    } else {
      const exportFile = exports[exportPath].replace('./dist/', '');
      if (!fs.existsSync(path.join(distDir, exportFile))) {
        console.error(`❌ Export points to non-existent file: ${exportPath} -> ${exports[exportPath]}`);
        allExportsValid = false;
      }
    }
  }

  // Validate every exported CSS path exists and is documented.
  const cssExportEntries = Object.entries(exports).filter(([, target]) =>
    typeof target === 'string' && target.endsWith('.css'),
  );
  if (cssExportEntries.length === 0) {
    console.error('❌ No CSS exports found in package.json');
    allExportsValid = false;
  }
  for (const [exportPath, targetPath] of cssExportEntries) {
    const distRelative = targetPath.replace('./dist/', '');
    const outputPath = path.join(distDir, distRelative);
    if (!exportPath.includes('*') && !fs.existsSync(outputPath)) {
      console.error(`❌ CSS export points to missing file: ${exportPath} -> ${targetPath}`);
      allExportsValid = false;
    }
    const documented =
      docsContent.includes(`\`${exportPath.replace('./', 'zabi-components/')}\``) ||
      docsContent.includes(`\`${targetPath}\``) ||
      docsContent.includes(`\`${distRelative}\``);
    if (!documented) {
      console.error(`❌ CSS export is not documented in docs/theme-imports.md: ${exportPath}`);
      allExportsValid = false;
    }
  }

  // Validate every non-CSS export condition resolves to a built file (never raw .ts sources).
  for (const [exportPath, target] of Object.entries(exports)) {
    if (typeof target !== 'object' || target === null) continue;
    for (const [condition, targetPath] of Object.entries(target)) {
      const resolved = path.join(__dirname, '..', targetPath);
      if (!fs.existsSync(resolved)) {
        console.error(`❌ Export points to missing file: ${exportPath} [${condition}] -> ${targetPath}`);
        allExportsValid = false;
      }
      if (targetPath.endsWith('.ts') && !targetPath.endsWith('.d.ts')) {
        console.error(`❌ Export points to raw TypeScript source: ${exportPath} [${condition}] -> ${targetPath}`);
        allExportsValid = false;
      }
    }
  }

  if (allExportsValid) {
    console.log('✓ Package exports verified');
  }

  return allExportsValid;
}

/**
 * dist/source/<Name>.css (G8): one per exported component and one per layer, each a list
 * of `@source` lines. A line that names a file dist/ does not have would make
 * Tailwind skip that file's classes without a word, so every line is followed.
 */
function verifySourceFiles() {
  const sourceDir = path.join(distDir, 'source');
  if (!fs.existsSync(sourceDir)) {
    console.error('❌ dist/source is missing (scripts/build-css.js writes it)');
    return false;
  }
  let ok = true;
  const files = fs.readdirSync(sourceDir).filter((name) => name.endsWith('.css'));
  const names = new Set(files.map((name) => name.slice(0, -'.css'.length)));
  // One per exported component and per layer, and none for a file the
  // components only use between themselves: `source/<Name>` is a public path.
  const sources = componentSources();
  for (const name of [...Object.keys(sources.components), ...Object.keys(sources.layers), ...Object.keys(sources.helpers)]) {
    if (!names.has(name)) {
      console.error(`❌ dist/source/${name}.css is missing`);
      ok = false;
    }
  }
  for (const name of Object.keys(sources.internal)) {
    if (names.has(name)) {
      console.error(`❌ dist/source/${name}.css exists, and ${name} is not exported: it would be a public import path`);
      ok = false;
    }
  }
  for (const file of files) {
    const lines = fs.readFileSync(path.join(sourceDir, file), 'utf8').split('\n').filter((line) => line.startsWith('@source'));
    if (lines.length === 0) {
      console.error(`❌ dist/source/${file} has no @source line`);
      ok = false;
    }
    for (const line of lines) {
      const target = /^@source "(\.\.\/[^"*]+)";$/.exec(line)?.[1];
      if (!target || !fs.existsSync(path.join(sourceDir, target))) {
        console.error(`❌ dist/source/${file}: ${line} does not name a file in dist/`);
        ok = false;
      }
    }
  }
  if (ok) console.log(`✓ Source files verified (${files.length} files, every @source line names a file in dist/)`);
  return ok;
}

/** Ensure shared util imports resolve under dist/util (not above dist/). */
function verifyPackagedSvelteImports() {
  const badRoutesLib = '../../routes/lib/';
  const utilLibRoot = path.join(distDir, 'util');
  const roots = ['atoms', 'molecules', 'organisms'].map((sub) =>
    path.join(distDir, sub),
  );
  const staleRoutesLib = [];
  const brokenResolve = [];

  const utilImportRe = /from\s+['"]((?:\.\.\/)+)(util\/[^'"]+)['"]/g;

  function resolveSpec(filePath, spec) {
    return path.normalize(path.join(path.dirname(filePath), spec));
  }

  function targetExists(resolved) {
    if (fs.existsSync(resolved)) return true;
    if (resolved.endsWith('.js')) {
      const ts = resolved.slice(0, -3) + '.ts';
      if (fs.existsSync(ts)) return true;
    }
    return false;
  }

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (name.endsWith('.svelte')) {
        const text = fs.readFileSync(full, 'utf8');
        if (text.includes(badRoutesLib)) {
          staleRoutesLib.push(path.relative(distDir, full));
        }
        utilImportRe.lastIndex = 0;
        let m;
        while ((m = utilImportRe.exec(text)) !== null) {
          const spec = m[1] + m[2];
          const resolved = resolveSpec(full, spec);
          if (!resolved.startsWith(utilLibRoot + path.sep) && resolved !== utilLibRoot) {
            brokenResolve.push({
              file: path.relative(distDir, full),
              spec,
              resolved,
            });
          } else if (!targetExists(resolved)) {
            brokenResolve.push({
              file: path.relative(distDir, full),
              spec,
              resolved,
              missing: true,
            });
          }
        }
      }
    }
  }

  for (const root of roots) {
    walk(root);
  }

  if (staleRoutesLib.length > 0) {
    console.error(
      `❌ Packaged Svelte still contains "${badRoutesLib}" (stale routes/lib import):`,
    );
    for (const f of staleRoutesLib) {
      console.error(`   - ${f}`);
    }
  }
  if (brokenResolve.length > 0) {
    console.error('❌ util/ import does not resolve under dist/util:');
    for (const row of brokenResolve) {
      console.error(
        `   - ${row.file}: "${row.spec}" -> ${row.resolved}${row.missing ? ' (missing file)' : ''}`,
      );
    }
  }

  if (staleRoutesLib.length > 0 || brokenResolve.length > 0) {
    return false;
  }
  console.log('✓ Packaged Svelte util/ imports verified');
  return true;
}

const typesLibRoot = path.join(distDir, 'types');

/** Ensure types/ imports from packaged .svelte resolve under dist/types (never above dist/). */
function verifyPackagedTypesImports() {
  const roots = ['atoms', 'molecules', 'organisms'].map((sub) =>
    path.join(distDir, sub),
  );
  const badParentTypes = [];
  const brokenResolve = [];
  /** `from '...'` with relative path containing types/ */
  const typesImportRe =
    /from\s+['"]((?:\.\.\/)+)(types\/[^'"]+)['"]/g;

  function resolveSpec(filePath, spec) {
    return path.normalize(path.join(path.dirname(filePath), spec));
  }

  function targetExists(resolved) {
    if (fs.existsSync(resolved)) return true;
    if (resolved.endsWith('.js')) {
      const ts = resolved.slice(0, -3) + '.ts';
      if (fs.existsSync(ts)) return true;
    }
    if (!resolved.match(/\.[jt]s$/)) {
      if (fs.existsSync(resolved + '.ts')) return true;
      if (fs.existsSync(resolved + '.js')) return true;
    }
    return false;
  }

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (name.endsWith('.svelte')) {
        const text = fs.readFileSync(full, 'utf8');
        if (text.includes("../../types") || text.includes("../../types/")) {
          badParentTypes.push(path.relative(distDir, full));
        }
        typesImportRe.lastIndex = 0;
        let m;
        while ((m = typesImportRe.exec(text)) !== null) {
          const spec = m[1] + m[2];
          const resolved = resolveSpec(full, spec);
          if (
            !resolved.startsWith(typesLibRoot + path.sep) &&
            resolved !== typesLibRoot
          ) {
            brokenResolve.push({
              file: path.relative(distDir, full),
              spec,
              resolved,
            });
          } else if (!targetExists(resolved)) {
            brokenResolve.push({
              file: path.relative(distDir, full),
              spec,
              resolved,
              missing: true,
            });
          }
        }
      }
    }
  }

  for (const root of roots) {
    walk(root);
  }

  if (badParentTypes.length > 0) {
    console.error(
      '❌ Packaged Svelte must not import shared types via "../../types" (escapes dist/):',
    );
    for (const f of badParentTypes) {
      console.error(`   - ${f}`);
    }
  }
  if (brokenResolve.length > 0) {
    console.error('❌ types/ import does not resolve under dist/types:');
    for (const row of brokenResolve) {
      console.error(
        `   - ${row.file}: "${row.spec}" -> ${row.resolved}${row.missing ? ' (missing file)' : ''}`,
      );
    }
  }

  if (badParentTypes.length > 0 || brokenResolve.length > 0) {
    return false;
  }
  console.log('✓ Packaged Svelte types/ imports verified');
  return true;
}

async function verifyBuild() {
  console.log('🔍 Verifying build output...\n');

  let allValid = true;

  // Verify theme files
  console.log('📦 Verifying theme files...');
  for (const file of requiredThemeFiles) {
    const isValid = verifyFile(file, true);
    if (!isValid) {
      allValid = false;
    }
  }

  // Verify component files
  console.log('\n📦 Verifying component files...');
  for (const file of requiredComponentFiles) {
    const isValid = verifyFile(file, true);
    if (!isValid) {
      allValid = false;
    }
  }

  console.log('\n🎨 Verifying theme generator...');
  if (!verifyThemeGenerator()) {
    allValid = false;
  }

  console.log('\n🔁 Verifying codemod...');
  if (!verifyCodemod()) {
    allValid = false;
  }

  // Verify package exports
  console.log('\n📦 Verifying package exports...');
  const exportsValid = verifyPackageExports();
  if (!exportsValid) {
    allValid = false;
  }

  console.log('\n📦 Verifying packaged component imports...');
  const importsValid = verifyPackagedSvelteImports();
  if (!importsValid) {
    allValid = false;
  }

  const typesImportsValid = verifyPackagedTypesImports();
  if (!typesImportsValid) {
    allValid = false;
  }

  // What is published must not reach the `@lucide/svelte` barrel either: an
  // app's bundler reads dist/, not src/.
  const barrelImports = findLucideBarrelImports(distDir, ['.svelte', '.js', '.d.ts']);
  if (barrelImports.length > 0) {
    console.error('❌ dist imports icons from the @lucide/svelte barrel:');
    barrelImports.forEach((where) => console.error(`   - ${where}`));
    allValid = false;
  } else {
    console.log('✓ Packaged files import icons per file, not from the @lucide/svelte barrel');
  }

  console.log('\n📦 Verifying links in the published documents...');
  const { dead, documents } = findDeadPackageLinks();
  if (dead.length > 0) {
    console.error('❌ A published document links to a file that is not in the package:');
    dead.forEach((where) => console.error(`   - ${where}`));
    console.error('   Add the file to "files" in package.json, or link to it in the repository.');
    allValid = false;
  } else {
    console.log(`✓ Relative links in ${documents.join(', ')} all lead to packaged files`);
  }

  console.log('\n📦 Verifying the per-component source files...');
  if (!verifySourceFiles()) {
    allValid = false;
  }

  console.log('\n📦 Verifying the documentation for coding agents...');
  if (!(await verifyAgentDocs())) {
    allValid = false;
  }

  console.log('\n🔌 Verifying MCP server...');
  if (!verifyMcp()) {
    allValid = false;
  }

  console.log('\n📦 Verifying dist/components/types runtime modules...');
  const componentsTypesDir = path.join(distDir, 'components', 'types');
  const requiredComponentsTypesJs = ['page.types.js', 'variants.js'];
  for (const name of requiredComponentsTypesJs) {
    const p = path.join(componentsTypesDir, name);
    if (!fs.existsSync(p)) {
      console.error(`❌ Missing ${path.relative(distDir, p)} (needed for zabi-components/types re-exports)`);
      allValid = false;
    } else {
      const st = fs.statSync(p);
      if (st.size === 0) {
        console.error(`❌ Empty file: ${path.relative(distDir, p)}`);
        allValid = false;
      } else {
        console.log(`✓ ${path.relative(distDir, p)} (${(st.size / 1024).toFixed(2)} KB)`);
      }
    }
  }

  const typesVariantsShim = path.join(distDir, 'types', 'variants.js');
  if (!fs.existsSync(typesVariantsShim)) {
    console.error(`❌ Missing ${path.relative(distDir, typesVariantsShim)} (must re-export ../components/types/variants.js)`);
    allValid = false;
  } else {
    const shimText = fs.readFileSync(typesVariantsShim, 'utf8').replace(/\s+/g, ' ').trim();
    const expected =
      "export * from '../components/types/variants.js';".replace(/\s+/g, ' ').trim();
    if (shimText !== expected) {
      console.error(
        `❌ dist/types/variants.js must be a single re-export matching dist/types/variants.d.ts, got: ${shimText.slice(0, 120)}`,
      );
      allValid = false;
    } else {
      console.log(`✓ ${path.relative(distDir, typesVariantsShim)} (re-export shim)`);
    }
  }

  console.log('');
  if (allValid) {
    console.log('✅ Build verification passed!');
    return 0;
  } else {
    console.error('❌ Build verification failed!');
    return 1;
  }
}

verifyBuild().then(exitCode => {
  process.exit(exitCode);
}).catch(error => {
  console.error('❌ Verification error:', error);
  process.exit(1);
});

