import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
import autoprefixer from 'autoprefixer';
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { darkThemeCss, darkThemeCssMinified, expandDarkRule, LIGHT_SCHEME_CSS_MINIFIED } from './dark-selectors.js';
import { readThemeMaps } from './resolve-tokens.js';
import { themeScopeCss } from './theme-scope.js';
import { componentSources, sourceFileCss } from './component-sources.js';
import { withUnscannedFolders } from './css-scan-folders.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * CSS build: reads src/app.css and writes dist theme bundles for different consumers.
 *
 * Outputs (all under dist/):
 * - zabi-components.css — PostCSS/Tailwind full build (utilities + tokens + dark)
 * - zabi-components-theme.css — @import tailwind + @theme (greenfield Tailwind)
 * - zabi-components-theme-only.css — @theme only (Tailwind already in app)
 * - zabi-components-theme-dark.css — @import tailwind + dark
 * - zabi-components-theme-dark-only.css — dark only (import after theme-only)
 * - zabi-components-colors.css — :root + dark custom properties (no @theme; vanilla CSS)
 * - zabi-components-theme-core.css — theme-only without the `@source` line and without `.zabi-theme-scope`
 * - zabi-components-theme-dark-core.css — theme-dark-only without `.zabi-theme-scope`
 * - zabi-components-theme-scope.css — both halves of `.zabi-theme-scope`, for the two core files
 * - source/<Name>.css — one per component, atoms.css, molecules.css, organisms.css and
 *   variant-utils.css: the `@source` lines for that component's files (scripts/component-sources.js)
 *
 * The three `core`/`scope` files and source/ are how an app leaves out the classes of the
 * components it does not use (docs/theme-imports.md, "Only the components you use").
 *
 * Every file that carries the tokens also carries `.zabi-theme-scope` (the
 * light half with the light tokens, the dark half with the dark ones), written
 * by scripts/theme-scope.js from the same token maps.
 *
 * "dark" is the source's single `.dark { … }` rule, published under `.dark`,
 * `[data-theme="dark"]` and `[data-theme="auto"]` inside
 * `@media (prefers-color-scheme: dark)`. See scripts/dark-selectors.js.
 *
 * Package exports: zabi-components/theme, theme-only, theme-dark, theme-dark-only, colors, css
 * See docs/theme-imports.md for which file to use.
 */

const inputFile = path.join(__dirname, '../src/app.css');
const outputFile = path.join(__dirname, '../dist/zabi-components.css');

/**
 * Get raw children text for an at-rule/rule block.
 *
 * PostCSS keeps the semicolon between declarations on the parent, not on the
 * declaration, so `decl.toString()` comes back without one. Joining those with
 * newlines produced theme files a CSS parser read as a single declaration.
 */
function stringifyChildNodes(node) {
  if (!node.nodes || node.nodes.length === 0) return '';
  return node.nodes
    .map((child) => (child.type === 'decl' ? `${child.toString()};` : child.toString()))
    .join('\n')
    .trim();
}

/**
 * Extract @theme and .dark block bodies using PostCSS AST.
 * This avoids fragile regex/string parsing around comments or braces.
 */
function extractThemeAndDarkBlocks(css, fromPath) {
  const root = postcss.parse(css, { from: fromPath });
  const themeBlocks = [];
  const darkBlocks = [];

  root.walkAtRules('theme', (atRule) => {
    const content = stringifyChildNodes(atRule);
    if (content) themeBlocks.push(content);
  });

  root.walkRules((rule) => {
    const selectors = (rule.selectors ?? [rule.selector]).map((s) => s.trim());
    if (!selectors.includes('.dark')) return;
    const content = stringifyChildNodes(rule);
    if (content) darkBlocks.push(content);
  });

  return {
    themeBlocks,
    darkModeContent: darkBlocks.length > 0 ? darkBlocks.join('\n\n') : null,
  };
}

/**
 * The hand-written rules in app.css: everything that is neither a token block
 * nor Tailwind itself.
 *
 * Tailwind can generate `.text-action-primary` from the `--color-action-primary`
 * token, but it would set the label to the fill colour. The library's own rule
 * points at `--color-action-primary-text` instead, and `.focus-ring`, the action
 * hover states and the `z-*` scale have no generated equivalent at all. A theme
 * file without these styles nothing correctly, so they ship with it.
 *
 * Left out: the universal-selector scrollbar rules. They restyle every
 * scrollbar in the consumer's app, which importing a theme should not do;
 * `.scrollbar-semantic` is the opt-in.
 */
