import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parse } from 'svelte/compiler';
import { CODEMOD_FILES } from '../scripts/build-codemod.js';

/**
 * The 9 → 10 codemod, tested as it ships: built into dist/codemod/ and
 * imported, or run, from there under plain Node.
 *
 * `npm run test:codemod`, not vitest: the published artefact only exists
 * after a build, and this file makes its own.
 */

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(projectRoot, 'dist', 'codemod');
const cli = path.join(distDir, 'cli.js');

const built = spawnSync(process.execPath, ['scripts/build-codemod.js'], { cwd: projectRoot, encoding: 'utf8' });
assert.equal(built.status, 0, `build-codemod failed:\n${built.stdout}\n${built.stderr}`);

const { transform, RENAMES, MANUAL, CHECK, TYPE_ONLY } = await import(pathToFileURL(path.join(distDir, 'v10.js')).href);
const { run, transforms } = await import(pathToFileURL(path.join(distDir, 'index.js')).href);

const svelte = (source, options) => transform(source, 'Page.svelte', options);
const script = (body) => `<script lang="ts">\n${body}\n</script>\n`;
const component = (imports, markup) => `${script(imports)}\n${markup}\n`;

/** A directory of files, removed when the test ends. */
function project(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zabi-codemod-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
  return { dir, read: (name) => fs.readFileSync(path.join(dir, name), 'utf8') };
}
const zabi = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('the build puts every codemod file in dist, and the bin can be run', () => {
  for (const file of CODEMOD_FILES) assert.ok(fs.existsSync(path.join(distDir, file)), `missing dist/codemod/${file}`);
  // Every file under codemod/ is in the list the build copies.
  const inSource = fs.readdirSync(path.join(projectRoot, 'codemod'), { recursive: true }).filter((f) => f.endsWith('.js'));
  assert.deepEqual(inSource.map((f) => f.split(path.sep).join('/')).sort(), [...CODEMOD_FILES].sort());
  assert.ok(fs.readFileSync(cli, 'utf8').startsWith('#!/usr/bin/env node'));
  assert.ok(fs.statSync(cli).mode & 0o111, 'cli.js is not executable');
  const manifest = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  assert.equal(manifest.bin['zabi-codemod'], './dist/codemod/cli.js');
  assert.deepEqual(Object.keys(transforms), ['v10']);
});

/* ------------------------------------------------------------------ */
/* The list of renames against the components themselves                */
/* ------------------------------------------------------------------ */

function findComponent(name, dir = path.join(projectRoot, 'src', 'components')) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findComponent(name, full);
      if (found) return found;
    } else if (entry.name === `${name}.svelte`) return full;
  }
  return null;
}

/** The names a component destructures from $props(). */
function propsOf(name) {
  const file = findComponent(name);
  assert.ok(file, `no component file for ${name}`);
  const ast = parse(fs.readFileSync(file, 'utf8'), { modern: true });
  const declaration = ast.instance.content.body
    .filter((node) => node.type === 'VariableDeclaration')
    .flatMap((node) => node.declarations)
    .find((d) => d.init?.type === 'CallExpression' && d.init.callee.name === '$props' && d.id.type === 'ObjectPattern');
  assert.ok(declaration, `${name} has no $props() destructuring`);
  return declaration.id.properties.filter((p) => p.type === 'Property').map((p) => p.key.name ?? p.key.value);
}

test('every rename leads from a name the component no longer has to one it has', () => {
  assert.equal(Object.keys(RENAMES).length, 36);
  for (const [name, renames] of Object.entries(RENAMES)) {
    const props = propsOf(name);
    for (const [from, to] of Object.entries(renames)) {
      assert.ok(!props.includes(from), `${name} still has the prop ${from}`);
      assert.ok(props.includes(to), `${name} has no prop ${to}`);
    }
  }
});

test('every prop reported for a change by hand is one the component no longer has', () => {
  assert.deepEqual(Object.keys(MANUAL).sort(), ['Modal', 'SidebarFooter', 'SidebarNavigation', 'SlideUp']);
  for (const [name, entries] of Object.entries(MANUAL)) {
    const props = propsOf(name);
    for (const prop of Object.keys(entries)) assert.ok(!props.includes(prop), `${name} still has the prop ${prop}`);
  }
});

test('the type-only members are gone from zabi-components/types', () => {
  const types = fs.readFileSync(path.join(projectRoot, 'src', 'types', 'index.ts'), 'utf8');
  for (const [typeName, members] of Object.entries(TYPE_ONLY)) {
    const start = types.search(new RegExp(`^export interface ${typeName}\\b`, 'm'));
    assert.notEqual(start, -1, `no interface ${typeName}`);
    const body = types.slice(start, types.indexOf('\n}', start));
    for (const member of Object.keys(members)) {
      assert.doesNotMatch(body, new RegExp(`^\\s*${member}\\??:`, 'm'), `${typeName} still declares ${member}`);
    }
  }
});

/* ------------------------------------------------------------------ */
/* Markup                                                               */
/* ------------------------------------------------------------------ */

test('every rename in the list is applied to a tag, as a value, a shorthand and a bare attribute', () => {
  for (const [name, renames] of Object.entries(RENAMES)) {
    for (const [from, to] of Object.entries(renames)) {
      const imports = `import { ${name} } from 'zabi-components';\nlet ${from} = $state();`;
      const before = component(imports, `<${name} ${from}={value} />\n<${name} {${from}} />\n<${name} ${from} />\n<${name} ${from}="text" />`);
      const after = component(imports, `<${name} ${to}={value} />\n<${name} ${to}={${from}} />\n<${name} ${to} />\n<${name} ${to}="text" />`);
      const result = svelte(before);
      assert.equal(result.code, after, `${name} ${from}`);
      assert.equal(result.rewrites.length, 4);
      assert.deepEqual(result.manual, []);
      // The result is valid Svelte.
      parse(result.code, { modern: true });
    }
  }
});

