# Zabi Components

[![npm version](https://img.shields.io/npm/v/zabi-components.svg)](https://www.npmjs.com/package/zabi-components)
[![license](https://img.shields.io/npm/l/zabi-components.svg)](./LICENSE)

A Svelte component library you can make your own. One theme sets the font, corners, shadows and colors, in light and dark, and the components follow. Written for Svelte 5 with TypeScript types, Tailwind CSS v4 design tokens and server-side rendering.

Live examples and docs: **[zabi-components.vercel.app](https://zabi-components.vercel.app/)**

Requires **Svelte ≥ 5.43.8**. Components are written with runes and take DOM-style props (`onclick` / `oninput`, …).

---

## Quick start

**1. Install**

```bash
npm install zabi-components
```

Svelte `^5.43.8` is required; a SvelteKit app usually has it already. If your app needs SvelteKit too: `npm install zabi-components @sveltejs/kit`. The peer range allows SvelteKit 2 and 3 (`^2.0.0 || ^3.0.0`). The checks, the unit tests, the browser tests and the accessibility scan run on SvelteKit 3. On SvelteKit 2, before a release, the packed package is installed in a SvelteKit 2 app at the lowest versions the peer ranges allow (SvelteKit 2.0.0, Svelte 5.43.8) and at the newest SvelteKit 2: every component's docs examples are type-checked, rendered on the server and hydrated, and navigation, form actions and overlays are tried in a browser. Keyboard handling, layout, themes and accessibility rules are checked on SvelteKit 3 only. The changelog and [RELEASING.md](https://github.com/sabnor/zabi-components/blob/main/RELEASING.md) in the repository list what that covers and what it does not. The package is Svelte-only (the unmaintained `zabi-components/react` export was removed in 8.0.0).

**Icons.** The library uses [`@lucide/svelte`](https://lucide.dev) for its own icons and re-exports only the dozen it needs. For your own tab, navigation and action icons, install it in your app at a version inside the range the library depends on (any 0.x from 0.544), so both use one copy:

```bash
npm install @lucide/svelte@">=0.544.0 <1.0.0"
```

Import each icon from its own file, `import House from "@lucide/svelte/icons/house"`, not from the package's barrel, which makes a bundler compile every icon. See [docs/lucide-icons.md](./docs/lucide-icons.md).

**2. Global CSS** (e.g. SvelteKit `src/app.css` — adjust for your bundler entry)

```css
@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";
```

No Tailwind? Import the compiled stylesheet instead: `@import "zabi-components/css";`. See [docs/theme-imports.md](./docs/theme-imports.md).

In a project made with the [Svelte CLI](https://svelte.dev/docs/cli), one command does steps 1 and 2, icons included. It adds Tailwind first if the project has none:

```bash
npx sv add zabi-components-sv
```

It is a community add-on with a package of its own, [zabi-components-sv](https://www.npmjs.com/package/zabi-components-sv). Its source is in [sv-add/](https://github.com/sabnor/zabi-components/tree/main/sv-add).

Using only a few components? `theme-only` gives your stylesheet the classes of all of them. [Only the components you use](./docs/theme-imports.md#only-the-components-you-use) shows the imports that leave the rest out.

> **On 8.0.0 or earlier?** The theme files in those versions leave components unstyled. Upgrade to the latest release, or import `zabi-components/css`.
>
> **Coming from 9?** 10.0 removes the prop names 9.2.0 deprecated. `npx -p zabi-components@10 zabi-codemod v10 src` rewrites them; [docs/MIGRATING-10.md](./docs/MIGRATING-10.md) has the steps.

**3. Use a component** (`+page.svelte` or any Svelte 5 component)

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

Without the theme CSS, components render unstyled — always import it.

---

## What is included

- **Components in three layers.** Atoms (buttons, inputs, date and time fields, checkboxes, sliders, ratings, badges, tooltips), molecules (form fields, segmented controls, calendars, dropdowns, tabs, modals, drawers, bottom sheets, confirm dialogs, collapsible sections, sortable lists, alerts, toasts) and organisms (a top navigation bar, a sidebar and an app shell).
- **Made for phones too.** `AppShell`, `AppBar` and `BottomTabBar` lay out an app screen; `BottomSheet`, `StickyActionBar` and `FloatingActionButton` put actions within reach of a thumb; `SegmentedControl`, `Rating`, `DateField`, `TimeField` and `Calendar` are sized for touch. On a touch screen controls grow to 44px targets, and the phone components keep clear of the notch and the home indicator. Each one has a page with a live example and its props at [zabi-components.vercel.app/components](https://zabi-components.vercel.app/components).
- **Svelte 5 only.** Runes, snippets and DOM-style event props. There is no Svelte 4 or React build.
- **TypeScript.** Props are typed, and the shared unions are exported from `zabi-components/types`.
- **Theming by tokens.** Colours, surfaces, radius and shadows are Tailwind CSS v4 design tokens, so a rebrand is one generated file of token overrides rather than a change to each component: `npx -p zabi-components zabi-theme --brand "#C17B00" --out src/lib/brand.generated.css` (with the package installed, `npx zabi-theme` is enough). The [theming guide](./THEMING.md) lists the tokens an app may set; the same guide is on the docs site at [/theming](https://zabi-components.vercel.app/theming), with a brand switcher.
- **Light and dark themes.** Every colour token has a dark value; put `data-theme="dark"` or the `dark` class on the `html` element to switch, or `data-theme="auto"` to follow the system.
- **Server-side rendering.** Components render on the server in SvelteKit, and browser-only APIs are guarded.
- **Accessibility work in the components.** Labels, hints and errors are connected to their control. RadioGroup and Dropdown handle the arrow keys. Modal, Drawer and SlideUp keep focus inside while open and return it to the trigger. Focus rings are visible by default, in forced-colours mode too.
- **Your classes win.** `class` is merged last through tailwind-merge, so a utility you pass replaces the component's own.
- **MIT licensed.**

The rest of this file is reference: import paths, the two component styles, tokens, constraints and common pitfalls.

---

## Import strategy

| Approach | When to use |
|----------|-------------|
| **Barrel** `import { … } from "zabi-components"` | **Default.** Smallest mental load; fine for most apps. |
| **Category** `zabi-components/atoms`, `/molecules`, `/organisms` | Larger bundles where you want imports to mirror structure, or you only pull one layer in a given file. |
| **Types** `zabi-components/types` | Shared prop unions / enums in your app code. |
| **Helpers** `zabi-components`, `zabi-components/lib/ssr-safe`, `lib/variant-utils` | Utilities the package publishes — not app internals. |
| **Dates** `import { formatDate, formatMonth, formatTime } from "zabi-components"` | The value of a DateField, MonthField or TimeField (`2026-10-06`, `2026-10`, `19:00`) as text in a named language: `formatDate("2026-10-06", "sv")` is "6 okt. 2026", `formatMonth("2026-10", "sv")` is "oktober 2026". Never shifted by a time zone. |

Stick to **documented package subpaths** from `package.json` `exports`. Do not reach into `node_modules/zabi-components/dist/...` by hand.

---

## Mental model

**Data-driven (start here)** — You pass **arrays or option lists**; the component renders rows and wires behavior (keyboard, selection, labels).

```svelte
<script lang="ts">
    import { List, RadioGroup } from "zabi-components";

    let choice = $state<string | undefined>();
</script>

<List items={[{ id: "a", label: "Alpha" }]} aria-label="Example" />
<RadioGroup legend="Pick one" options={[{ value: "x", label: "X" }]} bind:value={choice} />
```

**Composable (advanced)** — You assemble **nested components** when layout and snippets matter more than a single props object.

```svelte
<script lang="ts">
    import {
        Card,
        CardHeader,
        CardContent,
        NavigationMenu,
        NavigationMenuList,
        NavigationMenuItem,
        NavigationMenuTrigger,
    } from "zabi-components";
</script>

<Card>
    <CardHeader title="Title" />
    <CardContent><p class="text-body">Main content.</p></CardContent>
</Card>

<NavigationMenu>
    <NavigationMenuList>
        <NavigationMenuItem>
            <NavigationMenuTrigger>Products</NavigationMenuTrigger>
        </NavigationMenuItem>
    </NavigationMenuList>
</NavigationMenu>
```

Some components ship both ways. `SidebarNavigation` is the data-driven one — one
component, ~39 props, excellent when your sidebar is shaped like that one.
`SidebarShell` is the same chrome with the regions left open, for when it isn't:

```svelte
<SidebarShell mode="collapsed">
    {#snippet header({ collapsed })}
        <SidebarBrandHeader {collapsed} brandName="Zabi" />
    {/snippet}

    <SidebarNavSection title="Main" listAriaLabel="Main" sectionKey="main">…</SidebarNavSection>

    {#snippet footer({ collapsed, insetX })}
        <SidebarFooter {collapsed} class={insetX} />
    {/snippet}
</SidebarShell>
```

Wrong mental model: treating composable roots as optional — see **Common pitfalls**.

---

## Pattern examples

Components use **DOM-style props** (`onclick`, `oninput`), not legacy `on:click`.

**List** — data + optional selection:

```svelte
<script lang="ts">
    import { List } from "zabi-components"; // or …/atoms
    // One file per icon: the `@lucide/svelte` barrel makes a bundler compile every icon.
    import House from "@lucide/svelte/icons/house";

    const items = [
        { id: "1", label: "Home", icon: House },
        { id: "2", label: "Settings", href: "/settings" },
    ];
</script>

<List items={items} selectedId="1" aria-label="Navigation" />
```

**Modal** — `bind:open`, body in the default slot, optional `{#snippet footer()}`:

```svelte
<script lang="ts">
    import { Modal, Button } from "zabi-components";

    let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Open</Button>

<Modal bind:open={open} title="Confirm">
    <p class="text-description">Continue?</p>
    {#snippet footer()}
        <Button variant="secondary" onclick={() => (open = false)}>Cancel</Button>
        <Button onclick={() => (open = false)}>OK</Button>
    {/snippet}
</Modal>
```

**RadioGroup** — `bind:value` or `defaultValue`:

```svelte
<script lang="ts">
    import { RadioGroup } from "zabi-components";

    let plan = $state<string | undefined>("pro");
</script>

<RadioGroup legend="Plan" options={[{ value: "pro", label: "Pro" }]} bind:value={plan} />
```

**CheckboxGroup** — `bind:value` is an array of the ticked values:

```svelte
<script lang="ts">
    import { CheckboxGroup } from "zabi-components";

    let days = $state<string[]>(["mon"]);
    const options = [
        { value: "mon", label: "Monday" },
        { value: "tue", label: "Tuesday" },
    ];
</script>

<CheckboxGroup legend="Days" name="days" {options} bind:value={days} hint="Pick any." />
```

**Table row selection** — `TableSelectAll`, `TableRowSelect` and `TableBulkBar`. The app keeps the rows and the selection; `summarizeSelection` counts what is really there.

When does `TableBulkBar` need `tableId`? When it is not certain which table is its own. When the bar is done (the selection is cleared and its button is gone) it returns focus, and the last place it can choose is the table's first control. Without `tableId` it picks the table only when exactly one `<table>` is in the bar's parent and the bar stands right beside it. So give `tableId` when:

- more than one selectable table is on the page, **including an unrelated neighbouring table** in the same parent (it does not have to use selection);
- the bar is placed away from its table (another section, a toolbar, a portal) or the table is nested in another;
- always safe to add, even with one table.

The id goes on the table with `Table`'s `id`, and **must be unique on the page** (the first match wins). A `tableId` that matches nothing means no table, never a guess; focus then goes to `returnFocus()` or the bar itself.

```svelte
<TableBulkBar count={invoices.count} onclear={clearInvoices} tableId="invoices">…</TableBulkBar>
<Table id="invoices" caption="Invoices">…</Table>
<Table id="customers" caption="Customers">…</Table>
```

If the app removes the rows after an await, focus that was put back on a row's box and then lost with the row is placed again when it falls to the page (or is left on a box that was disabled, hidden or made inert), for up to 5 seconds and only if the person has not moved it; see `FOCUS_FOLLOW_MS`. The order is your `returnFocus()`, then the table's first control (usually select-all), then the bar. The bar's accessible name while it holds focus with nothing selected is "Nothing selected" (`strings.nothingSelected`).

---

## Design tokens (short)

| Token / class | Role |
|---------------|------|
| `bg-surface-base` · `raised` · `elevated` · `overlay` | The four surface levels. Anything floating above content uses `overlay`. In dark mode each level is the one below it with more light on it — shadows don't read on a dark page. |
| `bg-surface-inset` | A recessed area on a card: a well, a stat strip, a code sample. Darker than the card in both themes. |
| `surface-1` / `surface-2` | Compatibility aliases for `raised` / `elevated`. Prefer the named levels in new code. |
| `shadow-sm` / `shadow-lg` | Elevation is **two steps**: raised, and floating. `shadow-none` is the explicit absence of one. `shadow-md`, `shadow-xl` and a bare `shadow` fail the build. |
| `rounded-control` · `container` · `overlay` · `pill` | Radius is chosen by **role**, never by size. A large button is a bigger box with the same corner as a small one. |
| `hover:bg-surface-hover` / `active:bg-surface-active` | Interaction fills. Surface-relative on purpose — a fixed ramp step can land on exactly the colour it sits on. |
| `.focus-ring` / `focus-ring--nav` | Keyboard focus rings — don’t replace with `outline-none` unless you substitute an equivalent visible focus style. |

Spacing rides a **4px grid**: `gap-*`, `space-*` and padding land on whole steps.
Half-steps survive only as optical nudges, and only on margins (`mt-0.5` on an
icon beside a first line of text).

`Heading` and `Text` share **one** type scale, so `<Text size="md">` sits on the
same line box as an `h6` and `size="lg"` as an `h5`.

Details: [THEME.md](./THEME.md) · [THEMING.md](./THEMING.md).

---

## Constraints (do / don’t)

**Consumers — imports**

```ts
// ✅ Stable public API
import { Button, Modal } from "zabi-components";
import type { ButtonVariant } from "zabi-components/types";

// ❌ Fragile / unsupported — may break on upgrades
import Button from "some-path/node_modules/zabi-components/dist/atoms/Button.svelte";
```

**Consumers — styling**

Load theme CSS (Quick start). Unstyled components usually mean a missing `@import "zabi-components/theme-only"` (and dark overrides if you use `.dark`), or version 8.0.0 or earlier.

`class` is the public prop on every component and is merged **last**, through
[tailwind-merge](https://github.com/dcastil/tailwind-merge), so your utility
wins outright rather than racing the component's own:

```svelte
<Card class="rounded-pill" />   <!-- rounded-container is dropped, not fought -->
```

The `className` alias some components had is removed in 10.0: `class` is the only name.

**Library code (contributors)**

```ts
// ❌ App routes are not part of the package graph
import { analytics } from "../../routes/lib/analytics";

// ✅ Shared helpers live next to components
import { generateId } from "../util/ssr-safe.js";

// ❌ Packaging: escaping `dist/` layout (`npm run check` fails)
import type { Foo } from "../../types/variants";

// ✅ Depth matches publish layout
import type { Foo } from "../types/variants.js";
```

---

## Phones: safe areas

Components that touch the edge of a phone screen keep clear of the notch and
the home indicator by reading `env(safe-area-inset-*)`: `AppShell`, `AppBar`,
`BottomTabBar`, `BottomSheet`, `Drawer`, `StickyActionBar`,
`FloatingActionButton`, `Toaster`, `TopNavbar`, a `Modal` with `fullScreen`,
and `Page`. A browser reports those insets as zero until the page asks to be
drawn under them, so add `viewport-fit=cover` to the viewport meta tag of the
app:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

`Page` pads its left, right and bottom by the insets; inside an `AppShell` it
adds nothing, because the shell has already done it, and `safeArea={false}`
turns it off where your own layout does. `Toaster` sits above an `AppShell`'s
tab bar by itself; for a bar of your own that is fixed to the bottom, give it
that bar's height through its bottom-offset custom property (see the Toaster
page of the docs). Full heights use `dvh`, so the browser's own bars do not
cut content off.

To package the app for the App Store, see [Phone apps](https://github.com/sabnor/zabi-components/blob/main/docs/PHONE-APPS.md): a static build in Capacitor,
`ZabiPlatformProvider` for vibration, the clipboard and links to other sites, and what to try on an iPhone.
In the package it is `dist/docs/guides/phone-apps.md`.

A `Tooltip` opens on a tap as well as on hover and focus, and stays until it is
dismissed. Do not put information the user needs in one.

## Choosing several options

`MultiSelect` is a search field with a list of options under it, for choosing
more than one. The chosen options are chips in the field, each with a remove
button (`Remove Stockholm`); the list stays open while you choose.

```svelte
<MultiSelect label="Cities" name="city" {options} max={3} bind:value={cities} />
```

- **Keys.** Arrow Down and Up open the list and move through it. Home and End
  go to the first and last option while the list is open; with the list closed,
  or with Ctrl, Cmd, Shift or Alt held, they move the caret as in any text
  field. Enter toggles the highlighted option, and so does Space while nothing
  has been typed (once there is text, a space is part of it). Escape closes the
  list, and then clears the text. Backspace in an empty field takes off the
  last chip.
- **Chips are one place for the keyboard, not one Tab stop each.** Their remove
  buttons have `tabindex="-1"`, so ten chips do not mean ten stops before the
  field. Arrow Left with the caret at the start of an empty field (Arrow Right
  in a right-to-left page) moves into the last chip; Left and Right move
  between chips; Right past the last chip, or Escape, goes back to the field;
  Delete or Backspace on a chip removes it and focus goes to the next chip,
  else the one before, else the field. The buttons stay real, named buttons,
  so a tap and a screen reader's virtual cursor still remove a chip.
- **Announcements.** A polite live region says which option was chosen or
  removed and how many are chosen (`Stockholm selected, 2 selected`), also when
  Backspace took a chip off, and after typing has paused, how many options
  match (`3 results`). It says nothing when the field is merely focused.
- **`value` is an array of option values**, in the order they were chosen;
  `bind:value` never gives `undefined`. A value that is not in `options` is
  shown as it is and kept.
- **Forms.** With `name` it submits one entry per value (`city=a&city=b`). A
  `required` field with nothing chosen holds the form back with
  `strings.required`; a form reset puts back the choice the field was rendered
  with. The list needs scripts; the chosen values are submitted without them.
- **`max`** refuses a choice beyond it and says so (`Maximum reached: you can
  choose up to 3.`); taking one off always works.

## Amounts and quantities

`NumberField` shows an amount or a quantity the way people write it where they
live (`1 234,50` in Swedish, `1,234.50` in English) and gives the app a real
`number`, or `null` while it is empty. Pass the page's `locale`; without it the
field is English on the server and in the browser alike.

```svelte
<NumberField label="Belopp" locale="sv" currency="SEK" min={0} bind:value={amount} name="amount" />
```

- **Forms need scripts.** With `name` the field submits a plain number
  (`1234.5`), written by script. Without scripts, or before the page has
  hydrated, **it submits nothing**: sending local text or an old amount would be
  worse. The server must treat a missing amount as missing, never as 0 or as
  unchanged, and must reject a form that needs it: the browser's `required`
  check only sees the text that is shown, so it cannot catch a missing amount.
  The text is not sent under another name either; a server could read it
  without knowing the locale.
- **Nothing is rounded or guessed.** Too many decimals, more than 15 digits, a
  value out of range, and text that could mean two amounts (`1.234` in Swedish)
  are errors that keep the text as typed. Round a calculated amount (`0.1 + 0.2`)
  before passing it in: it is shown whole and flagged, never rounded for you.
- **Changing `locale` or `currency`** never changes `value`: a number is written
  again in the new options, and text that was not a number stays as typed and
  stays invalid until it is edited.
- **Phones.** `min={0}` (no negative amounts) opens the number pad; otherwise the
  full keyboard opens, because a phone's decimal pad may have no minus key.

## Texts and other languages

Every word a component says by itself, shown or only read out, can be
replaced. The defaults are English.

### Once, for the whole app

Put a `ZabiStringsProvider` around the app with its words, and every component
inside says those instead of English, without a prop on any of them:

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
    import { ZabiStringsProvider, type ZabiStrings } from "zabi-components";

    let { children } = $props();

    const sv: ZabiStrings = {
        // Words that many components' single-text props default to.
        common: {
            close: "Stäng",
            back: "Tillbaka",
            expand: "Visa mer",
            collapse: "Visa mindre",
            required: "(obligatoriskt)",
            showPassword: "Visa lösenordet",
            search: "Sök…",
            confirm: "Bekräfta",
            cancel: "Avbryt",
            working: "Arbetar…",
            signOut: "Logga ut",
            chartCategory: "Kategori",
            chartValue: "Värde",
            chartShare: "Andel",
            chartNote: "Anmärkning",
            chartCompare: "Jämförelse",
            chartEstimated: "Uppskattad del",
        },
        // One entry per component that has a `strings` object: the same keys.
        select: {
            placeholder: "Välj ett alternativ",
            searchPlaceholder: "Sök",
            noResults: "Inga träffar",
            loading: "Hämtar alternativ…",
            emptyTitle: "Inga alternativ",
            emptyDescription: "Lägg till ett alternativ för att kunna välja.",
            listLabel: "Alternativ",
        },
        stepper: {
            position: (step, total) => `Steg ${step} av ${total}`,
            stepLabel: (step, total, label, state) =>
                `Steg ${step} av ${total}: ${label}, ${{ completed: "klart", current: "pågår", upcoming: "kommer" }[state]}`,
            announcement: (step, total, label) => `Steg ${step} av ${total}: ${label}`,
        },
        multiSelect: {
            selected: (count) => (count === 0 ? "Inget valt" : count === 1 ? "1 vald" : `${count} valda`),
            chosen: (label, summary) => `${label} vald, ${summary}`,
            removed: (label, summary) => `${label} borttagen, ${summary}`,
            results: (count) => (count === 1 ? "1 träff" : `${count} träffar`),
            noResults: "Inga träffar",
            remove: (label) => `Ta bort ${label}`,
            chosenLabel: "Valda",
            required: "Välj minst ett alternativ.",
            maxReached: (max) => `Maximalt antal nått: du kan välja högst ${max}.`,
        },
        numberField: {
            notANumber: (example) => `Skriv ett tal, till exempel ${example}.`,
            ambiguous: (text, decimal, example) =>
                `"${text}" kan tolkas på två sätt. Skriv decimaltecknet som "${decimal}" och utelämna tusentalsavgränsare, till exempel ${example}.`,
            required: "Skriv ett tal.",
            outdated: "Fältets inställningar har ändrats sedan detta skrevs. Skriv in det igen.",
            tooManyDecimals: (max) => `Använd högst ${max} decimaler.`,
            tooManyDigits: (max) => `Använd högst ${max} siffror totalt, decimaler inräknade. Skriv beloppet igen.`,
            belowMin: (min) => `Skriv ${min} eller mer.`,
            aboveMax: (max) => `Skriv ${max} eller mindre.`,
        },
        calendar: {
            previousMonth: "Föregående månad",
            nextMonth: "Nästa månad",
            today: "i dag",
            selected: "vald",
            unavailable: "inte valbar",
        },
        dateRangeField: {
            start: "Startdatum",
            end: "Slutdatum",
            endBeforeStart: "Slutdatumet ligger före startdatumet. Välj ett slutdatum samma dag eller senare, eller ett tidigare startdatum.",
            bothRequired: "Båda datumen krävs. Välj ett startdatum och ett slutdatum.",
            startRequired: "Startdatum krävs. Välj ett startdatum.",
            endRequired: "Slutdatum krävs. Välj ett slutdatum.",
        },
        breadcrumbs: {
            label: "Sökväg",
            showAll: (hidden) => `Visa alla nivåer, ${hidden} dolda`,
        },
        mapView: {
            label: "Karta",
            cluster: (count) => `${count} platser`,
            viewer: "Din position",
        },
    };
</script>

<ZabiStringsProvider strings={sv}>
    {@render children()}
    <!-- Inside the provider: the toaster reads the words of the provider it is mounted under. -->
    <Toaster />
</ZabiStringsProvider>
```

Mount the `Toaster` inside the provider. It is mounted once, at the root, and
a toaster placed beside the provider instead of in it says its own words in
English.

What a component says is decided in this order, the later winning:

1. its built-in English;
2. the provider's entry for it (`select`, `stepper`, …), or `common` for a
   single-text prop such as `closeLabel`;
3. the `strings` object passed to that one component;
4. a single-text prop passed to it.

So a provider changes nothing for a component that already has its texts set,
and outside a provider everything is as it was. The entries are `alert`,
`appNavigation`, `avatarGroup`, `breadcrumbs`, `calendar`, `checkboxGroup`, `chip`, `codeBlock`,
`codeField`, `colorPicker`, `combobox`, `commandPalette`, `componentDemo`,
`connectionStatus`, `contactForm`, `copyButton`,
`dateField`, `dateRangeField`, `fileUpload`, `imageUpload`, `mapView`,
`mediaGrid`, `monthField`, `multiSelect`, `numberField`, `pagination`, `photoGrid`,
`photoViewer`, `progress`, `propsTable`, `pullToRefresh`, `rating`, `select`,
`sidebarAccountPanel`, `sidebarBrandHeader`, `sidebarFooter`,
`sidebarNavigation`, `skeleton`, `sortableList`, `stepper`, `swipeableListItem`,
`tableSelection`, `themeToggle`, `timeField`, `toast`, `toaster`, `topNavbar`
and `unsavedChangesBar`; the type
is `ZabiStrings`, and `ZabiCommonStrings`
lists the common words. For Alert, CodeBlock, ImageUpload, Toast and
UnsavedChangesBar the entry's keys are the names of their text props
(`alert: { closeLabel }`, `codeBlock: { copyLabel, copiedLabel }`). Leave out what the app does not
use: there is nothing to translate for a component it never renders.

The provider is Svelte context. On a server it belongs to the request being
rendered, so two languages can be served at once; a provider inside another
replaces only the words it gives, for its part of the page; and a dialog or
sheet drawn in `<body>` still reads the provider it was written under. It adds
no element to the page. `getZabiStrings()` gives app code the same words: call
it while a component initialises and read `.current` where they are used.

The library ships no translations. The object is the app's.

What is not behind the provider is the names of landmarks and regions, which
say what a part of the app is and so are the app's to give: `aria-label` and
`label` props such as SidebarNavigation's "Sidebar navigation", a
PhotoViewer's, a Stepper's or a BottomTabBar's. Set those on the component.

### On one component

A component with one or two such texts has a prop for each; one with several
takes a `strings` object, and whatever you leave out of it keeps its default.
A `strings` key and an older prop for the same text: the prop wins.

| Component | Prop that carries its texts |
|-----------|-----------------------------|
| Alert | `closeLabel` |
| AppBar | `backLabel`, `backText` |
| BottomSheet | `closeLabel`, `expandLabel`, `collapseLabel` |
| BottomTabBar | `label`, `badgeLabel` |
| Calendar | `strings` |
| CodeBlock | `copyLabel`, `copiedLabel` |
| ColorPicker | `strings` |
| ComponentDemo | `strings` |
| ConfirmDialog | `confirmLabel`, `cancelLabel`, `loadingLabel` |
| ConnectionStatus | `strings` |
| ContactForm | `strings` (the whole form is ready-made English: pass them all, or build your own from Form and FormField) |
| Drawer, Modal, SlideUp | `closeLabel` |
| Dropdown | `aria-label`; in a sheet also `sheetTitle`, `sheetCloseLabel`, `sheetExpandLabel`, `sheetCollapseLabel` |
| FormField | `requiredLabel` |
| ImageUpload | `placeholder`, `browseText`, `changeText`, `removeText`, `selectedText`, `removedText`, `errorTitle` |
| List | `aria-label` |
| AvatarGroup, PullToRefresh, SwipeableListItem | `strings` (and `label` on AvatarGroup) |
| MediaGrid, PhotoGrid, PhotoViewer, SortableList, Stepper, Rating | `strings` (and `label` on PhotoViewer and Stepper) |
| NavigationMenu | `aria-label` |
| PropsTable | `caption`, `strings` |
| Select | `strings` (every text, the name of the option list included); the older `placeholder`, `searchPlaceholder`, `noResultsText`, `loadingText`, `emptyStateTitle`, `emptyStateDescription` still work and win over it |
| SidebarAccountPanel | `strings`, `logoutLabel` |
| SidebarBrandHeader | `logoAlt`, `strings` |
| SidebarFooter | `strings` |
| SidebarNavigation | `strings` (its own, the footer's and the brand header's), `aria-label`, `searchPlaceholder`, `emptyStateTitle`, `emptyStateDescription`, `emptyStateActionLabel` |
| SidebarPanel | `aria-label`, `title`, `subtitle`, `searchPlaceholder`, `emptyStateTitle`, `emptyStateDescription`, `selectLabel`, `closeLabel` |
| SidebarShell | `aria-label` |
| Skeleton | `aria-label` |
| TableBulkBar | `strings` (`selected` takes the count, so each language does its own plural) |
| TableRowSelect | `label` (the row's own name; "Select" and the rest come from the `tableSelection` entry) |
| TableSelectAll | `label` |
| ThemeToggle | `labels` |
| Toast | `closeLabel` |
| Toaster | `strings`, `aria-label` |
| Toggle | `label`, or `aria-label` / `aria-labelledby` (without any of them it is called "Toggle") |
| TopNavbar | `strings` (`openMenu`, `closeMenu`, `menuTitle`, `themeHeading`, `opensInNewTab`), `aria-label`, `themeLabels` |
| UnsavedChangesBar | `message`, `label`, `saveLabel`, `discardLabel` |

The name of the list in a SidebarShell is its `label` prop. One text is the
browser's, not the library's: when a `required` Select is sent empty, the
message under it is the browser's own validation message, in the browser's
language; pass `error` to say it yourself.

A toast shows what it was pushed with, so its text is yours already. The
toaster's own words are the names of its buttons and of its region, and the
sentence about the time a toast has left:

```svelte
<Toaster
    strings={{
        regionLabel: "Aviseringar",
        dismiss: "Stäng aviseringen",
        expand: "Visa mer",
        collapse: "Visa mindre",
        okay: "Okej",
        closesIn: (seconds) => `Stängs om ${seconds} sekunder.`,
        pausedClosesIn: (seconds) => `Pausad. Stängs om ${seconds} sekunder.`,
        actionAvailable: (label) => `${label} finns.`,
    }}
/>

pushToast({ message: "Utkastet är sparat.", type: "success" });
```

## Common pitfalls

| Issue | What goes wrong | Fix |
|-------|-----------------|-----|
| **Invalid import paths** | Build fails or types missing — deep `dist/` imports, wrong relative depth to `types/`. | Use `package.json` exports only; types from `zabi-components/types` or correct `../types/` inside `src/components`. |
| **Composable misuse** | Missing `NavigationMenu` / `NavigationMenuList` wrapper, or orphan `CardHeader` without `Card`. | Follow the documented parent chain; copy structure from Storybook or package demos. |
| **`outline-none` on custom controls** | WCAG failure — keyboard users see no focus. | Use `.focus-ring`, theme rings, or mirror the focus styles inputs/buttons use. |
| **Legacy Svelte events** | Handlers never run — this library uses `onclick`, not `on:click`. | Use `onclick={handler}` on components that expose it; use `oninput` / native props per component. |
| **`bind:page` on a `Pagination` with `href`** | `page` does not change when a link is pressed. | With `href` the address decides: pass `page={data.page}` (from the URL or the loaded data) instead of binding it. `onpagechange` says what was asked for, not that the page changed. |
| **Pagination announced twice** | A page title that changes with the page ("Invoices, page 3") is read by SvelteKit's route announcer, and `Pagination` says "Page 3 of 10" as well. | Silence ours with `strings={{ status: () => "" }}` (a title with the page number is good practice, WCAG 2.4.2), or else leave the page number out of the title. |

### Pagination: loading and focus (`href`)

With `href` every control is a link, and focus stays on the pressed link instead of going back to the top of the page after each navigation. The `<nav>` carries `data-sveltekit-keepfocus`, which SvelteKit 2 reads; SvelteKit 3 does not read it and moves focus to `<body>`, so the component puts focus back itself, without scrolling. Pass `data-sveltekit-keepfocus="off"` to `Pagination` to let the router reset focus instead. SvelteKit 3 names the attribute in a console warning while developing (`link_option_replaced`); nothing is wrong, and its replacement would also keep the scroll position.

The page changes only when the new data has arrived, so show and announce the wait yourself, but only once it has lasted about 300 ms, so a quick navigation does not announce a flash of "Loading…". While `navigating.to` (from `$app/state`) has been set that long, put `aria-busy="true"` and a skeleton on the list the pages belong to, and keep a status element in the page whose text you change:

```svelte
<script>
    import { navigating } from "$app/state";
    let { data } = $props();

    // True only when a navigation has taken longer than 300 ms.
    let slow = $state(false);
    $effect(() => {
        if (!navigating.to) {
            slow = false;
            return;
        }
        const timer = setTimeout(() => (slow = true), 300);
        return () => clearTimeout(timer);
    });
</script>

<p role="status" class="sr-only">{slow ? "Loading page " + (navigating.to?.url.searchParams.get("page") ?? 1) + "…" : ""}</p>
<ul aria-busy={slow ? "true" : undefined}>…</ul>
<Pagination
    page={data.page}
    pageCount={data.pageCount}
    href={(n) => "?page=" + n}
/>
```

When the data arrives `Pagination` announces "Page 3 of 10" once, so the two read in turn: loading, then done. Nothing is announced for a navigation that is cancelled or fails, because `page` never changes.

---

## Development (contributors)

| Topic | Rule |
|-------|------|
| Utilities | `src/components/util/` |
| New components | `atoms` / `molecules` / `organisms` by scope |
| Imports | Shallow relatives inside `components`; no `routes/` |
| CSS | Prefer Tailwind + tokens; avoid unnecessary `:global` |
| Node and npm | Node 22.17 or newer to run the checks, the tests and the site (they are on SvelteKit 3, Vite 8 and TypeScript 6). `npm ci` installs; a dependency change needs npm 11 (`npx npm@11 install`). An app that uses the package needs neither |

---

## Testing & quality

| Layer | Command | Purpose |
|-------|---------|---------|
| Unit / component | `npm run test` | Vitest + Testing Library — logic and regressions |
| Interaction | `npm run test:e2e` | Playwright — overlays, focus, keyboard flows |
| Types & structure | `npm run check` | `svelte-check`, import-path and layout-width rules, plus `check:design` |
| Design system | `npm run check:design` | Ramp lightness, WCAG AA on every rendered pair, the focus ring at 3:1, interaction fills and hover tints that read on their surface, control geometry, token violations (raw palette classes, off-scale shadows, half-step spacing), and state variants that cannot win |
| Theme output | `npm run test:themes` | Built CSS is reproducible and matches the frozen hashes |
| Codemod | `npm run test:codemod` | `zabi-codemod` as it ships: every rename, what it leaves alone, what it reports, exit codes |
| MCP server | `npm run test:mcp` | `zabi-mcp` as it ships, started from `dist` and spoken to over its stdin: both forms of the protocol, every tool, errors, exit codes |
| SvelteKit 2 | `npm run test:compat` | The packed package in a SvelteKit 2 app, at the lowest allowed versions and at the newest SvelteKit 2: type check, server rendering and hydration of every component's examples, and navigation, forms and overlays in a browser |

There is no CI: every gate runs locally, and releases are published by hand. See
[RELEASING.md](https://github.com/sabnor/zabi-components/blob/main/RELEASING.md) in the repository for the order to run them in.

---

## For coding agents

The package carries its own documentation as Markdown, generated at build time from the docs catalogue and the component source, so it describes the version that is installed:

| Path in `node_modules/zabi-components/` | What it holds |
|---|---|
| `dist/docs/AGENTS.md` | Where things are, and the library's rules: `class`, `open`, lowercase callbacks, role tokens, texts through the provider. Start here. |
| `dist/docs/index.md` | Every component with a one-line description and the path of its file |
| `dist/docs/components/{Name}.md` | One component: import line, every prop with type, default and whether it is bindable, snippets, callbacks, examples, keyboard notes |
| `dist/docs/guides/*.md` | Getting started, theming, texts and other languages, overlays, forms, form validation, the map worker |
| `dist/docs/catalog.json` | The same component data as JSON, also importable as `zabi-components/catalog.json` |

To have an agent use them, add a line to the project's own instructions file (`AGENTS.md` or the like):

```md
Before using a zabi-components component, read node_modules/zabi-components/dist/docs/AGENTS.md
and the file of that component in node_modules/zabi-components/dist/docs/components/.
Those files describe the installed version; prefer them to what you remember of the library.
```

These are files to read. App code still imports only from the package's `exports`.

### MCP server

The package also carries a [Model Context Protocol](https://modelcontextprotocol.io) server, `zabi-mcp`, that serves those same files to an agent as tools. It runs on your machine over stdin and stdout, opens no network connection and writes no file. It reads `dist/docs` of the `zabi-components` the project has installed (the nearest `node_modules/zabi-components` at or above the folder it is started in, up to the root of the git checkout, so a workspace package finds a copy hoisted to the repository's root; outside a checkout, up to the first folder that has a `package.json`. A copy above the project is not taken for the project's), and of the package it is part of when there is none. `zabi-mcp --help` says which it serves from the folder it is run in. Its instructions to the client, and the title in its `serverInfo`, say which version's docs it serves.

| Tool | What it returns |
|---|---|
| `get_rules` | `AGENTS.md`: the library's rules |
| `list_components` | Every component with a one-line description; `query` and `layer` (`atoms`, `molecules` or `organisms`) narrow the list |
| `get_component` | One component's Markdown file, by `name`. An unknown name is answered with the closest ones |
| `get_guide` | One guide, by `name`; without a name, the list of guides |
| `search_docs` | The pages that match a `query`, each with its path, section and an excerpt |

The Markdown files are also listed as MCP resources (`zabi-components://docs/AGENTS.md`, `zabi-components://docs/components/Button.md`).

Start it with the package named, so that `npx` does not look for a package called `zabi-mcp`. In an app that has `zabi-components` installed, this runs the installed version and serves its docs:

```sh
npx -y -p zabi-components zabi-mcp
```

The entries below follow each client's own documentation as read in December 2026. The server was run with a scripted MCP client and the tests in `npm run test:mcp`, not inside Claude Code, Cursor or VS Code.

Claude Code, from the app's folder (add `--scope project` to write the entry to `.mcp.json` for everyone who works in the repository):

```sh
claude mcp add zabi-components -- npx -y -p zabi-components zabi-mcp
```

Cursor, in `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "zabi-components": {
      "command": "npx",
      "args": ["-y", "-p", "zabi-components", "zabi-mcp"]
    }
  }
}
```

VS Code: the same entry in the workspace's MCP file. Depending on the VS Code version that is `.mcp.json` with `mcpServers`, as below, or `.vscode/mcp.json` with a top-level `servers` key.

```json
{
  "mcpServers": {
    "zabi-components": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "-p", "zabi-components", "zabi-mcp"]
    }
  }
}
```

`zabi-mcp --help` lists the options: `--docs <dir>` serves another docs folder, whatever is installed, and `--version` prints the version of the package the server is part of. `zabi-mcp` is the server's only name: the package has no bin called `zabi-components`. It exits 0 when the client closes stdin, 1 when the docs folder cannot be read and 2 on bad usage. The tool names, their arguments, the options and the exit codes are kept through 10.x; the text the tools return is documentation and changes with it.

### Skill

The repository has a skill that tells an agent to do the above by itself: read `dist/docs/AGENTS.md` and the component's file before it writes any UI with the library, follow the rules listed there, and run `zabi-codemod` on an upgrade. It is one file, [skills/zabi-components/SKILL.md](https://github.com/sabnor/zabi-components/blob/main/skills/zabi-components/SKILL.md), and it is not part of the npm package: install it into the project, or into your own agent settings, from the repository.

With the [skills](https://github.com/vercel-labs/skills) command, for any agent it knows:

```bash
npx skills add sabnor/zabi-components
```

In Claude Code, as a plugin:

```text
/plugin marketplace add sabnor/zabi-components
/plugin install zabi-components@zabi-components
```

The skill holds no prop tables. It sends the agent to the files of the version that is installed, so a new release of the library does not make it wrong.

The docs site serves the same content for the latest release: [llms.txt](https://zabi-components.vercel.app/llms.txt) is the index in the [llmstxt.org](https://llmstxt.org) format, [llms-full.txt](https://zabi-components.vercel.app/llms-full.txt) is everything in one file, and each component page has a Markdown twin, for example [/components/Button.md](https://zabi-components.vercel.app/components/Button.md).

---

## More documentation

Form validation with a SvelteKit form action, Superforms or Valibot: [the guide](https://zabi-components.vercel.app/docs/form-validation.md) (`dist/docs/guides/form-validation.md` in the package) and [the example app](https://github.com/sabnor/zabi-components/tree/main/examples/form-validation) its code comes from.

[THEME.md](./THEME.md) · [THEMING.md](./THEMING.md) · [docs/theme-imports.md](./docs/theme-imports.md) · [docs/lucide-icons.md](./docs/lucide-icons.md) · [docs/MIGRATING-10.md](./docs/MIGRATING-10.md) (9 → 10) · [CHANGELOG.md](./CHANGELOG.md) (also: [what a 10.x release may change](./CHANGELOG.md#what-a-10x-release-may-change)) · [RELEASING.md](https://github.com/sabnor/zabi-components/blob/main/RELEASING.md) (in the repository; it is not part of the package)

## License

MIT — see [LICENSE](./LICENSE).