function extractComponentStyles(css, fromPath) {
  const root = postcss.parse(css, { from: fromPath });
  root.walkComments((comment) => comment.remove());

  const kept = [];
  root.each((node) => {
    if (node.type === 'atrule' && (node.name === 'import' || node.name === 'theme')) return;
    if (node.type === 'rule') {
      const selectors = (node.selectors ?? [node.selector]).map((s) => s.trim());
      if (selectors.includes('.dark')) return;
      if (selectors.every((selector) => selector.startsWith('*'))) return;
    }
    kept.push(node);
  });

  // Consecutive class rules share one `@layer components` block, in source order.
  const out = [];
  let run = null;
  for (const node of kept) {
    if (isUtilityClassRule(node)) {
      if (!run) out.push((run = []));
      run.push(node.toString().trim());
    } else {
      run = null;
      out.push(node.toString().trim());
    }
  }
  return out
    .map((part) => (Array.isArray(part) ? `@layer components {\n${part.join('\n\n')}\n}` : part))
    .join('\n\n');
}

/**
 * Classes that stay unlayered because Tailwind generates a utility of the same
 * name from the token of that name, with a different value. `text-success`
 * would be `color: var(--color-success)`, the fill, where the library's rule
 * points at `--color-success-text`, the label colour that passes contrast on
 * the page. Both go in the consumer's CSS; in `@layer utilities` the generated
 * one would beat a hand-written rule in `@layer components` and every such
 * label would turn into the fill colour. Unlayered, the hand-written rule keeps
 * winning, as it always has. tests/theme-output.test.js compiles the bundle
 * with Tailwind and fails on any layered class that this list is missing.
 */
const UNLAYERED_CLASSES = new Set([
  'border-bar',
  'border-primary',
  'ring-toggle-track',
  'text-accent',
  'text-action-primary',
  'text-action-tonal',
  'text-energetic',
  'text-error',
  'text-info',
  'text-neutral',
  'text-success',
  'text-warning',
]);

/**
 * A top-level rule that is a class of its own at rest: `.border-border`,
 * `.bg-card`, `.z-modal`, `.material-bar::before`. These are what an app's own
 * utility has to be able to beat, and they go in `@layer components`.
 *
 * Not these, which stay where they are:
 *   - a rule with a state pseudo-class (`.active\:bg-card-active:active`). It is
 *     the state of a class that an app or a component also sets at rest with a
 *     utility, and it has to beat that utility; layered below it, it would not;
 *   - anything inside an at-rule: the `@media (hover: hover)` state rules, the
 *     forced-colours and reduced-motion blocks, `@supports`. Their comments say
 *     why they sit outside the layers (they must beat `focus-visible:outline-none`
 *     and the hover fills). `@keyframes`, `@layer base|components|utilities` are
 *     left alone for the same reason or because they already have their layer;
 *   - rules not made of classes (`:root`, `body`, `[data-materials]`): the token
 *     declarations and the page reset.
 */
function isUtilityClassRule(node) {
  if (node.type !== 'rule') return false;
  const selectors = (node.selectors ?? [node.selector]).map((s) => s.trim());
  return selectors.every(
    (selector) =>
      selector.startsWith('.') &&
      !UNLAYERED_CLASSES.has(selector.match(/^\.([\w-]+)/)?.[1]) &&
      // A single colon is a pseudo-class; `::before` and the escaped colon in a variant name are not.
      !/(^|[^:\\]):(?!:)/.test(selector),
  );
}

/**
 * The utilities in the prebuilt `css` get zero specificity, so an app that
 * imports it after its own Tailwind keeps its variants.
 *
 * `css` carries its own copy of every utility in `@layer utilities`. Imported
 * after the app's build, a plain `.hidden` of ours is later in the same layer
 * than the app's `sm:inline` and wins, at every width. As `:where(.hidden)` it
 * has specificity 0 and loses to any class of the app's, whichever file comes
 * last. Variants (`.sm\:flex`, `.hover\:x`, `.dark\:x`, `.\[\&_svg\]\:size-4`)
 * stay as they are: they still beat our own plain classes, which is the point.
 *
 * A class is plain when its name has no escaped colon once the escaped bracket
 * groups are removed (`.\[mask\:x\]` and `.h-\[calc\(1px\+2px\)\]` are plain).
 * Only rules at the top of the layer's blocks (also inside `@media` and the
 * like) are touched; a nested rule such as `:where(& > :not(:last-child))`
 * inherits the wrapped parent through `&`. Everything outside `@layer
 * utilities` is left alone.
 */