test('isOpen → open: bound, bound to another variable, shorthand, one-way', () => {
  const imports = `import { Modal, Drawer, SlideUp, BottomSheet, Dropdown, PhotoViewer, SidebarShell, SidebarNavigation } from 'zabi-components';\nlet isOpen = $state(false);\nlet shown = $state(false);`;
  const before = component(
    imports,
    [
      '<Modal bind:isOpen title="A" />',
      '<Drawer bind:isOpen={shown} />',
      '<SlideUp {isOpen} />',
      '<BottomSheet isOpen={shown && ready} />',
      '<Dropdown isOpen />',
      '<PhotoViewer\n  bind:isOpen\n  images={[]}\n/>',
      '<SidebarShell bind:isOpen={state.open}>{#snippet trigger({ isOpen, toggle })}<button onclick={toggle}>{isOpen}</button>{/snippet}</SidebarShell>',
      '<SidebarNavigation isOpen="{shown}" />',
    ].join('\n'),
  );
  const after = component(
    imports,
    [
      '<Modal bind:open={isOpen} title="A" />',
      '<Drawer bind:open={shown} />',
      '<SlideUp open={isOpen} />',
      '<BottomSheet open={shown && ready} />',
      '<Dropdown open />',
      '<PhotoViewer\n  bind:open={isOpen}\n  images={[]}\n/>',
      // The snippet's isOpen is a value handed to the snippet, not a prop: it stays.
      '<SidebarShell bind:open={state.open}>{#snippet trigger({ isOpen, toggle })}<button onclick={toggle}>{isOpen}</button>{/snippet}</SidebarShell>',
      '<SidebarNavigation open="{shown}" />',
    ].join('\n'),
  );
  const result = svelte(before);
  assert.equal(result.code, after);
  assert.deepEqual(
    result.rewrites.map((r) => [r.line, r.component, r.from, r.to]),
    [
      [7, 'Modal', 'bind:isOpen', 'bind:open={isOpen}'],
      [8, 'Drawer', 'bind:isOpen', 'bind:open'],
      [9, 'SlideUp', '{isOpen}', 'open={isOpen}'],
      [10, 'BottomSheet', 'isOpen', 'open'],
      [11, 'Dropdown', 'isOpen', 'open'],
      [13, 'PhotoViewer', 'bind:isOpen', 'bind:open={isOpen}'],
      [16, 'SidebarShell', 'bind:isOpen', 'bind:open'],
      [17, 'SidebarNavigation', 'isOpen', 'open'],
    ],
  );
});

test('callbacks, aria-label, class and fullWidth on one page', () => {
  const imports = `import { Select, Dropdown, SidebarFooter, SidebarAccountPanel, SidebarNavigation, SidebarPanel, Card, CardHeader, TopNavbar, Button, Alert } from 'zabi-components';`;
  const before = component(
    imports,
    [
      '<Select onEmptyStateAction={add} />',
      '<Dropdown onOptionClick={(option) => pick(option)} ariaLabel="Actions" ariaLabelledby="actions-heading" />',
      '<SidebarFooter onProfileClick={profile} className="mt-2" />',
      '<SidebarAccountPanel {onThemeToggle} onThemeModeChange={mode} onLogout={signOut} onAccount={account} onClose={close} />',
      '<SidebarNavigation onNavigate={go} onSearchClick={search} onEmptyStateAction={add} onProfileClick={profile} ariaLabel="Main" className="w-64" />',
      '<SidebarPanel onSelect={pick} onClose={close} onEmptyStateAction={add} ariaLabel={label} />',
      '<Card className="p-4" ariaLabel={`Trip ${name}`}><CardHeader className={headerClass} /></Card>',
      '<TopNavbar {ariaLabel} {className} />',
      '<Button isFullWidth>Save</Button> <Button isFullWidth={wide}>Save</Button>',
      "<Alert className={cn('mb-2', extra)} />",
    ].join('\n'),
  );
  const after = component(
    imports,
    [
      '<Select onemptystateaction={add} />',
      '<Dropdown onoptionclick={(option) => pick(option)} aria-label="Actions" aria-labelledby="actions-heading" />',
      '<SidebarFooter onprofileclick={profile} class="mt-2" />',
      '<SidebarAccountPanel onthemetoggle={onThemeToggle} onthememodechange={mode} onlogout={signOut} onaccount={account} onclose={close} />',
      '<SidebarNavigation onnavigate={go} onsearchclick={search} onemptystateaction={add} onprofileclick={profile} aria-label="Main" class="w-64" />',
      '<SidebarPanel onselect={pick} onclose={close} onemptystateaction={add} aria-label={label} />',
      '<Card class="p-4" aria-label={`Trip ${name}`}><CardHeader class={headerClass} /></Card>',
      '<TopNavbar aria-label={ariaLabel} class={className} />',
      '<Button fullWidth>Save</Button> <Button fullWidth={wide}>Save</Button>',
      "<Alert class={cn('mb-2', extra)} />",
    ].join('\n'),
  );
  const result = svelte(before);
  assert.equal(result.code, after);
  assert.deepEqual(result.manual, []);
  assert.deepEqual(result.notes, []);
});

test('finds the component through an alias, a namespace, a subpath and <svelte:component>', () => {
  const imports = [
    `import { Modal as Dialog, Card as Tile } from 'zabi-components';`,
    `import { Button as B } from 'zabi-components/atoms';`,
    `import { Drawer } from 'zabi-components/molecules';`,
    `import { SidebarShell } from "zabi-components/organisms";`,
    `import * as Z from 'zabi-components';`,
  ].join('\n');
  const before = component(
    imports,
    '<Dialog isOpen /><Tile className="a" /><B isFullWidth /><Drawer bind:isOpen /><SidebarShell ariaLabel="x" />\n<Z.Modal isOpen /><Z.List className="b" />\n<svelte:component this={Dialog} isOpen />',
  );
  const after = component(
    imports,
    '<Dialog open /><Tile class="a" /><B fullWidth /><Drawer bind:open={isOpen} /><SidebarShell aria-label="x" />\n<Z.Modal open /><Z.List class="b" />\n<svelte:component this={Dialog} open />',
  );
  assert.equal(svelte(before).code, after);
});

