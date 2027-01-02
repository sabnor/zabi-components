---
name: zabi-components
description: Builds and changes UI with the zabi-components Svelte component library. Use when adding or changing a screen, form, overlay, navigation or any single control in a Svelte 5 or SvelteKit app that has `zabi-components` in its package.json, when the person asks for zabi-components by name, or when upgrading it. Not for React, Vue or any other framework, and not for a Svelte app that does not use this library.
license: MIT
---

# zabi-components

`zabi-components` is a Svelte 5 component library styled with Tailwind CSS v4 design tokens. The package carries its own documentation as Markdown, written when the package is built, so it describes the version that is installed.

**Prefer those files to what you remember of the library.** Props are renamed and removed between majors, and a name from memory or from another library may not exist in the installed version.

## Before you write any UI

1. Check that the library is installed: `zabi-components` is in the app's `package.json` and `node_modules/zabi-components/dist/docs/AGENTS.md` exists. If the package has no `dist/docs` folder, the installed version is older than these docs: read the package's `README.md` instead and say so.
2. Read `node_modules/zabi-components/dist/docs/AGENTS.md` once. It says where everything is and lists the library's rules in full.
3. Before using a component, read its file: `node_modules/zabi-components/dist/docs/components/{Name}.md`. Take prop names, types and defaults from its tables.
4. Read the guide for the area you are in, once: `guides/forms.md`, `guides/form-validation.md`, `guides/overlays.md`, `guides/theming.md`, `guides/strings.md`, `guides/map-worker.md`, `guides/phone-apps.md`.

## Find a component

All paths below are in `node_modules/zabi-components/dist/docs/`.

- `index.md` lists every component with a one-line description and the path of its file. Pick by description.
- `catalog.json` holds the same data as JSON, for a script or a search: name, layer, import entries, props, examples and related components.
- If the project has the `zabi-mcp` server configured, its tools (`list_components`, `get_component`, `get_guide`, `search_docs`, `get_rules`) return the same content. It is optional: the files are enough.

Look in `index.md` before you write a control, a dialog, a list row or a layout shell by hand. When the library has the component, use it. When it does not, say so and build the missing piece from the role tokens below.

## Set-up, if the app is new to the library

`guides/getting-started.md` has the steps. In an app with Tailwind CSS v4, the two theme files are imported after Tailwind in the app's global stylesheet:

```css
@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";
```

`theme-only` tells Tailwind to scan the package's components, so no `@source` line is needed. Without Tailwind, the app imports `zabi-components/css` instead, and never both. Without these imports components render unstyled.

## Rules in brief

The full list is under "House rules" in `AGENTS.md`. These are the ones most often broken.

- **Svelte 5 only.** Runes, snippets and callback props. Events are props: `onclick={handler}`, never `on:click`. Content goes in `children` or a named `{#snippet}`, never in a slot.
- **Import from the package entries**: `zabi-components`, `zabi-components/atoms`, `/molecules`, `/organisms`, `/map`, `/types`. Never import from `zabi-components/dist/...` in app code. The docs are files to read, not modules to import.
- **`class` is the styling prop** on every component. A utility you pass replaces the component's own. There is no `className`.
- **`open` is the open state of every overlay**, and it is bindable: `bind:open`. There is no `isOpen` prop.
- **Callbacks are lowercase**, as DOM handlers are: `onclose`, `onchange`, `onselect`. A camelCase name such as `onClose` is not a prop and is never called. A field's `onchange` is called with one object, `{ value }`.
- **Accessible names use the attribute name**: `aria-label="…"`, not `ariaLabel`.
- **Colours are role tokens, not raw values.** Use `bg-surface-raised`, `text-body`, `border-border`, `bg-action-primary`, `var(--color-error-text)`. Not a palette step (`bg-blue-600`), a hex, or a ramp variable (`--zabi-brand-600`). A role is already the right colour in light and in dark.
- **Radius and shadow are by role too**: `rounded-control`, `rounded-container`, `rounded-overlay`, `rounded-pill`.
- **Texts go through the provider.** An app in another language gives its words once with `ZabiStringsProvider`, not prop by prop.
- **Label every control.** Pass `label` to a field, and `aria-label` to a control that has no visible text. Use the `hint` and `error` props for the text under a field.
- **Keep the focus ring.** Do not add `outline-none` without an equivalent visible focus style.
- **Icons** come from `@lucide/svelte`, one file per icon: `import House from "@lucide/svelte/icons/house"`. Not from the `@lucide/svelte` barrel.

## Upgrading

A major removes the names the one before it deprecated. The package ships `zabi-codemod`, which rewrites them, and migration notes with the order to do it in: `node_modules/zabi-components/docs/MIGRATING-10.md` for 9 to 10, also linked from `AGENTS.md`. Read the notes first. The command, in the form that names the package:

```bash
npx -p zabi-components@10 zabi-codemod v10 src --dry
npx -p zabi-components@10 zabi-codemod v10 src
```

`--dry` shows what would change. Always name the package with `-p`: `zabi-codemod` is a command inside `zabi-components`, not a package of its own. Fix the lines the codemod marks and read the ones it asks about. After any upgrade, read the component files again: what you read before describes the old version.

## Do not

- Do not write a prop, a variant or a component name from memory or from another library. Open the component's file.
- Do not build your own button, field, dialog, sheet, menu or toast when `index.md` has one.
- Do not style with palette classes or hex values. Use the role tokens: role classes need no `dark:` variant.
- Do not pass translated words prop by prop across the app. Use `ZabiStringsProvider`.
- Do not import `zabi-components/css` in an app that also runs Tailwind.
- Do not use this skill, or these components, in a project that is not Svelte 5.
