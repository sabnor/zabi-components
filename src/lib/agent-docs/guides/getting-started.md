# Getting started

## Install

```bash
npm install zabi-components
```

The package needs `svelte` 5.43.8 or later. `@sveltejs/kit` 2 or 3 is an optional peer: components render on the server in SvelteKit, and they also work in a plain Svelte 5 app.

Icons are `@lucide/svelte` components. Install it in the app at a version inside the range the library depends on, so both use one copy, and import each icon from its own file:

```bash
npm install @lucide/svelte@">=0.544.0 <1.0.0"
```

```ts
import House from "@lucide/svelte/icons/house";
```

More in [docs/lucide-icons.md](pkg:docs/lucide-icons.md).

## CSS: with Tailwind CSS v4

Import the two theme files after Tailwind, in the app's global stylesheet (`src/app.css` in SvelteKit):

```css
@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";
```

`theme-only` declares every token and tells Tailwind to scan the package's components, so no `@source` line is needed. `theme-dark-only` holds the dark values and does nothing without the light file. Without these imports components render unstyled.

## CSS: without Tailwind

Import the compiled stylesheet instead. It has the utilities the components use, the tokens and the dark values:

```css
@import "zabi-components/css";
```

Do not import `zabi-components/css` in an app that also runs Tailwind: use the two theme files above.

## All CSS entry points

| Import | Use it when |
|---|---|
| `zabi-components/theme-only` | The app has Tailwind v4. Light tokens and the component rules. |
| `zabi-components/theme-dark-only` | With `theme-only`: the dark values. |
| `zabi-components/css` | The app has no Tailwind. One finished stylesheet, light and dark. |
| `zabi-components/colors` | Only the colour variables are wanted, as plain CSS, light and dark. |
| `zabi-components/theme`, `zabi-components/theme-dark` | As the `-only` files, with `@import "tailwindcss"` included. |
| `zabi-components/theme-core`, `zabi-components/theme-dark-core` | The app has Tailwind v4 and uses a few components. As the `-only` files, but Tailwind scans nothing: follow them with one `zabi-components/source/*` import for each component the app imports (`source/Button`). A component with no such line renders without its classes. |
| `zabi-components/theme-scope` | With the two `-core` files, when the app has a `.zabi-theme-scope` subtree. |

The full account is in [docs/theme-imports.md](pkg:docs/theme-imports.md).

## Light and dark

The mode is set on the `<html>` element:

| On `<html>` | Result |
|---|---|
| nothing, or `data-theme="light"` | light |
| `data-theme="dark"` or `class="dark"` | dark |
| `data-theme="auto"` | follows the system |

[ThemeToggle](component:ThemeToggle) is a button that switches it and remembers the choice.

## Use a component

```svelte
<script lang="ts">
    import { Button, Input } from "zabi-components";

    let name = $state("");
</script>

<div class="flex max-w-md flex-col gap-4 p-6">
    <Input label="Name" name="name" bind:value={name} placeholder="Ada Lovelace" />
    <Button onclick={() => console.log(name)}>Save</Button>
</div>
```

## Import paths

| Import | Holds |
|---|---|
| `zabi-components` | Every component except the map, and the helpers (`pushToast`, `formatDate`, `setThemeMode`, …) |
| `zabi-components/atoms`, `/molecules`, `/organisms` | The same components, one layer each |
| `zabi-components/map` | `MapView`, which needs `maplibre-gl` installed in the app and [its worker set up](guide:map-worker) |
| `zabi-components/types` | Shared prop unions such as `ButtonVariant` |
| `zabi-components/create-theme` | `createTheme()`, the function behind the `zabi-theme` command |

Each component's file names the entry to import it from. The list of components is in [index.md](index:).

## Phones

Components that touch the edge of a phone screen (AppShell, AppBar, BottomTabBar, BottomSheet, StickyActionBar, Toaster) keep clear of the notch and the home indicator. The browser reports those insets as zero until the viewport meta tag asks for them:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

## Next

- Colours and rebranding: [theming](guide:theming)
- Another language: [strings](guide:strings)
- Dialogs, sheets and menus: [overlays](guide:overlays)
- Fields and validation messages: [forms](guide:forms)
