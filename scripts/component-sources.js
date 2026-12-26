import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * Which files Tailwind has to scan for one component.
 *
 * `theme-only` tells Tailwind to scan every file of the package, so an app gets
 * the classes of every component, used or not (docs/GAPS.md G8). A component's
 * classes are in its own file and in the files it imports: Button draws a
 * Spinner, and both take class strings from `util/*.js`. This follows the
 * relative imports from each component and lists what it reaches, as paths in
 * dist/. scripts/build-css.js writes one `dist/source/<Name>.css` per
 * exported component from it: `@source` lines for those files and nothing else.
 *
 * Read from src/components, which svelte-package copies to dist/ file for file
 * (`.ts` becomes `.js`), so the CSS build does not need a built dist/.
 */

const componentsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/components');

/** The folders whose `.svelte` files are components an app imports. */
export const SOURCE_LAYERS = ['atoms', 'molecules', 'organisms'];

/**
 * Files no component imports that still hold class strings an app can ask for:
 * the helpers of `zabi-components/lib/variant-utils` return them.
 */
export const HELPER_SOURCES = { 'variant-utils': ['util/variant-utils.js'] };

/**
 * Relative specifiers of the imports that exist at run time: `import x from`,
 * `export … from`, `import '…'` and `import('…')`. `import type` and
 * `export type` are erased by the compiler and carry no classes.
 */
function relativeImports(code) {
  const found = new Set();
  const patterns = [
    /\b(?:import|export)\s+(?!type\b)[^'"();]*?\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]/g,
    /\bimport\s*['"](\.{1,2}\/[^'"]+)['"]/g,
    /\bimport\s*\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of code.matchAll(pattern)) found.add(match[1]);
  }
  return [...found];
}

/** The source file a specifier written for dist/ (`./x.js`, or `./x` with no extension) points at, or null. */
function resolveSource(fromFile, specifier) {
  const target = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [target, `${target}.ts`];
  if (target.endsWith('.js')) candidates.push(`${target.slice(0, -3)}.ts`);
  return candidates.find((file) => fs.existsSync(file) && fs.statSync(file).isFile()) ?? null;
}

/** `src/components/util/cn.ts` -> `util/cn.js`, the file's path inside dist/. */
function distPath(sourceFile, root) {
  return path.relative(root, sourceFile).split(path.sep).join('/').replace(/\.ts$/, '.js');
}

function closure(entry, root, cache) {
  const seen = new Set();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!cache.has(file)) {
      const imports = [];
      for (const specifier of relativeImports(fs.readFileSync(file, 'utf8'))) {
        const resolved = resolveSource(file, specifier);
        if (!resolved) {
          throw new Error(`${path.relative(root, file)} imports "${specifier}", which is not a file in src/components`);
        }
        imports.push(resolved);
      }
      cache.set(file, imports);
    }
    queue.push(...cache.get(file));
  }
  return [...seen].map((file) => distPath(file, root)).sort();
}

/**
 * The component names an index file exports: `export { default as Name } from
 * './Name.svelte'`. Only these get a `source/<Name>` file, because that path
 * is one an app writes and the package promises to keep. A `.svelte` file the
 * components only use between themselves (TemporalField, FieldMessages) can
 * then be renamed or merged without breaking an import.
 */
function exportedComponents(file) {
  const names = new Set();
  for (const match of fs.readFileSync(file, 'utf8').matchAll(/export\s*\{\s*default as (\w+)\s*\}\s*from\s*['"][^'"]+\.svelte['"]/g)) {
    names.add(match[1]);
  }
  return names;
}

/** Index files besides the layers' own that export components: `zabi-components/map`. */
export const EXTRA_ENTRIES = ['map.ts'];

/**
 * `{ components, internal, layers, helpers }`: for each exported component,
 * each internal file, each layer and each helper, the sorted dist-relative
 * paths of the files Tailwind has to scan. `components` are the names a layer
 * index (or `./map`) exports: one source file is written for each. `internal`
 * are the other `.svelte` files of the layers: no file of their own, but they
 * are in the closure of whatever draws them and in their layer. A layer is
 * the union of every file in its folder. Two components with one name would
 * write one file, so that is an error.
 */
export function componentSources(root = componentsDir) {
  const cache = new Map();
  const components = {};
  const internal = {};
  const layers = {};
  const extra = new Set(EXTRA_ENTRIES.filter((file) => fs.existsSync(path.join(root, file))).flatMap((file) => [...exportedComponents(path.join(root, file))]));
  for (const layer of SOURCE_LAYERS) {
    const dir = path.join(root, layer);
    const index = path.join(dir, 'index.ts');
    const exported = fs.existsSync(index) ? exportedComponents(index) : null;
    const union = new Set();
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.svelte')).sort()) {
      const name = file.slice(0, -'.svelte'.length);
      if (name in components || name in internal || SOURCE_LAYERS.includes(name) || name in HELPER_SOURCES) {
        throw new Error(`component-sources: two source files would be named "${name}"`);
      }
      const paths = closure(path.join(dir, file), root, cache);
      // A folder without an index (a test fixture) exports every file in it.
      if (!exported || exported.has(name) || extra.has(name)) components[name] = paths;
      else internal[name] = paths;
      for (const item of paths) union.add(item);
    }
    layers[layer] = [...union].sort();
  }
  for (const paths of Object.values(HELPER_SOURCES)) {
    for (const item of paths) {
      if (!fs.existsSync(path.join(root, item.replace(/\.js$/, '.ts')))) throw new Error(`component-sources: ${item} is not in src/components`);
    }
  }
  return { components, internal, layers, helpers: HELPER_SOURCES };
}

/** One source file: an `@source` line per path, relative to dist/source/. */
export function sourceFileCss(name, paths) {
  return (
    `/* zabi-components/source/${name}: the files Tailwind scans for ${name}. Generated; see docs/theme-imports.md. */\n` +
    paths.map((item) => `@source "../${item}";\n`).join('')
  );
}
