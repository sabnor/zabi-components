import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import postcss from 'postcss';
import {
  readThemeMaps,
  resolveTokenColor,
  resolveTokenPaint,
  resolveTokenValue,
} from '../scripts/resolve-tokens.js';
import { generateSurfaceLadder } from '../tokens/surface-ladder.js';
import os from 'node:os';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { componentSources, SOURCE_LAYERS, HELPER_SOURCES } from '../scripts/component-sources.js';

/** `p`% of `a` over `b`, in sRGB, the way `color-mix(in srgb, a p%, b)` rounds. */
function mixHex(a, p, b) {
  const ch = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [ch(a), ch(b)];
  return '#' + x.map((v, i) => Math.round((v * p) / 100 + (y[i] * (100 - p)) / 100).toString(16).padStart(2, '0')).join('');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');
const snapshotFile = path.join(__dirname, '__snapshots__', 'theme-output.snap.json');
const targetFiles = [
  'dist/zabi-components-theme.css',
  'dist/zabi-components-theme-only.css',
  'dist/zabi-components-theme-dark-only.css',
  'dist/zabi-components-colors.css',
  // G8: new in 10.0. The four above are what they were.
  'dist/zabi-components-theme-core.css',
  'dist/zabi-components-theme-dark-core.css',
  'dist/zabi-components-theme-scope.css',
];

function hashFile(absolutePath) {
  const content = fs.readFileSync(absolutePath);
  return createHash('sha256').update(content).digest('hex');
}

function getCurrentHashes() {
  return targetFiles.reduce((acc, relativePath) => {
    acc[relativePath] = hashFile(path.join(projectRoot, relativePath));
    return acc;
  }, {});
}

function runBuildCss() {
  const result = spawnSync('npm', ['run', 'build:css'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`build:css failed:\n${result.stdout}\n${result.stderr}`);
  }
}

test('theme output generation is deterministic across consecutive builds', () => {
  runBuildCss();
  const first = getCurrentHashes();
  runBuildCss();
  const second = getCurrentHashes();
  assert.deepEqual(second, first);
});

test('theme output hashes match frozen snapshots', () => {
  const current = getCurrentHashes();

  if (process.env.UPDATE_SNAPSHOTS === '1') {
    fs.writeFileSync(snapshotFile, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
  }

  const expected = JSON.parse(fs.readFileSync(snapshotFile, 'utf8'));
  assert.deepEqual(current, expected);
});

/* ------------------------------------------------------------------
 * Theming foundation: any brand through tokens alone.
 *
 * Everything below reads the BUILT css (the two tests above have just built
 * it), because that is what an app imports. The claim under test is the one
 * an app relies on:
 *
 *   @import "zabi-components/theme-only";
 *   @import "zabi-components/theme-dark-only";
 *   :root { --zabi-brand-600: …; --zabi-accent-600: …; --zabi-base-900: …; }
 *
 * restyles light AND dark, with no second declaration. It used not to: the
 * dark block restated every --zabi-* ramp and pinned --color-base-* and the
 * surface levels to hex.
 * ------------------------------------------------------------------ */

const read = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');

/** The two ways an app gets both themes: the token files, or the colours file. */
const TOKEN_SOURCES = {
  'theme-only + theme-dark-only': () =>
    readThemeMaps(`${read('dist/zabi-components-theme-only.css')}\n${read('dist/zabi-components-theme-dark-only.css')}`),
  colors: () => readThemeMaps(read('dist/zabi-components-colors.css')),
};

const DARK_FILES = [
  'dist/zabi-components-theme-dark.css',
  'dist/zabi-components-theme-dark-only.css',
  'dist/zabi-components-colors.css',
  'dist/zabi-components.css',
];

const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const BASE_STEPS = [50, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 925, 950];

/** A warm amber brand, a pink accent and a warm (stone) grey: nothing like the defaults. */
const AMBER = ['#fffbeb', '#fef3c7', '#fde68a', '#fcd34d', '#fbbf24', '#f59e0b', '#d97706', '#b45309', '#92400e', '#78350f', '#451a03'];
const PINK = ['#fdf2f8', '#fce7f3', '#fbcfe8', '#f9a8d4', '#f472b6', '#ec4899', '#db2777', '#be185d', '#9d174d', '#831843', '#500724'];
const STONE = ['#fafaf9', '#f5f5f4', '#e7e5e4', '#d6d3d1', '#a8a29e', '#78716c', '#57534e', '#44403c', '#292524', '#1c1917', '#0c0a09'];

function midpoint(a, b) {
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [channels(a), channels(b)];
  return '#' + x.map((c, i) => Math.round((c + y[i]) / 2).toString(16).padStart(2, '0')).join('');
}

const scale = (hexes) => Object.fromEntries(SCALE_STEPS.map((step, i) => [step, hexes[i]]));
const amber = scale(AMBER);
const pink = scale(PINK);
/** The neutral ramp has 21 steps; the ten in-between ones are the midpoints of their neighbours. */
const stone = (() => {
  const out = scale(STONE);
  for (const step of BASE_STEPS) {
    if (out[step]) continue;
    const below = [...SCALE_STEPS].reverse().find((s) => s < step);
    const above = SCALE_STEPS.find((s) => s > step);
    out[step] = midpoint(out[below], out[above]);
  }
  return out;
})();

const overrideOf = (name, values) =>
  Object.fromEntries(Object.entries(values).map(([step, hex]) => [`--zabi-${name}-${step}`, hex]));

/**
 * What the page computes after an app declares `overrides` once, on :root.
 * Light is the theme with the override on top. Dark is that with the dark
 * block on top — the dark block must not declare any overridden name, which is
 * asserted separately, so the order of the app's file and the dark file in the
 * cascade cannot matter.
 */
function themed({ light, darkOnly }, overrides) {
  const lightMap = { ...light, ...overrides };
  return { light: lightMap, dark: { ...lightMap, ...darkOnly } };
}

function darkTokenRules(css) {
  const rules = [];
  postcss.parse(css).walkRules((rule) => {
    const selectors = (rule.selectors ?? [rule.selector]).map((s) => s.trim());
    const isDark = selectors.includes('.dark') || selectors.includes('[data-theme="auto"]');
    if (isDark && rule.some((node) => node.type === 'decl' && node.prop.startsWith('--'))) rules.push(rule);
  });
  return rules;
}

/**
 * What a rule declares in a current browser, as [prop, value] in order.
 *
 * In the compiled bundle Tailwind rewrites a `color-mix()` over theme
 * variables into two declarations: the mix with the default values inlined,
 * then the real one inside `@supports (color: color-mix(in lab, red, red))
 * { & { … } }`. A browser without `color-mix()` keeps the first and gets the
 * default dark surfaces, which follow nothing — what every browser got before
 * this. Every browser Tailwind v4 itself supports takes the second, so that is
 * the declaration that counts.
 */
function effectiveDeclarations(rule) {
  const map = new Map();
  rule.each((node) => {
    if (node.type === 'decl') map.set(node.prop, node.value.trim());
    if (node.type === 'atrule' && node.name === 'supports' && /color-mix\(/.test(node.params)) {
      node.walkDecls((decl) => map.set(decl.prop, decl.value.trim()));
    }
  });
  return [...map];
}

test('the dark block declares no raw palette, in every published file', () => {
  for (const file of DARK_FILES) {
    const rules = darkTokenRules(read(file));
    assert.equal(rules.length, 2, `${file}: expected the .dark rule and its data-theme="auto" copy`);
    for (const rule of rules) {
      const declared = effectiveDeclarations(rule);
      assert.ok(declared.length > 100, `${file}: ${rule.selector} has only ${declared.length} declarations`);
      for (const [prop, value] of declared) {
        if (!prop.startsWith('--')) continue;
        assert.ok(!prop.startsWith('--zabi-'), `${file}: ${rule.selector} restates the physical token ${prop}`);
        assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(value), `${file}: ${rule.selector} pins ${prop} to a hex literal (${value})`);
      }
    }
  }
});

test('dark is published under .dark, [data-theme="dark"] and an opt-in [data-theme="auto"]', () => {
  for (const file of DARK_FILES) {
    const root = postcss.parse(read(file));
    const [dark, auto] = darkTokenRules(read(file));

    assert.deepEqual(dark.selectors.map((s) => s.trim()), ['.dark', '[data-theme="dark"]'], file);
    assert.equal(dark.parent.type, 'root', `${file}: .dark must not sit inside a media query`);

    // Following the OS is opt-in: the only thing a dark media query may switch
    // is [data-theme="auto"]. A bare :root or .dark in there would turn every
    // page without the attribute dark on a dark system.
    assert.deepEqual(auto.selectors.map((s) => s.trim()), ['[data-theme="auto"]'], file);
    assert.equal(auto.parent.type, 'atrule', file);
    assert.equal(auto.parent.params.replace(/\s+/g, ' ').trim(), '(prefers-color-scheme: dark)', file);
    root.walkAtRules('media', (media) => {
      if (!/prefers-color-scheme:\s*dark/.test(media.params)) return;
      media.walkRules((rule) => {
        if (!rule.some((node) => node.type === 'decl' && node.prop.startsWith('--color-'))) return;
        // Tailwind's nested `& { … }` inside the auto rule is the auto rule.
        if (rule.selector.trim() === '&' && rule.parent?.parent?.selector?.trim() === '[data-theme="auto"]') return;
        // `.zabi-theme-scope` follows the OS only where asked: its own `data-theme="auto"`, or a
        // `data-theme="auto"` ancestor. A plain scope selector in here would not wait for that.
        const selectors = rule.selectors.map((s) => s.trim());
        const optsIn = (selector) =>
          selector === '[data-theme="auto"]' ||
          (selector.includes('.zabi-theme-scope') && selector.includes('[data-theme="auto"]'));
        assert.ok(selectors.every(optsIn), `${file}: ${rule.selector} follows the OS without opting in`);
      });
    });

    assert.deepEqual(effectiveDeclarations(auto), effectiveDeclarations(dark), `${file}: the two dark blocks differ`);

    // color-scheme travels with the tokens: the class did not set it before
    // 8.1, and a `.dark` page kept light date pickers and scrollbars.
    const schemeOf = (rule) => {
      const found = [];
      rule.walkDecls('color-scheme', (decl) => found.push(decl.value.trim()));
      return found;
    };
    assert.deepEqual(schemeOf(dark), ['dark'], `${file}: .dark, [data-theme="dark"] sets color-scheme: dark`);
    assert.deepEqual(schemeOf(auto), ['dark'], `${file}: [data-theme="auto"] sets it in the dark media query`);

    // The attribute-only rules say what the tokens cannot, and come first, so
    // that on `class="dark" data-theme="light"` the rule with the tokens wins.
    const order = [];
    root.walkRules((rule) => {
      // The page's rules; what a `.zabi-theme-scope` sets is checked in tests/theme-scope.test.ts.
      if (rule.selector.includes('.zabi-theme-scope')) return;
      // QrCode's own class: light for that one image, not for the page.
      if (rule.selector === String.raw`:where(.\[color-scheme\:only_light\])`) return;
      if (rule.some((node) => node.type === 'decl' && node.prop === 'color-scheme')) {
        order.push(`${rule.selectors.map((s) => s.trim()).join(', ')} = ${schemeOf(rule).join('/')}`);
      }
    });
    // A file that also carries the light tokens starts with the light theme's
    // own rule: light on the root, which every rule after it can override.
    const carriesLight = file.endsWith('colors.css') || file.endsWith('zabi-components.css');
    assert.equal(order[0] === ':root, [data-theme="light"] = light', carriesLight, `${file}: ${order[0]}`);
    if (carriesLight) order.shift();
    assert.ok(!order.some((entry) => entry.startsWith(':root')), `${file}: a second root color-scheme rule`);
    assert.deepEqual(
      order.slice(0, 4),
      [
        '[data-theme="light"] = light',
        '[data-theme="dark"] = dark',
        '[data-theme="auto"] = light dark',
        '.dark, [data-theme="dark"] = dark',
      ],
      file,
    );
  }
});

for (const [sourceName, load] of Object.entries(TOKEN_SOURCES)) {
  test(`${sourceName}: the default theme resolves to the values it always had`, () => {
    const { light, dark } = load();
    const expected = {
      light: {
        // The primary button is the ink, the brand marks a choice (10.0).
        '--color-action-primary': '#18181b',
        '--color-action-primary-text': '#fafafa',
        '--color-brand-solid': '#4362ff',
        '--color-brand-solid-text': '#ffffff',
        '--color-on-brand': '#ffffff',
        '--color-focus-ring': '#4362ff',
        // Light did not move when the two roles below were added: the muted
        // ring and an empty star are still the grey they always were.
        '--color-border-strong': '#71717a',
        '--color-control-border': '#71717a',
        '--color-focus-ring-muted': '#71717a',
        // The pressed Select trigger: 12% of the ink into the white field.
        '--color-input-active': '#e3e3e4',
        '--color-link': '#3141f7',
        '--color-surface-base': '#fafafa',
        '--color-surface-raised': '#ffffff',
        '--color-headline': '#18181b',
        '--color-accent': '#5d7900',
        '--color-on-accent': '#ffffff',
        '--color-energetic': '#5d7900',
      },
      dark: {
        '--color-action-primary': '#fafafa',
        '--color-action-primary-text': '#09090b',
        // The solid brand keeps its hue in dark (Z-043): the light steps, a white label.
        // The ring, link and tints stay on the mirrored (light) steps.
        '--color-brand-solid': '#4362ff',
        '--color-brand-solid-text': '#ffffff',
        '--color-on-brand': '#ffffff',
        '--color-focus-ring': '#8daaff',
        '--color-nav-menu-focus': '#8daaff',
        // The decorative edge stays on the mirror's fixed point; the two roles
        // that need 3:1 on the dark elevated and overlay surfaces are pinned
        // one step lighter.
        '--color-border-strong': '#71717a',
        '--color-control-border': '#a1a1aa',
        '--color-focus-ring-muted': '#a1a1aa',
        // The dark field fills are translucent steps of the ramp (below), so they have no flat colour here.
        '--color-link': '#b2c7ff',
        // The dark surfaces are plain steps of the neutral ramp (D133/D134): page 900,
        // card 850, elevated and overlay 800 (two tone steps), overlay hover 750, inset 900.
        '--color-surface-base': '#18181b',
        '--color-surface-raised': '#1f1f22',
        '--color-surface-elevated': '#27272a',
        '--color-surface-overlay': '#27272a',
        '--color-surface-overlay-hover': '#333338',
        '--color-surface-inset': '#18181b',
        '--color-border': '#333338',
        '--color-headline': '#f4f4f5',
        '--color-base-50': '#09090b',
        '--color-base-950': '#fafafa',
        '--color-accent': '#99b55e',
        '--color-on-accent': '#192300',
        '--color-energetic': '#99b55e',
      },
    };
    for (const [token, hex] of Object.entries(expected.light)) assert.equal(resolveTokenColor(light, token), hex, `light ${token}`);
    for (const [token, hex] of Object.entries(expected.dark)) assert.equal(resolveTokenColor(dark, token), hex, `dark ${token}`);
    // The dark field: base-50 at 7% (rest, focus), 10% (hover) and 15% (pressed), over whatever it sits on (Z-078).
    for (const [token, alpha] of Object.entries({ '--color-input': 0.07, '--color-input-focus': 0.07, '--color-input-hover': 0.1, '--color-input-active': 0.15 })) {
      const paint = resolveTokenPaint(dark, token);
      assert.equal(paint.hex, '#fafafa', `dark ${token}`);
      assert.ok(Math.abs(paint.alpha - alpha) < 1e-9, `dark ${token} alpha ${paint.alpha}`);
    }
    // Light's field is opaque and did not move.
    assert.equal(resolveTokenColor(light, '--color-input'), '#ffffff');
    assert.equal(resolveTokenColor(light, '--color-input-hover'), '#f4f4f5');
    assert.equal(resolveTokenColor(light, '--color-input-focus'), '#ffffff');
  });

  test(`${sourceName}: one :root override of --zabi-brand-* restyles light and dark`, () => {
    const maps = load();
    const overrides = overrideOf('brand', amber);
    for (const name of Object.keys(overrides)) assert.ok(!(name in maps.darkOnly), `dark re-declares ${name}`);
    const { light, dark } = themed(maps, overrides);

    const expected = {
      light: {
        '--color-brand-solid': amber[600],
        '--color-brand-solid-hover': amber[700],
        '--color-brand-solid-active': amber[800],
        '--color-action-primary-subtle': amber[100],
        '--color-primary': amber[600],
        '--color-focus-ring': amber[600],
        '--color-nav-menu-focus': amber[600],
        '--color-link': amber[700],
        '--color-link-hover': amber[800],
        '--color-nav-menu-active': amber[100],
      },
      dark: {
        // The dark fill is the same physical steps as light, so an override of
        // the ramp restyles it; the roles that are text or rings stay mirrored.
        '--color-brand-solid': amber[600],
        '--color-brand-solid-hover': amber[700],
        '--color-brand-solid-active': amber[800],
        '--color-action-primary-subtle': amber[900],
        '--color-primary': amber[400],
        '--color-focus-ring': amber[400],
        '--color-nav-menu-focus': amber[400],
        '--color-link': amber[300],
        '--color-link-hover': amber[200],
        '--color-nav-menu-active': amber[900],
        // The dark label follows the light one (white): same fill, same label.
        '--color-brand-solid-text': '#ffffff',
      },
    };
    for (const [token, hex] of Object.entries(expected.light)) assert.equal(resolveTokenColor(light, token), hex, `light ${token}`);
    for (const [token, hex] of Object.entries(expected.dark)) assert.equal(resolveTokenColor(dark, token), hex, `dark ${token}`);

    // Nothing may be left on the default brand: any token that resolved to a
    // default brand step has to have moved, in both themes.
    const defaults = { light: maps.light, dark: maps.dark };
    const brandHex = new Set(SCALE_STEPS.map((step) => resolveTokenColor(maps.light, `--zabi-brand-${step}`)));
    for (const [theme, map] of Object.entries({ light, dark })) {
      for (const token of Object.keys(map)) {
        if (!brandHex.has(resolveTokenColor(defaults[theme], token))) continue;
        assert.ok(!brandHex.has(resolveTokenColor(map, token)), `${theme} ${token} is still the default brand colour`);
      }
    }
  });

  test(`${sourceName}: the "on brand" label is set per theme from :root`, () => {
    const maps = load();
    // Amber-600 cannot carry white (3.19:1), which is the case the token exists for.
    const lightOnly = themed(maps, { ...overrideOf('brand', amber), '--zabi-on-brand': amber[950] });
    assert.equal(resolveTokenColor(lightOnly.light, '--color-brand-solid-text'), amber[950]);
    assert.equal(resolveTokenColor(lightOnly.dark, '--color-brand-solid-text'), amber[950]);

    const both = themed(maps, { '--zabi-on-brand': '#000000', '--zabi-on-brand-dark': '#ffffff' });
    assert.equal(resolveTokenColor(both.light, '--color-brand-solid-text'), '#000000');
    assert.equal(resolveTokenColor(both.dark, '--color-brand-solid-text'), '#ffffff');
    assert.equal(resolveTokenColor(both.light, '--color-on-brand'), '#000000');
    assert.equal(resolveTokenColor(both.dark, '--color-on-brand'), '#ffffff');

    // The dark knob alone must leave light as it was.
    const darkKnob = themed(maps, { '--zabi-on-brand-dark': '#ffffff' });
    assert.equal(resolveTokenColor(darkKnob.light, '--color-brand-solid-text'), '#ffffff');
    assert.equal(resolveTokenColor(darkKnob.dark, '--color-brand-solid-text'), '#ffffff');
    const lightKnob = themed(maps, { '--zabi-on-brand': '#000000' });
    // The dark fill is the light fill, so the light label carries to dark
    // unless the dark knob is set (an amber brand sets one knob, not two).
    assert.equal(resolveTokenColor(lightKnob.dark, '--color-brand-solid-text'), '#000000');
    const darkOnly = themed(maps, { '--zabi-on-brand-dark': '#111d49' });
    assert.equal(resolveTokenColor(darkOnly.light, '--color-brand-solid-text'), '#ffffff');
    assert.equal(resolveTokenColor(darkOnly.dark, '--color-brand-solid-text'), '#111d49');
  });

  test(`${sourceName}: one :root override of --zabi-accent-* restyles light and dark`, () => {
    const maps = load();
    const overrides = overrideOf('accent', pink);
    for (const name of Object.keys(overrides)) assert.ok(!(name in maps.darkOnly), `dark re-declares ${name}`);
    const { light, dark } = themed(maps, overrides);

    const expected = {
      light: {
        '--color-accent': pink[600],
        '--color-accent-hover': pink[700],
        '--color-accent-active': pink[800],
        '--color-accent-subtle': pink[100],
        '--color-accent-border': pink[200],
        '--color-accent-text': pink[700],
        '--color-on-accent': '#ffffff',
      },
      dark: {
        '--color-accent': pink[400],
        '--color-accent-hover': pink[300],
        '--color-accent-active': pink[200],
        // The hue thinned into the card surface (16% / 36% of step 500 over #1f1f22), not a mirrored step.
        '--color-accent-subtle': mixHex(pink[500], 16, '#1f1f22'),
        '--color-accent-border': mixHex(pink[500], 36, '#1f1f22'),
        '--color-accent-text': pink[300],
        '--color-on-accent': pink[950],
      },
    };
    for (const [token, hex] of Object.entries(expected.light)) assert.equal(resolveTokenColor(light, token), hex, `light ${token}`);
    for (const [token, hex] of Object.entries(expected.dark)) assert.equal(resolveTokenColor(dark, token), hex, `dark ${token}`);

    for (const [theme, map] of Object.entries({ light, dark })) {
      for (const step of SCALE_STEPS) {
        const mirrored = theme === 'dark' ? 1000 - step : step;
        assert.equal(resolveTokenColor(map, `--color-accent-${step}`), pink[mirrored], `${theme} --color-accent-${step}`);
      }
      // `energetic` is citron itself, not the accent: it stays where it was.
      assert.equal(
        resolveTokenColor(map, '--color-energetic'),
        resolveTokenColor(theme === 'dark' ? maps.dark : maps.light, '--color-energetic'),
        `${theme} --color-energetic moved with the accent`,
      );
    }
  });

  test(`${sourceName}: one :root override of --zabi-base-* restyles light and dark, surfaces included`, () => {
    const maps = load();
    const overrides = overrideOf('base', stone);
    for (const name of Object.keys(overrides)) assert.ok(!(name in maps.darkOnly), `dark re-declares ${name}`);
    const { light, dark } = themed(maps, overrides);

    // The dark surface roles an app's neutral produces, from the same ladder the
    // build uses: its own steps 900, 850, 800 and 750, hue and chroma kept.
    const ladder = generateSurfaceLadder(stone);

    const expected = {
      light: {
        '--color-surface-base': stone[50],
        '--color-surface-elevated': stone[100],
        '--color-surface-inset': stone[100],
        '--color-headline': stone[900],
        '--color-body': stone[800],
        '--color-description': stone[600],
        '--color-border': stone[300],
        '--color-input-border': stone[500],
        '--color-neutral-subtle': stone[200],
        '--color-action-disabled': stone[250],
        '--color-tooltip-bg': stone[800],
      },
      dark: {
        '--color-surface-base': ladder['surface-base'],
        '--color-surface-raised': ladder['surface-raised'],
        '--color-surface-elevated': ladder['surface-elevated'],
        '--color-surface-overlay': ladder['surface-overlay'],
        '--color-surface-overlay-hover': stone[750],
        '--color-surface-inset': stone[900],
        '--color-card': ladder['surface-raised'],
        '--color-background': stone[900],
        '--color-headline': stone[100],
        '--color-body': stone[200],
        '--color-description': stone[300],
        '--color-border': stone[750],
        '--color-input-border': stone[500],
        '--color-neutral-subtle': stone[700],
        '--color-action-disabled': stone[800],
        '--color-tooltip-bg': stone[200],
      },
    };
    assert.equal(ladder['surface-base'], stone[900]);
    for (const [token, hex] of Object.entries(expected.light)) assert.equal(resolveTokenColor(light, token), hex, `light ${token}`);
    for (const [token, hex] of Object.entries(expected.dark)) assert.equal(resolveTokenColor(dark, token), hex, `dark ${token}`);

    for (const [theme, map] of Object.entries({ light, dark })) {
      for (const step of BASE_STEPS) {
        const mirrored = theme === 'dark' ? 1000 - step : step;
        assert.equal(resolveTokenColor(map, `--color-base-${step}`), stone[mirrored], `${theme} --color-base-${step}`);
      }
    }

    // No role may still resolve to one of the default greys, or to one of the
    // default dark surface levels, in either theme.
    const defaultGreys = new Set([
      ...BASE_STEPS.map((step) => resolveTokenColor(maps.light, `--zabi-base-${step}`)),
      ...Object.values(generateSurfaceLadder()),
    ]);
    for (const [theme, map] of Object.entries({ light, dark })) {
      for (const token of Object.keys(map)) {
        const colour = resolveTokenColor(map, token);
        assert.ok(!colour || !defaultGreys.has(colour), `${theme} ${token} is still a default grey (${colour})`);
      }
    }
  });

  test(`${sourceName}: font tokens default to today's values and follow one override`, () => {
    const { light } = load();
    assert.equal(resolveTokenValue(light, '--font-family-heading'), resolveTokenValue(light, '--font-family-sans'));
    assert.equal(resolveTokenValue(light, '--font-family-sans'), 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"');
    assert.equal(resolveTokenValue(light, '--font-family-mono'), 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace');
    assert.equal(resolveTokenValue(light, '--font-weight-regular'), '400');
    assert.equal(resolveTokenValue(light, '--font-weight-normal'), '400');
    assert.equal(resolveTokenValue(light, '--font-weight-medium'), '500');
    assert.equal(resolveTokenValue(light, '--font-weight-semibold'), '600');
    assert.equal(resolveTokenValue(light, '--font-weight-bold'), '700');

    const display = { ...light, '--font-family-heading': '"Fraunces", var(--font-family-sans)', '--font-weight-regular': '300' };
    assert.equal(resolveTokenValue(display, '--font-family-heading'), `"Fraunces", ${resolveTokenValue(light, '--font-family-sans')}`);
    assert.equal(resolveTokenValue(display, '--font-weight-normal'), '300');
  });
}

test('the theme files apply the heading family to headings, below utilities', () => {
  for (const file of ['dist/zabi-components-theme.css', 'dist/zabi-components-theme-only.css', 'dist/zabi-components.css']) {
    let found = false;
    postcss.parse(read(file)).walkRules((rule) => {
      const selectors = (rule.selectors ?? [rule.selector]).map((s) => s.trim());
      if (!['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].every((h) => selectors.includes(h))) return;
      if (!rule.some((node) => node.type === 'decl' && node.prop === 'font-family' && node.value === 'var(--font-family-heading)')) return;
      // Unlayered, the rule would beat a `font-*` utility on the heading itself.
      assert.equal(rule.parent.type, 'atrule', file);
      assert.equal(`${rule.parent.name} ${rule.parent.params}`, 'layer base', file);
      found = true;
    });
    assert.ok(found, `${file}: no h1–h6 rule using --font-family-heading`);
  }
});

/**
 * The hand-written classes sit below an app's utilities.
 *
 * `.border-border` used to ship unlayered, so it beat every utility in the app,
 * `border-s-8 border-s-red-500` included. Now the class rules are in
 * `@layer components`, and an app's Tailwind (in `utilities`) wins. What stays
 * outside the layer is on purpose: a state rule has to beat the utility that sets
 * the same property at rest, and a few classes have a generated utility of the
 * same name with another value.
 */
const layerOf = (rule) => {
  for (let node = rule.parent; node && node.type !== 'root'; node = node.parent) {
    if (node.type === 'atrule' && node.name === 'layer') return node.params;
  }
  return null;
};
const rulesFor = (file, selector) => {
  const found = [];
  postcss.parse(read(file)).walkRules((rule) => {
    if ((rule.selectors ?? [rule.selector]).map((s) => s.trim()).includes(selector)) found.push(rule);
  });
  return found;
};

test('the hand-written class rules are in @layer components in the Tailwind bundles', () => {
  for (const file of ['dist/zabi-components-theme.css', 'dist/zabi-components-theme-only.css']) {
    for (const selector of ['.border-border', '.bg-card', '.text-headline', '.z-modal', '.rounded-button', '.material-bar']) {
      const rules = rulesFor(file, selector).filter((rule) => rule.parent.type === 'atrule' || rule.parent.type === 'root');
      assert.ok(rules.length > 0, `${file}: ${selector} missing`);
      for (const rule of rules) assert.equal(layerOf(rule), 'components', `${file}: ${selector} must be in @layer components`);
    }
  }
});

test('state rules and the forced-colours rules stay outside the layers', () => {
  for (const file of ['dist/zabi-components-theme.css', 'dist/zabi-components-theme-only.css']) {
    for (const selector of ['.active\\:bg-card-active:active', '.disabled\\:bg-input-disabled:disabled', '.toggle-switch']) {
      const rules = rulesFor(file, selector);
      assert.ok(rules.length > 0, `${file}: ${selector} missing`);
      for (const rule of rules) assert.equal(layerOf(rule), null, `${file}: ${selector} must beat the utility it is the state of`);
    }
  }
});

test('the dark and colour bundles carry no class rules', () => {
  for (const file of ['dist/zabi-components-theme-dark.css', 'dist/zabi-components-theme-dark-only.css', 'dist/zabi-components-colors.css']) {
    postcss.parse(read(file)).walkRules((rule) => {
      const selectors = (rule.selectors ?? [rule.selector]).map((s) => s.trim());
      assert.ok(
        // Only `.zabi-theme-scope` (and its states) is a class of ours in these files.
        selectors.every((selector) => !/^\.(?!dark\b|zabi-theme-scope\b)/.test(selector)),
        `${file}: class rule ${selectors.join(', ')}`,
      );
    });
  }
});

/**
 * A hand-written class that is layered must not lose to a generated one.
 *
 * Tailwind makes `.text-success` from `--color-success` (the fill); the library's
 * rule points at `--color-success-text`. Unlayered the rule wins. In
 * `@layer components` the generated utility would, and every success label would
 * turn into the fill colour. This compiles each bundle with Tailwind, asks for
 * every layered class, and fails where the two disagree: the class belongs in
 * UNLAYERED_CLASSES in scripts/build-css.js.
 */
test('no layered hand-written class is overridden by a different generated utility', async () => {
  const { default: tailwindcss } = await import('@tailwindcss/postcss');
  for (const file of ['dist/zabi-components-theme.css', 'dist/zabi-components-theme-only.css']) {
    const names = new Set();
    postcss.parse(read(file)).walkAtRules('layer', (layer) => {
      if (layer.params !== 'components') return;
      layer.each((rule) => {
        if (rule.type !== 'rule') return;
        for (const selector of rule.selectors) {
          const [, name] = selector.trim().match(/^\.([\w-]+)$/) ?? [];
          if (name) names.add(name);
        }
      });
    });
    const source = path.join(projectRoot, file);
    const input = `@import "tailwindcss" source(none);\n@source inline("${[...names].join(' ')}");\n@import "${source}";\n`;
    const out = await postcss([tailwindcss()]).process(input, { from: path.join(projectRoot, 'dist/__layer-check.css') });
    const by = {};
    postcss.parse(out.css).walkRules((rule) => {
      const layer = layerOf(rule);
      if (layer !== 'components' && layer !== 'utilities') return;
      for (const selector of rule.selectors.map((s) => s.trim())) {
        if (!/^\.[\w-]+$/.test(selector)) continue;
        (by[selector] ??= {})[layer] = rule.nodes
          .filter((node) => node.type === 'decl')
          .map((node) => `${node.prop}:${node.value.replace(/\s+/g, ' ')}`)
          .join(';');
      }
    });
    const differ = Object.entries(by)
      .filter(([, v]) => v.components && v.utilities && v.components !== v.utilities)
      .map(([selector]) => selector);
    assert.deepEqual(differ, [], `${file}: layered classes beaten by a generated utility with another value`);
    assert.ok(Object.values(by).some((v) => v.components && v.utilities), `${file}: the check compared nothing`);
  }
});

/**
 * The focus ring composes with Tailwind's shadow and ring utilities.
 *
 * As a plain box-shadow in `@layer components` it lost to any `shadow-*` or
 * `ring-*` utility on the same element. It is handed to
 * `--tw-ring-offset-shadow`, one of the five properties those utilities build
 * their box-shadow from, and painted from the same five when no utility is
 * there. playwright/focus-ring.spec.ts measures the result in a browser; this
 * holds the published rule to the shape that makes it work.
 */
test('the focus ring is drawn through the channel shadow utilities compose', () => {
  const channel = ['--tw-inset-shadow', '--tw-inset-ring-shadow', '--tw-ring-offset-shadow', '--tw-ring-shadow', '--tw-shadow'];
  for (const file of ['dist/zabi-components-theme.css', 'dist/zabi-components-theme-only.css', 'dist/zabi-components.css']) {
    for (const selector of ['.focus-ring:focus-visible', '.focus-brand:focus-visible', '.focus-nav:focus-visible']) {
      const rules = [];
      postcss.parse(read(file)).walkRules((rule) => {
        const selectors = (rule.selectors ?? [rule.selector]).map((s) => s.trim());
        // The forced-colours rule lists the same selector; it sets an outline, not a shadow.
        if (selectors.includes(selector) && rule.some((node) => node.type === 'decl' && node.prop === 'box-shadow')) rules.push(rule);
      });
      assert.equal(rules.length, 1, `${file}: one ${selector} rule with a box-shadow`);
      const [rule] = rules;
      // Below utilities, so that a utility's box-shadow is the one that carries the ring.
      assert.equal(`${rule.parent.name} ${rule.parent.params}`, 'layer components', file);
      const value = (prop) => rule.nodes.find((node) => node.type === 'decl' && node.prop === prop)?.value.replace(/\s+/g, ' ');
      assert.equal(
        value('--tw-ring-offset-shadow'),
        '0 0 0 2px var(--zabi-focus-ring-offset-color), 0 0 0 4px var(--zabi-focus-ring-color)',
        `${file} ${selector}: the 2px gap, then the 2px ring`,
      );
      const shadow = value('box-shadow');
      const positions = channel.map((name) => shadow.indexOf(`var(${name}`));
      assert.ok(positions.every((at) => at >= 0), `${file} ${selector}: box-shadow reads all five properties (${shadow})`);
      assert.deepEqual([...positions].sort((a, b) => a - b), positions, `${file} ${selector}: in Tailwind's order`);
      // A literal ring here would be dropped by the first utility on the element.
      assert.ok(!/\d+px/.test(shadow), `${file} ${selector}: no ring written into box-shadow itself (${shadow})`);
    }
  }
});

/**
 * No token is ever removed or renamed without someone deciding to.
 *
 * The hash snapshot above cannot say that: it changes on every edit, and
 * refreshing it accepts a removal as readily as an addition. This list only
 * grows. UPDATE_SNAPSHOTS=1 adds new names; a name that has gone missing fails
 * either way, and taking it out of the list is a hand edit — that is, a
 * breaking change somebody signed off.
 */
test('no published token has been removed or renamed', () => {
  const namesFile = path.join(__dirname, '__snapshots__', 'theme-token-names.snap.json');
  const { light, darkOnly } = readThemeMaps(read('dist/zabi-components-colors.css'));
  const current = new Set([...Object.keys(light), ...Object.keys(darkOnly)]);
  const frozen = JSON.parse(fs.readFileSync(namesFile, 'utf8'));

  if (process.env.UPDATE_SNAPSHOTS === '1') {
    const merged = [...new Set([...frozen, ...current])].sort();
    fs.writeFileSync(namesFile, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
  }

  const expected = JSON.parse(fs.readFileSync(namesFile, 'utf8'));
  const removed = expected.filter((name) => !current.has(name));
  assert.deepEqual(removed, [], 'tokens removed or renamed');
  const unrecorded = [...current].filter((name) => !expected.includes(name)).sort();
  assert.deepEqual(unrecorded, [], 'new tokens not recorded yet: run UPDATE_SNAPSHOTS=1 npm run test:themes');
});

test('--color-action-secondary-text is published without a value, in both modes and in a scope', () => {
  // With a value it would be resolved on the root, and be the page's headline on a brand block.
  const { light, darkOnly } = readThemeMaps(read('dist/zabi-components-colors.css'));
  assert.equal(light['--color-action-secondary-text'], 'initial');
  assert.equal(darkOnly['--color-action-secondary-text'], 'initial');
  assert.equal(read('dist/zabi-components-theme-scope.css').match(/--color-action-secondary-text: initial;/g)?.length, 3);
  // The app's own value is never replaced by the prebuilt file's light half.
  postcss.parse(read('dist/zabi-components.css')).walkAtRules('layer', (layer) => {
    if (layer.params === 'theme') layer.walkDecls('--color-action-secondary-text', () => assert.fail('declared in the theme layer'));
  });
});

/* ------------------------------------------------------------------
 * The prebuilt `zabi-components/css` next to an app's own Tailwind.
 *
 * It carries its own utilities in `@layer utilities`. Imported after the app,
 * a plain `.hidden` of ours would come later in the same layer than the app's
 * `sm:inline` and win. build-css.js therefore gives every plain utility zero
 * specificity, and the token declarations that are not Tailwind's own sit in
 * a rule of specificity 0 too, so an app's `@theme` wins over them.
 * ------------------------------------------------------------------ */

const utilityRules = () => {
  const rules = [];
  postcss.parse(read('dist/zabi-components.css')).each((node) => {
    if (node.type === 'atrule' && node.name === 'layer' && node.params === 'utilities') {
      node.each((child) => child.type === 'rule' && rules.push(child));
    }
  });
  return rules;
};

test('prebuilt css: plain utilities are :where() wrapped, variants are not', () => {
  const selectors = utilityRules().flatMap((rule) => rule.selectors);
  assert.ok(selectors.includes(':where(.hidden)'));
  assert.ok(selectors.includes('.sm\\:flex-row'));
  assert.ok(!selectors.includes('.hidden'));
  const unwrapped = selectors.filter((selector) => {
    const name = selector.replace(/\\\[[^\]]*\\\]/g, '');
    return !name.startsWith(':where(') && !/\\:/.test(name);
  });
  assert.deepEqual(unwrapped, []);
});

test('prebuilt css after an app Tailwind build: the app variant is not beaten by our plain class', async () => {
  const { default: tailwindcss } = await import('@tailwindcss/postcss');
  const css = [
    '@import "tailwindcss";',
    `@import "${path.join(projectRoot, 'dist/zabi-components.css')}";`,
    '@source inline("hidden sm:inline");',
  ].join('\n');
  const { css: out } = await postcss([tailwindcss()]).process(css, { from: path.join(projectRoot, 'tests/app.css') });
  const root = postcss.parse(out);
  const hidden = [];
  let variantAt = -1;
  let index = 0;
  root.walkRules((rule) => {
    index += 1;
    if (rule.selectors.includes('.sm\\:inline') && variantAt < 0) variantAt = index;
    if (rule.selectors.some((s) => /^(:where\()?\.hidden\)?$/.test(s))) hidden.push({ selector: rule.selector, index });
  });
  assert.ok(variantAt > 0, 'the app generates sm:inline');
  // Our copy comes after the app's variant, and must not out-rank it.
  const ours = hidden.filter((rule) => rule.index > variantAt);
  assert.ok(ours.length > 0, 'the package copy of .hidden follows the app variant');
  for (const rule of ours) assert.equal(rule.selector, ':where(.hidden)');
});

test('prebuilt css: tokens that are not Tailwind defaults sit at specificity 0', () => {
  const themeLayer = postcss.parse(read('dist/zabi-components.css')).nodes.find(
    (node) => node.type === 'atrule' && node.name === 'layer' && node.params === 'theme',
  );
  const selectorOf = (prop) => {
    const found = [];
    themeLayer.each((rule) => {
      if (rule.type === 'rule' && rule.some((decl) => decl.prop === prop)) found.push(rule.selector.replace(/\s+/g, ' '));
    });
    return found;
  };
  assert.deepEqual(selectorOf('--font-family-heading'), [':where(:root, :host)']);
  assert.deepEqual(selectorOf('--font-family-sans'), [':where(:root, :host)']);
  assert.deepEqual(selectorOf('--font-sans'), [':root, :host']);
  assert.deepEqual(selectorOf('--color-red-500'), [':root, :host']);
});

/* ------------------------------------------------------------------
 * G8 (#5): an app leaves out the classes of the components it does not use.
 *
 *   @import "tailwindcss";
 *   @import "zabi-components/theme-core";
 *   @import "zabi-components/theme-dark-core";
 *   @import "zabi-components/source/Button";
 *
 * Everything docs/theme-imports.md says under "Only the components you use"
 * is held here, by building what an app would: a folder with the package in
 * node_modules (a symlink, as under pnpm) and Tailwind compiling its CSS.
 * ------------------------------------------------------------------ */

const SOURCE_LINE = '@source "./**/*.{svelte,js}";';
const sources = componentSources();
const componentNames = Object.keys(sources.components);

/** The compiled components. `build:css` does not make them; `build:lib` does. */
function ensureBuiltComponents() {
  if (fs.existsSync(path.join(projectRoot, 'dist/atoms/Button.svelte'))) return;
  const result = spawnSync('npm', ['run', 'build:components'], { cwd: projectRoot, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`build:components failed:\n${result.stdout}\n${result.stderr}`);
}

let appDir = null;
/** An app folder whose node_modules holds this package and Tailwind, both as symlinks. */
function appFolder() {
  if (appDir) return appDir;
  ensureBuiltComponents();
  appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zabi-g8-app-'));
  fs.mkdirSync(path.join(appDir, 'node_modules'));
  fs.mkdirSync(path.join(appDir, 'src'));
  const tailwindDir = path.dirname(createRequire(import.meta.url).resolve('tailwindcss/package.json'));
  fs.symlinkSync(projectRoot, path.join(appDir, 'node_modules', 'zabi-components'), 'dir');
  fs.symlinkSync(tailwindDir, path.join(appDir, 'node_modules', 'tailwindcss'), 'dir');
  // The app's own page: it names two tokens no component of the test uses.
  fs.writeFileSync(
    path.join(appDir, 'src', 'page.svelte'),
    '<p style="color: var(--color-citron-50); background: var(--color-pine-300)">x</p>\n',
  );
  process.on('exit', () => fs.rmSync(appDir, { recursive: true, force: true }));
  return appDir;
}

const TAILWIND = '@import "tailwindcss" source(none);';
const CORE = ['@import "zabi-components/theme-core";', '@import "zabi-components/theme-dark-core";'];
const ONLY = ['@import "zabi-components/theme-only";', '@import "zabi-components/theme-dark-only";'];
const SCOPE = '@import "zabi-components/theme-scope";';
const sourceImports = (names) => names.map((name) => `@import "zabi-components/source/${name}";`);
const TEN = ['Button', 'Input', 'Text', 'Heading', 'Card', 'Modal', 'Select', 'Checkbox', 'Toast', 'Tabs'];

const appBuilds = new Map();
/** What the app's Tailwind build gives for these lines. `minify` is the production build. */
async function appBuild(lines, { minify = false } = {}) {
  const key = `${minify}\n${lines.join('\n')}`;
  if (!appBuilds.has(key)) {
    const { default: tailwindcss } = await import('@tailwindcss/postcss');
    const app = appFolder();
    const from = path.join(app, 'src', `app-${appBuilds.size}.css`);
    const result = await postcss([tailwindcss({ base: app, optimize: minify })]).process(lines.join('\n'), { from });
    appBuilds.set(key, result.css);
  }
  return appBuilds.get(key);
}

const gzipSize = (text) => zlib.gzipSync(Buffer.from(text), { level: 9 }).length;

/** `.sm\:flex-row` -> `sm:flex-row`: the class as it is written in markup. */
const unescapeClass = (name) => name.replace(/\\([0-9a-f]{1,6}) ?/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');

/** The classes Tailwind generated: the first class of every selector in `@layer utilities`. */
function generatedClasses(css) {
  const names = new Set();
  postcss.parse(css).walkRules((rule) => {
    if (layerOf(rule) !== 'utilities') return;
    for (let up = rule.parent; up; up = up.parent) if (up.type === 'rule') return; // nested: its parent has the class
    for (const selector of rule.selectors) {
      const match = /^\.((?:\\.|[^\s.:>+~,\[\]()#])+)/.exec(selector.trim());
      if (match) names.add(unescapeClass(match[1]));
    }
  });
  return names;
}

/** Every declaration with the selectors and at-rules around it, outside `@layer theme`. */
function declarationKeys(css) {
  const keys = new Set();
  postcss.parse(css).walkDecls((decl) => {
    const context = [];
    for (let up = decl.parent; up && up.type !== 'root'; up = up.parent) {
      context.unshift(up.type === 'rule' ? up.selector.replace(/\s+/g, ' ') : `@${up.name} ${up.params}`);
    }
    if (context[0] === '@layer theme') return;
    keys.add(`${context.join(' | ')} { ${decl.prop}: ${decl.value.replace(/\s+/g, ' ')} }`);
  });
  return keys;
}

/** The theme variables Tailwind declared on `:root`. */
function declaredTokens(css) {
  const names = new Set();
  postcss.parse(css).walkAtRules('layer', (layer) => {
    if (layer.params === 'theme') layer.walkDecls((decl) => names.add(decl.prop));
  });
  return names;
}

/** Not the ones published without a value (`initial`): Tailwind declares nothing for those. */
const themeTokens = () => {
  const names = new Set();
  postcss.parse(read('dist/zabi-components-theme-core.css')).walkAtRules('theme', (theme) =>
    theme.walkDecls((decl) => decl.value.trim() !== 'initial' && names.add(decl.prop)),
  );
  return names;
};

test('G8: theme-core and theme-dark-core are the -only files without the @source line and the scope', () => {
  const only = read('dist/zabi-components-theme-only.css');
  const core = read('dist/zabi-components-theme-core.css');
  const darkOnly = read('dist/zabi-components-theme-dark-only.css');
  const darkCore = read('dist/zabi-components-theme-dark-core.css');
  const scope = read('dist/zabi-components-theme-scope.css');

  assert.ok(only.startsWith(`${SOURCE_LINE}\n\n`));
  assert.ok(!core.includes('@source'), 'theme-core scans nothing');
  for (const [file, css] of [['theme-core', core], ['theme-dark-core', darkCore]]) {
    assert.ok(!css.includes('.zabi-theme-scope'), `${file} has no scope rules`);
    assert.ok(!css.includes('@import'), `${file} does not import Tailwind`);
  }
  // Byte for byte: the -only file is the core file plus those two parts.
  const body = core.slice(0, -1);
  const lightScope = only.slice(`${SOURCE_LINE}\n\n`.length + body.length);
  assert.equal(only, `${SOURCE_LINE}\n\n${body}${lightScope}`);
  assert.ok(only.slice(`${SOURCE_LINE}\n\n`.length).startsWith(body));
  assert.match(lightScope, /^\n\n\/\* \.zabi-theme-scope/);

  // The dark files open with two comment lines; the second says what to import first.
  const comment = (css) => css.split('\n').slice(0, 2).join('\n');
  const afterComment = (css) => css.split('\n').slice(2).join('\n');
  assert.match(comment(darkCore), /Import this file after zabi-components\/theme-core/);
  assert.ok(afterComment(darkCore).startsWith('[data-theme="light"] {'));
  const darkBody = afterComment(darkCore).slice(0, -1);
  assert.ok(afterComment(darkOnly).startsWith(darkBody));
  const darkScope = afterComment(darkOnly).slice(darkBody.length);
  // And the scope file is the two halves that were cut, light first.
  assert.equal(scope, `${lightScope.trimStart().trimEnd()}\n\n${darkScope.trimStart().trimEnd()}\n`);
  assert.ok(scope.includes('.zabi-theme-scope[data-theme="light"]') && scope.includes(':where(.dark, [data-theme="dark"]) .zabi-theme-scope'));
});

test('G8: every component has a source file, and each names files that are in dist', () => {
  ensureBuiltComponents();
  const dir = path.join(projectRoot, 'dist/source');
  const expected = [...componentNames, ...SOURCE_LAYERS, ...Object.keys(HELPER_SOURCES)].sort();
  assert.deepEqual(fs.readdirSync(dir).map((name) => name.replace(/\.css$/, '')).sort(), expected);
  // Every `.svelte` file of a layer is an exported component with a file, or an internal one without.
  const internalNames = Object.keys(sources.internal);
  for (const layer of SOURCE_LAYERS) {
    for (const file of fs.readdirSync(path.join(projectRoot, 'src/components', layer))) {
      if (!file.endsWith('.svelte')) continue;
      const name = file.slice(0, -7);
      assert.ok(componentNames.includes(name) !== internalNames.includes(name), `${layer}/${file} is neither exported nor internal, or both`);
    }
  }
  // `source/<Name>` is a path an app writes: none for a file that is not exported.
  assert.deepEqual(internalNames.sort(), [
    'FieldMessages', 'ListItemLeading', 'MonthGrid', 'PropsTable', 'SelectionControl',
    'TemporalField', 'TimeColumn', 'ToasterToast', 'TopNavbarSheetContent',
  ]);
  assert.ok(componentNames.length >= 118, 'the component list shrank');
  for (const name of expected) {
    const css = read(`dist/source/${name}.css`);
    const root = postcss.parse(css);
    root.walkComments((comment) => comment.remove());
    // `@source` lines and nothing else: no rule, no import.
    assert.ok(root.nodes.length > 0, `${name}: empty`);
    for (const node of root.nodes) {
      assert.equal(node.type === 'atrule' && node.name, 'source', `${name}: ${node.toString()}`);
      const target = /^"(\.\.\/[^"*]+)"$/.exec(node.params)?.[1];
      assert.ok(target, `${name}: ${node.params} is not one file`);
      assert.ok(fs.existsSync(path.join(dir, target)), `${name}: ${target} is not in dist`);
    }
  }
});

test('G8: a source file follows imports: the component itself, what it draws, and what those import', () => {
  const layerOfComponent = (name) => SOURCE_LAYERS.find((layer) => fs.existsSync(path.join(projectRoot, 'src/components', layer, `${name}.svelte`)));
  for (const name of componentNames) {
    const paths = sources.components[name];
    assert.ok(paths.includes(`${layerOfComponent(name)}/${name}.svelte`), `${name} lists itself`);
    for (const item of paths) {
      const drawn = /^(?:atoms|molecules|organisms)\/(\w+)\.svelte$/.exec(item)?.[1];
      if (!drawn || drawn === name) continue;
      for (const inner of sources.components[drawn] ?? sources.internal[drawn]) assert.ok(paths.includes(inner), `${name} draws ${drawn} but does not list ${inner}`);
    }
  }
  // The example in the docs: Modal draws a Card.
  assert.ok(sources.components.Modal.includes('atoms/Card.svelte'));
  // A type-only import is not followed, and no barrel is: either would list files that add nothing or everything.
  for (const name of componentNames) {
    assert.ok(!sources.components[name].some((item) => /(^|\/)index\.js$/.test(item)), `${name} lists a barrel`);
  }
  // Each layer is the union of its components.
  for (const layer of SOURCE_LAYERS) {
    const all = { ...sources.components, ...sources.internal };
    const union = new Set(Object.keys(all).filter((name) => layerOfComponent(name) === layer).flatMap((name) => all[name]));
    assert.deepEqual(sources.layers[layer], [...union].sort());
  }
});

test('G8: an app that lists two components gets the classes of those two and no others', async () => {
  const two = await appBuild([TAILWIND, ...CORE, ...sourceImports(['Heading', 'Text'])]);
  const everything = await appBuild([TAILWIND, ...ONLY]);
  const handWritten = read('dist/zabi-components-theme-core.css');
  const scanned = [...new Set([...sources.components.Heading, ...sources.components.Text])].map((item) => read(`dist/${item}`)).join('\n');

  const classes = generatedClasses(two);
  assert.ok(classes.size > 20, `only ${classes.size} classes: the source files were not scanned`);
  const strays = [...classes].filter((name) => !scanned.includes(name) && !handWritten.includes(`.${name.replace(/[:[\]/.%]/g, '\\$&')}`) && !handWritten.includes(`.${name}`));
  assert.deepEqual(strays, [], 'classes no listed file names');

  // What the full scan generates and this build does not: most of it.
  const all = generatedClasses(everything);
  for (const name of classes) assert.ok(all.has(name), `${name} is not in the theme-only build`);
  assert.ok(classes.size < all.size / 4, `${classes.size} of ${all.size} classes`);
  // Modal is not listed: the classes it needs beyond those of the two are not there. Listed, they are.
  const withModal = generatedClasses(await appBuild([TAILWIND, ...CORE, ...sourceImports(['Heading', 'Text', 'Modal'])]));
  const modalNeeds = [...withModal].filter((name) => !classes.has(name));
  assert.ok(modalNeeds.length > 50, `Modal adds only ${modalNeeds.length} classes: the control is too weak`);
  for (const name of classes) assert.ok(withModal.has(name), `${name} went away when Modal was added`);
  for (const name of withModal) assert.ok(all.has(name), `${name} is not in the theme-only build`);

  // The hand-written rules are there whatever is listed; the scope is not.
  assert.match(two, /\.focus-ring\b/);
  assert.ok(!two.includes('.zabi-theme-scope'));
  assert.ok(two.includes('[data-theme="dark"]'), 'the dark tokens are there');
});

test('G8: the three layers, variant-utils and theme-scope give what theme-only and theme-dark-only give', async () => {
  const lean = await appBuild([TAILWIND, ...CORE, SCOPE, ...sourceImports([...SOURCE_LAYERS, ...Object.keys(HELPER_SOURCES)])]);
  const full = await appBuild([TAILWIND, ...ONLY]);
  const [leanKeys, fullKeys] = [declarationKeys(lean), declarationKeys(full)];
  assert.ok(fullKeys.size > 3000, 'the check compared nothing');
  assert.deepEqual([...fullKeys].filter((key) => !leanKeys.has(key)), [], 'in the theme-only build and not in this one');
  assert.deepEqual([...leanKeys].filter((key) => !fullKeys.has(key)), [], 'in this build and not in the theme-only one');
  // The scope comes after the dark tokens, light half first, as in `css` and `colors`.
  const order = ['[data-theme="dark"] {', '.zabi-theme-scope,', ':where(.dark, [data-theme="dark"]) .zabi-theme-scope'].map((text) => lean.indexOf(text));
  assert.ok(order.every((at) => at > 0) && order[0] < order[1] && order[1] < order[2], `order ${order}`);
});

test('G8: Tailwind declares the tokens something uses; theme(static) declares them all', async () => {
  const tokens = themeTokens();
  const two = declaredTokens(await appBuild([TAILWIND, ...CORE, ...sourceImports(['Heading', 'Text'])]));
  assert.ok(two.has('--color-headline') && two.has('--color-action-primary'));
  assert.ok(!two.has('--color-citron-50') && !two.has('--color-pine-300'), 'a token nothing names is left out');
  // The app's own page names them: scanned, they are declared.
  const withPage = declaredTokens(await appBuild([TAILWIND, '@source "./page.svelte";', ...CORE, ...sourceImports(['Heading', 'Text'])]));
  assert.ok(withPage.has('--color-citron-50') && withPage.has('--color-pine-300'));
  // The scan of the whole package finds a use for every token of theme-only.
  const full = declaredTokens(await appBuild([TAILWIND, ...ONLY]));
  assert.deepEqual([...tokens].filter((name) => !full.has(name)), [], 'the docs say theme-only declares every token that has a value');
  assert.ok([...tokens].filter((name) => !full.has(name)).length < [...tokens].filter((name) => !two.has(name)).length);
  // theme(static): every token of the @theme block.
  const fixed = declaredTokens(
    await appBuild([TAILWIND, '@import "zabi-components/theme-core" theme(static);', CORE[1], ...sourceImports(['Heading', 'Text'])]),
  );
  assert.deepEqual([...tokens].filter((name) => !fixed.has(name)), []);
});

test('data-touch-targets: every pointer-coarse class has a second branch with the same declarations, in each way to import the theme', async () => {
  const SETTING = /:where\(\[data-touch-targets="?always"?\], ?\[data-touch-targets="?always"?\] \*\)/;
  const builds = {
    'theme-only': await appBuild([TAILWIND, ...ONLY]),
    'theme-core with Button and Toggle': await appBuild([TAILWIND, ...CORE, ...sourceImports(['Button', 'Toggle'])]),
    css: read('dist/zabi-components.css'),
  };
  const body = (node) => node.nodes.map((child) => child.toString().replace(/\s+/g, ' ')).join(';');
  for (const [name, css] of Object.entries(builds)) {
    let compared = 0;
    postcss.parse(css).walkRules((rule) => {
      if (!/^\.pointer-coarse\\:/.test(rule.selector)) return;
      const coarse = rule.nodes.filter((node) => node.type === 'atrule' && node.params === '(pointer: coarse)');
      const always = rule.nodes.filter((node) => node.type === 'rule' && SETTING.test(node.selector));
      assert.equal(coarse.length, 1, `${name}: ${rule.selector}`);
      assert.equal(always.length, 1, `${name}: ${rule.selector}`);
      assert.equal(body(always[0]), body(coarse[0]), `${name}: ${rule.selector}`);
      compared += 1;
    });
    assert.ok(compared >= 10, `${name}: only ${compared} classes compared`);
  }
});

test('data-required-marks: the rules are in each way to import the theme, stronger than the class that draws the asterisk', async () => {
  const builds = {
    'theme-only': await appBuild([TAILWIND, ...ONLY]),
    'theme-core with Input and FormField': await appBuild([TAILWIND, ...CORE, ...sourceImports(['Input', 'FormField'])]),
    css: read('dist/zabi-components.css'),
  };
  for (const [name, css] of Object.entries(builds)) {
    const found = [];
    postcss.parse(css).walkRules((rule) => {
      if (!/data-required-marks/.test(rule.selector)) return;
      assert.equal(rule.parent.type === 'atrule' && rule.parent.params, 'utilities', `${name}: ${rule.selector}`);
      found.push(`${rule.selector.startsWith('.after\\:text-error.after\\:content-') ? 'label' : 'FormField'} ${rule.nodes.map(String).join(';')}`);
    });
    // Two classes against the utility's one, so the order in the layer does not decide.
    assert.deepEqual(found, ['label content: none', 'FormField display: none'], name);
  }
});

test('data-touch-targets: an app\'s not-pointer-coarse: classes compile as they do without the theme, in the same place', async () => {
  const classes = '@source inline("not-pointer-coarse:p-2 sm:p-3 hover:not-pointer-coarse:p-5 sm:not-pointer-coarse:p-6");';
  // Without `&:not(*)`, which matches nothing: Tailwind's negation of the wrapper around the two branches.
  const rules = (css) => {
    const found = [];
    postcss.parse(css).walkRules((rule) => {
      if (!/^\.(not-pointer|sm\\:p-3$|hover\\:not-|sm\\:not-)/.test(rule.selector)) return;
      rule.walkRules('&:not(*)', (dead) => void dead.remove());
      found.push(rule.toString().replace(/\s+/g, ' ').replace(/, 0\.25rem/g, ''));
    });
    return found;
  };
  const plain = rules(await appBuild([TAILWIND, classes]));
  assert.equal(plain.length, 4);
  assert.deepEqual(rules(await appBuild([TAILWIND, ...CORE, classes])), plain);
});

/**
 * The sizes in docs/theme-imports.md, "What it saves": each row is built here,
 * minified as a production build is, and has to be within 5% of the figure
 * printed (a Tailwind patch release moves them a little).
 */
test('G8: the sizes in docs/theme-imports.md are the sizes of these builds', async () => {
  const doc = fs.readFileSync(path.join(projectRoot, 'docs/theme-imports.md'), 'utf8');
  const rows = {
    '`theme-only` and `theme-dark-only`': [TAILWIND, ...ONLY],
    '`theme-core` and `theme-dark-core`, no component': [TAILWIND, ...CORE],
    'the same with Heading and Text': [TAILWIND, ...CORE, ...sourceImports(['Heading', 'Text'])],
    'the same with 10 components': [TAILWIND, ...CORE, ...sourceImports(TEN)],
    'the same with `source/atoms`': [TAILWIND, ...CORE, ...sourceImports(['atoms'])],
    'the same with the three layers': [TAILWIND, ...CORE, ...sourceImports(SOURCE_LAYERS)],
    'the same with the three layers and `theme-scope`': [TAILWIND, ...CORE, SCOPE, ...sourceImports(SOURCE_LAYERS)],
  };
  const near = (actual, printedKb, what) =>
    assert.ok(Math.abs(actual / 1000 - printedKb) <= printedKb * 0.05, `${what}: the docs say ${printedKb} kB, the build is ${(actual / 1000).toFixed(1)} kB`);
  const measured = {};
  for (const [label, lines] of Object.entries(rows)) {
    const row = new RegExp(`^\\| ${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\| ([\\d.]+) kB \\| ([\\d.]+) kB \\|$`, 'm').exec(doc);
    assert.ok(row, `docs/theme-imports.md has no row "${label}"`);
    const css = await appBuild(lines, { minify: true });
    measured[label] = [css.length, gzipSize(css)];
    near(css.length, Number(row[1]), `${label}, raw`);
    near(gzipSize(css), Number(row[2]), `${label}, gzip`);
  }
  assert.ok(doc.includes(`The 10 components are ${TEN.slice(0, -1).join(', ')} and ${TEN.at(-1)}.`));
  const size = (label) => measured[label];
  const [fullRaw, fullGzip] = size('`theme-only` and `theme-dark-only`');
  // The claim itself, not only the figures: two components under half, ten under two thirds, gzipped.
  assert.ok(size('the same with Heading and Text')[1] < fullGzip * 0.5);
  assert.ok(size('the same with 10 components')[1] < fullGzip * 0.67);
  assert.ok(size('the same with 10 components')[0] < fullRaw * 0.55);

  // "theme-scope costs 80 kB, 4 kB gzipped."
  assert.match(doc, /`theme-scope` costs 80 kB, 4 kB gzipped\./);
  const scoped = await appBuild([TAILWIND, ...CORE, SCOPE], { minify: true });
  const [baseRaw, baseGzip] = size('`theme-core` and `theme-dark-core`, no component');
  near(scoped.length - baseRaw, 80, 'theme-scope, raw');
  assert.ok(Math.abs((gzipSize(scoped) - baseGzip) / 1000 - 4) < 0.5);

  // "That adds about 6 kB (0.8 kB gzipped) to the build with Heading and Text."
  assert.match(doc, /That adds about 6 kB \(0\.8 kB gzipped\) to the build with Heading and Text\./);
  const fixed = await appBuild([TAILWIND, '@import "zabi-components/theme-core" theme(static);', CORE[1], ...sourceImports(['Heading', 'Text'])], { minify: true });
  const [twoRaw, twoGzip] = size('the same with Heading and Text');
  assert.ok(Math.abs((fixed.length - twoRaw) / 1000 - 6) < 1, `theme(static) adds ${fixed.length - twoRaw} bytes`);
  assert.ok(Math.abs((gzipSize(fixed) - twoGzip) / 1000 - 0.8) < 0.3, `theme(static) adds ${gzipSize(fixed) - twoGzip} bytes gzipped`);

  // "Against zabi-components/css (397.7 kB, 44.9 kB gzipped), the file for the 10 components above is 158.0 kB, 22.6 kB gzipped."
  const sentence = /Against `zabi-components\/css` \(([\d.]+) kB, ([\d.]+) kB gzipped\), the file for the 10 components above is ([\d.]+) kB, ([\d.]+) kB gzipped\./.exec(doc);
  assert.ok(sentence, 'the sentence on zabi-components/css is gone');
  const prebuilt = read('dist/zabi-components.css');
  near(prebuilt.length, Number(sentence[1]), 'zabi-components/css, raw');
  near(gzipSize(prebuilt), Number(sentence[2]), 'zabi-components/css, gzip');
  near(size('the same with 10 components')[0], Number(sentence[3]), 'ten components, raw');
  near(size('the same with 10 components')[1], Number(sentence[4]), 'ten components, gzip');
});

/* ------------------------------------------------------------------
 * What Tailwind reads for dist/zabi-components.css (scripts/css-scan-folders.js).
 * ------------------------------------------------------------------ */

test('every top-level folder is either scanned for dist/zabi-components.css or named as left out', async () => {
  const { UNSCANNED_FOLDERS, SCANNED_FOLDERS } = await import('../scripts/css-scan-folders.js');
  const listed = spawnSync('git', ['ls-tree', '-d', '--name-only', 'HEAD'], { cwd: projectRoot, encoding: 'utf8' });
  // Outside a git checkout there is no list of tracked folders to hold the two lists to.
  const tracked = listed.status === 0 ? listed.stdout.split('\n').filter(Boolean) : [...UNSCANNED_FOLDERS, ...SCANNED_FOLDERS];
  const known = new Set([...UNSCANNED_FOLDERS, ...SCANNED_FOLDERS]);
  assert.deepEqual(
    tracked.filter((folder) => !known.has(folder)),
    [],
    'a new top-level folder: add it to UNSCANNED_FOLDERS in scripts/css-scan-folders.js unless it is library or site source',
  );
  assert.deepEqual(UNSCANNED_FOLDERS.filter((folder) => SCANNED_FOLDERS.includes(folder)), []);
  for (const folder of UNSCANNED_FOLDERS) {
    assert.ok(fs.existsSync(path.join(projectRoot, folder)), `${folder} is left out of the scan and does not exist: remove it from the list`);
  }
});

test('a class that only the example app uses is not in dist/zabi-components.css', async () => {
  const { SCANNED_FOLDERS } = await import('../scripts/css-scan-folders.js');
  // The marker is read from the example and never written here: Tailwind scans this folder,
  // and a class spelled out in this file would be in the built CSS because of it.
  const layout = read('examples/form-validation/src/routes/+layout.svelte');
  const marker = /<main class="([^"]*)"/.exec(layout)?.[1].split(/\s+/).find((name) => name.startsWith('max-w-['));
  assert.ok(marker, 'the <main> of the example layout has an arbitrary max-w class, which is the marker of this test');

  const holds = (directory) =>
    fs.readdirSync(directory, { withFileTypes: true }).some((entry) => {
      if (entry.name === 'node_modules' || entry.name === '.svelte-kit') return false;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) return holds(full);
      return entry.isFile() && fs.statSync(full).size < 2_000_000 && fs.readFileSync(full, 'utf8').includes(marker);
    });
  const rootFiles = fs.readdirSync(projectRoot, { withFileTypes: true }).filter((entry) => entry.isFile());
  const elsewhere = [
    ...SCANNED_FOLDERS.filter((folder) => fs.existsSync(path.join(projectRoot, folder)) && holds(path.join(projectRoot, folder))),
    ...rootFiles.filter((entry) => fs.readFileSync(path.join(projectRoot, entry.name), 'utf8').includes(marker)).map((entry) => entry.name),
  ];
  assert.deepEqual(elsewhere, [], `${marker} has to be used in examples/ only for this test to say anything`);

  const width = /\[(.+)\]/.exec(marker)[1];
  const built = read('dist/zabi-components.css');
  assert.ok(!built.includes(`max-width: ${width}`) && !built.includes(`max-width:${width}`), `dist/zabi-components.css has a rule for ${marker}, a class of examples/`);
  // The check can fail: a class of the scanned folders that is written the same way is in the file.
  assert.match(built, /\.max-w-\\\[[^{]*\{\s*max-width:/);
});