test('reads imports from the module script as well', () => {
  const before = `<script module>\n  import { Modal } from 'zabi-components';\n</script>\n\n<Modal isOpen />\n`;
  assert.equal(svelte(before).code, before.replace('isOpen', 'open'));
});

test('leaves every other component and every element alone, whatever its props are called', () => {
  const source = component(
    [
      `import { Heading, Modal as ZabiModal } from 'zabi-components';`,
      `import Modal from './Modal.svelte';`,
      `import { Card, Button } from 'another-library';`,
      `import { Dropdown } from '$lib/ui';`,
      `import * as Other from 'zabi-components-extras';`,
      `let isOpen = $state(false);`,
    ].join('\n'),
    [
      '<Modal bind:isOpen className="x" ariaLabel="y" onclick={close} />',
      '<Card className="p-4" ariaLabel="Trip" />',
      '<Button isFullWidth size="lg" />',
      '<Dropdown isOpen onOptionClick={pick} ariaLabelledby="h" />',
      '<Other.Modal isOpen /><Unknown.Modal isOpen />',
      '<div className="x" ariaLabel="y" isOpen></div>',
      '<textarea size="sm"></textarea>',
      // A zabi component with none of the renamed props keeps a same-named one.
      '<Heading isOpen className="x" ariaLabel="y" isFullWidth />',
      // Modal has no className or ariaLabel rename; SlideUp-style names on it stay.
      '<ZabiModal className="x" ariaLabel="y" isFullWidth onLogout={out} />',
    ].join('\n'),
  );
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual([result.rewrites, result.manual, result.notes], [[], [], []]);
});

test('a file with no import from the package comes back as it was, unparsed', () => {
  const source = '<Modal isOpen /> {#if this is not svelte';
  assert.deepEqual(svelte(source), { code: source, rewrites: [], manual: [], notes: [] });
});

test('--from names a barrel that re-exports the components', () => {
  const source = component(`import { Modal } from '$lib/ui';`, '<Modal isOpen />');
  assert.equal(svelte(source).code, source);
  assert.equal(svelte(source, { from: ['$lib/ui'] }).code, source.replace('isOpen', 'open'));
});

test('keeps the rest of the file byte for byte: comments, spacing, CRLF', () => {
  const before =
    '<script>\r\n\timport { Card } from "zabi-components";\r\n</script>\r\n\r\n<!-- className="in a comment" -->\r\n<Card\r\n\t\tclassName = "p-4"\r\n\t\tariaLabel\r\n\t\t\t= {label}\r\n>\r\n\tclassName="text"\r\n</Card>\r\n';
  const after = before.replace('className = "p-4"', 'class = "p-4"').replace('ariaLabel\r\n', 'aria-label\r\n');
  assert.equal(svelte(before).code, after);
});

/* ------------------------------------------------------------------ */
/* Reported, not rewritten                                              */
/* ------------------------------------------------------------------ */

test('Modal and SlideUp onclick are reported with their lines and not rewritten', () => {
  const source = component(
    `import { Modal, SlideUp, Button } from 'zabi-components';`,
    '<Modal open onclick={(event) => log(event)} />\n<Modal open {onclick} onclose={done} />\n<SlideUp open onclick={close} />\n<Button onclick={save} />',
  );
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual(result.rewrites, []);
  assert.deepEqual(result.manual.map((m) => [m.line, m.component]), [[5, 'Modal'], [6, 'Modal'], [7, 'SlideUp']]);
  for (const reported of result.manual) {
    assert.match(reported.message, /`onclose`/);
    assert.match(reported.message, /\{ reason \}/);
    assert.match(reported.message, /no event/);
  }
  assert.match(result.manual[2].message, /^SlideUp /);
  assert.match(result.manual[2].message, /"swipe"/);
});