function isPlainUtilitySelector(selector) {
  return !/\\:/.test(selector.replace(/\\\[[^\]]*\\\]/g, ''));
}

function lowerUtilitySpecificity(root) {
  root.each((layer) => {
    if (layer.type !== 'atrule' || layer.name !== 'layer' || layer.params.trim() !== 'utilities') return;
    layer.walkRules((rule) => {
      for (let up = rule.parent; up && up !== layer; up = up.parent) {
        // Nested rules and keyframe steps are not selectors of their own.
        if (up.type === 'rule' || /keyframes$/.test(up.name)) return;
      }
      rule.selectors = rule.selectors.map((selector) =>
        isPlainUtilitySelector(selector) && !selector.startsWith(':where(') ? `:where(${selector})` : selector,
      );
    });
  });
}

/**
 * Tailwind's own default theme names (`--font-sans`, `--color-red-500`,
 * `--radius-lg`), read from the installed package.
 */
function tailwindDefaultThemeNames() {
  // Resolved, not joined onto ../node_modules: a git worktree uses the parent checkout's.
  const themeCss = fs.readFileSync(createRequire(import.meta.url).resolve('tailwindcss/theme.css'), 'utf8');
  return new Set([...themeCss.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((match) => match[1]));
}

/**
 * Lets an app's own `@theme` win over the prebuilt file's token declarations.
 *
 * The compiled `@layer theme { :root, :host { … } }` restates every token. Imported
 * after the app's `@theme`, it would replace an app's `--font-family-heading`.
 * The zabi-only names move to `:where(:root, :host)`, specificity 0, so any
 * declaration of the app's wins. The names that are in Tailwind's default theme
 * keep `:root, :host`: the app's Tailwind emits its defaults for those on
 * `:root, :host`, and at specificity 0 they would replace our `--font-sans`,
 * `--color-red-500` and `--radius-lg`.
 */
function lowerThemeTokenSpecificity(root) {
  const tailwindNames = tailwindDefaultThemeNames();
  root.each((layer) => {
    if (layer.type !== 'atrule' || layer.name !== 'layer' || layer.params.trim() !== 'theme') return;
    layer.each((rule) => {
      if (rule.type !== 'rule' || rule.selector.replace(/\s+/g, ' ') !== ':root, :host') return;
      const lowered = rule.clone({ selector: ':where(:root, :host)' });
      lowered.removeAll();
      rule.each((node) => {
        if (node.type === 'decl' && node.prop.startsWith('--') && !tailwindNames.has(node.prop)) {
          lowered.append(node.clone());
          node.remove();
        }
      });
      if (lowered.nodes.length > 0) rule.after(lowered);
    });
  });
}

/**
 * Tailwind does not scan node_modules, so without this the classes inside the
 * package are never generated. The path is relative to the theme file, which
 * sits in dist/ beside the compiled components.
 */
const SOURCE_DIRECTIVE = '@source "./**/*.{svelte,js}";';

/**
 * Serialize declarations from an @theme at-rule or a rule (e.g. `.dark`) to one line:
 * comments stripped, each decl ends with `;`. Must use the PostCSS AST — stringifying
 * `@theme` children and re-parsing drops semicolons and merges declarations incorrectly.
 */
function minifyDeclarationsFromContainer(container) {
  container.walkComments((c) => c.remove());
  let out = '';
  container.walkDecls((decl) => {
    out += decl.prop + ':' + decl.value + ';';
  });
  return out;
}

async function buildCSS() {
  let css = fs.readFileSync(inputFile, 'utf8');

  // A fresh checkout has no dist/ yet, and this is the first step that writes there.
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });

  // Extract @theme and .dark block(s) for generated bundles using AST parsing.
  const { themeBlocks, darkModeContent } = extractThemeAndDarkBlocks(css, inputFile);
  const scopeMaps = readThemeMaps(css);
  const scope = themeScopeCss(scopeMaps);
  const scopeMinified = themeScopeCss(scopeMaps, { minify: true });
  
  if (themeBlocks.length > 0) {
    // Merge all theme blocks (they should be at root level, not nested)
    const mergedTheme = themeBlocks.join('\n\n');
    const componentStyles = extractComponentStyles(css, inputFile);
    const themeBody = `${SOURCE_DIRECTIVE}\n\n@theme {\n${mergedTheme}\n}\n\n${componentStyles}\n\n${scope.light}\n`;
    
    // Create theme file with Tailwind import (for standalone use)
    const themeBlock = `@import "tailwindcss";\n\n${themeBody}`;
    const themeOutputFile = path.join(__dirname, '../dist/zabi-components-theme.css');
    fs.writeFileSync(themeOutputFile, themeBlock);
    console.log(`✓ Built theme CSS: ${themeOutputFile}`);
    
    // Create theme-only file without Tailwind import (for consumers with existing Tailwind)
    const themeOnlyBlock = themeBody;
    const themeOnlyOutputFile = path.join(__dirname, '../dist/zabi-components-theme-only.css');
    fs.writeFileSync(themeOnlyOutputFile, themeOnlyBlock);
    console.log(`✓ Built theme-only CSS: ${themeOnlyOutputFile}`);
    
    // The same without the `@source` line and the scope: the app names what Tailwind scans
    // with dist/source/<Name>.css, and imports theme-scope if it has a themed subtree.
    const themeCoreOutputFile = path.join(__dirname, '../dist/zabi-components-theme-core.css');
    fs.writeFileSync(themeCoreOutputFile, `@theme {\n${mergedTheme}\n}\n\n${componentStyles}\n`);
    console.log(`✓ Built theme-core CSS: ${themeCoreOutputFile}`);

    // Verify files were created
    if (!fs.existsSync(themeOutputFile)) {
      throw new Error('Theme file was not created successfully!');
    }
    if (!fs.existsSync(themeOnlyOutputFile)) {
      throw new Error('Theme-only file was not created successfully!');
    }
  } else {
    console.warn('⚠️  No @theme blocks found in source CSS');
  }

  if (darkModeContent) {
    // Create dark mode theme file with Tailwind import
    // This file contains the .dark class with all dark mode CSS custom properties
    const darkBlocks = `${darkThemeCss(darkModeContent)}\n\n${scope.dark}`;
    const darkThemeBlock = `@import "tailwindcss";\n\n/* Dark Mode Theme - CSS Custom Properties */\n/* Import this file after the main theme to enable dark mode support */\n${darkBlocks}\n`;
    const darkThemeOutputFile = path.join(__dirname, '../dist/zabi-components-theme-dark.css');
    fs.writeFileSync(darkThemeOutputFile, darkThemeBlock);
    console.log(`✓ Built dark theme CSS: ${darkThemeOutputFile}`);
    
    // Create dark theme-only version without Tailwind import
    const darkThemeOnlyBlock = `/* Dark Mode Theme - CSS Custom Properties */\n/* Import this file after the main theme to enable dark mode support */\n${darkBlocks}\n`;
    const darkThemeOnlyOutputFile = path.join(__dirname, '../dist/zabi-components-theme-dark-only.css');
    fs.writeFileSync(darkThemeOnlyOutputFile, darkThemeOnlyBlock);
    console.log(`✓ Built dark theme-only CSS: ${darkThemeOnlyOutputFile}`);
    
    // Dark without the scope, for theme-core.
    const darkCoreOutputFile = path.join(__dirname, '../dist/zabi-components-theme-dark-core.css');
    fs.writeFileSync(
      darkCoreOutputFile,
      `/* Dark Mode Theme - CSS Custom Properties */\n/* Import this file after zabi-components/theme-core */\n${darkThemeCss(darkModeContent)}\n`,
    );
    console.log(`✓ Built dark theme-core CSS: ${darkCoreOutputFile}`);

    // Both halves of the scope, in the order every other file has them: light, then dark.
    const scopeOutputFile = path.join(__dirname, '../dist/zabi-components-theme-scope.css');
    fs.writeFileSync(scopeOutputFile, `${scope.light}\n\n${scope.dark}\n`);
    console.log(`✓ Built theme-scope CSS: ${scopeOutputFile}`);

    // Verify files were created
    if (!fs.existsSync(darkThemeOutputFile)) {
      throw new Error('Dark theme file was not created successfully!');
    }
    if (!fs.existsSync(darkThemeOnlyOutputFile)) {
      throw new Error('Dark theme-only file was not created successfully!');
    }
  } else {
    console.warn('⚠️  No .dark class found in source CSS');
  }

  // One file per component, and one per layer, naming the files Tailwind has to scan for it.
  // The folder is rebuilt, so a component that was removed does not leave its file behind.
  const sourceDir = path.join(__dirname, '../dist/source');
  fs.rmSync(sourceDir, { recursive: true, force: true });
  fs.mkdirSync(sourceDir, { recursive: true });
  const sources = componentSources();
  for (const [name, paths] of [...Object.entries(sources.components), ...Object.entries(sources.layers), ...Object.entries(sources.helpers)]) {
    fs.writeFileSync(path.join(sourceDir, `${name}.css`), sourceFileCss(name, paths));
  }
  console.log(`✓ Built source files: ${sourceDir} (${Object.keys(sources.components).length} components, ${Object.keys(sources.layers).length} layers)`);

  // Process through PostCSS/Tailwind first
  const result = await postcss([
    tailwindcss(),
    autoprefixer()
  ]).process(withUnscannedFolders(css), {
    from: inputFile,
    to: outputFile
  });

  css = result.css;

  // Remove all @import statements from the final output
  // PostCSS/Tailwind should have resolved all imports during processing
  // Any remaining @import statements are invalid and cause PostCSS errors
  css = css.replace(/@import\s+["'][^"']+["'];?\s*\n?/g, '');

  // Publish the dark tokens under [data-theme] as well as .dark.
  const compiled = postcss.parse(css, { from: outputFile });
  const expanded = expandDarkRule(compiled, postcss);
  if (expanded !== 1) {
    throw new Error(`Expected one .dark token rule in the compiled CSS, found ${expanded}`);
  }
  lowerUtilitySpecificity(compiled);
  lowerThemeTokenSpecificity(compiled);
  // Last, unlayered: the scope's declarations have to come after the tokens they restate.
  compiled.append(postcss.parse(`${scope.light}\n\n${scope.dark}`));
  css = compiled.toString();

  // Write the processed CSS (without :root block - colors.css is separate)
  fs.writeFileSync(outputFile, css);
  console.log(`✓ Built CSS: ${outputFile}`);

  // Standalone colors: AST walk (same tokens as app.css), minified — no comment blocks, one line per selector
  const appAst = postcss.parse(fs.readFileSync(inputFile, 'utf8'), { from: inputFile });
  let colorsCss =
    '/* zabi-components-colors — generated from src/app.css; edit app.css */\n';
  const themeChunks = [];
  appAst.walkAtRules('theme', (atRule) => {
    themeChunks.push(minifyDeclarationsFromContainer(atRule));
  });
  if (themeChunks.length > 0) {
    colorsCss += ':root{' + themeChunks.join('') + '}\n';
    // Not a token, so it is not in the @theme block: the light theme's own scheme.
    colorsCss += LIGHT_SCHEME_CSS_MINIFIED + '\n';
    colorsCss += scopeMinified.light + '\n';
  }
  // The materials' fallbacks and the reduced-motion block are token-only, so a vanilla-CSS app gets them too.
  const fallback = [];
  let inFallback = false;
  appAst.each((node) => {
    if (node.type === 'comment') {
      if (/@(materials-fallback|motion-reduced)-start/.test(node.text)) inFallback = true;
      if (/@(materials-fallback|motion-reduced)-end/.test(node.text)) inFallback = false;
      return;
    }
    if (inFallback) {
      const copy = node.clone();
      copy.walkComments((c) => c.remove());
      fallback.push(copy.toString().replace(/\s+/g, ' ').trim());
    }
  });
  const darkChunks = [];
  appAst.walkRules((rule) => {
    const selectors = (rule.selectors ?? [rule.selector]).map((s) => s.trim());
    if (!selectors.includes('.dark')) return;
    darkChunks.push(minifyDeclarationsFromContainer(rule));
  });
  if (darkChunks.length > 0) {
    colorsCss += darkThemeCssMinified(darkChunks.join('')) + '\n';
    colorsCss += scopeMinified.dark + '\n';
  }
  if (fallback.length > 0) colorsCss += fallback.join('\n') + '\n';

  const colorsOutputFile = path.join(__dirname, '../dist/zabi-components-colors.css');
  fs.writeFileSync(colorsOutputFile, colorsCss);
  console.log(`✓ Built standalone colors CSS: ${colorsOutputFile}`);
}

// A failed build must fail the command: this used to log the error and exit 0.
buildCSS().catch((error) => {
  console.error(error);
  process.exit(1);
});

