# Theming guide

An app gives the whole library its own brand from one generated file of token
overrides. There is no component CSS to write and nothing to repeat for dark
mode.

This guide is the token API. The tokens under
[Tokens an app may set](#tokens-an-app-may-set) and
[Roles: read them, do not set them](#roles-read-them-do-not-set-them) are
public: renaming or removing one is a breaking change (see
[Stability](#stability)).

The same guide, with a brand switcher to try it on real components, is on the
docs site at [/theming](https://zabi-components.vercel.app/theming).

- [Buttons are neutral, the brand marks a choice](#buttons-are-neutral-the-brand-marks-a-choice)
- [The first thing to know: your colour is not pinned to a step](#the-first-thing-to-know-your-colour-is-not-pinned-to-a-step)
- [Quick start](#quick-start)
- [Import order](#import-order)
- [Tokens an app may set](#tokens-an-app-may-set)
- [Roles: read them, do not set them](#roles-read-them-do-not-set-them)
- [Light, dark and auto](#light-dark-and-auto)
- [Text and controls on a brand or accent block](#text-and-controls-on-a-brand-or-accent-block)
- [Component-level properties](#component-level-properties)
- [The generator](#the-generator)
- [What does not follow an override](#what-does-not-follow-an-override)
- [Stability](#stability)
- [Reference: how the theme is built](#reference-how-the-theme-is-built)
- [For maintainers](#for-maintainers)

## Buttons are neutral, the brand marks a choice

Without a brand of your own, the primary button is near-black in light and
near-white in dark (`--color-action-primary`, from the neutral ramp). The brand
colour, ultramarine until you change it, is on what is chosen or current: a
ticked box, a selected date, a slider, links, the focus ring, the first series
of a chart, a brand Badge, Card or AppBar. Its solid fill is a role of its own,
`--color-brand-solid` (`bg-brand-solid`), with `-hover`, `-active` and `-text`.

**A theme from `zabi-theme` has brand buttons**, so an app that runs it sees no
neutral ones. `--primary neutral` keeps them.

**Buttons in the brand colour, without the generator.** If you set
`--zabi-brand-*` by hand, or keep the library's own brand, point the primary
action at the brand:

```css
/* after the theme imports */
:root,
.dark,
[data-theme="dark"],
[data-theme="auto"],
.zabi-theme-scope,
.zabi-theme-scope.dark,
.zabi-theme-scope[data-theme] {
  --color-action-primary: var(--color-brand-solid);
  --color-action-primary-hover: var(--color-brand-solid-hover);
  --color-action-primary-active: var(--color-brand-solid-active);
  --color-action-primary-text: var(--color-on-brand);
}
```

All the selectors are needed: dark writes these roles again, and so does a
[themed subtree](#a-themed-subtree).

## The first thing to know: your colour is not pinned to a step

**Need the exact brand colour on buttons? Use `--pin`.**
`npx zabi-theme --brand "#0026EA" --pin` makes the primary button `#0026ea`
itself in light, with a checked label colour. The rest of this section is what
happens without it, and [`--pin`](#--pin-the-exact-brand-colour-on-buttons)
has the trade-off.

`zabi-theme` takes one brand colour and builds an 11-step ramp from it. The
colour supplies the **hue and chroma**. The lightness of each step comes from
the library's own curve (see [Calibrated colour ramps](#calibrated-colour-ramps)),
so step 600 is as dark as every built-in 600 and every role keeps the contrast
it was designed with.

So the exact hex you give may not be in the ramp, and it is usually not the
colour of the primary button:

| You give | Nearest step | Primary button, light and dark (step 600) |
|---|---|---|
| `#0026EA` | 800, `#0024e1` (ΔE 3.5) | `#2b65ff` |
| `#C17B00` | 500, exact | `#9b6200` |

The fill is the same step 600 in dark as in light. `darkPrimary: "mirror"`
writes the mirrored step 400 in dark instead (`#84acff` and `#d99f58` here).

`#0026EA` is darker than a 600, so it lands near step 800 and the button is the
lighter `#2b65ff`. The header of the generated file, the command's summary line
and `closest` from `createTheme()` all name the nearest step.

A very bright colour has no step that bright at its chroma. `#FFE600` lands
nearest step 300 at ΔE 14.8, and the generator says so:

```
zabi-theme: warning: brand #ffe600 is not in the ramp built from it: the nearest step is 300 (#dcc600, ΔE 14.8). The ramp keeps its hue on the library's lightness curve; fills use step 600 in light and in dark (400 in dark with darkPrimary: "mirror").
```

If the brand colour itself has to be the button, use
[`--pin`](#--pin-the-exact-brand-colour-on-buttons). If it only has to appear
somewhere (a logo plate, a brand screen), use the step the generator names
(`var(--zabi-brand-500)` for the amber above), not the hex.

## Quick start

1. Generate the brand file. Commit it; the output has no timestamp, and the
   same input gives the same bytes.

   ```bash
   npx zabi-theme --brand "#C17B00" --neutral "#78716c" --out src/lib/brand.generated.css
   ```

2. Import it after the theme files.

   ```css
   /* src/lib/theme.css — the app's brand */
   @import "zabi-components/theme-only";
   @import "zabi-components/theme-dark-only";
   @import "./brand.generated.css"; /* --zabi-brand-*, --zabi-accent-*, --zabi-base-* */

   :root {
     --font-family-heading: "Your Display Font", var(--font-family-sans);
   }
   ```

   ```css
   /* src/app.css */
   @import "tailwindcss";
   @import "./lib/theme.css";
   ```

3. Choose how dark mode is selected, on `<html>`.

   ```html
   <html lang="en" data-theme="auto">
   ```

That is the whole rebrand: primary actions, focus rings, links, tints, text,
borders, the page, cards and the dark surface levels follow, in light and dark.

## Import order

| Order | Import | Why here |
|---|---|---|
| 1 | `tailwindcss` | The theme files are Tailwind v4 `@theme` blocks. |
| 2 | `zabi-components/theme-only` | Declares every token, light values, and the raw ramps. |
| 3 | `zabi-components/theme-dark-only` | Only remaps roles for dark. It declares no ramp, so it does nothing without the light theme. |
| 4 | your generated file | `:root` overrides. After both theme files, so they win in dark as well. |
| 5 | your own `:root { … }` | Fonts, radius and anything else from the tables below. |

Keep the brand file last. `:root`, `.dark` and `[data-theme="dark"]` have the
same specificity, so between them the later rule wins: a brand file imported
before the dark theme loses, in dark, every token the dark file restates (a
role moved with `--set`, `--shadow-color`). The ramps happen to apply from
either position in a Tailwind build, because Tailwind puts the theme's own
values in a cascade layer and your `:root` rule is outside it. With
`zabi-components/colors`, which is plain CSS, an override placed before the
import does nothing at all.

If the app has no Tailwind, `zabi-components/css` replaces steps 1 to 3 (see
[docs/theme-imports.md](./docs/theme-imports.md)); the brand file still goes
after it.

An app that uses a few components can leave out the classes of the rest. Steps
2 and 3 become `zabi-components/theme-core` and `zabi-components/theme-dark-core`,
followed by one `zabi-components/source/<Name>` for each component the app
imports; the brand file still goes last. The tokens and their values are the
same, with one difference: Tailwind declares a token on `:root` only when
something uses it, so a token none of your components or files names is left
out unless you import `theme-core` with `theme(static)`. See
[Only the components you use](./docs/theme-imports.md#only-the-components-you-use).

Set the overrides on `:root`, not on an element further down. The roles are
resolved on the root element, so `--zabi-brand-600` set on a `<section>`
changes nothing inside it.

## Tokens an app may set

Set these on `:root`, after the imports. One declaration covers light and dark
unless the table says otherwise. All of them were checked in a browser against
the built theme files.

### Colour

`zabi-theme` writes every token in this table. Write them by hand only if you
have your own ramps.

Set `--zabi-brand-*`, never `--color-brand-*`, at run time or in your own
theme: the `--color-brand-*` steps are semantic (they mirror in dark) and are
the library's own. If your app has a Tailwind `brand-*` palette of its own, it
collides with them; name yours differently (`site-*`). See
Pitfall 6 in THEME.md. A separate prefix is planned for 10.0, not 9.x.

| Token | Steps | What follows |
|---|---|---|
| `--zabi-brand-50` … `--zabi-brand-950` | 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950 | What is chosen or current, focus rings, links, brand tints, `--color-primary*`, and the primary buttons of a theme from `zabi-theme` |
| `--zabi-accent-50` … `--zabi-accent-950` | the same 11 | `--color-accent` and its roles: `bg-accent`, `text-accent`, `border-accent`. Defaults to the citron ramp. |
| `--zabi-base-50` … `--zabi-base-950` | 50, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 925, 950 | Text, borders, inputs, the page, cards and the four dark surface levels |
| `--zabi-on-brand` | | Label on a solid brand fill in light. Default `#ffffff`. |
| `--zabi-on-brand-dark` | | The same in dark. Default `var(--zabi-on-brand)` (white): the dark brand fill is the same step as light. Set a dark label here if the dark fill is a pale step. |
| `--zabi-on-accent` | | Label on a solid accent fill in light. Default `#ffffff`. |
| `--zabi-on-accent-dark` | | The same in dark. Default `var(--zabi-accent-950)`. |

Each ramp runs light (50) to dark (950). Light mode puts fills on step 600;
the solid brand and danger fills stay on step 600 in dark too (the physical
`--zabi-*` steps, with a white label), so the brand keeps its colour. The
other roles mirror the ramp in dark (the ring, links and tints are the light
steps there). `createTheme({ darkPrimary: "mirror" })` restores the 8.1 pale
dark fills.

A ramp you write by hand should keep the library's lightness per step, or the
contrast the roles were designed with is gone. Run it through
`zabi-theme --set` to have it checked (see [`--set`](#--set-and-overrides)).

### Type

| Token | Default | What follows |
|---|---|---|
| `--font-family-sans` | the platform UI face: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"` | Body text and every component |
| `--font-family-heading` | `var(--font-family-sans)` | `h1` to `h6` and the Heading component |
| `--font-family-display` | `var(--font-family-heading)` | `Heading variant="display"` and `font-display`: a second face, so it is a token and not a CSS rule |
| `--font-family-mono` | `ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace` | CodeBlock |
| `--font-weight-regular` | `400` | `font-normal` |
| `--font-weight-medium` | `500` | `font-medium` |
| `--font-weight-semibold` | `600` | `font-semibold` |
| `--font-weight-bold` | `700` | `font-bold` |

The default is the platform's own face (San Francisco on Apple devices, Segoe
UI on Windows, Roboto on Android), so a default install downloads no font. It
differs by platform, and text widths differ from 8.1's Nunito Sans. Loading any
other font files is up to the app. To get the 8.1 face back, load Nunito Sans
yourself and set
`--font-family-sans: 'Nunito Sans', ui-sans-serif, system-ui, sans-serif`
on `:root` after the imports. The heading face is applied in the
base layer, so a `font-*` utility on a heading still wins.

`fit` on Heading and Text measures again when the browser says that a font has
loaded, as it does for an `@font-face` rule. It says nothing when a script adds
or removes a `FontFace` that has loaded already. Either add the face first, or
say so afterwards:

```js
document.fonts.add(face);
await face.load();

// or, for a face that has loaded, and after `document.fonts.delete(face)`
document.fonts.add(loadedFace);
document.fonts.dispatchEvent(new Event("loadingdone"));
```

In a table cell with automatic layout, and beside a float, a text with `fit`
can take one line more than asked for, because the room there depends on the
text itself. `table-layout: fixed` works.

Tailwind's own font utilities follow these tokens: `font-sans` is
`--font-family-sans`, `font-mono` is `--font-family-mono`, and `font-heading`
is `--font-family-heading`, `font-display` is `--font-family-display`. The theme maps Tailwind's `--font-sans` and
`--font-mono` (and a `--font-heading` and `--font-display` of its own) onto them. Before 8.1
`font-sans` was Tailwind's system stack, so `class="font-sans"` on a heading
dropped it out of the brand face. Set the `--font-family-*` tokens, not the
short names: the short ones follow.

### Shape, depth and stacking

| Token | Default | What follows |
|---|---|---|
| `--radius-control` | `0.5rem` | Buttons, inputs, selects, toggles. The box of a Checkbox too, up to `0.25rem` |
| `--radius-container` | `0.75rem` | Cards, alerts, panels, list items, code blocks |
| `--radius-overlay` | `1rem` | Modals, sheets, menus, popovers, toasts |
| `--radius-pill` | `9999px` | Badges (up to half the height of one line), Progress bars, avatars |
| `--shadow-color` | `24 24 27` (dark: `0 0 0`) | The colour of `shadow-sm` and `shadow-lg`, as three space-separated RGB channels |
| `--shadow-opacity` | `0.10` (dark: `0.24`) | The strength of the wide, soft layer of each shadow |
| `--shadow-opacity-contact` | `0.06` (dark: `0.3`) | The strength of the tight contact layer |
| `--z-dropdown`, `--z-sticky`, `--z-fixed`, `--z-modal-backdrop`, `--z-modal`, `--z-popover`, `--z-tooltip`, `--z-toast` | 1000 to 1080 | The layer of each floating component, when the app has its own stacking order to fit into. Each has a class of the same name (`z-sticky`, `z-fixed`, `z-modal`, …) that sets `z-index` from it |

**Rounding buttons apart from fields.** `--zabi-button-radius` is the
supported way. `Button` reads it (through `rounded-button`) and falls back to
`--radius-control`, so inputs, selects and toggles keep theirs. It is declared
nowhere: set it on `:root` or on any ancestor, so one project in a scope can
differ from the next. Use this scale:

| Button corner | `--zabi-button-radius` |
|---|---|
| none | `0` |
| sm | `0.25rem` |
| md | `0.5rem` (the default control corner) |
| lg | `0.75rem` |
| full | `9999px` |

`--zabi-button-font-weight` does the same for the label: `font-button` (500)
and `font-button-strong` (600, the text variant) both read it, so setting it
gives every Button one weight. A `rounded-*` class on a Button at the call
site still wins. There is no preset attribute and no further token.

**The corners of the tab bar.** `BottomTabBar` has two rounded shapes, and
each reads a property of its own, declared nowhere: set them on `:root`, on
any ancestor or on the bar.

| Shape | Property | Without it |
|---|---|---|
| The pill behind the active icon | `--zabi-tabbar-pill-radius` | `--radius-pill` |
| The tab: its focus ring and hover fill | `--zabi-tabbar-radius` | `20px` |

The capsule of a `floating` bar takes its corner from the tab: the tab's
radius plus the gap around it, and square when the tab is square. Write a
square corner as `0px`, with the unit.

**The active icon of the tab bar.** `--zabi-tabbar-active-icon-color`, set in
the same places, colours the icon on the active pill (that of the "More" tab
too) apart from the label, which stays `--color-nav-menu-item-active`. Without
it they are one colour. The pair is not in the contrast check: hold the icon
to 3:1 against `--color-tabbar-active`.

The active look fades in over `--duration-base`. To switch it at once, set
`--duration-base: 0s` on the bar itself. That also stops the other colour
fades of its tabs, on hover and on a press; there is no property for the pill alone.

The shadow tokens are the only ones here with a separate dark value. A
`:root` override after the imports replaces both; to keep two values, declare
the dark one under the dark selectors (see
[One role in dark only](#one-role-in-dark-only)).

### Motion

| Token | Default | What follows |
|---|---|---|
| `--duration-fast`, `--duration-base`, `--duration-moderate`, `--duration-slow` | 100, 150, 200, 300ms | `--duration-base` is Tailwind's default transition duration; use the others as `duration-(--duration-moderate)` |
| `--duration-reveal` | 600ms | An entrance (`data-zabi-entrance`, Card's `revealOn="load"`), and a reveal where the browser has no scroll-driven animations. See [Reveal and entrance](#reveal-and-entrance) |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Tailwind's default transition curve, and the `ease-standard` utility |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` | The `ease-out` utility (Tailwind's own name and value) |
| `--ease-spring` | `cubic-bezier(0.22, 1, 0.36, 1)`: a quick start that settles softly, with no overshoot | The `ease-spring` utility; where `linear()` is supported the same curve is drawn with it. Until 9.1 it overshot by about 5% |

Under `prefers-reduced-motion: reduce` the durations are `0s` and
`--ease-spring` is the standard curve. This re-points the tokens with
`:root:root`, so it also wins over an app's own value: to keep motion for
reduced-motion users, set the token inside your own
`@media (prefers-reduced-motion: reduce) { :root:root:root { … } }`. To get
Tailwind's old curve back, set `--default-transition-timing-function`.

### Reveal and entrance

Blocks that arrive with motion, with no CSS of your own. The theme files carry
it; the markup says what moves:

| In the markup | What happens |
|---|---|
| `data-zabi-reveal="rise"`, `"fade"` or `"scale"` | Shown as it scrolls into view, scrubbed by the scroll position (`animation-timeline: view()`, in its own scroll container) |
| `data-zabi-entrance="rise"`, `"fade"` or `"scale"` | Shown once, when it is first drawn: on load, or when it is inserted |
| `--zabi-reveal-index` | Its place in a stagger, from 0: 70ms later per step for an entrance, 24px further down the scroll for a reveal (not below 640px) |
| `--zabi-reveal-distance` | How far `rise` travels; `24px` |

`Card` has it as props: `reveal` (`true` is `rise`), `revealOn` (`"scroll"` or
`"load"`) and `revealIndex`. Any component that passes its other attributes on,
such as `Section`, `Block` or `Stat`, takes the attributes as they are.

```svelte
<script>
  import { Card, reveal } from "zabi-components";
</script>

<h1 data-zabi-entrance="rise">Your pubs</h1>

{#each pubs as pub, index (pub.id)}
  <Card href={pub.href} reveal revealIndex={index % 3}>…</Card>
{/each}

<section data-zabi-reveal="fade" {@attach reveal}>…</section>
```

The motion is CSS, so it runs from the server's markup, before the scripts.
`reveal` (an attachment; Card attaches it itself) or `watchReveals()` (every
`[data-zabi-reveal]` in the page when it is called: call it again after each
navigation, then stop the previous call) adds two things: it takes
a scroll reveal off its block once it has ended, so the block stays shown,
and in a browser without scroll-driven animations it hides blocks that are
still below the fold and shows each as it arrives.

What it promises:

- Only `transform` and `opacity` move, so nothing shifts the layout.
- The base style is the visible one. Without scripts, without CSS animations,
  and under `prefers-reduced-motion: reduce`, every block is simply there.
- A block, or anything in it, that takes keyboard focus is shown whole at once.
- An element with both attributes gets the scroll reveal.
- The script reads `prefers-reduced-motion` when a block is attached. If the
  setting changes during a visit, the CSS follows at once; the script follows
  from the next navigation.
- Once a block has arrived nothing of the motion is left on it: no animation,
  no transform, no opacity. While it is arriving it is a stacking context, as
  anything with a running transform or opacity is, so a menu opened inside a
  block that is still arriving can be drawn under the block after it. A block
  is whole after `min(32vh, 260px)` of scroll (plus 24px per stagger step), or
  as soon as it is fully in view if that comes first. A scroll reveal without the script
  (`reveal`, `watchReveals` or Card) keeps its finished animation and stays a
  stacking context. A menu drawn in the top layer is never trapped; for one
  drawn in place (`Dropdown`, `Select` and `MultiSelect` lists today), leave
  the reveal off the block that holds it.

### Not on the list

These tokens exist, and their names are kept, but setting them does not restyle
the components:

- `--spacing-xs` … `--spacing-2xl` feed the `p-md`, `gap-lg` utilities for your
  own markup. Components use Tailwind's numeric scale.
- `--control-height-sm`, `-md`, `-lg` record the 32, 40 and 48px control
  heights. Components set those heights with `h-8`, `h-10` and `h-12`.
- `--radius-sm`, `-md`, `-lg`, `-xl` are legacy aliases. No component uses them.
- `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-xl` are built from the
  two shadow tokens above. Set those instead.

## Roles: read them, do not set them

A role says what a colour is for. Components paint with roles, and your own CSS
should too: `var(--color-brand-solid)` or the `bg-brand-solid` class, not
`var(--zabi-brand-600)`. A role is already the right step in each mode.

| Roles | For |
|---|---|
| `--color-action-primary`, `-hover`, `-active`, `-text`, `-subtle`, `-subtle-hover` | Primary buttons. `-subtle` is a tint of the brand, the fill of a chosen row or tab. The same set exists for `secondary` and `danger`; `--color-action-disabled`, `-disabled-text`, `-disabled-border` for disabled ones. |
| `--color-action-secondary-text` | What is written on the secondary fill. It has no value until you set it: the label is then the text role the component writes with (`--color-headline` on a Button), and it follows a colour block or a scope of your own that moves that role. Set it, in both modes, when you set `--color-action-secondary` to a fill of its own. In your own CSS give it a fallback: `var(--color-action-secondary-text, var(--color-headline))` |
| `--color-brand-solid`, `-hover`, `-active`, `-text` | The brand as a solid fill: what is chosen or current, a brand Badge, Card, Block or AppBar |
| `--color-on-brand`, `--color-on-accent` | Text on a solid brand fill and on a solid accent fill |
| `--color-accent`, `-hover`, `-active`, `-subtle`, `-border`, `-text` | The second brand colour |
| `--color-focus-ring`, `--color-focus-ring-offset`, `--color-focus` | The focus ring and the gap around it |
| `--color-focus-ring-muted` | The neutral ring of ghost and link controls (`.focus-ring--muted`); 3:1 or more on every surface level |
| `--color-focus-ring-danger` | The ring of a destructive control (`.focus-ring--danger`). It is `--color-error`; a role of its own so that a brand or accent block can re-point it |
| `--color-control-border` | The edge of a control that has nothing else to be seen by, such as an empty Rating star; 3:1 or more on every surface level |
| `--color-link`, `--color-link-hover` | Links |
| `--color-headline`, `--color-body`, `--color-description`, `--color-caption`, `--color-label` | Text |
| `--color-surface-base`, `-raised`, `-elevated`, `-overlay`, `-inset` | The page, cards, nested cards, floating panels, wells |
| `--color-surface-hover`, `--color-surface-active`, `--color-surface-overlay-hover` | Hover and pressed fills |
| `--color-border`, `-weak`, `-medium`, `-strong`, `--color-border-overlay` | Borders and dividers |
| `--color-input`, `-border`, `-border-hover`, `-hover`, `-active`, `-focus`, `-disabled`, `-placeholder` | Form fields; `-active` is the pressed Select trigger; `--color-input-border` is the field edge, 3:1 or more on the field fill, the page and the card in both themes |
| `--color-<family>`, `-weak`, `-medium`, `-strong`, `-subtle`, `-border`, `-text` | `success`, `warning`, `error`, `info`, `energetic`, `neutral` (see [Semantic families](#semantic-families)) |

Aliases kept from earlier versions resolve to the same values: `--color-background`,
`--color-card`, `--color-surface-1` … `-4`, `--color-primary*`,
`--color-secondary*`, `--color-page`.

**Why not set them.** A role set on `:root` after the imports is one value for
both modes: it replaces the dark value as well, and nothing checks its
contrast. If one role has to move, do it through the generator, which checks
it: see [`--set`](#--set-and-overrides).

**Do not set `--color-brand-*`, `--color-accent-<step>` or `--color-base-*`
either.** Those are the mirrored steps: `--color-brand-600` is
`--zabi-brand-600` in light and `--zabi-brand-400` in dark. Set on `:root`
after the imports, one of them becomes the same colour in both modes and stops
mirroring. Override the `--zabi-*` ramp instead.

### One role in dark only

Declare it under all three dark selectors, after the imports:

```css
.dark,
[data-theme="dark"] {
  --color-link: var(--zabi-brand-200);
}

@media (prefers-color-scheme: dark) {
  [data-theme="auto"] {
    --color-link: var(--zabi-brand-200);
  }
}
```

## Light, dark and auto

The mode is chosen on the `<html>` element, by an attribute or a class:

| On `<html>` | Result |
|---|---|
| nothing | light, also on a dark system |
| `data-theme="light"` | light |
| `data-theme="dark"` | dark |
| `data-theme="auto"` | follows the system (`prefers-color-scheme`) |
| `class="dark"` | dark, the same as `data-theme="dark"` |

- **Following the system is opt-in.** A page with no attribute and no class
  stays light on a dark system, as it always has. `data-theme="auto"` needs no
  script.
- **`<html>` is where the page's mode goes.** A `.dark` or `data-theme` on a
  plain element further down is not supported on its own: it re-themes the
  roles the dark file restates (the card surface, the label on a primary
  button) and leaves the rest (text, borders, the primary fill) as the page
  has them, so the subtree comes out half dark. A subtree takes its own mode
  or its own brand only with `class="zabi-theme-scope"` (plus `data-theme`),
  see [A themed subtree](#a-themed-subtree).
- `color-scheme` comes with the theme, so what the browser draws itself (date
  and time pickers, scrollbars, autofill) matches: dark under `.dark`,
  `data-theme="dark"` and `data-theme="auto"` on a dark system, and light
  everywhere else, a page with no class and no attribute included. That
  overrides a `<meta name="color-scheme">` tag, so the page needs neither the
  tag nor an inline `color-scheme` on `<html>`; `ThemeToggle` writes none and
  removes a stale `light` or `dark` one. Before 8.1 only the attributes set
  it.
- The dark file must be imported together with a light one. It only remaps
  roles onto ramps the light theme declares.
- Tailwind's own `dark:` variant follows the system unless you redefine it, and
  does not read `data-theme`.

### A themed subtree

A semantic role such as `--color-action-primary: var(--color-brand-600)` is a
custom property that points at another one, and the browser resolves it where
it is declared. So `--zabi-brand-*` set on a wrapper never reaches a Button
inside it: the roles were resolved on `:root`, against the page's brand.
`zabi-theme-scope` re-declares, on the element, every theme declaration that
holds a `var()` (the action fills and their states, the solid brand fill, the focus ring, links,
`on-brand`, the tints, the surfaces), so they resolve against what is set on
or above that element. It is a class, not a component.

```html
<!-- An admin previewing the site's brand, in the site's dark theme, inside its own light page. -->
<div
  class="zabi-theme-scope"
  data-theme="dark"
  style="--zabi-brand-50: #eef2ff; --zabi-brand-100: #e0e7ff; /* … */ --zabi-brand-600: #4f46e5; /* … */ --zabi-brand-950: #1e1b4b"
>
  <Button>Primary</Button>
</div>
```

Take the 11 steps from a ramp (for example the one `zabi-theme` writes for the
site's colour), not a single colour: the roles read step 600, 700, 800, the
tints 50 to 200, and dark mirrors them (`--color-brand-600` is
`--zabi-brand-400` there). The button is the scope's brand when the page has
brand buttons; on a page with the library's neutral ones it is neutral too.

Which mode the scope is in:

| On the scope | Result |
|---|---|
| nothing | follows the page: dark under `.dark` or `data-theme="dark"` on an ancestor (normally `<html>`), and under `data-theme="auto"` while the system is dark |
| `data-theme="dark"` or `class="dark"` | dark, in a light page |
| `data-theme="light"` | light, in a dark page |
| `data-theme="auto"` | follows the system |

The scope's own attribute wins over the page's mode. Each of them also sets
`color-scheme` and `color: var(--color-body)`, so text inherited into the
subtree matches. A scope inside another scope declares on its own element and
wins over the outer one.

An overlay opened from inside a scope is not in it. Modal, SlideUp,
ConfirmDialog, Drawer, BottomSheet and PhotoViewer render in `document.body`
(`portal`, on by default; on Modal and SlideUp from 10.0), where only what is
set on `<html>` or `<body>` reaches them. To keep one in the scope's mode and brand, pass
`portal={false}`: it is then rendered where it is written, inside the scope.
An ancestor with a `transform`, a `filter` or clipped overflow can trap an
overlay rendered in place, which is what the portal is for, so keep the scope
free of those around it.

- The rules are generated from the same token maps as the theme, and ship in
  every file that carries the tokens: the light half with `theme`,
  `theme-only`, `colors` and `css`, the dark half with the dark files (and
  `css`, `colors`). The dark half needs the dark file, as `.dark` does. The
  two exceptions are `theme-core` and `theme-dark-core`, which leave the rules
  out: with those, import `zabi-components/theme-scope` after them.
- Tokens `createTheme` writes on `:root` are not re-resolved. With `pin`, the
  roles that are the brand colour are plain values there, and inside a scope
  all but the primary buttons and the solid brand are replaced by the roles
  resolving from `--zabi-brand-*` again. Those two keep the page's pinned colour,
  also in a scope that sets a ramp of its own. So a pinned theme, or another brand
  on a page with a pinned one, goes on the scope as its own declarations: the scope's light
  declarations are `tokens`, its dark ones `{ ...tokens, ...darkTokens }`. Set
  them inline on the scope element (declarations on the element win over the
  scope rules), for the mode the scope is in:

  ```svelte
  <script>
    import { createTheme } from 'zabi-components/create-theme';
    let { brand, dark } = $props();
    const theme = $derived(createTheme({ brand, pin: true, check: false }));
    const declarations = $derived(dark ? { ...theme.tokens, ...theme.darkTokens } : theme.tokens);
    const style = $derived(Object.entries(declarations).map(([k, v]) => `${k}: ${v}`).join('; '));
  </script>

  <div class="zabi-theme-scope" data-theme={dark ? 'dark' : 'light'} {style}>…</div>
  ```

  A scope without `data-theme` that follows the page needs both sets, so give
  it `data-theme`. Where neither is pinned, the `--zabi-brand-*` steps alone are enough for
  everything but the primary buttons. Those take the scope's brand when the page
  has brand buttons (a file from `zabi-theme`, or
  [the rule](#buttons-are-neutral-the-brand-marks-a-choice)), and are neutral when it has not.
- Only declarations with a `var()` are restated, plus the tokens the dark theme
  replaces. A plain value nobody replaces inherits correctly.
- The scope does not change anything else about the element; give it a
  background (`bg-background`) if the preview needs one.

### A theme control: system, light, dark

`ThemeToggle` reads the mode from `<html>` and follows whatever else changes
it.

| | Press | Writes |
|---|---|---|
| `<ThemeToggle />` (`modes="two"`) | light ↔ dark | `data-theme` when `<html>` has the attribute, the `dark` class otherwise. It is a switch named "Dark mode" (`labels.darkMode`), with `aria-pressed` for its state |
| `<ThemeToggle modes="three" />` | system → light → dark → system | always `data-theme` (`auto`, `light` or `dark`); it adds the attribute and removes a leftover `dark` class |

With two modes, a press on a page that is on `auto` sets `light` or `dark`, and
there is no way back to `auto` from that button. An app whose default is
`data-theme="auto"` wants three modes.

The three-mode button shows a monitor, a sun or a moon, and its accessible name
states the mode and what a press does: "Theme: system. Switch to light". The
words are replaceable:

```svelte
<ThemeToggle
  modes="three"
  labels={{
    auto: "följ telefonen",
    light: "ljust",
    dark: "mörkt",
    describe: (current, next) => `Tema: ${current}. Byt till ${next}`,
  }}
/>
```

**Remembering the choice.** The choice is kept in `localStorage` under
`storageKey` (default `"theme"`) and applied again when the button mounts, with
two modes and with three, on a `data-theme` page and on a class page: the
two-way button on a `data-theme="auto"` page that finds `"dark"` stored sets
`data-theme="dark"`.
`storageKey={null}` keeps nothing. To store it in your own backend, bind the
mode or listen for it:

```svelte
<ThemeToggle modes="three" storageKey={null} bind:mode onmodechange={(mode) => saveToProfile(mode)} />
```

`mode` is `"auto" | "light" | "dark"`. It follows the page, and assigning it
switches the page.

**No flash on load.** A component mounts after the first paint, so a visitor
who chose dark would see light first. `themeInitScript(storageKey?)` returns a
small script that applies the stored mode from `<head>`. It is a plain string
with no dependencies. In SvelteKit, print it once and paste it into
`src/app.html`, or inject it from `hooks.server.ts`:

```html
<!-- src/app.html -->
<html lang="sv" data-theme="auto">
  <head>
    <script>
      (function(){try{var m=localStorage.getItem("theme");if(m!=="auto"&&m!=="light"&&m!=="dark")return;var r=document.documentElement;if(r.hasAttribute("data-theme")||m==="auto"){r.setAttribute("data-theme",m);r.classList.remove("dark")}else{r.classList.toggle("dark",m==="dark")}}catch(e){}})();
    </script>
    %sveltekit.head%
```

```ts
// src/hooks.server.ts: the same, generated, so it follows the package.
// Put %theme-init% in the <head> of src/app.html where the script should go.
import { themeInitScript } from "zabi-components";

export const handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) => html.replace("%theme-init%", `<script>${themeInitScript()}</script>`),
  });
```

With nothing stored the script does nothing, and the `data-theme` in your
markup stands.

**Your own control.** A settings screen usually wants three labelled options,
not a cycling button. Drive the theme with the same helpers and any
`ThemeToggle` on the page follows:

```svelte
<script lang="ts">
  import { onMount } from "svelte";
  import { SegmentedControl, getThemeMode, setThemeMode, type ThemeMode } from "zabi-components";

  let mode = $state<ThemeMode>("auto");
  onMount(() => (mode = getThemeMode()));
</script>

<SegmentedControl
  label="Tema"
  options={[
    { value: "auto", label: "Följ telefonen" },
    { value: "light", label: "Ljust" },
    { value: "dark", label: "Mörkt" },
  ]}
  value={mode}
  onchange={(value) => {
    mode = value as ThemeMode;
    setThemeMode(mode); // or setThemeMode(mode, { storageKey: null }) and save it yourself
  }}
/>
```

| Helper | |
|---|---|
| `getThemeMode()` | `"auto"`, `"light"` or `"dark"`, from `data-theme`; without the attribute, `"dark"` with the `dark` class and `"light"` without. |
| `setThemeMode(mode, { storageKey? })` | Writes `data-theme`, removes a leftover `dark` class and inline `color-scheme`, stores the choice (`storageKey: null` stores nothing). |
| `isThemeDark()` | Whether the page is dark right now; on `auto` that is the system's answer. |
| `getStoredThemeMode(storageKey?)`, `storeThemeMode(mode, storageKey?)` | The stored choice. |
| `themeInitScript(storageKey?)` | The `<head>` script above, as a string. |

All of them are safe to call on the server, where they read `"light"` and
write nothing.

```js
document.documentElement.dataset.theme = "dark"; // "light" | "auto"
// or
document.documentElement.classList.toggle("dark");
```

## Text and controls on a brand or accent block

A block filled with the brand colour (`bg-brand-solid`) or the accent
(`bg-accent`) is not a surface level: the text roles (`--color-headline`,
`--color-body`) are chosen for the page and for cards, and on a brand fill
they are about 2:1 to 3.7:1. Three things make a block work.

**1. Say what the block is.** Add `on-brand` beside `bg-brand-solid`, or
`on-accent` beside `bg-accent` (`bg-action-primary on-brand`, as it was written
before 10.0, still gives the brand fill):

```svelte
<section class="bg-brand-solid on-brand rounded-container p-6">
  <Heading level={2} tone="inherit">Dagens quiz</Heading>
  <Text tone="inherit">Tio frågor om Sverige.</Text>
  <Button variant="accent">Spela</Button>
</section>
```

The class sets the block's text colour to the fill's label colour
(`--color-on-brand` or `--color-on-accent`). For everything inside the block
it re-points the focus rings, and the roles a control writes with when it has
no fill of its own (see 3).

**2. Give text a tone that belongs on a fill.** `Heading` and `Text` take:

| `tone` | Colour | Use |
|---|---|---|
| `inherit` | the block's own text colour | inside `on-brand` / `on-accent`, or any block that sets a colour |
| `on-brand` | `--color-on-brand` | on `bg-brand-solid`, wherever the element is |
| `on-accent` | `--color-on-accent` | on `bg-accent` |

`Heading` is `tone="headline"` by default and `Text` `tone="body"`. Inside a
block both roles are the block's label colour, so the defaults are legible
there too; `inherit` says it outright, and is what works on a block of a
colour of your own.

**3. Controls on the block.** A control with no fill of its own writes with
the page's roles: a Checkbox's label is `--color-label`, an outline Button's
`--color-headline` with a `--color-border` edge, help text
`--color-description`. On a brand fill those were 1.5:1 to 3.7:1. Inside
`on-brand` and `on-accent` they are re-pointed at the block's label colour:

- the text roles: `--color-headline`, `--color-body`, `--color-label`,
  `--color-description`, `--color-caption`, `--color-link`,
  `--color-link-hover`
- the edges: `--color-border`, `--color-border-medium`,
  `--color-border-strong`, `--color-control-border`
- the rings: `--color-focus-ring`, `--color-focus-ring-muted`,
  `--color-focus-ring-danger`, `--color-nav-menu-focus`, with the gap
  (`--color-focus-ring-offset`) in the block's own colour

So every one of them measures what the label colour measures against the
fill, which the theme holds to 4.5:1 (`scripts/check-contrast.js` fails when a
block stops re-pointing one, or points it at something that does not read):

| Inside | Default theme, light | Default theme, dark | `#0026EA` pinned + `#FDD715` pinned accent, light | The same, dark |
|---|---|---|---|---|
| `on-brand` | 4.74 | 4.74 | 8.52 | 7.07 |
| `on-accent` | 5.02 | 7.11 | 11.66 | 11.66 |

That is the label of a Checkbox, Radio, Toggle, Input, Select, Textarea and
Rating, a field's help text, `Text` and `Heading` in their default tones, a
plain link, the label of an `outline`, `ghost` and `link` Button and
IconButton, the border of an `outline` one, and the focus ring of all of
them, the danger ring included. They were, on a brand block in the default
theme: labels 2.15 (light) and 1.52 (dark), `outline` and `ghost` 3.65 and
2.05, `link` 1.39 and 1.34, the danger ring 1.06 and 1.04.

**A fill you choose.** `on-fill` is the same scope for a colour the library
does not know: `<div class="on-fill" style="background: #123; --zabi-on-fill: #fff">`.
Everything above applies with `--zabi-on-fill` as the label colour (without it
the label is `currentColor`, and the ring's gap is transparent, so the block
shows through). A primary Button and a solid Badge inside keep their own fill
and label, and a Rating star its own colour (a brand hero's call to action is
still the brand button). To invert them as in a brand block, add
`on-fill-invert` to the same element: `class="on-fill on-fill-invert"` makes
the primary family's fill the label colour (`--zabi-on-fill`) and its text
`--zabi-fill`, and the filled star the label colour. `--zabi-fill` is the
block's own fill colour, read only as that inverted button's label; set it
beside `--zabi-on-fill`, to the same colour as the block's background (without
it the label is the card colour). It is declared nowhere. A surface inside (`bg-card`, `bg-card-tint`, `bg-chip`, `on-surface`
and the rest of the list) gets the theme's roles back. The library has no
way to measure a colour the app picks at run time: the 4.5:1 of the label on
your fill (3:1 for edges and rings) is yours to check, and so is the primary
fill against your block. What each block does to the solid fills inside it:

| Block | Primary Button, solid brand Badge | Accent Button | Rating star |
|---|---|---|---|
| `on-brand` | inverted: the label colour is the fill, the brand colour its text | keeps its fill | the label colour |
| `on-accent` | keeps its fill | inverted, the same way | the label colour |
| `on-fill` | keeps its fill | keeps its fill | keeps its colour |
| `on-fill on-fill-invert` | inverted, with `--zabi-on-fill` and `--zabi-fill` | keeps its fill | the label colour |

A surface inside any of them gets the theme's own fills back. The text roles,
the edges and the rings follow the block in all three.

**An edge on a filled button.** A primary Button on a block in a colour close
to its own is hard to see as a shape. The outline variant's edge is one of the
roles a block re-points, so a filled Button or IconButton takes it from a class:

```svelte
<div class="on-fill p-4" style="background: #4338ca; --zabi-on-fill: #fff">
  <Button class="border border-(--color-action-outline-border)">Get started</Button>
</div>
```

The edge is the label colour, so it reads against the block as the label does.
On the block above, in the default theme, light and dark, the button's fill is
2.24:1 against the block in light and 7.57:1 in dark, and the edge 7.90:1; on an
accent block the fill is 3.54:1 in light and 2.20:1 in dark, the edge 5.00:1 and 7.12:1. The button is
2px wider and as tall as before. A `disabled` button has no edge; one that is
`loading` or `unavailable` keeps it. Without the class nothing is drawn.

The Button variants, on a brand block (`bg-brand-solid`). "Label" is
against the button's own fill, or against the block where the button has
none; "fill" is the button's fill against the block (3:1 for the button to be
seen as a shape):

| `Button variant` | Default theme, light | Default theme, dark | `#0026EA` + `#FDD715` pinned, light | The same, dark |
|---|---|---|---|---|
| `outline`, `ghost`, `link` | label 4.74 | label 4.74 | label 8.52 | label 7.07 |
| `secondary` | label 5.55 | label 5.55 | label 9.58 | label 7.63 |
| `accent` | label 5.02, fill 1.05 | label 7.11, fill 2.08 | label 11.66, fill 6.05 | label 11.66, fill 1.60 |
| `danger` | label 4.78, fill 1.06 | label 7.10, fill 1.04 | label 4.78, fill 1.65 | label 7.10, fill 1.03 |
| `primary` | inverted: label 6.50, fill 4.74 | label 6.50, fill 4.74 | label 8.52, fill 8.52 | label 7.07, fill 7.07 |

On an accent block (`bg-accent`):

| `Button variant` | Default theme, light | Default theme, dark | `#0026EA` + `#FDD715` pinned, light | The same, dark |
|---|---|---|---|---|
| `outline`, `ghost`, `link` | label 5.02 | label 7.11 | label 11.66 | label 11.66 |
| `secondary` | label 5.86 | label 7.73 | label 9.43 | label 11.92 |
| `primary` | label 16.97, fill 3.54 | label 19.06, fill 2.20 | label 8.52, fill 6.05 | label 7.07, fill 1.60 |
| `danger` | label 4.78, fill 1.03 | label 7.10, fill 1.01 | label 4.78, fill 3.66 | label 7.10, fill 1.65 |
| `accent` | inverted: label 5.02, fill 5.02 | label 7.11, fill 7.11 | label 11.66, fill 11.66 | label 11.66, fill 11.66 |

So the quiet variants (`outline`, `ghost`, `link`, `secondary`) are legible on
either block in any theme. A theme that sets a secondary fill and label of its
own (`--color-action-secondary` and `--color-action-secondary-text`) keeps the
pair on an accent block and in `on-fill`; on a brand block `secondary` is always
the dark tint with the block's label. The block's own family (`primary` on a brand block,
`accent` on an accent block) is inverted, so it is a button in the label
colour. Its hover and pressed fills are mixes of the two, and its text is the
block's hover step, one step past the block: 4.68:1 or more on all three in the
default theme. Another solid one keeps its own label; whether it also
stands out as a shape depends on how far apart the two brand colours are: an
ultramarine and a yellow are 6:1 apart in light, the library's own blue and
citron 1.05:1. Where they are close, use a quiet variant for a second action,
or put the action on a card.

**What a block cannot make legible: put it on a card.** Some parts of a
control are not written with a role that a block can re-point. They are drawn
with a neutral step, with the primary fill itself, or with a status colour.
Against the block:

| Part | On a brand block (default light, dark; pinned light, dark) | On an accent block |
|---|---|---|
| Checkbox or Radio box, and the Toggle track, empty | 1.89, 3.44; 3.32, 3.43 | 1.96, 3.35; 1.82, 5.49 |
| the same, ticked or on (the primary fill) | 1.00 in all four | 1.03, 1.03; 6.05, 1.60 |
| the text of an error or other status message | 1.47, 1.31; 1.19, 1.31 | 1.42, 1.34; 5.07, 1.22 |
| the fill of a field (Input, Select, Textarea) | 4.86, 7.31; 8.52, 7.30 | 5.02, 7.12; 1.41, 11.67 |

The label of such a control is legible on the block and the control itself
may not be: a ticked Checkbox on a brand block is a tick with no box around
it. Put Checkbox, Radio, Toggle, Calendar and anything that shows a validation
message on a card inside the block. A field is a surface of its own and
carries its text; it only disappears on an accent as light as the field (the
pinned yellow, 1.41). Rating has properties for its colours
(`--zabi-rating-on`, `--zabi-rating-off`, below).

**A surface inside a block is a surface again.** Anything inside the block
that paints a surface (a `Card`, a field, an `Alert`, a `list-group`: the
`bg-card`, `bg-surface-*`, `bg-input` and `bg-*-subtle` fills) gets the
theme's own roles back, and its own text colour, so a card needs nothing: a
Checkbox on it has the page's label colour and the theme's focus ring. For a
background the library cannot recognise (an inline style, a class of your
own), add `on-surface`:

```svelte
<section class="bg-brand-solid on-brand p-6">
  <Button variant="outline">Hoppa över</Button>
  <div class="on-surface rounded-container p-4" style="background: #fffbeb">
    <Checkbox label="Kom ihåg mig" />
  </div>
</section>
```

A block inside that surface is a block again.

**The focus ring.** The default ring (`--color-focus-ring`) is the primary
fill, so on a brand block it measures 1.00:1 against the background and only
its 2px gap shows; the danger ring is the error colour, 1.0:1 to 1.7:1 there.
Inside a block every ring is the block's label colour and the gap is the
block's colour: the numbers of the first table above.

To do the same on a block of another colour, set the colour and the ring on
it yourself, and give text `tone="inherit"`:

```css
.my-block {
  color: #ffffff;
  --color-focus-ring: #ffffff;
  --color-focus-ring-offset: #7a1f5c; /* the block's own colour */
}
```

The roles of 3 are not re-pointed there: a quiet Button or a Checkbox on such
a block keeps the page's colours. Re-point the ones you need the same way
(`--color-label: #ffffff`, `--color-headline: #ffffff`, `--color-border:
#ffffff`), and then mark any card inside it `on-surface` and set them back
there.

## Component-level properties

A few components read custom properties of their own, for colours that are not
roles of the theme. They are not tokens: the theme does not declare them, and
they do not appear in the generated files. Set them on the component, or on
anything around it; they inherit.

| Component | Property | What it colours | Default |
|---|---|---|---|
| `Rating` | `--zabi-rating-on` | a filled star | `--color-brand-solid`; `--color-accent` with `tone="accent"` |
| `Rating` | `--zabi-rating-on-hover`, `--zabi-rating-on-active` | the same under the pointer and while pressed | `--zabi-rating-on` if you set it, else the tone's hover and pressed roles |
| `Rating` | `--zabi-rating-on-edge` | the outline of a filled star | the fill; `--color-accent-text` with `tone="accent"` |
| `Rating` | `--zabi-rating-off` | the outline of an empty star | `--color-control-border` |
| `Rating` | `--zabi-rating-off-fill` | an empty star with `empty="soft"` (below 3:1 on the page; pair it with a visible label and value) | `--color-control-track` |
| `SpeechBubble` | `--zabi-bubble-fill` | the bubble and its tail; wins over `tone` | the headline colour; the page colour with `tone="paper"` |
| `SpeechBubble` | `--zabi-bubble-text` | the quoted text; wins over `tone` (4.5:1 on your fill is yours to check) | the page colour; the headline colour with `tone="paper"` |
| `SpeechBubble` | `--zabi-bubble-radius` | not a colour: the bubble's corners, any `border-radius` value, the eight-value form included | `1.5rem` |
| `SpeechBubble` | `--zabi-bubble-tilt` | not a colour: turns the fill and the tail, never the text | `0deg` |
| `LineChart`, `BarChart`, `PieChart`, `Sparkline` | `--zabi-chart-1` | the first series: a line, the bars, the first slice (3:1 on the surface under it is yours to check) | `--color-brand-solid`: the blue a `Progress` fills with |
| `LineChart`, `PieChart` | `--zabi-chart-2` | the second series | `--color-accent-500`: the accent at its middle step |
| `LineChart`, `PieChart` | `--zabi-chart-3` | the third series | `--color-brand-900`: the brand at its deepest step (its palest in dark) |
| `LineChart`, `PieChart` | `--zabi-chart-4` | the fourth series | `--color-accent-700`: the accent, deep (pale in dark) |
| `LineChart`, `PieChart` | `--zabi-chart-5` | the fifth series | `--color-base-500`: the neutral grey |
| `LineChart`, `PieChart` | `--zabi-chart-6` | the sixth series; a seventh starts again at the first | plum: `--color-brand-700` and `--color-error-700` mixed half and half in OKLCH, the one colour from outside the three ramps |
| `LineChart` | `--zabi-chart-surface` | paints the ring around each marker, and a halo behind the words in the plot (the label of a reference line, the text on a point) so a line under them does not run through the letters. Without it the ring is cut out of the lines, so it shows whatever the chart stands on (a card, a tint, glass), the words have no halo, and there is nothing to set | none: the ring is see-through |

The series colours are the library's own: the brand, the accent and the neutral ramp, each at a solid step and a deep one, so a chart sits beside a `Progress` or a `Badge` without a colour of its own. They are categories, not states: none is `--color-success`, `--color-warning`, `--color-error` or `--color-info`. Because they are steps of your ramps they follow light and dark and a brand of your own; they were measured on the default theme only (each 3:1 or more on a card in both modes; any two apart for a reader who does not see red and green). When a series means a state (right, wrong, skipped) give it `color: 'success'`, `'error'`, `'neutral'`; a series without a `color` in the same chart then steps past the series colour nearest to a named one.

The rest of a chart is borrowed too, so it follows what you set for those: a `BarChart` with a `yMax` stands each bar in a track drawn with `--color-progress-track` and `--color-progress-track-border`; grid lines are `--color-border`; the rows of the `PieChart` key and of the narrow `LineChart` key are parted by the divider of a `List`; `showTable` shows a `Table`.

The slices of a `PieChart` and the bars of a `BarChart` are drawn as glass. An SVG shape takes no backdrop blur, so each keeps its series colour, opaque, and the depth is a soft gradient and a barely-there edge: the veil of a solid control (`--color-control-gradient-accent-start` to `--color-control-gradient-accent-end`: darken-only in light, light at the top in dark), one pixel of light on the top of the rim (the lightest neutral at 30%, the same in both modes), a blurred sheen under it at about a third of that, and a soft shadow under the drawing (the two shadows of `--shadow-md`; the contact shadow only under a bar). Retune the veil and shadow tokens and the charts follow. They are the flat fills wherever the materials are opaque: reduced transparency, more contrast, forced colours, and inside `data-materials="opaque"`, which is also how an app turns the look off for one chart or for all of them. On the default theme every fill stays 3:1 or more on a card under the veil in both modes. The key marks, line markers and the `Sparkline` dot stay flat: at 6 to 10px there is no room for it. The gaps of a full pie narrow to a point at the centre, so every slice runs to the middle; in a ring they have parallel sides.

The glass under a chart, as distinct from the marks, is the library's thick material and nothing of its own, so the material tokens and every fallback apply to it: reduced transparency, more contrast, forced colours, a browser without `backdrop-filter` and `data-materials="opaque"` all give the opaque surface. The pane of values that comes up over a `LineChart` when it is pointed at is always that material, as a `Tooltip` is. The `glass` prop on `LineChart`, `BarChart` and `PieChart` stands the whole chart on a panel of it; that is for a chart over the canvas wash, a tint card or a picture. On a plain card it shows only an edge and a shadow. Measured on the default theme, every series colour is 3:1 or more on the glass over the wash and over a tint card in both modes; over a solid brand or accent fill the second series falls to 2.9:1 in light and the first and fifth to 2.3:1 and 1.8:1 in dark, so put the chart on a `Card` there instead.

```svelte
<Rating label="Betyg" tone="accent" bind:value />

<!-- or a colour of your own, here for every rating in a block -->
<section class="bg-brand-solid on-brand" style="--zabi-rating-on: var(--color-accent); --zabi-rating-off: var(--color-on-brand)">
  <Rating label="Betyg" bind:value />
</section>
```

A star is a control whose shape has to be seen (3:1 against what it sits on).
`tone="accent"` fills the star with the accent and outlines it in the accent's
text step, because an accent can be a colour no fill can show on white:

| Filled star, `tone="accent"` | page | card | inset |
|---|---|---|---|
| Default accent, light: fill / outline | 4.25 / 5.93 | 5.02 / 7.00 | 4.56 / 6.37 |
| Default accent, dark: fill / outline | 7.68 / 10.34 | 6.54 / 8.81 | 7.12 / 9.60 |
| `#FDD715` pinned, light: fill / outline | 1.19 / 5.94 | 1.41 / 7.01 | 1.28 / 6.38 |
| `#FDD715` pinned, dark: fill / outline | 12.58 / 10.27 | 10.71 / 8.75 | 11.67 / 9.53 |

A yellow star cannot reach 3:1 on a white card: its fill is 1.41:1 there. The
outline keeps the star's shape at 7:1, so the stars are always there to see.
What tells a filled star from an empty one on white is then the yellow inside
the outline and the outline's own colour, which is less than 3:1; the rating
also has its value as text (`showValue`, on by default when `readonly`) and in
its accessible name. On a dark or a brand block the yellow fill itself is
6:1 or more. If you set `--zabi-rating-on` to a light colour yourself, set
`--zabi-rating-on-edge` too.

## The generator

Exact brand colour on buttons: use `--pin`.

```bash
npx zabi-theme --brand "#0026EA" --pin --out src/lib/brand.generated.css
```

Without it, every fill is a step of a ramp built from the colour:

```bash
npx zabi-theme --brand "#0026EA" --out src/lib/brand.generated.css
npx zabi-theme --brand "#C17B00" --accent "#ff3366" --neutral "#78716c" --out src/lib/brand.generated.css
```

| Option | |
|---|---|
| `--brand <hex>` | Required. Builds `--zabi-brand-50 … 950`. |
| `--pin` | The primary action is the exact brand colour in light. See [`--pin`](#--pin-the-exact-brand-colour-on-buttons). |
| `--accent <hex>` | Builds `--zabi-accent-50 … 950`. Omitted: the library's citron. |
| `--pin-dark <auto\|force\|ramp\|fill>` | What dark does with a pinned colour: `auto` (default) takes it if nothing guarded fails, `force` takes it whatever fails (reported), `ramp` never, `fill` only the action fill and its states, if the fill holds 3:1 on dark surfaces. Needs `--pin` or `--pin-accent`. See [`--pin`](#--pin-the-exact-brand-colour-on-buttons). |
| `--pin-accent` | The same for the solid accent fill. Needs `--accent`. |
| `--neutral <hex>` | Tints the 21-step `--zabi-base-50 … 950`. Omitted: the library's greys. Takes the hue only, at no more than 0.03 chroma. |
| `--neutral-chroma <n>` | OKLCH chroma at the neutral ramp's peak, 0 to 0.1; needs `--neutral`. Lifts the 0.03 cap (0.04 to 0.06 gives a clearly tinted neutral such as a blue-slate), and makes the ink roles follow the neutral ramp. See [`--neutral-chroma`](#neutral-chroma-a-strongly-tinted-neutral). |
| `--out <file>` | Where to write. Omitted: stdout. |
| `--strict` | Exit 1 when a role pair is below WCAG AA. |
| `--set <token>=<value>` | Also write this declaration, in light and dark; repeatable. |
| `--set-light <token>=<value>` | The same for light only: dark keeps the library's value. Repeatable. See [`--set` and overrides](#--set-and-overrides). |
| `--set-dark <token>=<value>` | The same for dark only. Repeatable. |
| `--help` | Usage. |

Colours are hex, `#rgb` or `#rrggbb`. Warnings and the one-line summary go to
stderr. Exit codes: 0 done, 1 `--strict` with a failed pair, 2 bad usage
(missing `--brand`, not a hex colour).

### `--neutral-chroma`: a strongly tinted neutral

`--neutral` gives the neutral ramp its hue and never more chroma than 0.03, so
it stays a tinted grey. For a UI that reads as one hue with the brand, say a
blue-slate under an ultramarine brand, give the chroma yourself:

```bash
npx zabi-theme --brand "#0026EA" --neutral "#607296" --neutral-chroma 0.05 --out src/lib/brand.generated.css
```

The ramp has the same 21 lightness steps and the same shape; only its peak
chroma is the number you gave (`0` to `0.1`). The contrast check runs on the
result as always. Without `--neutral-chroma` the output is exactly what it was.

With it, the translucent ink roles stop being grey and follow the ramp, as
`color-mix()` over `--zabi-base-900` (light) or `--zabi-base-50` (dark) at the
alpha the library gives each role:
`--color-action-secondary`, `-hover`, `-active`, `--color-surface-hover`,
`--color-surface-active` and, in light, `--color-border-overlay`.
`--shadow-color` becomes the RGB triplet of step 900 in light and stays `0 0 0`
in dark. The modal scrim `--color-overlay` stays black. Because a role on
`:root` is one value in both modes, the file restates the dark values under the
dark selectors, as `--pin` does. A role you set with `--set`, `--set-light` or
`--set-dark` keeps your value.
The contrast check lays the secondary fill over the page and a card and holds
the button's label to 4.5:1 on it, at rest, hovered and held. It does not check
that these faint fills can be seen; the library's own guard
(`npm run check:design`) does for the defaults.

### `--pin`: the exact brand colour on buttons

Unpinned, the primary button is step 600 of the ramp: for `#0026EA` that is
`#2b65ff`, visibly lighter than the brand. With `--pin` the ramp is the same
ramp, and the roles that *are* the brand colour are written as role overrides:

| | Unpinned | `--pin` |
|---|---|---|
| Primary button, light | step 600, `#2b65ff` | the colour itself, `#0026ea` |
| Its label | white, 4.76:1 | white, 8.52:1 |
| Hover, pressed | steps 700, 800 | the same hue, darker by the same distances: `#0100c4`, `#000e78` |
| Focus ring, links, checked boxes | steps 600 and 700 | the colour itself, because every guarded pair still passes |
| Tints and borders (`-subtle`, `-border`), `--color-brand-*` | on the ramp | on the ramp, unchanged |
| Dark | step 600, `#2b65ff` | step 600, `#2b65ff`: not pinned |

What it decides, and how:

- **The fill is never moved.** If the colour fails a pair, the pair is a
  warning (and `--strict` exits 1). `#C17B00` pinned is 2.92:1 against the
  light page, where a button needs 3:1, and the generator says so.
- **The label** is white or the ramp's 950 step, whichever reaches 4.5:1 on the
  fill and both its states. An amber gets the dark label, and its hover and
  pressed states go lighter, since darker states would lose the label.
- **Focus ring and links follow only if they pass.** The ring needs 3:1 on
  every surface and a link 4.5:1 on the page and on a card. A yellow passes
  neither, so both stay on the ramp. The header lists which followed.
- **Dark is not pinned unless the colour passes there (the default, `auto`).** `#0026EA` is 2.08:1
  against a dark page and 1.77:1 against a dark card, where a fill needs 3:1:
  no label makes that a button. Dark keeps
  step 600 (the mirrored step 400 with `darkPrimary: "mirror"`), exactly as
  without `--pin`, and the header says so. A
  colour that does pass in dark (the amber, the yellow) is pinned there too,
  with lighter states.

  A colour that just misses is the case to watch. `#128978` with white is 4.31:1
  (4.5:1 needed), so dark is not pinned and a dark site gets step 600, not its
  brand. The signal is in the result: `pinned.brand.dark.pinned` is `false` and
  `pinned.brand.dark.failed` lists the pairs that would fail. Act on it, or
  choose the policy up front with `pin.dark` (CLI: `--pin-dark`):

  | `pin.dark` | Dark |
  |---|---|
  | `"auto"` (default) | The rule above: pinned only if no guarded pair fails because of it. |
  | `"force"` | Pinned whatever fails. The fill, its states and the roles that followed in light (under the same no-worse rule) take the colour; `dark.pinned` is `true`, the failures are in `dark.failed` (the pairs the fill and its label settle) and as `warnings`, and `--strict` exits 1. |
  | `"ramp"` | Never pinned. Dark keeps the ramp step; `dark.pinned` is `false` and `dark.failed` is absent. |
  | `"fill"` | Only the fill. `--color-action-primary`, `-hover` and `-active` (`--color-accent*` for the accent) get exactly light's values when the fill reaches 3:1 on dark's page and card; nothing else is checked for that. The primary tints, focus ring, link and accent text stay as dark has them without `pin` (listed in `dark.onRamp`). Under 3:1, dark keeps the ramp and `dark.failed` names the pairs. The dark label is the light one if it reaches 4.5:1 on the three fills, otherwise the other candidate. The control veil is still settled for contrast and may flip in dark. |

  ```js
  createTheme({ brand: "#128978", pin: { brand: true, dark: "force" } });

  // #128978 holds 3:1 on dark surfaces: dark action fill and states are light's.
  createTheme({ brand: "#128978", pin: { brand: true, dark: "fill" } });
  ```

The trade-off: a ramp step is guaranteed to pass, in both modes, for any
colour. A pinned colour is exact and passes only if the colour can. Unpinned,
a brand rarely warns; pinned, read the warnings.

The file then has three rules, not one: `:root` with the ramp and the light
roles, and the dark values of those roles under `.dark, [data-theme="dark"]`
and under `[data-theme="auto"]` in the dark media query. A role set on `:root`
alone would be one value in both modes. To force a dark value the generator
declined, write the role in your own dark rule after the file (see
[One role in dark only](#one-role-in-dark-only)).

A role you pass with `--set` is left to you: `--pin` does not write it in either
mode, and it is your value in both. A role you pass with `--set-light` or
`--set-dark` is yours in that mode only. The other mode is still pinned: with
`--pin --set-dark "--color-action-primary=#4263eb"` the light fill is the pinned
colour, not the ramp step. Dark takes a pinned colour only where it passes, as
above: when it does not, the line `dark keeps the ramp, because the colour fails
there` on stderr and the file header say so.

### What it does

- **Brand and accent ramps** on the library's lightness curve, from the hue and
  chroma of the colour you give. See
  [the first section](#the-first-thing-to-know-your-colour-is-not-pinned-to-a-step).
- **Neutral ramp.** It keeps the base scale's own 21 lightness steps and takes
  only the hue, at low chroma (0.03 at most). A saturated colour gives a tinted
  grey, not a coloured page. `neutralChroma` lifts that cap.
  The chroma tapers towards the light end of the ramp, so the lightest steps
  are paler than the mid steps. To match an owner's page colour exactly, do not
  raise `neutralChroma` (that tints the mid steps and muted text too); set the
  page per mode instead: `overrides: { light: { '--color-surface-base': '#e3edff' } }`.
- **Links follow an overridden primary.** If `overrides` set `--color-action-primary` (and not `--color-link`), links take that colour in each mode the override applies to, and `--color-link-hover` the primary hover if you set one, as long as no guarded pair fails that did not before; otherwise the ramp's link stays in that mode. An explicit `--color-link` always wins. To put the library's link back: `overrides: { '--color-link': 'var(--color-brand-700)', '--color-link-hover': 'var(--color-brand-800)' }`.
- **"On" colours.** It sets `--zabi-on-brand` and `--zabi-on-brand-dark` (and
  the accent pair when `--accent` is given) to white or the ramp's 950 step,
  whichever reaches 4.5:1 on the fill, its hover and its active step. In dark
  the brand label tries white first (the dark primary is step 600), and falls
  back to the 950 step when an app has moved the dark primary to a pale step.
- **`primary`.** `"brand"` (default) writes the primary action at the brand
  steps, in light and under the dark selectors, and the solid brand fill
  (`--color-brand-solid`) follows it, so a pinned or overridden primary is the
  colour of a ticked box too. `"neutral"` writes neither: the buttons are the
  library's near-black and near-white. It cannot be combined with `pin` for the
  brand or with `darkPrimary: "mirror"`. CLI: `--primary brand|neutral`.
- **`darkPrimary`.** `"brand"` (default): the dark
  primary and danger are step 600 with a white label. `"mirror"` writes the 8.1
  fills under the dark selectors: primary and danger on the mirrored 600, 700
  and 800 (pale in dark), danger's label as it was, the label chosen by the
  contrast check, and the control veil at 22% / 6%. An override of those roles
  in `dark` or `both` always wins. CLI: `--dark-primary brand|mirror`. A
  `--set --color-action-primary=...` that applies to both modes keeps its dark
  value; move it under `--set-light` to take the dark default.
- **Contrast check.** Every pair the library holds itself to is resolved in
  light and dark with the new ramps in place: 4.5:1 for text and
  3:1 for focus rings and UI parts.

### What it does not do

- It does not put your exact hex in the ramp. `--pin` puts it on the primary
  action; the ramp steps stay on the curve.
- It does not write fonts, radius or shadow unless you pass them with `--set`.
- It does not check the hover, pressed and secondary-button alpha tints. They
  are not part of the contrast list.
- It does not check that a `--set` token exists. A misspelt name is written as
  given.
- It does not load or check fonts.

### Warnings

A plain brand passes, because the ramps share the library's curve. Warnings
come from two places.

An input that will not give the ramp its author probably expects:

```
zabi-theme: warning: brand #808080 has almost no colour in it, so the ramp is a grey scale. Give a more saturated colour for a visible hue.
```

A role pair below AA, which only happens when `--set` moves a role or `--pin`
pins a colour that cannot carry it:

```
zabi-theme: warning: light · on-brand label on the brand fill: #2f1b00 on #9b6200 is 3.24:1, needs 4.5:1 (--color-on-brand on --color-brand-solid)
```

### `--strict` in CI

Without `--strict` a failed pair is a warning and the file is still written.
With it the command exits 1. Because the output is deterministic, one line
checks both that the brand passes and that the committed file is current:

```bash
npx zabi-theme --brand "#C17B00" --neutral "#78716c" --strict --out src/lib/brand.generated.css && git diff --exit-code src/lib/brand.generated.css
```

### `--set` and overrides

`--set` writes one more declaration into the file. It applies in light and in
dark, and it takes part in the contrast check and in the choice of the "on"
colours. `--set-light` and `--set-dark` do the same for one mode.

```bash
npx zabi-theme --brand "#C17B00" --set "--color-link=var(--color-brand-800)" --out src/lib/brand.generated.css
npx zabi-theme --brand "#C17B00" --set '--font-family-heading="Fraunces", var(--font-family-sans)' --out src/lib/brand.generated.css
```

Point a role at a **semantic** step, `var(--color-brand-800)`, not at a
physical one. The semantic step mirrors in dark; `var(--zabi-brand-800)` is
the same dark brown in both modes, and as a link colour it fails in dark:

```
zabi-theme: warning: dark · link on page: #613b00 on #18181b is 1.8:1, needs 4.5:1 (--color-link on --color-surface-base)
```

#### One mode only: `--set-light` and `--set-dark`

Dark is derived from light, so `--set "--color-surface-raised=#f8faff"` also
paints the dark cards `#f8faff`. To tint the light card and keep the dark mix
the library gives it:

```bash
npx zabi-theme --brand "#0026EA" \
  --set-light "--color-surface-raised=#f8faff" --set-light "--color-surface-overlay=#f8faff" \
  --out src/lib/brand.generated.css
```

The value goes on `:root`. A `:root` value would win in dark too, so the file
restates, under both dark selectors, the library's own dark value of every token
you set in light only (the ramp the file writes, for a ramp step; the light
default if the library has no dark value for it). `--set-dark` writes only under
the dark selectors. A token given to `--set` and to a mode flag takes the mode's
value in that mode. The contrast check evaluates each mode with that mode's own
values, and a warning names the mode as before.

A token the library has no dark value for, or one you made up
(`--set-light "--my-gap=4px"`), cannot be put back in dark: it keeps the light
value there unless you also pass `--set-dark`.

### `createTheme()`

The same thing as a function, for a build script:

```js
import { writeFileSync } from "node:fs";
import { createTheme } from "zabi-components/create-theme";

const { css, tokens, warnings, closest } = createTheme({
  brand: "#C17B00",
  accent: "#ff3366", // optional
  neutral: "#78716c", // optional
  neutralChroma: 0.05, // optional, 0 to 0.1, needs neutral: a clearly tinted neutral; the ink roles follow it
  overrides: { "--color-link": "var(--color-brand-800)" }, // optional; both modes. Or { light, dark, both }
  pin: true, // optional: the exact brand on the primary action; or { brand: true | "nearest-aa", accent: true, dark: "auto" | "force" | "ramp" }
  check: true, // optional: false skips the final check of every role pair (see "Per request")
  primary: "brand", // optional: "brand" (default, buttons in the brand colour) or "neutral" (the library's near-black and near-white)
  darkPrimary: "brand", // optional: "brand" (default, step 600 in dark too) or "mirror" (the 8.1 pale dark fills)
});

for (const warning of warnings) console.warn(warning.message);
console.log(`Brand is closest to step ${closest.brand.step} (${closest.brand.hex}).`);

if (warnings.some((warning) => warning.type === "contrast")) process.exit(1);
writeFileSync("src/lib/brand.generated.css", css);
```

| Returned | |
|---|---|
| `css` | The stylesheet: a header comment and one `:root { … }` rule, two dark rules when a role differs in dark (always with brand buttons), and with brand buttons a rule that keeps them in a [themed subtree](#a-themed-subtree). |
| `tokens` | Every declaration of the `:root` rule, name to value. |
| `darkTokens` | Every declaration of the dark rules. Left out when there are none: `primary: "neutral"` and nothing else that differs in dark. |
| `pinned` | Only with `pin`: `{ brand?, accent? }`, each `{ hex, light: { followed, onRamp, states }, dark: { pinned, followed, onRamp, states?, failed?, policy? } }`. Where `dark.pinned` is `false`, `failed` lists what would fail with the colour. |
| `labels` | Always: `{ light: { brand, accent? }, dark: { brand, accent? } }`, the resolved `--color-on-brand` (and `--color-on-accent` when `accent` was given) of each mode as lowercase `#rrggbb`. `tokens["--zabi-on-brand"]` can be `var(--zabi-brand-950)`; this is that colour, so a contrast check needs no ramp lookup. E.g. `createTheme({ brand: "#f5c400", pin: true }).labels.light.brand` is the ramp's 950, `#281e00`. |
| `warnings` | `{ type: "contrast", pair, mode, ratio, required, foreground, background, message }` for each role pair below AA, and `{ type: "input", option, message }` notes about the colours given. Empty when everything passes. |
| `closest` | `{ brand, accent?, neutral? }`, each `{ step, hex, deltaE, exact }`: where the input landed in its ramp. |

`overrides` is either the flat map above, one value for both modes, or an object
with any of `light`, `dark` and `both`, each a flat map:

```js
createTheme({
  brand: "#0026EA",
  overrides: {
    light: { "--color-surface-raised": "#f8faff", "--color-surface-overlay": "#f8faff" }, // dark keeps its mix
    dark: { "--color-link": "var(--color-brand-300)" }, // dark only
    both: { "--color-focus": "var(--color-brand-700)" }, // same as the flat form
  },
});
```

Flat `--token` keys beside the three count as `both`. A token in `both` and in
`light` or `dark` takes the mode's value in that mode. `tokens` holds the `:root`
rule (`both`, then `light`); `darkTokens` holds what the dark rules say: the
`dark` map, and for every token set in `light`, the library's dark value for it
(or the `both` value), so `:root` does not reach dark. See
[One mode only](#one-mode-only---set-light-and---set-dark).

#### A stored ramp: `brandRamp`

An app that keeps its brand ramp (50 to 950) hands it over instead of a colour:

```js
import { generateBrandRamp } from "zabi-components/color";
import { createTheme } from "zabi-components/create-theme";

const stored = generateBrandRamp("#0026EA"); // or any ramp you saved
const { css } = createTheme({ brandRamp: stored, pin: true });
```

All eleven steps are required (a missing one is a `TypeError` that names it).
They are written as `--zabi-brand-50 … 950` exactly as given, as lowercase
`#rrggbb`. `brand` becomes optional: left out it is the ramp's step 600, which
is what `pin` pins and `closest` measures; give it to pin another colour. The
label colour, the pin and the contrast check run against the ramp, so a ramp
whose step 600 cannot carry a label is reported, not corrected. Input notes
about the colour (grey, nearly white) do not apply, since no ramp is built
from it. The accent and the neutral are built as before.

#### Per request: `check` and memoising

`createTheme()` costs about 5 ms for a plain brand and about 22 ms with `pin`
(measured on an M-series Mac with Node 26, after the first call; 9.1.0-alpha.11
resolves each token once per check, about three times faster than alpha.10,
with byte-identical output). Do not run it on every request. Memoise on the
options:

```js
const themes = new Map();
export function themeFor(options) {
  const key = JSON.stringify(options);
  if (!themes.has(key)) themes.set(key, createTheme({ ...options, check: false }));
  return themes.get(key);
}
```

(Bound the Map if the options come from users.) `check: false` skips the final
check of every guarded role pair, about a fifth of a plain brand's time: the
result has the same `css` body, `tokens` and `closest`, `warnings` holds input
notes only, and the header says the check was skipped. The checks the generator
needs to decide something still run: the label colours, `pin`, and the control
veils. Run the full check where time is cheap, in CI (the `--strict` line
above, or `createTheme()` without `check: false`), and do not read an empty
`warnings` from a `check: false` result as a pass.

While a colour is being dragged, do not build themes at all: call
`brandContrast(hex, { ramp?, dark? })` from `zabi-components/color` (under
1 ms) for the label, the states, the ratios and pass or fail, which are what
`createTheme({ brand: hex, pin: true })` writes, and build the theme once the
colour is committed (ColorPicker's `oncommit`).

It throws a `TypeError` when neither `brand` nor `brandRamp` is given, a colour is not hex,
`pin.dark` is not `"auto"`, `"force"`, `"ramp"` or `"fill"`,
`pin.accent` is set without `accent`, `neutralChroma` is not a number from 0
to 0.1 or is given without `neutral`, `darkPrimary` is not `"brand"` or `"mirror"`, or an override is not a custom property
name with a non-empty string value (the message names the key path, for example
`overrides.light["--color-link"]`). Without these options the result and the
file are exactly what they were before the option existed.

### Colour helpers

The ramp, the contrast ratio and the label rule are also exported on their own,
so an app can store and preview exactly what the theme writes instead of
copying the maths. They live at `zabi-components/color` and by name from
`zabi-components/create-theme`; they do not load the theme data.

| Function | |
|---|---|
| `generateBrandRamp(hex)` | `{ 50 … 950 }` as lowercase `#rrggbb`: the ramp `createTheme({ brand: hex })` writes as `--zabi-brand-*`. |
| `closestStep(hex, ramp)` | `{ step, hex, deltaE, exact }`: what `createTheme` reports as `closest`. |
| `getContrastRatio(a, b, { exact? })` | WCAG 2.x, 1 to 21. Rounded to two decimals by default, for display: 2.996 reads 3. Pass `{ exact: true }` for the unrounded ratio, which is the one to compare with a threshold. |
| `readableOn(fill, darkEnd?)` | `#ffffff` if it reaches 4.5:1 on `fill`, otherwise `darkEnd` (default `#09090b`, the library's near-black; pass a ramp's 950 to match a theme), and if neither reaches it, the one with more contrast. The rule the theme applies to a fill; the theme applies it to the fill and its hover and pressed states together. |
| `meetsAA(ratio, kind)` | `kind` is `"text"` (4.5) or `"ui"` (3). Pass an exact ratio; a rounded one can read 3 for 2.996. |
| `brandContrast(hex, { ramp?, dark? })` | What `createTheme({ brand: hex, pin: true })` does with `hex`, per mode (`dark: "fill"`: as `pin.dark: "fill"`, light's fill and states in dark, `dark.pinned` the 3:1 condition; `accessibleBrand` takes it too): the label, the hover and pressed states and which way they go, the ratios, pass or fail, and whether dark takes the colour. |
| `accessibleBrand(hex, { ramp?, modes? })` | The nearest fill that passes, with the same report. |

```js
import { generateBrandRamp, getContrastRatio, meetsAA, readableOn } from "zabi-components/color";

const ramp = generateBrandRamp("#128978");
const label = readableOn(ramp[600], ramp[950]);
meetsAA(getContrastRatio(label, ramp[600], { exact: true }), "text"); // true
```

#### A brand colour that fails contrast

An admin who picks any brand colour will pick mid-tones that fail. `#128978`
with a white label is 4.31:1 on its own fill, and the label has to be read on
the hover and pressed states too. `brandContrast` reports the colour as
`pin: true` writes it; `accessibleBrand` finds the nearest colour that passes:

```js
import { accessibleBrand, brandContrast } from "zabi-components/color";

const report = brandContrast("#128978");
report.passes; // false
report.light.label; // "#ffffff"
report.light.states; // { hover: "#007062", active: "#00584d" }, darker
report.light.ratios.label; // { fill: 4.31, hover: 6.01, active: 8.39 }
report.light.passes; // { text: false, ui: true }
report.dark.pinned; // false: dark would not take it

const fix = accessibleBrand("#128978");
fix.hex; // "#088574"
fix.changed; // true
fix.light.ratios.label.fill; // 4.55
fix.light.ratios.page; // 4.36 (a fill needs 3 on the page and on a card)
```

A mode passes when the label reaches 4.5:1 on the fill, the hover and the
pressed state (`passes.text`) and the fill reaches 3:1 on the page and on a
card (`passes.ui`). The top-level `passes` also needs dark to take the colour
(`dark.pinned`), because a colour that dark replaces with a ramp step is not
the colour the site shows. `accessibleBrand` keeps the OKLCH hue, moves
lightness the least it can (the darker colour on a tie) and lowers chroma only
as far as sRGB needs. It returns the input unchanged (`changed: false`) when it
already passes, and `found: false` with the best effort when nothing in range
does. Pass `ramp` if you store the brand ramp, and `modes: ["light"]` to
ignore dark.

The same colour is what the theme pins with `pin: { brand: "nearest-aa" }`
(CLI: `--pin-nearest-aa`, which implies `--pin`), so a public site and an admin
that both call it agree exactly:

```js
const { tokens, pinned } = createTheme({ brand: "#128978", pin: { brand: "nearest-aa" } });
tokens["--color-action-primary"]; // "#088574"
pinned.brand; // { hex: "#088574", requested: "#128978", adjusted: true, … }
```

The ramp is still built from the colour that was asked for; only the pinned
fill moves, and the CSS header says it was adjusted from the requested colour.
`pin: true` is unchanged: it pins the colour as given and reports what fails.

`readableOn(fill)` is for one fill; for a pinned brand read
`brandContrast(hex).light.label` and `.states`, which is what the theme writes
(hover and pressed go darker, so the label that reads on the fill alone can fail
on them).

## What does not follow an override

- **Hover, pressed and secondary-button fills.** `--color-surface-hover`,
  `--color-surface-active` and `--color-action-secondary` (and `-hover`,
  `-active`) are fixed near-black (light) and near-white (dark) alpha tints.
  They do not take the hue of `--zabi-base-*`, unless you give `neutralChroma`
  (`--neutral-chroma`): then they are mixes of the neutral ramp's ink at the
  same alphas.
- **The overlay edge and the modal backdrop.** `--color-border-overlay` in
  light is a fixed alpha tint too, and follows the ramp with `neutralChroma`
  (in dark it is already a ramp step). `--color-overlay`, the scrim, stays black.
- **The shadow colour.** `--shadow-color` is the default neutral's ink, not
  your neutral's. With `neutralChroma` it is the ramp's step 900 in light;
  otherwise set it yourself, it is on the list above.
- **The `energetic` family.** It points at the citron ramp, not at the accent,
  so it stays yellow when `--zabi-accent-*` changes. `success`, `warning`,
  `error` and `info` keep their own ramps as well.
- **The size of the dark surface steps.** The four dark levels are mixed from
  your neutral ramp, so they take its hue. The mix amounts were solved for the
  default greys; a neutral whose 900 or 50 step is far from `#18181b` /
  `#fafafa` gives steps of a different size.
- **Browsers without `color-mix()`.** Where Tailwind compiles the dark file
  (your build, or the `zabi-components/css` bundle) it adds the default hex as
  a fallback before each mixed surface. Those browsers get the default dark
  surfaces whatever the app overrides.
- **Tokens set below `<html>`.** See [Import order](#import-order).
- **Semantic steps.** `--color-brand-*` and friends do not rebrand both modes;
  see [Roles](#roles-read-them-do-not-set-them).

## Stability

Every token named in [Tokens an app may set](#tokens-an-app-may-set) and
[Roles](#roles-read-them-do-not-set-them) is public API, and so is every other
token the theme files publish. **Renaming or removing one is a breaking
change.** Adding a token is not. Regenerating the library's own ramps is
breaking too, because it changes every colour an app has not overridden.
`RELEASING.md` says the same from the release side.

This is enforced, not just promised.
`tests/__snapshots__/theme-token-names.snap.json` lists every published token
name. `npm run test:themes` reads the names out of the built
`zabi-components/colors` file and fails if one on the list is missing. The
list only grows: refreshing the snapshots adds new names and never drops one,
so taking a name off is a hand edit of that file in a commit, which is where a
breaking change gets noticed.

The CSS export paths (`zabi-components/theme-only` and the rest) are public in
the same way: removing one is breaking.

### Data attributes

These are the `data-*` attributes an app may write, select on in CSS or look
for in a test. Renaming or removing one, or one of the values listed, is a
breaking change. A component's markup carries other `data-*` attributes for
its own styles; one that is not in these two tables may change in any release.

Written by the app, read by the library:

| Attribute | Values | Where the app puts it | What it does |
|---|---|---|---|
| `data-theme` | `light`, `dark`, `auto` | The `html` element, or the root of a [themed subtree](#a-themed-subtree) | Chooses the mode. See [Light, dark and auto](#light-dark-and-auto) |
| `data-materials` | `opaque` | The root, or any ancestor of what it should apply to | Turns the frosted materials under it into opaque surfaces. See [Materials](#materials) |
| `data-touch-targets` | `always` | The `html` element, or any part of the page | Controls are at least 44px with a mouse too. See [44px controls with a mouse too](#44px-controls-with-a-mouse-too) |
| `data-required-marks` | `none` | The `html` element, or any part of the page | Required fields have no asterisk. See [Required fields without an asterisk](#required-fields-without-an-asterisk) |
| `data-zabi-reveal` | `rise`, `fade`, `scale` | Any element | Shows it as it scrolls into view. See [Reveal and entrance](#reveal-and-entrance) |
| `data-zabi-entrance` | `rise`, `fade`, `scale` | Any element | Shows it once, when it is first drawn |
| `data-label` | The column's label | A cell of a `Table` with `stacked` | The label drawn next to the cell's value when rows are laid out as pairs |
| `data-sheet-no-drag` | None | An element inside a `BottomSheet` or `SlideUp` | A swipe that starts on it does not drag the sheet |

Written by a component:

| Attribute | Values | Which element carries it | What it says |
|---|---|---|---|
| `data-scrolled-under` | `true`, `false` | The bar of `AppBar`, `TopNavbar`, `BottomTabBar` and `StickyActionBar` | Whether content is scrolled under the bar, which is when it shows the glass and the hairline |
| `data-bar-edge` | `bottom` | `BottomTabBar` and `StickyActionBar` | The bar is docked at the bottom, so its hairline is on the top edge. `Toaster` places a snackbar above an element that carries it |
| `data-scrolled-top`, `data-scrolled-bottom` | `true`, `false` | The host of `AppShell` | Whether content has scrolled under the header, and whether it passes under the footer |
| `data-navigation-placement` | `auto`, `tabs`, `rail`, `sidebar` | The host of an `AppShell` with a `navigation` | The value of `navigationPlacement` |
| `data-app-shell-scroller` | None | The element inside `AppShell` that scrolls | Read or set its `scrollTop`. See [AppShell and the browser's Back](#appshell-and-the-browsers-back) |
| `data-paused` | `true`, `false` | A toast in a `Toaster` | Whether its timer is held by the pointer, a finger or focus |
| `data-skeleton` | The variant | Each piece a `Skeleton` draws | Which shape the piece is |
| `data-invalid` | `true`, or absent | The button of `DateField` and `TimeField`, the control of a `PickerField`, the input of a `Radio`, the fieldset of a `CheckboxGroup` and the group of a `ChipGroup` | The field has an error. A button, a radio and a group take no `aria-invalid`, so `[aria-invalid="true"], [data-invalid="true"]` finds every field with one, which is what `focusFirstInvalid` looks for |
| `data-field-label` | None | The label of every form field that draws one, a `<legend>` too | This text is a label. See [The look of labels and hints](#the-look-of-labels-and-hints) |
| `data-field-choice` | None | The words beside a checkbox, a radio or a switch, and those of each option in `RadioGroup` and `CheckboxGroup` | This text names a choice |
| `data-field-hint` | None | The `hint` of a form field, the `description` of `FormField` and the `message` of a `Slider` without a status | This text is a hint |

`tests/data-attributes.test.ts` reads both tables and fails when the source
no longer writes, or no longer reads, an attribute listed here.

---

## Upgrading from 8.x

**Fonts.** Since 9.0 `--font-family-sans` is the platform UI stack (8.0 shipped
`'Nunito Sans'`). Headings use `--font-family-heading`, which defaults to
`var(--font-family-sans)`, through an `@layer base` rule on `h1` to `h6`. Set
`--font-family-sans` once in your `@theme` and body text and headings both take
it; set `--font-family-heading` to change the headings only. Both work from your
own `@theme`, also when you import `zabi-components/css` after it: the compiled
file declares its tokens at specificity 0, so yours win.

**Dark surfaces.** 9.0.0 moved the dark surface tokens from literal greys to
steps of the neutral ramp, and added levels. Moved values in the `.dark` block,
8.0.0 to 9.0.0:

| Token | 8.0.0 | 9.0.0 |
|---|---|---|
| `--color-surface-base`, `--color-background` | `#18181b` | `--zabi-base-900`, `#18181b` (same) |
| `--color-surface-raised`, `--color-card` | `#262629` | `--zabi-base-850`, `#1f1f22` |
| `--color-surface-elevated`, `--color-card-hover` | `#363638` | `--zabi-base-800`, `#27272a` |
| `--color-surface-overlay` | `#454547` | `--zabi-base-800`, `#27272a` |
| `--color-surface-overlay-hover` | `#52525b` | `--zabi-base-750`, `#333338` |
| `--color-card-active` | `--color-surface-overlay`, `#454547` | `--color-surface-overlay-hover`, `#333338` |
| `--color-surface-4` | `--color-base-400`, `#52525b` | `--color-surface-overlay-hover`, `#333338` |
| `--color-input` | `--color-base-150`, `#1f1f22` | base-50 at 7% over what is under it (translucent) |
| `--color-input-hover` | `--color-base-200`, `#27272a` | base-50 at 10% |
| `--color-input-focus` | `--color-base-150`, `#1f1f22` | base-50 at 7% |
| `--color-input-border` | `--color-base-300`, `#3f3f46` | `--color-base-500`, `#71717a` (3:1 edge) |
| `--color-input-disabled` | `--color-base-100`, `#18181b` | `--color-base-75`, `#101013` |
| `--color-input-placeholder` | `--color-base-500`, `#71717a` | a mix of base-350 and base-400 |

New in 9.0.0, no 8.0.0 value: `--color-surface-inset`, `--color-surface-chrome`,
`--color-card-tint`, `--color-card-flat*`, `--color-input-solid*`,
`--color-input-active`, `--color-input-border-hover`. The light theme did not
move for these tokens. Dark cards are darker and a step closer to the page than
in 8.0.0, so a hard-coded `bg-base-150` or `#262629` inside a card no longer
reads as raised.

For a recessed area on a card, use `--color-surface-inset` (`bg-surface-inset`):
dark base-900 under the raised base-850 card, light base-100. Do not pick raw
ramp steps; the role follows the mode and your overrides. Fields on 9.0 are
translucent in dark; `--color-input: var(--color-surface-inset)` in the dark
block brings back an opaque one (see Surface elevation levels).

## Reference: how the theme is built

Background for the tables above. An app does not need any of it to rebrand.

### Which step does what

The brand scale is used throughout the system:

- **brand-50 to brand-100**: Subtle backgrounds, hover states
- **brand-300 to brand-400**: Light accents, disabled states
- **brand-500**: Medium emphasis
- **brand-600**: **The solid brand fill** (`brand-solid`) and the focus ring, in both modes
- **brand-700**: Solid brand hover, links
- **brand-800**: Solid brand active, link hover
- **brand-900 / 950**: Darkest brand shades

Hover and active always move *toward* the dark end in light mode. The `.dark`
mirror flips that automatically, so "more pressed" means "more contrast against
the page" in both themes. Never point `-active` at a step on the far side of the
ramp — that is how the pressed primary label ended up at 1.66:1.

### Calibrated colour ramps

Every chromatic ramp (`brand`, `citron`, `pine`, `iris`, `warning`, `error`) is
**generated against one shared lightness curve**, so `<ramp>-600` means the same
perceptual lightness in every ramp. That is what lets the semantic families read
as one family instead of six unrelated colours.

| step | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CIE L\* | 97 | 94 | 88 | 80 | 70 | 58 | **47** | 38 | 29 | 20 | 12 |

Step **600** is the solid-fill step: dark enough to clear 4.5:1 against white,
light enough to still read as a colour. Every semantic token points at it.

- **Source of truth:** `tokens/chromatic-scales.js` — hue and peak chroma per
  ramp. The target curve, the chroma envelope and the solver are in
  `create-theme/lib/ramp-math.js`, which the theme generator ships, so a
  generated brand sits on the same curve.
- **Regenerate:** `node scripts/generate-ramps.js` (runs inside `npm run sync:tokens`).
- **Verify:** `node scripts/check-ramp-lightness.js` — fails if any step drifts
  more than ±1.5 L\* off the curve, or if two adjacent steps differ by more than
  15 L\* (a cliff rather than a ramp).

To change the library's own ramps, edit `hue` / `peakChroma` for a ramp in
`tokens/chromatic-scales.js` and re-run the generator. **Do not hand-edit
`--zabi-<ramp>-*` in `src/app.css`** — the generator overwrites them. They live
in `@theme` only; `.dark` no longer holds a copy. (An app rebrands by overriding
them on `:root` instead; see [Tokens an app may set](#tokens-an-app-may-set).)

`--zabi-accent-*` is not a generated ramp: each step aliases the citron step of
the same number.

The `base` (neutral) ramp is deliberately **not** on this curve: it is wider on
purpose because it also drives text, borders and the surface levels. Semantic
`neutral` aliases the base step closest to the chromatic 600s.

### Semantic families

Each family exposes the same roles, built from the same steps:

| token | step | use |
|---|---|---|
| `--color-<family>` | 600 | solid fill — badge `emphasis="solid"`, progress bars |
| `--color-<family>-weak` | 700 | pressed / emphasis |
| `--color-<family>-medium` | 800 | strongest fill |
| `--color-<family>-strong` | 900 | darkest |
| `--color-<family>-subtle` | 200 (dark: 16% of step 500 over the card surface) | tinted fill — badges, alerts |
| `--color-<family>-border` | 300 (dark: 36% of step 500 over the card surface) | tinted edge |
| `--color-<family>-text` | 700 | text on a subtle fill or a page surface |

Families: `success`, `warning`, `error`, `info`, `energetic`, `neutral`.

`accent` has the subtle trio on the same steps, and action-style `-hover` (700)
and `-active` (800) instead of `-weak` / `-medium` / `-strong`.

The tints are the one role that does not simply mirror. A step-100 fill is
1.16:1 on a white card, which is enough on the near-white 9.0 page once the
tint has its edge, so light uses steps 100 and 200 for the fill and the edge.
`.dark` restates 100 and 200 too (the mirror of those would be too heavy on a
dark surface). `neutral` follows the same shape on the base ramp: `base-200`
fill and `base-250` edge in light, `base-300` and `base-200` in dark.

Prefer the **subtle** trio (`-subtle` fill + `-border` edge + `-text` label) for
anything informational. Solid fills are for the one element on a screen that has
to shout.

### Surface elevation levels

Every surface uses one of four semantic levels. Use these tokens instead of raw `base-*` steps for backgrounds:

| Level | Token / utility | Use for | Light (OKLCH L) | Dark (OKLCH L) |
|---|---|---|---|---|
| Base | `--color-surface-base` · `bg-surface-base` | Page / app shell (the darkest level in both themes) | `base-150` · 94 | `--zabi-base-900` `#18181b` · 21 |
| Raised | `--color-surface-raised` · `bg-surface-raised` | Cards, panels, sidebars | `#ffffff` · 100 | `--zabi-base-850` `#1f1f22` · 24 |
| Elevated | `--color-surface-elevated` · `bg-surface-elevated` | Nested cards, hover and active fills | `base-100` · 97 | `--zabi-base-800` `#27272a` · 27 |
| Overlay | `--color-surface-overlay` · `bg-surface-overlay` | Modals, sheets, dropdown/select menus, navigation panels, toasts | `#ffffff` · 100 | `--zabi-base-800` `#27272a` · 27 (same tone as elevated; set apart by rim and shadow) |
| Inset | `--color-surface-inset` · `bg-surface-inset` | A recessed area on a raised surface: a well, a stat strip, a code sample inside a card | `base-100` · 97 | `--zabi-base-900` `#18181b` · 21 (the page step) |

**Inset is not a fifth rung.** The four levels say how far a surface is lifted;
inset says it is cut into the card it sits on. In light it is the ramp step
below the raised surface, about 3 lightness points under it, and every text token
passes AA on it. In dark it is the page step (3 points below the card). In
light it shares `base-100` with `elevated`: under a white card the only
direction left is down, so a nested card and a well are the same colour there.
In dark the inset and the page are the same colour, so an inset area on the page
needs an edge. `--color-input` no longer points at it in dark (it did up to
9.0.0-alpha.5): a dark field is a translucent step of the neutral ramp, below.
Do not use `--color-input` for a well. It is white in light mode, because a
light field is a raised surface.

**The dark field fill.** `--color-input` is base-50 at 7% over transparent in dark,
`-hover` 10%, `-focus` 7%, `-active` 15%: a well lighter than whatever it sits on,
with no rule per surface, as the dark flat card is a lighter layer. Measured on the
default theme: the resting well is 1.20:1 off the page (#28282b), 1.22:1 off a card
(#2e2e31) and 1.23:1 off the overlay (#363639); the pressed fill is 1.30:1 past
the resting one on all three, the value text 7.34:1 or more and the placeholder
4.08:1 or more on every fill (4.5:1 except pressed over the overlay, held to 4:1).
`--color-input-placeholder` is 40% of base-350 into base-400 in dark (#ababb3, was
base-600, #a1a1aa), because a lifted fill took the old one to 4.04:1 pressed on a
card. The well is held at 1.15:1 or more off the page, a card and the overlay in
dark, the hover step 1.08:1 and the pressed step 1.25:1 past rest, as pairs
laid over what is behind the field (`behind`, `only: 'dark'`, `fgPaint`), also in
`createTheme`'s check. The edge stays 3:1 against the surface outside the field
(`--color-input-border`, unchanged); against the lifted fill it is 3.05:1 on the
page, 2.79:1 on a card and 2.50:1 on the overlay (guarded at 3, 2.7 and 2.4).
Inside a colour block (`.on-brand`, `.on-accent`, `.on-fill`) a field takes the
opaque `--color-input-solid`, `-hover`, `-focus`, `-active` (in light the field's
own values, in dark the old opaque field), as the flat card takes the opaque card.
The progress track is unchanged (`--color-base-75` in dark). Restore the 9.0.0-alpha.5
field: `overrides: { dark: { '--color-input': 'var(--color-surface-inset)',
'--color-input-hover': 'var(--color-base-200)', '--color-input-focus':
'var(--color-base-150)', '--color-input-active': 'color-mix(in srgb,
var(--zabi-base-50) 10%, var(--color-surface-inset))', '--color-input-placeholder':
'var(--color-base-600)' } }`.

Supporting tokens:
- `--color-surface-overlay-hover` (`bg-surface-overlay-hover`): row and icon-button hover **inside** an overlay. It is lighter than the overlay in dark mode.
- `--color-border-overlay` (`border-border-overlay`): 1px edge on overlays. A 10% ink tint in light mode, so a white menu on a white card has an outline; a solid step in dark mode.

**The light ladder runs downwards.** Light cannot go lighter than white, so
below the card it is ordered page → elevated → raised, with overlay equal to
raised and separated from it by `shadow-lg` and the overlay edge. The page is
`base-150`, not `base-100`: at `base-100` a card was 1.10:1 on the page and a
nested card 1.04:1 on its parent.

**The dark levels are steps of the neutral ramp** (9.0, decisions D133/D134).
The page is `--zabi-base-900`, the card `--zabi-base-850`, elevated and overlay
`--zabi-base-800` (default `#18181b` / `#1f1f22` / `#27272a`, OKLCH L 21.0 /
24.1 / 27.4): two tone steps in all. The overlay hover is one step lighter
(`--zabi-base-750`, `#333338`) and the inset (a field, a well) is the page step.
The ladder lives in `tokens/surface-ladder.js` (`SURFACE_STEP`); edit the steps
there and run `npm run sync:tokens`, never the values in `app.css`.

Each role is a plain alias of its step and nothing else:

```css
--color-surface-base: var(--zabi-base-900);
--color-surface-raised: var(--zabi-base-850);
--color-surface-overlay: var(--zabi-base-800);
```

That keeps the ramp's own hue and chroma. Until 8.1 the levels were a white
wash mixed into the darkest neutral, which lost chroma at every level on a
tinted neutral (`createTheme({ neutral, neutralChroma })`): the higher the
surface, the greyer. Now `neutral: '#607296', neutralChroma: 0.08` gives a
`#111828` page, `#18202f` card and `#202837` overlay, and a `--zabi-base-*`
override carries all of them.

**An overlay is told apart by its edge and its shadow, not by being greyer.**
Its tone equals elevated. `--color-material-rim` (14% of `--zabi-base-50`) laid
over the overlay is 1.85:1 on the page, 1.72:1 on the card and 1.56:1 on the
overlay itself, and the dark `--shadow-opacity` / `--shadow-opacity-contact`
(0.5 / 0.4) are much stronger than light's. The decorative hairline
`--color-border` is `--color-base-250` (`#333338`) in dark: 1.41:1 on the page
and 1.31:1 on the card. A field on the page is told apart by its 3:1 edge
(`--color-input-border`), which is guarded on the field, page, card, elevated
and overlay surfaces in both themes.

Two things to know. The step distances depend on the app's neutrals: a ramp
whose 900, 850 and 800 steps are far from the defaults can land outside the
2 to 5 point window the guard holds. And wherever Tailwind compiles the dark
file (the `zabi-components/css` bundle, or an app's own build) it may add a
static fallback, the default hex, before an alias for browsers without
`var()`-in-colour support.

**Why dark mode steps lightness, and so little of it:** a drop shadow simulates light blocked by a raised object, which reads on a light page. On a dark page the shadow is as dark as the background, so the signal comes from tone: each level is **lighter** than the one below it, by about 3 OKLCH lightness points, with the overlay at the elevated tone and set apart by its rim and a stronger shadow. Light mode keeps white surfaces and uses shadows for elevation.

**Rules:**
- Anything that floats above content must use a lighter level than what it floats over. Floating components (Modal, SlideUp, Dropdown/Select menu, NavigationMenu panel, Toaster/Toast) use `bg-surface-overlay`.
- Hover fills on overlays use `bg-surface-overlay-hover`, not `bg-base-*`, which would go darker in dark mode.
- Existing tokens remain as aliases: `background` → base, `card` / `surface-1` → raised, `surface-2` / `card-hover` → elevated, `surface-3` → overlay (dark), `card-elevated` → overlay (light) / elevated (dark).

**Enforced by** `scripts/check-surface-elevation.js`, which `validate-theme.js` runs during `npm run build:css`. It fails when:
- a dark level, the overlay hover or the inset is not declared as one step of the ramp (`var(--zabi-base-N)` or `var(--color-base-N)`), for example a `color-mix()` with a wash;
- dark lightness decreases base to raised to elevated to overlay, or raised is not lighter than the page;
- raised, elevated and overlay use more than two distinct tones above the page, a tone step is outside 2 to 5 OKLCH L points, or the top is more than 8 points above the page;
- the rim over the overlay is under 1.5:1 on the page or the card, or under 1.3:1 on the overlay; or the dark `--color-border` is under 1.2:1 on the page or the card;
- the light levels are not ordered base < elevated < raised, either step is under 2 points, or the overlay is darker than raised;
- the inset surface is less than 2 points below raised, or darker than the page, in either theme;
- a text token falls below AA on any level or on the inset surface;
- overlay hover or tooltip fills are darker than the overlay;
- a floating component paints a surface class below overlay.

To retune the dark levels, edit `SURFACE_STEP` in `tokens/surface-ladder.js`, run `npm run sync:tokens`, and then `node scripts/check-surface-elevation.js`.

> The light surface tokens must stay **below** the `/* Background Colors */` marker in `@theme`. `scripts/sync-theme-tokens.js` regenerates everything between the base-scale aliases and that marker.

### Interaction fills

Hover and active fills are **surface-relative alpha tints**, not fixed ramp steps:

```css
/* light */
--color-surface-hover:  rgba(9, 9, 11, 0.09);
--color-surface-active: rgba(9, 9, 11, 0.15);
/* dark */
--color-surface-hover:  rgba(250, 250, 250, 0.08);
--color-surface-active: rgba(250, 250, 250, 0.14);
```

A fixed step can coincide exactly with the surface it sits on — `base-100` in
dark mode *is* `--color-surface-base`, which is how ghost-button hover became
invisible. `check-token-violations.js` now fails on `hover:bg-base-*` /
`active:bg-base-*` in component source, in `src/routes` and in the `@apply`
lines of `src/app.css`.

Being one step away is not the same as being visible. `check-contrast.js`
composites each tint over every surface level and requires 1.2:1 for the
resting hover and the secondary button, and a further 1.08:1 for each state
after it. Light hover was 6% ink, 1.14:1, and passed every check until then.

Use `hover:bg-surface-hover` / `active:bg-surface-active` for quiet controls, and
the `action-*-hover` / `action-*-active` tokens for filled ones.

**State variants next to a hand-written colour class.** `text-description`,
`border-border`, `bg-card` and the other semantic colour classes are written by
hand in `src/app.css`, outside every cascade layer, so they beat any generated
utility on the same element, including the state variant meant to replace
them. `text-description hover:text-headline` compiled and never changed on
hover. Each such variant a component uses is restated by hand in the block
headed "STATE VARIANTS OF THE HAND-WRITTEN COLOUR CLASSES". When a component
needs a new one, add the rule there; `tests/state-variants.test.ts`
(`scripts/check-state-variants.js`) fails until it exists.

### Contrast

`scripts/check-contrast.js` resolves every fill/foreground pair a component can
render — through the same token chain the CSS uses — in **both** themes, and
fails below WCAG AA. It also holds the focus ring to 3:1 against the page, a
card, and the offset gap that separates it from a primary button. The muted
ring (`--color-focus-ring-muted`), the danger ring (`--color-focus-ring-danger`) and the control boundary
(`--color-control-border`), and the brand and nav rings, are held to 3:1 on
all five surfaces: page, card, inset, elevated and overlay. The colour a focus-ring rule
uses must be a token in that list (`scripts/contrast-pairs.js`), so a ring
cannot read a raw ramp step.
`--color-input-border`, the edge of a form field, is held to 3:1 on the field
fill (`--color-input`; over the page, a card and the overlay in dark, where the fill is translucent), the page and the card (WCAG 1.4.11). The same pairs are
in the list `createTheme` checks, so a generated theme that lets a field's edge
fall below 3:1 is reported. Run it after
re-pointing any token:

```bash
npm run check:contrast     # or: npm run check:design (all five guards)
```

### Border radius

Four radii, chosen by **role**, never by size. A large button is a bigger box
with the same corner as a small one.

| token | value | use |
|---|---|---|
| `--radius-control` | 8px | buttons, inputs, selects, toggles |
| `--radius-container` | 12px | cards, alerts, panels, list items, code blocks |
| `--radius-overlay` | 16px | modals, sheets, menus, popovers, toasts |
| `--radius-pill` | full | badges, avatars, status dots |

`--radius-sm/md/lg/xl` remain as legacy aliases so that existing consumer
stylesheets keep compiling, but components must not use them — `check-control-geometry.js` fails the build if a
component reaches for a t-shirt radius.

### Control geometry

One height scale is shared by **every** form control, so a Button, Input, Select,
IconButton and Slider of the same size line up in a row:

| size | height | token |
|---|---|---|
| `sm` | 32px | `--control-height-sm` |
| `md` | 40px | `--control-height-md` |
| `lg` | 48px | `--control-height-lg` |

IconButton also has `xs`, a 24px box for dense pointer-first layouts. No text
control is that small, so it sits outside the shared scale, and the check pins
it separately.

Enforced by `scripts/check-control-geometry.js`.

On a touch screen (`pointer: coarse`) `sm` and `md` are 44px tall in all of
them, and every other control takes a press across 44 by 44px.

#### 44px controls with a mouse too

With a mouse the sizes are the ones in the table. To have the touch sizes
there as well, put one attribute on `<html>`, or on the part of the page that
should have them:

```html
<html data-touch-targets="always">
```

Without the attribute nothing changes. It is CSS only, so it holds in the
server's markup and without JavaScript, with `theme`, `theme-only`,
`theme-core` and `css` alike.

- **The same controls as on a touch screen, by the same rules.** Button,
  IconButton, Input, Select and the others at `sm` and `md` grow to 44px
  together, so a row stays aligned. `lg`, `xl` and `tv` are taller already and
  stay as they are. Text and side padding do not grow.
- **A control that keeps its size on a touch screen keeps it here.** The switch
  of a Toggle and the close button of a Modal or an Alert look the same, and an
  invisible area of 44 by 44px around them takes the press. The rows around
  them get the same room as on a touch screen, so those areas do not overlap.
- **The same exceptions.** IconButton `xs` stays 24px, so use `sm` there, and
  a link Button is as wide as its text.
- **A smaller height in `class` does not win**, as on a touch screen:
  `class="h-8"` on a Button is 44px tall.
- **Layout that belongs to touch comes with it.** The actions of an ImageUpload
  are shown at all times instead of on hover. What asks for a real touch screen
  does not change: Select still opens under its field and not as a sheet, and a
  Textarea can still be resized by its corner.
- **Overlays.** On `<html>` it reaches them all. On a part of the page, an
  overlay opened from that part takes the setting with it to `<body>`, as it is
  when the overlay opens. A `Toaster` has what is set where it is placed.
- **Your own `pointer-coarse:` classes follow it too** when your Tailwind build
  imports a theme file: the theme adds the attribute to that variant. For a
  class that is about the finger and not about size, write
  `[@media(pointer:coarse)]:` instead. `not-pointer-coarse:` keeps asking for
  the real pointer, so with a mouse it applies under the setting as well. Put
  a pseudo-element after the variant: `pointer-coarse:before:` follows the
  setting, `before:pointer-coarse:` does not.
- **An app with its own `@custom-variant pointer-coarse`.** Declared before the
  theme import it is replaced by the theme's. Declared after, it wins, and the
  library's classes no longer follow the setting unless it has the same second
  branch.
- **There is no way to switch it off inside a marked part.** `always` is the
  only value; any other value on an element inside is ignored and its controls
  stay 44px. Put the attribute on the parts that need it instead of on `<html>`.

For one control only, use `class` instead: `min-h-11` on a Button, `size-11` on
an IconButton.

#### One size for every control

`ZabiSizeProvider` sets the size of the controls that do not name one, for the whole app or a part of it:

```svelte
<ZabiSizeProvider size="lg">
    {@render children()}
</ZabiSizeProvider>
```

It reaches the controls on the height scale above: Button, IconButton, CopyButton, ThemeToggle, Input, Textarea,
Select, Combobox, MultiSelect, NumberField, DateField, TimeField, MonthField, DateRangeField, PickerField,
SegmentedControl, Slider, ColorPicker and the button of an ImageUpload. The buttons a ConfirmDialog, an UnsavedChangesBar, a
ContactForm and a date or time sheet draw follow it too, as do the theme and menu buttons of a TopNavbar.

- A control's own `size` wins. A provider inside another wins for what is in it.
- A dialog or a sheet follows the provider it is written under, though it is drawn in `<body>`.
- It is a component and not an attribute on `<html>`: put it in the root layout, where the server renders it too.
- These keep their own default: Chip (28 to 44px) and CodeField (44 to 56px), whose `size` is another scale; Rating,
  Stepper, Progress, Badge, Avatar, Icon, Spinner, Stat, Text and Heading, which nobody lines up with a field; Card,
  Section, EmptyState, Modal, Drawer, QrCode and PieChart, where `size` is the room something takes. So do the small
  parts a component sizes to fit itself, such as the arrows of a Calendar and the pages of a Pagination.
- Checkbox, Radio, Toggle, FileUpload and FloatingActionButton have no `size` and stay as they are.

### The look of labels and hints

Every form field that draws a label marks it with `data-field-label`, and its
hint with `data-field-hint`. One rule for each sets their type in the whole app,
or in one part of it:

```css
[data-field-label] {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

[data-field-hint] {
  font-size: 0.75rem;
}
```

Write the rules outside any `@layer`, in a stylesheet the whole app loads. The
library sets font, size, weight, tracking and case in a layer, so yours win.
Colour is not in a layer, and there the later of two equal rules wins. Put
`:root` in front and yours wins wherever it is loaded:

```css
:root [data-field-label] {
  color: var(--color-headline);
}
```

- **`data-field-label`** is the label above a field, and the `<legend>` of
  RadioGroup, CheckboxGroup and DateRangeField.
- **`data-field-choice`** is the words beside a control: Checkbox, Radio, Toggle
  and the options of the two groups. They are often a whole sentence, so they
  have an attribute of their own.
- **Not marked:** the `description` of a Checkbox, Radio, Toggle or option, the
  error and other status messages, and the character count of a Textarea.
- **No label to mark:** SegmentedControl uses its `label` as a name only.

### Required fields without an asterisk

A field with `required` or `required="mark"` has an asterisk after its label.
Where most fields are required an app may mark the optional ones instead. One
attribute on `<html>`, or on a form or any other part of the page, leaves the
asterisks out:

```svelte
<form data-required-marks="none">
  <Input label="Name" name="name" required />
  <Input label="Phone (optional)" name="phone" />
</form>
```

- **Only the asterisk goes.** `required`, `aria-required` and what a screen
  reader is told are the same, and no field changes size.
- **The optional ones are yours to mark**, in the label as above. Without that
  nobody can see which fields may be left empty.
- **Every field that draws one:** Input, Textarea, Select, Combobox,
  MultiSelect, NumberField, CodeField, DateField, TimeField, MonthField,
  DateRangeField, PickerField, RadioGroup, CheckboxGroup, ChipGroup, Rating,
  FileUpload and FormField.
- **Overlays.** A form in a drawer or a sheet opened from a marked part has the
  setting too, as it is when the overlay opens.
- **There is no way to switch it off inside a marked part.** `none` is the only
  value; put the attribute on the parts that need it instead of on `<html>`.

It is CSS only, so it holds in the server's markup and without JavaScript.

### Materials

Frosted glass is the default for the layer that **floats over content**: bars,
sheets, menus. It is never for cards, lists, inputs or the page. A material is
a surface at partial alpha with a backdrop blur, a light top edge, a 1px rim
and a soft shadow, applied together by one class.

| Class | Fill | Use for | Text it may carry |
|---|---|---|---|
| `material-thin` | `--color-material-thin` (from `--color-surface-chrome`) | A single control floating on a bar | headline |
| `material-regular` | `--color-material-regular` (from `--color-surface-chrome`) | Bars, the tab bar, a floating sidebar | headline, body, label |
| `material-thick` | `--color-material-thick` (from `--color-surface-overlay`) | Sheets, menus, modals, toasts, tooltips | all five text roles |

Supporting tokens: `--material-alpha-thin|regular|thick`, `--material-backdrop-brightness`, `--material-blur-thin|regular|thick`
(16, 24 and 32px), `--material-saturate`, `--color-material-highlight`,
`--color-material-rim` and `--shadow-material`. The highlight and rim are mixes
of the neutral ramp (`--zabi-base-50` and `--zabi-base-900`) and the shadow is
built on `--shadow-color`, so a neutral override tints all of them. A class
sets no position, radius or overflow: add `rounded-*` yourself. A component
never writes `backdrop-blur-*` or `backdrop-filter` (`scripts/check-token-violations.js`
fails it).

**The floor.** A material is judged over the worst backdrop of the mode, not
alone: the fill is composited over `--zabi-base-950` (light) or `--zabi-base-50`
(dark), the far ends of the neutral ramp, because a photo can be that dark or
that bright. In dark that backdrop is first dimmed: the filters are
`blur() saturate() brightness(var(--material-backdrop-brightness))`, the token is
`1` in light (an identity) and `0.6` in dark, and `brightness()` multiplies the
sRGB channels, so the brightest thing behind dark glass is step 50 times 0.6.
This is what a browser paints, because every fallback below removes the filter
and makes the fill opaque in the same breath. Only material pairs are dimmed. On
that result the roles above need 4.5:1, and regular and thick need the focus ring
at 3:1 (a thin control's ring is drawn around it, outside the material); the same
roles are also held over the mode's own page. `npm run check:contrast` and
`createTheme` both compute this, with the mode's own value of the token, so an
app that sets `--material-backdrop-brightness` back to 1 in dark is warned if its
alphas then fail. The alphas for thin, regular and thick are light 58, 84, 88
and dark 60, 68, 72: each is the smallest whole percent that passes plus a
margin (against the page-colour chrome the floors are thin 50 / 30, regular
82 / 47 and thick 84 / 68, light / dark).

**Fallbacks.** The three fills become the opaque surface they are made from and
the blur is removed under `prefers-reduced-transparency: reduce`,
`prefers-contrast: more`, `forced-colors: active`, where `backdrop-filter` is
unsupported, and wherever the app sets `data-materials="opaque"` on the root or
any ancestor (a way out for a slow phone). The fallback re-points the tokens,
so every use of them follows, in both modes and over an app's own fill. Under
forced colors the rim is a 1px `CanvasText` outline. To set a fill per mode:
`overrides: { light: { '--color-material-regular': … }, dark: { … } }`.

**Layers.** `backdrop-filter` makes an element the containing block of its fixed
descendants, so a container that holds a Dropdown or a Tooltip puts the glass on
a `::before` instead. `material-layer-thick` and `material-layer-regular` are the
layer forms of thick and regular (same tokens, so every fallback applies): the
element is positioned by you, never scrolls its own content, and keeps only the
outer shadow.

**Bars.** `--color-surface-chrome` is the page colour in both modes, so a bar is
flush with the page. `material-bar` is the bar surface: put it on a positioned
element (never a scroller). At rest its `::before` layer is `--color-bar`, with
no line and no blur; with `data-scrolled-under="true"` it is the regular material
and a 1px `--color-bar-border` hairline on the content side (the bottom edge, or
the top edge with `data-bar-edge="bottom"`). The fill and line fade over
`--duration-moderate`. Under the fallbacks a scrolled bar is page coloured with the
hairline (`CanvasText` in forced colors). Scope `--color-bar` on the element
(`transparent`, `var(--color-bar-brand)`) and the layer follows. Tokens, each
settable per mode:

| Token | Default | Use |
|---|---|---|
| `--color-bar` (read by `material-bar`) | `var(--color-surface-chrome)` | A bar's fill at rest |
| `--color-bar-border` (`border-bar`) | headline at 10% | The hairline once content is under the bar; decorative |
| `--color-bar-brand` (`bg-bar-brand`) | `var(--color-brand-solid)` | An on-brand AppBar; `--color-on-brand` is held at 4.5:1 on it |
| `--color-tabbar-active` (`bg-tabbar-active`) | `var(--color-nav-menu-active)` | The active tab's pill; `--color-nav-menu-item-active` is held at 4.5:1 on it |

`--color-bar` and headline are held at 4.5:1 as well. To get the raised bar fill
back: `--color-surface-chrome: var(--color-surface-raised)`.

**Tinting one bar.** `material-bar` reads two properties in front of the tokens,
declared nowhere (the same pattern as the Badge's `--zabi-badge-neutral-fill`): `--zabi-bar-fill`, the
fill at rest, and `--zabi-bar-edge`, the hairline. Set them on the bar or on any
ancestor. Setting the edge shows the hairline at rest too, not only once content
scrolls under; the scrolled-under bar keeps the regular material and takes only
the edge from the property. Unset, the bar is as it was. Contrast of your fill
against the bar's text is yours to check.

```svelte
<AppBar style="--zabi-bar-fill: var(--color-background); --zabi-bar-edge: var(--color-border)" />
```

`bg-*` and `border-*` classes on a bar do not change its surface: the fill and
the line are on a `::before` layer, not on the element.

### Gradients

Two gradients, as tokens, so a rebrand carries through. Contrast is never measured against a gradient; the guard checks the worst stop of each.

- **Canvas.** `--gradient-canvas` is two soft radial washes from `--color-brand-300` and `--color-accent-300` (stops `--color-canvas-wash-brand|accent`, strength `--gradient-canvas-strength`, light 55%, dark 25%). Glass over a flat page shows nothing; put `bg-canvas` (page colour plus the wash) on a fixed-height shell or a scroll container, where the wash stays put as content moves. The library never applies it to `body`. Text roles, link, focus ring and field edge are held on each stop over the page.
- **Solid controls.** `bg-control-gradient` (primary and danger; the veil is neutral) and `bg-control-gradient-accent` lay a veil over the control's own `background-color`: a light neutral at the top, a slight dark one at the bottom (`--color-control-gradient-start|end`, `--color-control-gradient-accent-start|end`), plus an inset top edge (`--shadow-control-highlight`). Hover and pressed fills still show through. The label is held at 4.5:1 on both ends over rest, hover and pressed, for primary, accent and danger. Progress does not take a gradient.
  - Light is darken-only: `--gradient-control-top-strength: 0%` (the top is the control's own colour, so the label keeps its full contrast and your brand colour is not altered) and `--gradient-control-bottom-strength: 14%`. Dark is the same, 0% / 14%. The accent has strengths of its own, `--gradient-control-accent-top-strength` and `-bottom-strength`: in light they follow the shared ones, and in dark they are 22% / 6%, because the dark accent fill is the light step with a dark label, which a darkening veil would fail. To take the darkening off primary and danger buttons in both modes, set `--gradient-control-bottom-strength: 0%` once on `:root`, after the theme imports.
  - The highlight is written to Tailwind's inset-shadow variable, so a `shadow-*` class and `focus-ring` on the same element still draw.
  - For flat buttons in the whole app, set `--gradient-control: none`, `--gradient-control-accent: none` and `--shadow-control-highlight: 0 0 #0000` on `:root`, after the theme imports. The accent button does not read the first one. One button alone takes `gradient={false}`.
  - To turn the highlight off, set `--shadow-control-highlight: 0 0 #0000`, not `none`. The highlight is one item in a list of shadows that also holds the focus ring, and `none` is not valid inside a list: the browser drops the whole `box-shadow`, ring included. Chromium and Safari read `none` as "no highlight" (a style query in the stylesheet); Firefox does not yet, so `0 0 #0000` is the value that works everywhere.
  - `createTheme` does not hand you a veil that fails: where the darkened bottom takes a dark label under 4.5:1 (a light accent), it flips that veil to lighten-only in that mode (top up to 14%, bottom 0); if no strength passes it writes both as 0%. A strength you set yourself is never moved, only reported.
- Override per mode with `createTheme` `overrides` and restate dark; a strength too high is reported as a contrast warning.

### Buttons and the Toggle

Tokens and classes the 9.0 Button, Toggle and FloatingActionButton read. All settable like any role; dark is restated.

- **Tonal** (`bg-action-tonal`, `text-action-tonal`): `--color-action-tonal` (the brand tint), `-hover`, `-active`, and `--color-action-tonal-text` (brand step 800, 4.5:1 or more on all three fills in both modes; step 700 fails the pressed fill on a saturated brand). An edge for tonal Buttons and IconButtons: set `--color-action-tonal-border` (transparent) and `--action-tonal-border-width` (declared nowhere, `0px` without it). It is drawn inside the button, which keeps its size and its focus ring; a disabled button has none.
- **Outline edge** (`border-action-outline`): `--color-action-outline-border` and `-hover`, the field edge by default (3:1 on the page and a card in both modes). Inside `.on-brand` and `.on-accent` it is the block's label colour.
- **Button corner and label weight**, apart from fields: `rounded-button` reads `--zabi-button-radius` and falls back to `--radius-control`; `font-button` (500) and `font-button-strong` (600) read `--zabi-button-font-weight`. Declared nowhere, so set them on any ancestor (or in `createTheme` `overrides`).
- **Off Toggle** (`bg-toggle-track`, `ring-toggle-track`): `--color-toggle-track`, `-hover`, `-active` and `--color-toggle-track-border`. The track is a light tint; its edge is what holds 3:1 on the page and a card (WCAG 1.4.11). `--color-control-track*` is unchanged and still the Slider's. **Toggle knob** (`bg-toggle-thumb`, `bg-toggle-thumb-checked`): the default knob is `--color-toggle-knob` off (light base-500, dark base-700) and `--color-toggle-knob-checked` on (the primary fill's label colour), each 3:1 or more on every track fill it sits on, at rest, hovered and pressed (WCAG 1.4.11; guarded, 3.27:1 at the least in light off, 4.86:1 on). A theme sets those two, light and dark each in their own block, and `scripts/check-contrast.js` holds the pairs. `--color-toggle-thumb` and `--color-toggle-thumb-checked` are declared nowhere, so any ancestor can set them and they win: the first is the knob in both states (the checked state reads it when its own is unset), the second the knob when on only. Contrast of an override is yours to check. The loading ring on the knob is the track colour when off and the on fill when on, chosen against the default knob; `--color-toggle-spinner`, also declared nowhere, sets it for both states, for an app whose own knob needs another colour. In forced colours the knob is a system colour and none of the tokens is read.
- **Neutral subtle Badge** (`bg-badge-neutral`, `text-badge-neutral`): `--zabi-badge-neutral-fill` and `--zabi-badge-neutral-text`, declared nowhere, read in front of `--color-neutral-subtle` and `--color-neutral-text`. Set them on any ancestor or in the theme (light and dark each in their own block) and the neutral subtle `Badge` moves; `Alert variant="neutral"`, `Skeleton`, `AvatarGroup`, `Header` and the other badge variants do not. Unset, the badge is as it was. Inside `.on-brand`, `.on-accent` and `.on-fill` the text is the theme's body colour again, as for any neutral surface; the fill follows the property. Contrast of the pair is yours to check (the default is 8.2:1 in light).
- **Skeleton on a colour block** (`tone="on-color"`, `bg-skeleton-on-color`): the fill is the surface's label colour at 24% (`color-mix(in srgb, currentColor 24%, transparent)`), so inside `.on-brand`, `.on-accent`, `.on-fill` or a `Card` with `tone` it follows the block's label colour in light and dark. `--zabi-skeleton-fill`, declared nowhere, replaces it on any ancestor. The class is not in the lists that restore the theme's text on a surface inside a block, on purpose. The default `tone="neutral"` is `bg-neutral-subtle`, unchanged.
- **Chip** (`bg-chip`, `text-chip-text`): `--color-chip`, `-hover`, `-active` (light base-200, 300, 350; dark base-750, 700, 650) and `--color-chip-text` (the headline, 4.5:1 on all three). Seen on the page and a card without an edge, 1.2:1 or more, guarded. **Selected chip** (`bg-chip-selected`, `text-chip-selected-text`): `--color-chip-selected`, `-hover`, `-active`, `-text`, the tonal role by default, as tokens of their own, with the label held on all three fills. Its edge is `--color-chip-selected-border` and `--chip-selected-border-width`, which work as the tonal button's.
- **Tint card** (`bg-card-tint`): `--color-card-tint`, brand-100 in light and the brand at 8% over the card in dark. Headline, body, label, description, caption and link are held to 4.5:1 on it, and the ring, the field edge and the outline Button's edge to 3:1, in both modes.
- **Flat card** (`bg-card-flat`): `--color-card-flat`, `-hover`, `-active`. Light is the card, hover and pressed fills, opaque, as before. Dark is the neutral ramp's base-50 at 7%, 11% and 15% over transparent, so a flat card is a lighter layer of whatever is behind it: on the page (#18181b) one layer is #282829, on a card (#1f1f22) #2e2e31, on the overlay (#27272a) #363638, and each nested layer is another 1.2:1 to 1.25:1 step. It is derived from the ramp, so `neutralChroma` tints it. Restore the opaque fill with `overrides: { dark: { '--color-card-flat': 'var(--color-card)' } }` (and `-hover`, `-active` for an interactive flat card). Held in dark: the five text roles, the link and the ring on three layers over the card, two over the overlay and one over the page (the caption is 4.1:1 on three over the overlay, so that stack is not held), and the field edge and the outline Button's edge at 3:1 on one layer over the page (3.03:1; on a layer over a card or an overlay they are 2.8:1 or less, so a field there keeps its own fill). Inside a `tone` card (`.on-brand`, `.on-accent`, `.on-fill`) a flat card is the opaque card with the theme's text, in dark too, as `bg-card` was: a translucent step over the block's fill would carry the theme's text at about 2.3:1, and the label colour at 4.4:1.
- **Progress track edge** (`border-progress-track-border`): `--color-progress-track-border`, the field edge by default (3:1 on the page and a card in both modes, because the default track is the field fill and does not reach it). `transparent` skips the guard. `createTheme` writes `transparent` for a mode in which you override `--color-progress-track` with a colour that itself reaches 3:1 on the page and the card, unless you set the edge; an edge you set, `transparent` included, is never moved.

### Shadow scale

Elevation in light mode is **two steps**, not a ramp. A shadow says "this is
above the page" or "this floats over it" — there is no third meaning, and an
in-between value just makes two neighbouring surfaces look accidentally
different.

| Utility | Reads as | Use for |
|---|---|---|
| `shadow-sm` | Raised | Cards, tables, sidebars, toggle knobs, colour-picker thumbs |
| `shadow-lg` | Floating | Modals, sheets, dropdown/select menus, toasts, popovers |

`shadow-none` is the explicit *absence* of a shadow (outlined and flat cards,
disabled buttons), not a third step.

Rules:
- A raised element that becomes floating on interaction may go `sm` → `lg` on
  hover. Something already at `lg` does not deepen further — it changes its
  background instead.
- `shadow-md`, `shadow-xl` and a bare `shadow` are build failures. The bare
  `shadow` utility is the sneaky one: it resolves to a Tailwind default that
  `app.css` never defines, so no token controls it.
- Shadows carry elevation in **light mode only**. In dark mode the surface
  levels above do the work — see [Surface elevation levels](#surface-elevation-levels).
- The light shadow is the ramp's own ink (`--shadow-color: 24 24 27`). Every
  step is two layers: a tight contact shadow at `--shadow-opacity-contact`
  (0.06; dark 0.3) and a wider, softer one at `--shadow-opacity` (0.10; dark
  0.24). Until 8.1 both layers shared one flat 0.14 (dark 0.3).

Enforced by `scripts/check-token-violations.js`.

### Spacing rhythm

Layout spacing rides a **4px grid**. Half-steps (`gap-1.5`, `px-2.5`, `py-2.5`)
set up a second rhythm competing with the first: a 6px gap beside an 8px gap is
a 2px wobble nobody chose, and it accumulates down a dense form.

- `gap-*`, `space-x/y-*` and every padding utility must land on a whole step.
- **Margins are exempt**, because they carry optical nudges. `mt-0.5` on an
  icon sitting beside a first line of text is an alignment correction, not
  rhythm — Alert, ListItem, ToasterToast and the radio control all rely on it.
  Keep those to 0.5 and keep them on margins so the distinction stays visible.
- Icon sizes are their own scale (`size-3.5` = 14px, `size-4`, `size-5`), not
  spacing, and are unaffected.

Enforced by `scripts/check-token-violations.js`.

### Type scale

`Heading` and `Text` sit on **one** ramp rather than each carrying its own, so a
heading and the copy beneath it share line boxes instead of nearly matching.

| Step | `Heading` | `Text` |
|---|---|---|
| 36px | `level={1}` | — |
| 30px | `level={2}` | — |
| 24px | `level={3}` | — |
| 20px | `level={4}` | — |
| 18px | `level={5}` | `size="lg"` |
| 16px | `level={6}` | `size="md"` (default) |
| 14px | — | `size="sm"` |
| 12px | — | `size="xs"` |

Headings use `--font-family-heading` (the sans family unless an app sets it),
tighten tracking as they grow and are `semibold`/`bold`; `Text` takes a
`weight` prop (`normal` · `medium` · `semibold` · `bold`) so body copy can carry
emphasis without being promoted to a heading. `tone="label"` defaults to
`medium`; every other tone defaults to `normal`.

### AppShell and the browser's Back

`AppShell` scrolls an element of its own, not the window. SvelteKit saves and
restores the window's scroll position only, so on its own it leaves the shell
where it was: a new page opens part way down, and Back does not return to the
place. There is no mode where the window scrolls instead. SvelteKit's `snapshot`
does it, in the layout that holds the `AppShell`:

```svelte
<script lang="ts">
  import { snapshot } from "$app/navigation";

  const scroller = () => document.querySelector("[data-app-shell-scroller]");
  let left = "";

  snapshot({
    capture: () => {
      left = location.pathname;
      return scroller()?.scrollTop ?? 0;
    },
    restore: (top) => scroller()?.scrollTo(0, top),
    // Another page starts at its top; a link to a place on it goes there.
    reset: () => {
      if (location.pathname !== left && !location.hash) scroller()?.scrollTo(0, 0);
    },
  });
</script>
```

Where `$app/navigation` has no `snapshot`, as in SvelteKit 2, export one from the
same layout and take a new page to its top yourself:

```svelte
<script lang="ts">
  import { afterNavigate } from "$app/navigation";

  const scroller = () => document.querySelector("[data-app-shell-scroller]");

  export const snapshot = {
    capture: () => scroller()?.scrollTop ?? 0,
    restore: (top: number) => scroller()?.scrollTo(0, top),
  };

  afterNavigate(({ from, to, type }) => {
    if (type === "popstate" || type === "enter") return;
    if (to?.url.pathname !== from?.url.pathname && !to?.url.hash) scroller()?.scrollTo(0, 0);
  });
</script>
```

A change of the address on the same page, such as a filter's `goto("?f=…")`,
leaves the scroll position alone, with or without `reset: false`; a page number
in `?page=2` that should start at the top has to scroll there itself. `reset:
false` to another path still goes to the top.

Both were run with SvelteKit 3.7 in Chromium, with Back, Forward, a reload, a
filter and links to a place on this page and on another. The content has to be there when the position
is set: load it in `load`, and await it there, or the page is still too short.

### Overriding a component's classes

`class` is the public prop on every component and is merged **last**, so a
call-site utility wins. That promise needs `cn()` (`src/components/util/cn.ts`,
tailwind-merge) to be true: `rounded-control` and `rounded-container` are
equal-specificity utilities, so plain concatenation leaves the winner to
whichever one Tailwind emits later in the stylesheet, not to the caller.

```svelte
<Card class="rounded-pill" />   <!-- rounded-container is dropped, not fought -->
```

Most semantic utilities work with stock tailwind-merge — `bg-card` vs
`bg-surface-overlay`, `text-headline` vs `text-description` all resolve. The
role-based radii are the exception and are declared explicitly in `cn.ts`,
because `control`/`container`/`overlay`/`pill` are role names rather than scale
values. **Add any future custom scale to that config**, or tailwind-merge keeps
both classes and stylesheet order silently decides again.

Covered by `tests/class-merge.test.ts`.

---

## For maintainers

This part is about changing the library's own theme, not an app's.

### One source file

All theming is in `src/app.css`:

- the `@theme` block holds every token and the light values, including the raw
  `--zabi-*` ramps, declared once;
- one `.dark { … }` rule remaps roles for dark. No `--zabi-*` token and no hex
  literal belongs in it; `validate-theme.js` fails the build on either.

The files under `dist/` are generated from it by `scripts/build-css.js` and are
overwritten on every build. Never edit them. Which file is which is in
[docs/theme-imports.md](./docs/theme-imports.md). `examples/theme-extensions/`
holds examples, not the theme.

Parts of `src/app.css` are generated too, so edit the source instead:

| To change | Edit | Then run |
|---|---|---|
| A chromatic ramp (`brand`, `citron`, `pine`, `iris`, `warning`, `error`) | `hue` / `peakChroma` in `tokens/chromatic-scales.js` | `npm run sync:tokens` |
| The neutral ramp | `tokens/base-scale.js` | `npm run sync:tokens` |
| The dark surface levels | `SURFACE_STEP` in `tokens/surface-ladder.js` | `npm run sync:tokens` |
| A role, a font, a radius | `src/app.css` | nothing in development |

Before a release, `npm run build:css` regenerates the `dist/` files and
`npm run build:lib` does that and verifies them (`scripts/verify-build.js`).

### Dark mode selectors

`src/app.css` holds one `.dark { … }` rule. `scripts/build-css.js` publishes it,
in every file that carries dark tokens, as:

```css
:root, [data-theme="light"] { color-scheme: light; }   /* in the light files */
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"]  { color-scheme: dark; }
[data-theme="auto"]  { color-scheme: light dark; }
.dark, [data-theme="dark"] { …; color-scheme: dark; }
@media (prefers-color-scheme: dark) { [data-theme="auto"] { …; color-scheme: dark; } }
```

- The light rule is written by hand in `src/app.css`, above `.dark`, and has
  to stay above it: all of these have the specificity of one class, so the
  later one wins. `validate-theme.js` fails the build if a light file lacks
  the rule or has it after a dark one.
- `color-scheme: dark` is the last declaration of the source `.dark` rule, so
  every dark selector carries it. The three attribute rules come first: with
  `class="dark" data-theme="light"` the class brings the dark tokens, and so
  the dark scheme with them.
- All selectors have the specificity of `.dark`.
- Keep it as one `.dark` rule in the source and do not write the others by
  hand; `scripts/dark-selectors.js` generates them.
- The dev site and Storybook read `src/app.css` directly. `postcss.config.cjs`
  runs the same expansion on it, so `data-theme` works there as it does in the
  published files.

`validate-theme.js` fails the build if a dark-carrying file lacks any of the
three, or if the `auto` copy differs from `.dark`.

### Dark mode action colours

- **Primary.** The neutral ramp: `--zabi-base-50`, `150` and `250`, with the
  label on `950`. A theme from `zabi-theme` has the brand steps below.
- **Solid brand.** The same physical steps as light: `.dark` points
  `--color-brand-solid`, `-hover` and `-active` at `--zabi-brand-600`, `700`
  and `800` (not the mirrored `--color-brand-*`, which are the pale 400, 300
  and 200). The label is `--color-on-brand`, which `.dark` points at
  `--zabi-on-brand-dark` (white). The fill is 3.74:1 on the dark page, 3.47:1
  on a card and 3.14:1 on the overlay, held by guarded pairs. The ring, links,
  the tonal roles and the nav-active roles stay on the mirrored steps (they are
  text, rings and tints on a dark surface).
  `--color-primary*` is unchanged (still mirrored; no component reads it).
- **Status tints.** In dark, `--color-<success|warning|error|info|energetic|accent>-subtle`
  is the hue thinned into the card surface: `color-mix(in srgb, var(--zabi-<ramp>-500) 16%, var(--color-surface-raised))`;
  `-border` is the same mix at 36%. A badge or alert is a low-chroma tint of its
  card (never darker than it) and the hue is carried by the icon and the text,
  which are unchanged. Because the base is a `var()`, an app's override of the
  card surface (or `neutralChroma`) carries through. `neutral` and the brand
  tints are unchanged.
- **Secondary.** No dark override: `--color-base-*` mirrors the same way.
- **Danger.** The same physical steps as light danger (`--zabi-error-600`,
  `700`, `800`, label `--zabi-error-50`), so a destructive button is one red in
  both modes. Its `-subtle` tint is the error tint (`--color-error-subtle`), with
  `-subtle-hover` (20%) and `-subtle-active` (32%) stronger mixes. Restated in `.dark` so that
  `zabi-components/theme-dark-only` remains a complete standalone import
  (`validate-theme.js` enforces that).

Hover and active move toward the dark end for the primary and danger fills in
both modes (one recipe). For the mirrored roles the mirror flips that, so "more
pressed" means "more contrast against the page" in both themes. Never point `-active` at a step on the far side of the ramp; that is
how the pressed primary label once ended up at 1.66:1.

### Building the generator

The source is `create-theme/`. It ships as plain ESM in `dist/create-theme/`
and needs `culori` at runtime, so `culori` is a dependency.
`scripts/build-create-theme.js` copies it and writes `theme-data.js`, the
default theme and the pair list, from `src/app.css` and
`scripts/contrast-pairs.js` on every build. `verify-build.js` fails if that
file differs from its sources, and runs the bin from `dist/`. Tests:
`tests/create-theme.test.js`, part of `npm run test:themes`.

### Where the two-brand proof lives

- `tests/theme-output.test.js` (`npm run test:themes`) proves from the built
  CSS that one ramp override rebrands light and dark, and keeps the list of
  published token names.
- The docs site runs under two brands: the default, and Amber, which
  `vite-plugin-brand-themes.js` builds with `createTheme` from the inputs in
  `src/lib/marketing/brand-inputs.ts` each time the site starts or builds. The
  switcher is in the top bar and on `/theming`; `?brand=amber` opens any page
  in it.
- `playwright/theme-brands.spec.ts` (`npm run test:e2e`) loads component pages
  under both brands, in light and dark, at desktop width and at 375px, and
  checks from computed styles that the primary fill, its label, the focus ring,
  the card surface and the heading face change with the brand and that the
  label keeps 4.5:1.
- `tests/theming-guide.test.ts` (`npm test`) fails if this guide, `THEME.md`,
  `docs/theme-imports.md` or the site's token tables name a token the theme
  does not publish.

### Optional perceptual midpoint generation (OKLCH)

Base midpoints are frozen hex by default (`fixed` mode).  
For experimentation, you can generate midpoint steps in OKLCH interpolation and commit the resulting frozen values:

```bash
ZABI_BASE_SCALE_MODE=oklch npm run sync:tokens
npm run build:css
```

Notes:
- Primary anchors (`50, 100, 200 ... 950`) stay fixed.
- Midpoints (`75, 150, 250 ... 925`) are generated from adjacent anchors.
- Commit updated `src/app.css` and regenerated `dist/` outputs together.
