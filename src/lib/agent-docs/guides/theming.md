# Theming

This is the short form. The full token reference is [THEMING.md](pkg:THEMING.md), which ships at the package root.

## Paint with roles

A role names what a colour is for. Components paint with roles, and app code should too. A role is already the right step in light and in dark, and its contrast is checked when the library is built.

| Use | Class | Variable |
|---|---|---|
| The page | `bg-surface-base` | `--color-surface-base` |
| A card, a nested card | `bg-surface-raised`, `bg-surface-elevated` | `--color-surface-raised`, `--color-surface-elevated` |
| A floating panel | `bg-surface-overlay` | `--color-surface-overlay` |
| A recessed well | `bg-surface-inset` | `--color-surface-inset` |
| Text | `text-headline`, `text-body`, `text-description`, `text-caption`, `text-label` | `--color-headline`, `--color-body`, `--color-description`, `--color-caption`, `--color-label` |
| Borders | `border-border` | `--color-border`, `--color-border-weak`, `--color-border-strong` |
| The primary action (near-black in light and near-white in dark, or the brand in a theme from `zabi-theme`) | `bg-action-primary`, `text-action-primary` | `--color-action-primary`, `--color-action-primary-text` for the label on it |
| The brand as a solid fill, what is chosen or current | `bg-brand-solid`, `text-on-brand` | `--color-brand-solid`, `--color-on-brand` for the label on it |
| The second brand colour | `bg-accent`, `text-accent` | `--color-accent`, `--color-on-accent` |
| Links | | `--color-link`, `--color-link-hover` |
| Status | `text-success`, `text-warning`, `text-error`, `text-info` | `--color-<family>`, `-subtle`, `-border`, `-text` for `success`, `warning`, `error`, `info`, `neutral` |
| Hover and pressed fills | `hover:bg-surface-hover`, `active:bg-surface-active` | `--color-surface-hover`, `--color-surface-active` |
| Focus | `.focus-ring` | `--color-focus-ring` |

Do not write a palette class (`bg-blue-600`), a hex, or a ramp variable (`var(--zabi-brand-600)`) in a component or a page. Do not set a role on `:root` either: one value then replaces both the light and the dark one, and nothing checks its contrast.

Shape and depth are by role as well:

| Use | Class |
|---|---|
| Buttons and fields | `rounded-control` |
| Cards and panels | `rounded-container` |
| Dialogs, sheets, menus | `rounded-overlay` |
| Pills | `rounded-pill` |
| Raised | `shadow-sm` |
| Floating | `shadow-lg` |

Spacing is on a 4px grid: `gap-*`, `space-*` and padding in whole steps.

## Rebrand: one generated file

The app gives the library its brand by overriding the colour ramps the roles are built on. The `zabi-theme` command writes that file from one colour:

```bash
npx zabi-theme --brand "#C17B00" --out src/lib/brand.generated.css
```

Import it after the theme files, so its values win in dark too:

```css
@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";
@import "./lib/brand.generated.css";
```

Primary actions, focus rings, links and tints follow, in light and dark. Commit the file: the same input gives the same bytes.

| Option | |
|---|---|
| `--brand <hex>` | Required. Builds `--zabi-brand-50` to `--zabi-brand-950`. |
| `--pin` | The primary button is the exact brand colour in light. Without it the button is step 600 of the ramp, which may not be the hex you gave. |
| `--accent <hex>` | Builds the accent ramp. |
| `--neutral <hex>` | Tints the neutral ramp that text, borders and surfaces use. |
| `--out <file>` | Where to write. Omitted: stdout. |
| `--strict` | Exit 1 when a role pair is below WCAG AA. |
| `--set <token>=<value>` | Also write this declaration, checked for contrast. |

The same function is `createTheme()` from `zabi-components/create-theme`. All options, the warnings and what `--pin` trades off are in [THEMING.md](pkg:THEMING.md#the-generator).

## What an app may set by hand

On `:root`, after the imports: the `--zabi-brand-*`, `--zabi-accent-*` and `--zabi-base-*` ramps (the generator writes these), fonts such as `--font-family-heading`, and the shape, depth and motion tokens listed under "Tokens an app may set" in [THEMING.md](pkg:THEMING.md#tokens-an-app-may-set). Set them on `:root`, not on an element further down: the roles are resolved on the root element.

## Control sizes

`sm`, `md` and `lg` are 32, 40 and 48px tall in every form control, so a row of one size lines up. On a touch screen `sm` and `md` are 44px and every control takes a press across 44 by 44px; that needs nothing from the app. For the same with a mouse, put `data-touch-targets="always"` on `<html>` or on a part of the page. Do not add `min-h-11` to one control after another for that. IconButton `xs` stays 24px either way.

For another size in the whole app, wrap it once in a [ZabiSizeProvider](component:ZabiSizeProvider), `<ZabiSizeProvider size="lg">`, in place of `size` on every control. A control's own `size` still wins, and a provider inside another wins for its own part of the page. Chip and CodeField have heights of their own and do not follow it.

## Dark mode

Every role has a dark value; there is nothing to write per component. The mode is chosen on `<html>` with `data-theme="light"`, `"dark"` or `"auto"`, or the `dark` class. Tailwind's own `dark:` variant does not read `data-theme`; prefer role classes, which need no variant.

A part of the page in its own mode or brand needs `class="zabi-theme-scope"` on its root; see [THEMING.md](pkg:THEMING.md#a-themed-subtree).
