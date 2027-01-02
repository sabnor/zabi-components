# zabi-components {{version}}: documentation for coding agents

These files describe the version of `zabi-components` that is installed next to them. They are generated when the package is built, from the docs catalogue the library's tests hold against the component source and from the source itself, so a prop listed here exists in this version.

`zabi-components` is a Svelte 5 component library styled with Tailwind CSS v4 design tokens. It has {{componentCount}} components, light and dark themes, and server-side rendering in SvelteKit.

## Where things are

All paths are relative to this file, in `node_modules/zabi-components/dist/docs/`.

| File | What it holds |
|---|---|
| [index.md](index:) | Every component with a one-line description and the path of its file |
| `components/{Name}.md` | One component: import line, props (type, default, bindable), snippets, callbacks, examples, keyboard notes. Example: [components/Button.md](component:Button) |
| [guides/getting-started.md](guide:getting-started) | Install, the CSS entry points, with Tailwind or without |
| [guides/theming.md](guide:theming) | Role tokens, dark mode, the `zabi-theme` generator |
| [guides/strings.md](guide:strings) | Replacing the built-in English: `ZabiStringsProvider` |
| [guides/overlays.md](guide:overlays) | Modal, Drawer, sheets and menus: `open`, `onclose`, `onbeforeclose` and the browser's Back; toasts, and `announce` for a message that is only read out |
| [guides/forms.md](guide:forms) | Fields, labels, hints, errors, submitting |
| [guides/form-validation.md](guide:form-validation) | Validating a form: a SvelteKit form action, Superforms with Zod, Valibot in the browser |
| [guides/map-worker.md](guide:map-worker) | MapView in SvelteKit with Vite: giving `maplibre-gl` its worker, `worker-src`, and how to see that it works |
| [guides/phone-apps.md](guide:phone-apps) | An iPhone app with Capacitor: setup, `ZabiPlatformProvider` for vibration, clipboard and links, deleting an account, a purchase screen |
{{migrationRow}}| `catalog.json` | The same component data as one JSON file (shape below) |

Longer references ship at the package root: [README.md](pkg:README.md), [THEMING.md](pkg:THEMING.md) (every token an app may set), [CHANGELOG.md](pkg:CHANGELOG.md).

## How to use these files

1. To build a screen, read [index.md](index:) and pick components by description. Do not guess a component or a prop from another library.
2. Open the file of each component you use and take prop names, types and defaults from its tables.
3. Read the guide for the area you are in (a form, an overlay, colours, texts) once.

An MCP client gets the same files as tools from the package's own server: `npx -y -p zabi-components zabi-mcp` (`get_rules`, `list_components`, `get_component`, `get_guide`, `search_docs`).

## House rules

- **Svelte 5 only.** Runes, snippets and callback props. Events are props: `onclick={handler}`, never `on:click`. Content goes in `children` or a named `{#snippet}`, never in a slot.
- **Import from the package entries**: `zabi-components` (everything but the map), `zabi-components/atoms`, `/molecules`, `/organisms`, `/map`, `/types`. Never import from `zabi-components/dist/...` in app code. These docs are files to read, not modules to import.
- **`class`** is the styling prop on every component. It is merged last through tailwind-merge, so a utility you pass replaces the component's own. There is no `className`.
- **`open`** is the open state of every overlay (Modal, Drawer, BottomSheet, SlideUp, Dropdown, PhotoViewer, ConfirmDialog, the sidebar), and it is bindable: `bind:open`. There is no `isOpen` prop.
- **Callbacks are lowercase**, as DOM handlers are: `onclose`, `onchange`, `onselect`, `onoptionclick`. A camelCase name such as `onClose` is not a prop and is never called.
- **Accessible names use the attribute name**: `aria-label="…"`, not `ariaLabel`.
- **Colours are role tokens, not raw values.** Use the classes and variables of a role (`bg-surface-raised`, `text-body`, `border-border`, `bg-action-primary`, `var(--color-error-text)`), not a palette step (`bg-blue-600`), a hex, or a ramp variable (`--zabi-brand-600`). A role is already the right colour in light and in dark. See [guides/theming.md](guide:theming).
- **Radius and shadow are by role too**: `rounded-control`, `rounded-container`, `rounded-overlay`, `rounded-pill`; `shadow-sm` for raised and `shadow-lg` for floating.
- **Texts go through the provider.** Every word a component says by itself has an English default. An app in another language gives its words once with `ZabiStringsProvider`, not prop by prop. See [guides/strings.md](guide:strings).
- **Label every control.** Pass `label` to a field, and `aria-label` to a control that has no visible text (IconButton, a List, a navigation region). Use `hint` and `error` props for the text under a field: the component ties them to the control.
- **Keep the focus ring.** Do not add `outline-none` to a component or to your own control without an equivalent visible focus style; `.focus-ring` is the library's.
- **Icons** come from `@lucide/svelte`, one file per icon: `import House from "@lucide/svelte/icons/house"`. Do not import from the `@lucide/svelte` barrel.

## `catalog.json`

For tools that want the data without parsing Markdown. Importable as `zabi-components/catalog.json`.

```ts
interface Catalog {
    name: "zabi-components";
    version: string;
    components: Array<{
        name: string;
        /** "atoms" | "molecules" | "organisms" */
        layer: string;
        description: string;
        /** `from` lists every entry that exports the component, the preferred one first. */
        import: { name: string; from: string[] };
        /** The component's Markdown file, relative to catalog.json. */
        doc: string;
        props: Array<{
            name: string;
            type: string;
            required: boolean;
            default?: string;
            bindable: boolean;
            description: string;
            kind: "prop" | "snippet" | "callback";
        }>;
        variants: string[];
        examples: Array<{ title: string; description: string; code: string; language: string }>;
        /** Names of the components of its family (Card, CardHeader) and of those its examples use. */
        related: string[];
    }>;
}
```

A prop with an empty `description` is declared by the component but not yet described in the docs catalogue; its name, type and default are still the source's.

Within a major the keys above are only added to: none is renamed or removed. The values (type strings, descriptions, examples, `related` lists) are documentation and may change in any release, so read them, and do not compare them between versions.

## On the web

The docs site serves the same content for the latest release: <https://zabi-components.vercel.app/llms.txt> is the index, `/llms-full.txt` is everything in one file, and each component page has a Markdown twin at `/components/{Name}.md`.