test('onlogout and onthemetoggle on SidebarFooter and SidebarNavigation are reported in both spellings, never renamed', () => {
  for (const name of ['SidebarFooter', 'SidebarNavigation']) {
    assert.deepEqual(Object.keys(MANUAL[name]).sort(), [
      'isLightMode', 'lightModeLabel', 'logoutLabel', 'onLogout', 'onThemeToggle', 'onlogout', 'onthemetoggle', 'showLogout', 'showThemeToggle',
    ]);
    for (const from of ['onLogout', 'onThemeToggle', 'onlogout', 'onthemetoggle']) {
      assert.ok(!Object.hasOwn(RENAMES[name], from), `${name} ${from} is still a rename`);
    }
  }
  const source = component(
    `import { SidebarFooter, SidebarNavigation, SidebarAccountPanel } from 'zabi-components';\nlet onThemeToggle = $state();`,
    [
      '<SidebarNavigation {items} onLogout={signOut} {onThemeToggle} />',
      '<SidebarNavigation {items} onlogout={signOut} onthemetoggle={toggle} />',
      '<SidebarFooter onLogout={signOut} onThemeToggle={toggle} />',
      '<SidebarFooter onlogout={signOut} onthemetoggle={toggle} />',
      '<SidebarAccountPanel onlogout={signOut} onthemetoggle={toggle} onthememodechange={mode} />',
    ].join('\n'),
  );
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual(result.rewrites, []);
  assert.deepEqual(result.notes, []);
  assert.deepEqual(
    result.manual.map((m) => [m.line, m.component, m.message.match(/SidebarAccountPanel's `(\w+)`/)?.[1]]),
    [
      [6, 'SidebarNavigation', 'onlogout'],
      [6, 'SidebarNavigation', 'onthemetoggle'],
      [7, 'SidebarNavigation', 'onlogout'],
      [7, 'SidebarNavigation', 'onthemetoggle'],
      [8, 'SidebarFooter', 'onlogout'],
      [8, 'SidebarFooter', 'onthemetoggle'],
      [9, 'SidebarFooter', 'onlogout'],
      [9, 'SidebarFooter', 'onthemetoggle'],
    ],
  );
  for (const report of result.manual) {
    assert.match(report.message, /^Sidebar(Footer|Navigation) has no `on(logout|themetoggle)` in 10\.0\. It was never called\./);
    assert.match(report.message, /Remove it here/);
  }
});

test('the props of the rows the footer does not draw are reported on both components, bound or not, and left on the panel', () => {
  const source = component(
    `import { SidebarFooter, SidebarNavigation, SidebarAccountPanel, TopNavbar } from 'zabi-components';\nlet isLightMode = $state(false);`,
    [
      '<SidebarNavigation {items} showProfile={false} showLogout={false} showThemeToggle={false} />',
      '<SidebarNavigation {items} logoutLabel="Logga ut" lightModeLabel="Ljust" bind:isLightMode />',
      '<SidebarFooter showLogout logoutLabel={label} showThemeToggle={theme} lightModeLabel={light} bind:isLightMode={light} />',
      '<SidebarFooter isLightMode={light} />',
      '<SidebarAccountPanel showLogout={false} showThemeToggle logoutLabel="Logga ut" bind:isLightMode />',
      '<TopNavbar brand="Zabi" showThemeToggle={false} />',
    ].join('\n'),
  );
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual(result.rewrites, []);
  assert.deepEqual(result.notes, []);
  assert.deepEqual(
    result.manual.map((m) => [m.line, m.component, m.message.match(/has no `(\w+)` in 10\.0\. It drew nothing\./)?.[1]]),
    [
      [6, 'SidebarNavigation', 'showLogout'],
      [6, 'SidebarNavigation', 'showThemeToggle'],
      [7, 'SidebarNavigation', 'logoutLabel'],
      [7, 'SidebarNavigation', 'lightModeLabel'],
      [7, 'SidebarNavigation', 'isLightMode'],
      [8, 'SidebarFooter', 'showLogout'],
      [8, 'SidebarFooter', 'logoutLabel'],
      [8, 'SidebarFooter', 'showThemeToggle'],
      [8, 'SidebarFooter', 'lightModeLabel'],
      [8, 'SidebarFooter', 'isLightMode'],
      [9, 'SidebarFooter', 'isLightMode'],
    ],
  );
  // The two that decided whether an empty footer was drawn say what decides it now.
  assert.match(result.manual[0].message, /`showProfile=\{false\}` the footer is not drawn/);
  assert.match(result.manual[1].message, /`showProfile=\{false\}` the footer is not drawn/);
  assert.match(result.manual[2].message, /SidebarAccountPanel's `logoutLabel`/);
  assert.match(result.manual[3].message, /the `strings` of SidebarAccountPanel/);
  assert.doesNotMatch(result.manual[3].message, /SidebarAccountPanel's `lightModeLabel`/);
});

test('the same two are reported in a props object, beside the renames that are still made', () => {
  const source = [
    `import { mount } from 'svelte';`,
    `import { SidebarNavigation, SidebarAccountPanel } from 'zabi-components';`,
    `mount(SidebarNavigation, { target, props: { items, onNavigate: go, onLogout: signOut, onthemetoggle: toggle } });`,
    `mount(SidebarAccountPanel, { target, props: { onLogout: signOut } });`,
    '',
  ].join('\n');
  const result = transform(source, 'main.ts');
  assert.equal(
    result.code,
    source.replace('onNavigate: go', 'onnavigate: go').replace('props: { onLogout: signOut } }', 'props: { onlogout: signOut } }'),
  );
  assert.deepEqual(result.rewrites.map((r) => [r.line, r.component, r.from]), [[3, 'SidebarNavigation', 'onNavigate'], [4, 'SidebarAccountPanel', 'onLogout']]);
  assert.deepEqual(result.manual.map((m) => [m.line, m.component]), [[3, 'SidebarNavigation'], [3, 'SidebarNavigation']]);
});

test('every prop listed to look at is one the component has, and is in neither other list', () => {
  assert.deepEqual(Object.keys(CHECK), ['Textarea']);
  for (const [name, entries] of Object.entries(CHECK)) {
    const props = propsOf(name);
    for (const prop of Object.keys(entries)) {
      assert.ok(props.includes(prop), `${name} has no prop ${prop}`);
      assert.ok(!Object.hasOwn(RENAMES[name] ?? {}, prop) && !Object.hasOwn(MANUAL[name] ?? {}, prop));
    }
  }
});

test('Textarea size is listed to look at, and neither removed nor counted as a change by hand', () => {
  const source = component(
    `import { Textarea, Input } from 'zabi-components';`,
    '<Textarea size="lg" rows={3} />\n<Input size="lg" />',
  );
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual(result.manual, []);
  assert.deepEqual(result.notes.map((m) => [m.line, m.component]), [[5, 'Textarea']]);
  assert.match(result.notes[0].message, /`size` works in 10\.0, as on Input/);
});

test('a spread is reported as something to check, with the names it could carry', () => {
  const source = component(
    `import { Modal, Button, Heading } from 'zabi-components';`,
    '<Modal {...modalProps} />\n<Button {...rest}>Save</Button>\n<Heading {...rest} />',
  );
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual(result.manual, []);
  // Heading has no renamed prop, so its spread is not worth a look.
  assert.deepEqual(result.notes.map((n) => [n.line, n.component]), [[5, 'Modal'], [6, 'Button']]);
  assert.match(result.notes[0].message, /`\{\.\.\.modalProps\}` may carry `isOpen`, `onclick`/);
  assert.match(result.notes[1].message, /`isFullWidth`/);
});

test('a spread on a component whose prop only changed meaning names that prop', () => {
  const source = component(`import { Textarea } from 'zabi-components';`, '<Textarea {...props} />');
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual(result.notes.map((n) => [n.line, n.component]), [[5, 'Textarea']]);
  assert.equal(result.notes[0].message, '`{...props}` may carry `size`: check the object it spreads.');
});

test('old and new name on one tag: reported, neither touched', () => {
  const source = component(
    `import { Card, Modal } from 'zabi-components';`,
    '<Card className="a" class="b" />\n<Modal isOpen={a} bind:open={b} />',
  );
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.deepEqual(result.rewrites, []);
  assert.deepEqual(result.manual.map((m) => [m.line, m.component]), [[5, 'Card'], [6, 'Modal']]);
  assert.match(result.manual[0].message, /both `className` and `class`/);
});

test('a binding to a prop that was never bindable is reported', () => {
  const source = component(`import { Card } from 'zabi-components';`, '<Card bind:className />');
  const result = svelte(source);
  assert.equal(result.code, source);
  assert.equal(result.manual.length, 1);
});

/* ------------------------------------------------------------------ */
/* Props written as an object                                           */
/* ------------------------------------------------------------------ */

test('mount, hydrate and render: the props object is rewritten', () => {
  const before = [
    `import { mount, hydrate } from 'svelte';`,
    `import { render } from '@testing-library/svelte';`,
    `import { Modal, Card as Tile, Dropdown } from 'zabi-components';`,
    `import Own from './Own.svelte';`,
    `const isOpen = true;`,
    `mount(Modal, { target, props: { isOpen, title: 'A' } });`,
    `hydrate(Tile, { target, props: { className: 'p-4', 'ariaLabel': 'Trip', "title": 'x' } });`,
    `render(Dropdown, { isOpen: true, onOptionClick() {}, ariaLabelledby: id });`,
    `render(Dropdown, { props: { isOpen: false }, context });`,
    `render(Own, { isOpen: true, className: 'x' });`,
    `mount(Own, { target, props: { isOpen } });`,
    `mount(Modal, { target, isOpen: true });`,
    `other(Modal, { props: { isOpen: true } });`,
    ``,
  ].join('\n');
  const after = before
    .replace(`{ isOpen, title: 'A' }`, `{ open: isOpen, title: 'A' }`)
    .replace(`{ className: 'p-4', 'ariaLabel': 'Trip', "title": 'x' }`, `{ class: 'p-4', 'aria-label': 'Trip', "title": 'x' }`)
    .replace(`{ isOpen: true, onOptionClick() {}, ariaLabelledby: id }`, `{ open: true, onoptionclick() {}, 'aria-labelledby': id }`)
    .replace(`{ props: { isOpen: false }, context }`, `{ props: { open: false }, context }`);
  for (const filename of ['modal.test.ts', 'modal.test.js', 'state.svelte.ts']) {
    const result = transform(before, filename);
    assert.equal(result.code, after, filename);
    assert.deepEqual(result.rewrites.map((r) => r.line), [6, 7, 7, 8, 8, 8, 9]);
    assert.deepEqual(result.manual, []);
  }
});

test('a key that needs quotes gets the quotes the file imports with', () => {
  const before = `import { Card } from "zabi-components";\nrender(Card, { ariaLabel: "Trip", className: "p-4" });\n`;
  assert.equal(transform(before, 'card.test.ts').code, before.replace('ariaLabel', '"aria-label"').replace('className', 'class'));
});

test('an object typed as the props of a component is rewritten', () => {
  const before = script(
    [
      `import type { ComponentProps } from 'svelte';`,
      `import { Modal, SidebarNavigation as Nav, type ModalProps, type CardProps as TileProps } from 'zabi-components';`,
      `import type { BottomSheetProps } from 'zabi-components/types';`,
      `import type * as T from 'zabi-components/types';`,
      `import type { DrawerProps } from './own-types';`,
      `const a: ModalProps = { isOpen: true, title: 'A' };`,
      `const b: Partial<TileProps> = { className: 'p-4', ariaLabel: 'Trip' };`,
      `const c = { isOpen: false } satisfies BottomSheetProps;`,
      `const d = { isOpen: false } as T.PhotoViewerProps;`,
      `const e: ComponentProps<typeof Nav> = { onNavigate: go, get isOpen() { return shown; } };`,
      `const f: DrawerProps = { isOpen: true };`,
      `const g = { isOpen: true, className: 'x' };`,
      `const h: ComponentProps<typeof Own> = { isOpen: true };`,
    ].join('\n'),
  );
  const after = before
    .replace(`{ isOpen: true, title: 'A' }`, `{ open: true, title: 'A' }`)
    .replace(`{ className: 'p-4', ariaLabel: 'Trip' }`, `{ class: 'p-4', 'aria-label': 'Trip' }`)
    .replace(`{ isOpen: false } satisfies`, `{ open: false } satisfies`)
    .replace(`{ isOpen: false } as`, `{ open: false } as`)
    .replace(`{ onNavigate: go, get isOpen()`, `{ onnavigate: go, get open()`);
  const result = svelte(before);
  assert.equal(result.code, after);
  assert.equal(result.rewrites.length, 7);
  parse(result.code, { modern: true });
});

test('members of the exported types that were never props are reported, not renamed', () => {
  const source = [
    `import type { ButtonProps, AlertProps, TooltipProps, InputProps } from 'zabi-components/types';`,
    `export const a: ButtonProps = { className: 'x', iconLeft: Icon, ariaLabel: 'Save', isFullWidth: true };`,
    `export const b: AlertProps = { type: 'error', className: 'y' };`,
    `export const c: TooltipProps = { position: 'top' };`,
    `export const d: InputProps = { className: 'z', size: 'lg' };`,
    ``,
  ].join('\n');
  const result = transform(source, 'props.ts');
  // isFullWidth and Alert's className were props: those two are renames.
  assert.equal(result.code, source.replace('isFullWidth', 'fullWidth').replace(`className: 'y'`, `class: 'y'`));
  assert.deepEqual(
    result.manual.map((m) => [m.line, m.component, m.message.match(/has no `(\w+)`/)?.[1]]),
    [
      [2, 'Button', 'className'],
      [2, 'Button', 'iconLeft'],
      [2, 'Button', 'ariaLabel'],
      [3, 'Alert', 'type'],
      [4, 'Tooltip', 'position'],
      [5, 'Input', 'className'],
    ],
  );
  assert.match(result.manual[1].message, /render the icon in `children`/);
});

test('Modal onclick, Textarea size, a spread and a clash in an object are reported', () => {
  const source = [
    `import { render } from '@testing-library/svelte';`,
    `import { Modal, Textarea, Card } from 'zabi-components';`,
    `render(Modal, { open: true, onclick: close });`,
    `render(Textarea, { props: { size: 'sm' } });`,
    `render(Modal, { ...shared, title: 'A' });`,
    `render(Card, { className: 'a', class: 'b' });`,
    ``,
  ].join('\n');
  const result = transform(source, 'page.test.ts');
  assert.equal(result.code, source);
  assert.deepEqual(result.manual.map((m) => [m.line, m.component]), [[3, 'Modal'], [6, 'Card']]);
  assert.deepEqual(result.notes.map((n) => [n.line, n.component]), [[4, 'Textarea'], [5, 'Modal']]);
});

test('a Storybook file: args and argTypes of the component named by the default export', () => {
  const story = (meta) =>
    [
      `import type { Meta, StoryObj } from '@storybook/sveltekit';`,
      `import { Modal } from 'zabi-components';`,
      `import Own from './Own.svelte';`,
      meta,
      `type Story = StoryObj<typeof meta>;`,
      `export const Default: Story = { args: { isOpen: true, title: 'A' } };`,
      `export const Closed = { args: { isOpen: false }, parameters: { isOpen: 'not a prop' } } satisfies Story;`,
      `export const Clicked: Story = { args: { onclick: () => {} } };`,
      `const helper = { args: { isOpen: true } };`,
      ``,
    ].join('\n');
  const named = `const meta = {\n  component: Modal,\n  args: { isOpen: true },\n  argTypes: { isOpen: { control: 'boolean' } },\n} satisfies Meta<typeof Modal>;\nexport default meta;`;
  const inline = `export default {\n  component: Modal,\n  args: { isOpen: true },\n  argTypes: { isOpen: { control: 'boolean' } },\n};\nconst meta = {};`;
  for (const meta of [named, inline]) {
    const before = story(meta);
    const result = transform(before, 'Modal.stories.ts');
    const after = before
      .replace(`args: { isOpen: true },\n  argTypes: { isOpen: {`, `args: { open: true },\n  argTypes: { open: {`)
      .replace(`{ args: { isOpen: true, title: 'A' } }`, `{ args: { open: true, title: 'A' } }`)
      .replace(`{ args: { isOpen: false }, parameters`, `{ args: { open: false }, parameters`);
    assert.equal(result.code, after);
    assert.deepEqual(result.manual.map((m) => [m.line, m.component]), [[13, 'Modal']]);
  }
  // Stories of a component from elsewhere are not read as props of anything.
  const own = story(`const meta = { component: Own, args: { isOpen: true } };\nexport default meta;`);
  assert.equal(transform(own, 'Own.stories.ts').code, own);
});

test('a script module is read as TypeScript, and a .js file that is not TypeScript still parses', () => {
  const ts = `import { Modal } from 'zabi-components';\nenum Mode { A, B }\nexport function open<T extends object>(target: T): void {\n  mount(Modal, { target, props: { isOpen: true } as never });\n}\n`;
  assert.equal(transform(ts, 'open.ts').code, ts.replace('isOpen', 'open'));
  // Valid JavaScript that a TypeScript parser reads as a type assertion gone wrong.
  const js = `import { Modal } from 'zabi-components';\nconst less = a < b > c;\nmount(Modal, { target, props: { isOpen: true } });\n`;
  assert.equal(transform(js, 'open.js').code, js.replace('isOpen', 'open'));
});

test('a module with "</script" in a string is read, and the string is left as written', () => {
  const source = `import { Modal } from 'zabi-components';\nconst html = '<script>1</script>' + \`</SCRIPT>\`;\nmount(Modal, { target, props: { isOpen: true, title: '</script>' } });\n`;
  const result = transform(source, 'page.test.ts');
  assert.equal(result.code, source.replace('isOpen', 'open'));
  assert.deepEqual(result.rewrites.map((r) => r.line), [3]);
});

/* ------------------------------------------------------------------ */
/* Twice is once                                                        */
/* ------------------------------------------------------------------ */

const EVERYTHING = component(
  [
    `import { Modal, Card, Dropdown, Button, Textarea, SidebarNavigation, type ModalProps } from 'zabi-components';`,
    `let isOpen = $state(false);`,
    `const props: ModalProps = { isOpen, title: 'A' };`,
  ].join('\n'),
  [
    '<Modal bind:isOpen onclick={close} />',
    '<Card className="a" ariaLabel="b" {...rest} />',
    '<Dropdown {isOpen} onOptionClick={pick} ariaLabelledby="h" />',
    '<Button isFullWidth />',
    '<Textarea size="sm" />',
    '<SidebarNavigation bind:isOpen={isOpen} onNavigate={go} className="w" ariaLabel="Main" />',
  ].join('\n'),
);

test('running it on its own output changes nothing and reports the same lines for hand and check', () => {
  const first = svelte(EVERYTHING);
  assert.equal(first.rewrites.length, 12);
  const second = svelte(first.code);
  assert.equal(second.code, first.code);
  assert.deepEqual(second.rewrites, []);
  assert.deepEqual(second.manual, first.manual);
  assert.deepEqual(second.notes, first.notes);
  assert.equal(first.manual.length, 1);
  assert.equal(first.notes.length, 2);
});

/* ------------------------------------------------------------------ */
/* The command line                                                     */
/* ------------------------------------------------------------------ */

const PENDING = component(`import { Modal } from 'zabi-components';`, '<Modal isOpen />');
const DONE = component(`import { Modal } from 'zabi-components';`, '<Modal open />');
const BY_HAND = component(`import { Modal } from 'zabi-components';`, '<Modal open onclick={close} />');
const SPREAD = component(`import { Modal } from 'zabi-components';`, '<Modal {...props} />');

test('the default writes the files, and a second run has nothing to do', (t) => {
  const app = project(t, {
    'src/routes/+page.svelte': EVERYTHING,
    'src/lib/open.ts': `import { Modal } from 'zabi-components';\nmount(Modal, { target, props: { isOpen: true } });\n`,
    'src/lib/Own.svelte': '<div className="x" isOpen></div>\n',
  });
  const first = zabi('v10', path.join(app.dir, 'src'));
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /13 props rewritten in 2 files; 1 line to change by hand \(!\); 2 lines to check \(\?\)\./);
  assert.equal(app.read('src/routes/+page.svelte'), svelte(EVERYTHING).code);
  assert.match(app.read('src/lib/open.ts'), /props: \{ open: true \}/);
  assert.equal(app.read('src/lib/Own.svelte'), '<div className="x" isOpen></div>\n');
  // What needs a change by hand is named by file and line.
  assert.match(first.stdout, /! .*\+page\.svelte:7 {2}Modal: Modal does not call `onclick` in 10\.0\. Use `onclose`/);
  assert.match(first.stdout, /\? .*\+page\.svelte:11 {2}Textarea: Textarea `size` works in 10\.0/);
  assert.match(first.stdout, /\? .*\+page\.svelte:8 {2}Card: `\{\.\.\.rest\}` may carry/);

  const after = app.read('src/routes/+page.svelte');
  const second = zabi('v10', path.join(app.dir, 'src'));
  assert.equal(second.status, 0);
  assert.match(second.stdout, /0 props rewritten in 0 files; 1 line to change by hand \(!\); 2 lines to check/);
  assert.equal(app.read('src/routes/+page.svelte'), after);
});

test('--dry writes nothing and prints each changed line before and after', (t) => {
  const app = project(t, { 'src/+page.svelte': EVERYTHING });
  const result = zabi('v10', app.dir, '--dry');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(app.read('src/+page.svelte'), EVERYTHING);
  assert.match(result.stdout, /src\/\+page\.svelte\n/);
  assert.match(result.stdout, / 7 {2}Modal: bind:isOpen → bind:open=\{isOpen\}\n\s+- <Modal bind:isOpen onclick=\{close\} \/>\n\s+\+ <Modal bind:open=\{isOpen\} onclick=\{close\} \/>\n/);
  // Three renames on one line: the line is printed once, after the last of them.
  assert.equal(result.stdout.split('- <Dropdown {isOpen}').length - 1, 1);
  assert.match(result.stdout, /12 props to rewrite in 1 file; 1 line to change by hand \(!\); 2 lines to check \(\?\)\./);
});

test('--check: 1 while a rewrite is pending or a line needs a hand, 0 when done, and it writes nothing', (t) => {
  const app = project(t, {
    'pending/a.svelte': PENDING,
    'done/a.svelte': DONE,
    'hand/a.svelte': BY_HAND,
    'spread/a.svelte': SPREAD,
    'empty/readme.txt': 'nothing to read',
  });
  const check = (name) => zabi('v10', path.join(app.dir, name), '--check');
  assert.equal(check('pending').status, 1);
  assert.equal(app.read('pending/a.svelte'), PENDING);
  assert.equal(check('done').status, 0);
  assert.equal(check('hand').status, 1);
  // A spread cannot be resolved by the app, so it does not hold a gate shut.
  assert.equal(check('spread').status, 0);
  assert.match(check('spread').stdout, /1 line to check/);
  assert.equal(check('empty').status, 0);

  // After the codemod has run, the gate opens.
  assert.equal(zabi('v10', path.join(app.dir, 'pending')).status, 0);
  assert.equal(check('pending').status, 0);
  // Without --check a line for the hand is reported, and the run still succeeds.
  assert.equal(zabi('v10', path.join(app.dir, 'hand')).status, 0);
});

test('reads .svelte, .ts and .js; skips node_modules, build output, dot directories and .d.ts', (t) => {
  const ts = `import { Modal } from 'zabi-components';\nmount(Modal, { target, props: { isOpen: true } });\n`;
  const app = project(t, {
    'src/a.svelte': PENDING,
    'src/b.ts': ts,
    'src/c.js': ts,
    'src/d.svelte.ts': ts,
    'src/types.d.ts': ts,
    'src/notes.md': PENDING,
    'node_modules/pkg/a.svelte': PENDING,
    '.svelte-kit/a.svelte': PENDING,
    'dist/a.svelte': PENDING,
    'build/a.svelte': PENDING,
  });
  const result = zabi('v10', app.dir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /4 props rewritten in 4 files/);
  for (const untouched of ['src/types.d.ts']) assert.equal(app.read(untouched), ts);
  for (const untouched of ['src/notes.md', 'node_modules/pkg/a.svelte', '.svelte-kit/a.svelte', 'dist/a.svelte', 'build/a.svelte']) {
    assert.equal(app.read(untouched), PENDING, untouched);
  }
  // A file named directly is read wherever it is.
  assert.match(zabi('v10', path.join(app.dir, 'dist/a.svelte')).stdout, /1 prop rewritten in 1 file/);
  assert.equal(app.read('dist/a.svelte'), DONE);
});

test('a file that does not parse is named and the rest is still done', (t) => {
  const broken = `<script>\n  import { Modal } from 'zabi-components';\n</script>\n\n{#if open}<Modal isOpen />\n`;
  const app = project(t, { 'a.svelte': broken, 'b.svelte': PENDING });
  const result = zabi('v10', app.dir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /a\.svelte\n {2}\? not read: /);
  assert.match(result.stdout, /1 prop rewritten in 1 file; .*; 1 file not read\./);
  assert.equal(app.read('a.svelte'), broken);
  assert.equal(app.read('b.svelte'), DONE);
});

test('--from on the command line', (t) => {
  const source = component(`import { Modal } from '$lib/ui';`, '<Modal isOpen />');
  const app = project(t, { 'a.svelte': source });
  assert.match(zabi('v10', app.dir, '--check').stdout, /0 props to rewrite/);
  assert.equal(zabi('v10', app.dir, '--check', '--from', '$lib/ui').status, 1);
  assert.equal(zabi('v10', app.dir, '--from=$lib/ui').status, 0);
  assert.equal(app.read('a.svelte'), source.replace('isOpen', 'open'));
});

test('bad usage exits 2 and changes nothing', (t) => {
  const app = project(t, { 'a.svelte': PENDING });
  for (const args of [[], ['v10'], ['v11', app.dir], ['v10', app.dir, '--nope'], ['v10', path.join(app.dir, 'missing')], ['v10', app.dir, '--from']]) {
    const result = zabi(...args);
    assert.equal(result.status, 2, `zabi-codemod ${args.join(' ')}`);
  }
  assert.equal(app.read('a.svelte'), PENDING);
  const help = zabi('--help');
  assert.equal(help.status, 0);
  assert.match(help.stdout, /zabi-codemod <transform> <path>/);
});

test('the programmatic run returns one entry per file with something to report', (t) => {
  const app = project(t, { 'a.svelte': PENDING, 'b.svelte': DONE });
  const results = run('v10', [app.dir], { write: false });
  assert.equal(results.length, 1);
  assert.equal(results[0].file, path.join(app.dir, 'a.svelte'));
  assert.equal(results[0].after, DONE);
  assert.equal(app.read('a.svelte'), PENDING);
  assert.throws(() => run('v11', [app.dir]), /Unknown transform/);
});

/* ------------------------------------------------------------------ */
/* The migration guide                                                  */
/* ------------------------------------------------------------------ */

test('the migration guide names every rename the codemod makes, and its anchors exist', () => {
  const guide = fs.readFileSync(path.join(projectRoot, 'docs', 'MIGRATING-10.md'), 'utf8');
  for (const [name, renames] of Object.entries(RENAMES)) {
    assert.ok(guide.includes(name), `the guide does not mention ${name}`);
    for (const [from, to] of Object.entries(renames)) {
      assert.ok(guide.includes(`\`${from}\``), `the guide does not mention ${from}`);
      assert.ok(guide.includes(`\`${to}\``), `the guide does not mention ${to}`);
    }
  }
  for (const [typeName, members] of Object.entries(TYPE_ONLY)) {
    assert.ok(guide.includes(`\`${typeName}\``), `the guide does not mention ${typeName}`);
    for (const member of Object.keys(members)) assert.ok(guide.includes(`\`${member}\``), `the guide does not mention ${typeName}.${member}`);
  }

  // GitHub's heading anchors: lower case, punctuation dropped, spaces to hyphens.
  const anchors = (markdown) =>
    new Set(
      [...markdown.replace(/```[\s\S]*?```/g, '').matchAll(/^#{1,6} +(.+)$/gm)].map((m) =>
        m[1].trim().toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-'),
      ),
    );
  const changelog = anchors(fs.readFileSync(path.join(projectRoot, 'CHANGELOG.md'), 'utf8'));
  const theming = anchors(fs.readFileSync(path.join(projectRoot, 'THEMING.md'), 'utf8'));
  const own = anchors(guide);
  const targets = { '': own, '../CHANGELOG.md': changelog, '../THEMING.md': theming };
  const links = [...guide.matchAll(/\]\(([^)\s]*)#([^)\s]+)\)/g)];
  assert.ok(links.length >= 6);
  for (const [, file, anchor] of links) {
    assert.ok(file in targets, `unexpected link target ${file}`);
    assert.ok(targets[file].has(anchor), `no heading for ${file}#${anchor}`);
  }
});

test('a stylesheet is never changed, and its theme is reported once when the buttons of 10.0 need a look', (t) => {
  const generated = '/*\n * Generated by zabi-theme (zabi-components/create-theme). Do not edit; run it again.\n */\n:root {\n  --zabi-brand-600: #00805e;\n';
  const cases = {
    'old.css': [`${generated}}\n`, 2, /Run zabi-theme again/],
    'new.css': [`${generated}  --color-brand-solid: var(--color-action-primary);\n}\n`],
    'primary.css': ['/* --color-action-primary: old */\n:root {\n  --color-action-primary: #b45309;\n}\n', 3, /-hover, -active and -text/],
    'ramp.css': [':root {\n  --zabi-brand-600: #b45309;\n}\n', 2, /neutral in 10\.0/],
    'neutral.css': ['/*\n * Generated by zabi-theme (x).\n * Primary buttons are the library\'s own (primary: neutral).\n */\n:root { --zabi-brand-600: #00805e; }\n'],
    'rule.css': [`:root { --zabi-brand-600: #00805e; }\n${/```css\n(\/\* after the theme imports[\s\S]*?)```/.exec(fs.readFileSync(path.join(projectRoot, 'docs/MIGRATING-10.md'), 'utf8'))[1]}`],
    'uses.css': ['.a { color: var(--color-action-primary); --color-action-primary-subtle: red; }\n'],
  };
  const { dir, read } = project(t, Object.fromEntries(Object.entries(cases).map(([name, [css]]) => [name, css])));
  const results = run('v10', [dir]);
  for (const [name, [css, line, message]] of Object.entries(cases)) {
    const found = results.find((result) => path.basename(result.file) === name);
    assert.equal(read(name), css);
    if (!line) assert.equal(found, undefined, name);
    else {
      assert.equal(found.notes.length, 1, name);
      assert.equal(found.notes[0].line, line, name);
      assert.match(found.notes[0].message, message);
    }
  }
  assert.equal(zabi('v10', dir, '--check').status, 0);
});
