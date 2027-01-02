# Migrating from 9 to 10

10.0 removes the older name of every prop that had two, the members of the exported types that were never props,
and seven props of SidebarFooter and SidebarNavigation that belonged to rows the footer does not
draw. It also changes the markup of a few components where an accessibility scan showed it was wrong. No token,
no string key and no existing `exports` path changes; `exports` paths and string keys are added. A page that already
uses the new names looks in 10.0 as it did in 9.2.0, with these exceptions: **primary buttons are neutral unless your
theme says otherwise** (see
[The default theme is neutral](#the-default-theme-is-neutral-check-your-primary-buttons)), a sidebar with `showProfile={false}` no
longer draws an empty footer (see
[SidebarFooter and SidebarNavigation](#sidebarfooter-and-sidebarnavigation-have-no-sign-out-or-theme-props)), a
Textarea that passes `size="sm"` or `size="lg"`, which did nothing in 9, is drawn smaller or larger (see
[Textarea](#textarea-size-changes-the-field)), and a few components look different with no prop changed (see
[What looks different](#what-looks-different)).

Eight changes were not deprecated in 9.x first:

| Change | When you can do it |
|---|---|
| The default theme is neutral, and a theme file is generated again ([the theme](#the-default-theme-is-neutral-check-your-primary-buttons)) | after the upgrade |
| SlideUp's `onclick` is `onclose` ([SlideUp](#slideup-onclick-is-now-onclose)) | after the upgrade |
| Modal and SlideUp are rendered in `document.body` ([Modal and SlideUp](#modal-and-slideup-are-rendered-in-documentbody)) | after the upgrade |
| Seven sign-out and theme props of the sidebar are gone ([sidebar](#sidebarfooter-and-sidebarnavigation-have-no-sign-out-or-theme-props)) | on 9.2.0: remove them |
| Textarea `size` changes the field ([Textarea](#textarea-size-changes-the-field)) | on 9.2.0: remove `size` where you want the old look |
| SortableList reads what `onreorder` returns ([SortableList](#sortablelist-reads-what-onreorder-returns)) | on 9.2.0: look at each handler |
| `--color-action-secondary-text` has no default value ([the token](#--color-action-secondary-text-has-no-default-value)) | on 9.2.0: give your own use of it a fallback |
| A press on a control inside a Card with `onclick` does not run the card ([Card](#card-a-control-inside-keeps-its-press)) | on 9.2.0: make a button without a handler plain text |

What can break without a prop being renamed is a test or a stylesheet of your own that finds a component by its
role or its accessible name: see [Markup and accessible names](#markup-and-accessible-names). The codemod cannot
see those, and they cannot be done on 9.2.0 first.

The full list is under [Breaking in the changelog's entry for 10.0](../CHANGELOG.md#breaking). This page is the
order to do it in.

## The short version

```sh
npm install zabi-components@9.2.0                      # 1. the last 9.x: both names work
npx -p zabi-components@10 zabi-codemod v10 src --dry   # 2. see what would change
npx -p zabi-components@10 zabi-codemod v10 src         # 3. change it
# 4. fix the lines it marked `!`, except SlideUp `onclick`, and read the ones it marked `?`;
#    look at each SortableList `onreorder` that has no braces around its body
npm run check && npm test                              # 5. your own checks, still on 9.2.0
npm install zabi-components@10                         # 6. upgrade
```

Then, on 10.0 and by hand, first run `zabi-theme` again if you have a file from it, or look at your primary buttons
([The default theme is neutral](#the-default-theme-is-neutral-check-your-primary-buttons)). After that:

7. Change each SlideUp `onclick` to `onclose` ([SlideUp](#slideup-onclick-is-now-onclose)). It could not be done
   in step 4: 9.2.0 has no `onclose` on SlideUp.
8. Go through the checks for a Modal or a SlideUp that is now rendered in `document.body`
   ([Modal and SlideUp](#modal-and-slideup-are-rendered-in-documentbody)), and through server code that reads a
   ticked Checkbox without a `value`: it is posted as `on`, not as an empty string
   ([Markup and accessible names](#markup-and-accessible-names)).
9. Run your browser tests and fix the ones that looked for a role or a name that changed
   ([Markup and accessible names](#markup-and-accessible-names)), and look at a long Modal and a Textarea
   ([What looks different](#what-looks-different)).
10. Run the checks again ([Check the result](#check-the-result)).

## Do it on 9.2.0 first

Every new name already works in 9.2.0, next to the old one. So the renames and the upgrade can be two separate
changes:

1. On 9.2.0, move to the new names. Your tests run against the version you already trust, and a failure can only
   come from the rename.
2. Upgrade to 10.0. The renames are done, so what is left in your app's source is what 9.2.0 had no way to do:
   SlideUp `onclick` becomes `onclose`, and a Modal or SlideUp that depends on its place in the document gets
   `portal={false}` or the change it needs. A test that finds a date control, a tab list or an ActionPanel by its
   role or name may need a change: see [Markup and accessible names](#markup-and-accessible-names).

On 9.1.0 or earlier, upgrade to 9.2.0 before you run the codemod. Some of the new names (`aria-label` as a prop of
its own, `open` on every overlay) came in 9.2.0 and do nothing in earlier versions. Read the
[9.2.0 upgrade notes](../CHANGELOG.md#920---2026-12-22) at that step: some English default texts were reworded.

## Run the codemod

`zabi-codemod` ships in the package from 10.0. Before the upgrade, run it from that version without installing it
in your project:

```sh
npx -p zabi-components@10 zabi-codemod v10 src
```

After the upgrade it is `npx zabi-codemod v10 src`.

```
zabi-codemod <transform> <path> [<path> ...] [--dry | --check] [--from <specifier> ...]
```

| Argument | What it does |
|---|---|
| `v10` | The transform: 9 → 10. |
| `<path>` | A directory or a file. It reads `.svelte`, `.ts`, `.js`, `.mts` and `.mjs` files, and skips `node_modules`, `dist`, `build`, `coverage`, `storybook-static` and directories whose name starts with a dot. Name `tests` or `.storybook` as well if you keep stories and tests outside `src`. |
| `--dry` | Changes nothing. Prints each line that would change, before and after. |
| `--check` | Changes nothing. Exits 1 while a rewrite is pending or a line needs a change by hand, 0 otherwise. Put it in a pre-merge check to keep old names from coming back. |
| `--from <specifier>` | Treats imports from this module as imports from `zabi-components`. For an app that re-exports the components from a file of its own: `--from '$lib/ui'`. |

Without `--dry` or `--check` it writes the files. Commit first, so that `git diff` shows exactly what it did.
Running it twice changes nothing more.

### What it rewrites

Every rename in the tables below, wherever it can follow the component to an import from `zabi-components`,
`zabi-components/atoms`, `/molecules` or `/organisms`: imported by name, under another name
(`import { Modal as Dialog }`), or as a namespace (`import * as Z`, `<Z.Modal>`).

- On a tag: `isOpen={shown}`, `isOpen`, `{isOpen}`, `bind:isOpen` and `bind:isOpen={shown}`.
- In a props object passed to `mount`, `hydrate` or `render` with the component as the first argument.
- In an object typed as the component's props: `const props: ModalProps = { … }`, `{ … } satisfies ModalProps`,
  `ComponentProps<typeof Modal>`.
- In a Storybook file whose default export names the component: `args` and `argTypes`.

It replaces the name and nothing else. Indentation, quotes, comments and line endings stay as they are.

A prop with the same name on anything else is left alone: your own `<Sheet isOpen>`, a `Card` from another
library, `<div className>`.

### What it reports and leaves to you

Lines marked `!`, with the file and line. `--check` exits 1 while there is one.

- **Modal `onclick`.** Not a rename: see [Modal](#modal-onclick-is-now-onclose) below.
- **SlideUp `onclick`.** Not a rename either: see [SlideUp](#slideup-onclick-is-now-onclose).
- **The sign-out and theme props of SidebarFooter and SidebarNavigation**: `onlogout` and `onthemetoggle` (also
  written `onLogout` and `onThemeToggle`), `showLogout`, `logoutLabel`, `showThemeToggle`, `lightModeLabel` and
  `isLightMode`, bound or not. Not renames: see
  [SidebarFooter and SidebarNavigation](#sidebarfooter-and-sidebarnavigation-have-no-sign-out-or-theme-props).
- **Both names on one tag**, for example `className` and `class`. Put the two values in the new one.
- **A member of an exported type that was never a prop**, in an object typed as that interface: see
  [Types](#types).

Lines marked `?` are lines to look at. They do not affect the exit code, because a line that is fine stays in your
code.

- **A spread on a component that has a renamed prop**: `<Modal {...props} />`. The codemod cannot see what the
  object carries. Look at where it is built.
- **Textarea `size`.** It did nothing in 9 and works in 10: see [Textarea](#textarea-size-changes-the-field).
- **A stylesheet with a theme from 9**, or one that sets the brand or the primary colour by hand: see
  [The default theme is neutral](#the-default-theme-is-neutral-check-your-primary-buttons).

### What it does not see

- **Modal and SlideUp are rendered in `document.body` by default.** Nothing in the source says whether one depends
  on its place in the document, so the codemod neither changes nor reports it: see
  [Modal and SlideUp are rendered in document.body](#modal-and-slideup-are-rendered-in-documentbody).
- A component it cannot follow to the import: one passed around in a variable, or re-exported from a file of your
  own (use `--from` for that).
- A props object built somewhere else and passed on: `rerender({ isOpen: true })`, a function that returns props.
- Tests and CSS of your own that find a component by a role or an accessible name 10.0 changed:
  `getByRole("button", { name: /Date/ })`, `[role="tablist"]`, the name "Open Billing". These are not props, and
  they are by hand: see [Markup and accessible names](#markup-and-accessible-names).
- Theme colours anywhere but in a `.css` file: a `<style>` block, a `style` attribute, a `bg-action-primary` in markup.
- Old names in text: comments, strings, Markdown.
- Type-level references such as `ModalProps['isOpen']`.

`svelte-check` reports every old name still passed to a component in typed code, and every removed type member.
Run it after the upgrade. It catches what the codemod could not see.

## Each change

### `isOpen` is now `open`

On Modal, Drawer, SlideUp, BottomSheet, Dropdown, PhotoViewer, SidebarShell and SidebarNavigation.

```svelte
<!-- 9 -->
<Modal bind:isOpen title="Edit trip" />
<Drawer isOpen={menuOpen} />

<!-- 10 -->
<Modal bind:open={isOpen} title="Edit trip" />
<Drawer open={menuOpen} />
```

Your own variable keeps its name. The `trigger` snippet of SidebarShell and SidebarNavigation still receives
`isOpen` beside `toggle` and `props`: that `isOpen` is a value handed to the snippet, not a prop, and it is not
removed or deprecated. From 10.0 the snippet also gets the same value as `open`, which is the name to write in new
code: `{#snippet trigger({ open, toggle, props })}`.

### Callbacks are lowercase

| Component | 9 | 10 |
|---|---|---|
| Select | `onEmptyStateAction` | `onemptystateaction` |
| Dropdown | `onOptionClick` | `onoptionclick` |
| SidebarFooter | `onProfileClick` | `onprofileclick` |
| SidebarAccountPanel | `onThemeToggle`, `onThemeModeChange`, `onLogout`, `onAccount`, `onClose` | `onthemetoggle`, `onthememodechange`, `onlogout`, `onaccount`, `onclose` |
| SidebarNavigation | `onNavigate`, `onSearchClick`, `onEmptyStateAction`, `onProfileClick` | `onnavigate`, `onsearchclick`, `onemptystateaction`, `onprofileclick` |
| SidebarPanel | `onSelect`, `onClose`, `onEmptyStateAction` | `onselect`, `onclose`, `onemptystateaction` |

```svelte
<!-- 9 -->
<SidebarNavigation {items} onNavigate={go} onSearchClick={openSearch} />

<!-- 10 -->
<SidebarNavigation {items} onnavigate={go} onsearchclick={openSearch} />
```

The arguments are the same.

### SidebarFooter and SidebarNavigation have no sign-out or theme props

Seven props are removed from these two components:

| Removed | What it did in 9 |
|---|---|
| `onlogout`, `onthemetoggle` (and `onLogout`, `onThemeToggle`) | Never called. |
| `logoutLabel`, `lightModeLabel` | Never shown. |
| `isLightMode`, `bind:isLightMode` | Never read. Bound to a variable that was `undefined`, it wrote `false` back. |
| `showLogout`, `showThemeToggle` | Showed and hid no row. With `showProfile={false}`, either one left on drew an empty footer. |

SidebarFooter draws the profile button alone, and SidebarNavigation only handed these to its footer. The sign-out
row and the theme row are in SidebarAccountPanel, the panel you render in the `profilePanel` snippet. Its
`onlogout`, `onthemetoggle`, `onthememodechange`, `showLogout`, `showThemeToggle`, `logoutLabel` and bindable
`isLightMode` work, and are not changed. The words of its theme row are in its `strings`. Pass them there.

```svelte
<!-- 9: accepted, and none of it reached a control -->
<SidebarNavigation
    {items}
    onLogout={signOut}
    onThemeToggle={setLight}
    bind:isLightMode={light}
    logoutLabel="Logga ut"
    showThemeToggle={false}
    {profilePanel}
/>

<!-- 10 -->
{#snippet profilePanel()}
    <SidebarAccountPanel
        onlogout={signOut}
        onthemetoggle={setLight}
        bind:isLightMode={light}
        logoutLabel="Logga ut"
        showThemeToggle={false}
        onclose={closePanel}
    />
{/snippet}

<SidebarNavigation {items} {profilePanel} />
```

An app whose panel already has them only deletes them from the sidebar tag. The codemod marks each line with `!`
and does not rewrite it. In a dev build, one still passed from untyped code is kept off the DOM and reported once:
`"onlogout" was removed in 10.0. It was never called; use SidebarAccountPanel's "onlogout".`

**The one visible change.** The footer is now drawn when `showProfile` is on, and not otherwise.

```svelte
<!-- 9: no profile button, but a line across the foot of the sidebar with nothing under it -->
<SidebarNavigation {items} showProfile={false} />

<!-- 9: what it took to get rid of that line -->
<SidebarNavigation {items} showProfile={false} showLogout={false} showThemeToggle={false} />

<!-- 10: no footer -->
<SidebarNavigation {items} showProfile={false} />
```

A sidebar that shows the profile button looks as it did in 9.2.0, whatever it passed for the other two.

### `ariaLabel` is now `aria-label`

On ActionPanel, Card, List, Dropdown, NavigationMenu, SidebarNavigation, SidebarPanel, SidebarShell and TopNavbar.
On Dropdown, `ariaLabelledby` is now `aria-labelledby`.

```svelte
<!-- 9 -->
<List ariaLabel="Trips" />
<Dropdown ariaLabelledby="actions-heading" />

<!-- 10 -->
<List aria-label="Trips" />
<Dropdown aria-labelledby="actions-heading" />
```

In a props object the key needs quotes: `{ 'aria-label': 'Trips' }`.

### `className` is now `class`

On ActionPanel, Alert, Card, CardContent, CardFooter, CardHeader, CodeBlock, ComponentDemo, ContactForm, Form, List,
NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList,
NavigationMenuTrigger, OptimizedImage, Page, Section, SidebarBrandHeader, SidebarFooter, SidebarNavSection,
SidebarNavigation, SidebarPanel, SidebarShell and TopNavbar.

```svelte
<!-- 9 -->
<Card className="p-6" />

<!-- 10 -->
<Card class="p-6" />
```

`class` is merged as `className` was. If a tag had both, put the two strings in `class`.

### Button `isFullWidth` is now `fullWidth`

```svelte
<!-- 9 -->
<Button isFullWidth>Save</Button>

<!-- 10 -->
<Button fullWidth>Save</Button>
```

### Modal `onclick` is now `onclose`

By hand. Modal called `onclick` with the event when it closed itself. `onclose` is called at the same moments,
with the reason and no event.

```svelte
<!-- 9 -->
<Modal bind:isOpen onclick={(event) => track('modal closed', event.type)} />

<!-- 10 -->
<Modal bind:open={isOpen} onclose={({ reason }) => track('modal closed', reason)} />
```

`reason` is `"escape"`, `"backdrop"` or `"close-button"`, and `"swipe"` when the Modal is shown as a sheet
(`presentation="sheet"`, or `"auto"` on a phone). A handler that took no argument needs only the new name.
In 10.0 an `onclick` still passed to Modal is not called at all.

### SlideUp `onclick` is now `onclose`

By hand. SlideUp called `onclick` with the event when it closed itself: the click on the close button or the
backdrop, the Escape keydown, or the end of a swipe. `onclose` is called at the same moments, with the reason and
no event.

```svelte
<!-- 9 -->
<SlideUp bind:isOpen title="Filters" onclick={(event) => track('filters closed', event.type)} />

<!-- 10 -->
<SlideUp bind:open={isOpen} title="Filters" onclose={({ reason }) => track('filters closed', reason)} />
```

`reason` is `"escape"`, `"backdrop"`, `"close-button"` or, with `swipeToClose`, `"swipe"`. A handler that took
no argument needs only the new name. In 10.0 an `onclick` still passed to SlideUp is not called at all, and it is
not put on the sheet as a click handler. `onclick` on SlideUp was not deprecated in 9.x, so this is the first you
hear of it: `svelte-check`, a dev build and the codemod all report it.

### Modal and SlideUp are rendered in `document.body`

By hand, and only if it applies to you. The codemod cannot detect it. `portal` is `true` by default on Modal and
on SlideUp in 10.0, as it already was on Drawer, BottomSheet, PhotoViewer and ConfirmDialog. In 9 Modal's was
`false`, and SlideUp had no `portal` at all: both were rendered where they were written. It cannot be tried on
9.2.0 for SlideUp, which has no such prop there.

Nothing to do when the theme class or `data-theme` is on `<html>` or `<body>` and nothing reaches the overlay
through its parent. Check these six:

- **A theme set below `<html>`.** A `.dark` class, `data-theme` or `zabi-theme-scope` on a wrapper does not reach
  a dialog in `<body>`. Move it to `<html>`, or keep the dialog inside the wrapper:

  ```svelte
  <!-- 10: rendered where it is written, as in 9 -->
  <Modal bind:open={isOpen} title="Edit trip" portal={false}>…</Modal>
  <SlideUp bind:open={isOpen} title="Filters" portal={false}>…</SlideUp>
  ```

- **A `lang` or `dir` set below `<html>`.** It does not reach the overlay either. Put it on `<html>`, pass it to
  the Modal (other attributes land on the panel), or use `portal={false}`.
- **A `<form>` wrapped around the Modal or SlideUp.** The fields and the submit button inside the overlay are no
  longer inside that form, so Enter and the button submit nothing and the fields are not in its data. Move the
  `<form>` inside the overlay, or give the fields and the button the `form` attribute with the id of the form, or
  use `portal={false}`:

  ```svelte
  <!-- 9: worked, because the dialog was inside the form -->
  <form method="POST"><Modal bind:open={isOpen} title="Rename">…<button>Save</button></Modal></form>

  <!-- 10: the form inside -->
  <Modal bind:open={isOpen} title="Rename"><form method="POST">…<button>Save</button></form></Modal>
  ```

- **An event handler on an ancestor that relied on bubbling.** A `click`, `keydown`, `submit` or `change` from
  inside the overlay no longer reaches a listener on a wrapper around it (a click-outside handler, a shortcut on
  the page, a delegated handler on a list). Put the handler on something inside the overlay, or on `document`.
  Svelte context, snippets and bindings are not affected: they follow the component tree.
- **CSS under a wrapper class.** `.settings [role="dialog"]` no longer finds the dialog, and `.settings .total` no
  longer reaches what you put inside it. What the wrapper's text passes down (font, letter spacing, colour) and
  custom properties set on it do not arrive either. Pass `class` to the Modal or SlideUp: it lands on the panel, so
  write your rules under that class. Or use `portal={false}`:

  ```svelte
  <!-- 9: .settings .total { … } -->
  <div class="settings"><Modal bind:open={isOpen} title="Pay"><p class="total">…</p></Modal></div>

  <!-- 10: .pay-dialog .total { … } -->
  <div class="settings"><Modal bind:open={isOpen} title="Pay" class="pay-dialog"><p class="total">…</p></Modal></div>
  ```

  In a `<style>` block write it as `:global(.pay-dialog .total)`, since the panel is not in your component's markup.
- **Tests that look inside the render container**: `container.querySelector('[role="dialog"]')`,
  `within(container).getByRole("dialog")`. The dialog is in `document.body` now: use `screen.getByRole("dialog")`.

The server renders an open Modal or SlideUp in place and the browser moves it to `document.body` as the page wakes
up. The move takes focus from a field in it, so what a visitor types from then on is lost. That concerns only an
overlay that is open in the server's HTML and has something to type in. Pass `portal={false}` to that one: it is not
moved, and keeps its text and its focus. The same goes for Drawer, BottomSheet, PhotoViewer and ConfirmDialog, which
were moved in 9 too.

`portal={false}` is not deprecated.

### Textarea `size` changes the field

By hand, and only where a Textarea passes `size`. In 9 the prop changed nothing: every value gave the same field.
In 10 it works as on Input: `sm` and `lg` change the padding and the text size. A Textarea without `size`, or with
`size="md"`, is the field it was.

```svelte
<!-- 9: drawn as the default field -->
<Textarea label="Notes" size="lg" />

<!-- 10, to keep that field -->
<Textarea label="Notes" />

<!-- 10, if the larger field is what was meant -->
<Textarea label="Notes" size="lg" />
```

The height comes from `rows`, or from `autogrow` with `maxRows`, at every size.

### SortableList reads what `onreorder` returns

In 9 the return value was ignored. Now `false`, a promise that resolves to `false`, a promise that rejects and an
error thrown in the handler all undo the move. The case to look for is a handler without braces that returns `false`
by accident:

```svelte
<!-- 9: fine. 10: every move is undone -->
<SortableList {items} onreorder={() => (saved = false)} />

<!-- 10 -->
<SortableList {items} onreorder={() => { saved = false; }} />
```

An `async` handler that saves the order needs no change to work. While it waits the row is busy and no other move
starts, and a save that throws puts the old order back: remove code of your own that did.

### `--color-action-secondary-text` has no default value

The token now colours the label on the secondary fill, and is unset until a theme sets it. If your own CSS reads it,
give it a fallback: `var(--color-action-secondary-text, var(--color-headline))`. Tailwind no longer generates the
class `text-action-secondary-text`; use `text-headline`, or `text-(color:--color-action-secondary-text,var(--color-headline))`
to follow the token. If your theme sets it already, look at your secondary buttons: nothing read it before.

The library's CSS files declare the token as `initial`. A script of yours that reads colours from them, such as a contrast
check, has to take `initial` as "not set" and use the fallback.

### Card: a control inside keeps its press

In 9 a click on a button, a link or a field inside a Card with `onclick` ran the card too. Now it is the control's
alone, and so are Enter and Space on it. Look for a button that has no handler and left the press to the card:

```svelte
<!-- 9: the card opens. 10: the button does nothing -->
<Card onclick={open}>
    <p>The Anchor</p>
    <Button variant="text">Read more</Button>
</Card>

<!-- Works in both: the card is the control, and the words are plain text -->
<Card onclick={open} aria-label="Read more about The Anchor">
    <p>The Anchor</p>
    <p class="text-link">Read more</p>
</Card>

<!-- 10: the button has the handler, and the card is a plain container -->
<Card>
    <p>The Anchor</p>
    <Button variant="text" onclick={open}>Read more</Button>
</Card>
```

A handler on the inner button that called `stopPropagation()` to keep the card from running no longer needs to.

### The default theme is neutral: check your primary buttons

In 9 a primary button was the brand colour. In 10 it is near-black in light and near-white in dark, and the brand
marks what is chosen or current: a ticked box, a selected date, links, focus, charts. The library's own brand is
ultramarine (`#4362ff` at step 600) where it was periwinkle (`#4f68da`).

| Your app | What you see | What to do |
|---|---|---|
| has no brand of its own | neutral buttons and the new blue | nothing, or the rule below |
| has a file from `zabi-theme` or `createTheme`, without `--pin` | its own brand, but neutral buttons | run `zabi-theme` again with the same options: the buttons are the brand again |
| has such a file with `--pin` | its own button colour with **a label that may not be readable** (near-white on a yellow, say), and ticked boxes and other chosen things on the nearest ramp step | run `zabi-theme` again before you release |
| sets `--zabi-brand-*` by hand | its own brand, but neutral buttons | add the rule below |
| sets `--color-action-primary` by hand | its own button colour, but the label and any state you did not set are the neutral ones, so **a label may not be readable**; ticked boxes, sliders, progress bars and charts in the brand step | in each mode, set `--color-action-primary-hover`, `-active` and `-text` too, and `--color-brand-solid`, `-hover`, `-active` and `-text` for what is chosen |
| has a pinned theme on the page, and shows another brand in a `.zabi-theme-scope` by setting only `--zabi-brand-*` there | the page's pinned colour on the buttons in that part | put the other theme's `tokens` on the scope: see [A themed subtree](../THEMING.md#a-themed-subtree) |

To have brand buttons without the generator, after the theme imports:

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

The codemod reports a stylesheet that has one of the last four (`?`), without changing it.

In your own CSS and markup, `bg-action-primary` and `var(--color-action-primary)` are the button colour now. Where you
used them for the brand, write `bg-brand-solid` and `var(--color-brand-solid)`. `bg-action-primary` on the same element
as `on-brand` or `text-on-brand` still gives the brand fill. Text in `--color-on-brand` on a `bg-action-primary` parent
needs a change: it is white on near-white in dark.

### What looks different

By hand, and only to look: no prop changed. 10.x promises no further change to how a component looks, so these
are made in 10.0.

- **A primary button on a brand block** (`on-brand`) is flat, without the shading of other buttons, and its text is one
  step darker than the block. Its label was about 4:1 where the shading was darkest and when it was pressed.
- **A Drawer in a page with `viewport-fit=cover`**, also the one of SidebarShell and SidebarNavigation with
  `mobile="drawer"`, keeps clear of the status bar and the notch. Room you made inside the Drawer, or with your own CSS
  for its header, is now there twice: take it away. A `pt-[env(safe-area-inset-top)]` in the Drawer's `class` can stay.
  For one as wide as the screen, write `[--drawer-size:100vw]` in place of `w-full`. Without `viewport-fit=cover`
  nothing changes, with one exception: padding in its `class` from a step your theme named (`p-gutter`), or from CSS in a
  layer, is lost at the top. Set `pt-*` as well.
- **A TopNavbar in a page with `viewport-fit=cover`** keeps clear of the status bar and the notch. A
  `pt-[env(safe-area-inset-top)]` in its `class` can stay. Room made above or around the bar (`padding-top` on `<body>`,
  say) is now there twice: take it away, or give the bar `class="pt-0"`. Take away a `pl-[env(safe-area-inset-left)]` or
  `pr-[env(safe-area-inset-right)]` in its `class` too. In an AppShell, put it in `header` and not first in the content;
  with Page, put it outside or set `safeArea={false}`. What you place under it by its height, 4rem, needs the inset
  added. The exception for padding named by your theme is as for a Drawer.
- **A ColorPicker without a `label`** has its swatch beside the field. It was 24px lower.
- **CardFooter** has 16px above it and no padding at its sides, where it had 24px at the sides and below and none above.
  In a Card whose own padding you took away (`p-0`), or outside a Card, write `class="p-6 pt-0"` to have the old room.
- **Pagination on a touch screen narrower than 640px** leaves the sibling pages out, so the row stays on one line
  where it has 320px of room. They
  are in the markup, hidden: a test that counts the links counts them too.
- **A Modal with more content than fits.** As a dialog, the content now scrolls between the header and the footer,
  which stay where they are. In 9 the whole dialog scrolled, and the title, the close button and the footer went
  with it. A Modal that fits is unchanged. CSS of your own that set a height or `overflow` on the inside of the
  dialog may need a look.
- **Textarea.** On a touch screen a one-row field is at least 44px tall at `md` as well (it was 42px). The label is 8px above the field and the hint, the message and the count 8px below it, as on Input;
  both were 4px. With `autogrow`, the least and greatest heights are no longer inline `min-height` and
  `max-height` but the custom properties `--zabi-textarea-min` and `--zabi-textarea-max`, read by classes: CSS or
  a test that read `style.minHeight` reads the property instead.
- **FileUpload's drop area** has the edge colour of a field, darker than before on a light page.
- **A required RadioGroup** has the asterisk of a required Input after its legend.
- **A required Select** with a `label` has that asterisk after it as well.
- **A required CodeField** has it after its label.
- To have no asterisk on required fields at all, set `data-required-marks="none"` on `<html>`, or on a form or any
  other part of the page (new in 10.0).
- **TopNavbar in a right-to-left page** has the space between the brand, the links and the actions on the right sides.
- **A `readonly` DateField or TimeField** (with `locale` or `picker="library"`) no longer has the pointer cursor
  or the hover fill, and says `aria-readonly`.

### Types

From `zabi-components/types`, the members that went with a removed prop are gone with it (`ModalProps.isOpen`,
`CardProps.className` and so on). The codemod renames those in an object typed as the interface.

Other members were exported but never props, and did nothing when passed. They are removed too, and the codemod
reports them instead of renaming, because the new name would start to do something:

| Interface | Removed | Use |
|---|---|---|
| `ButtonProps` | `className` | `class` |
| `ButtonProps` | `iconLeft`, `iconRight` | render the icon in `children` |
| `ButtonProps` | `ariaLabel`, `ariaDescribedBy`, `ariaExpanded`, `ariaControls`, `ariaPressed` | `aria-label`, `aria-describedby`, `aria-expanded`, `aria-controls`, `aria-pressed` |
| `ButtonProps` | `variant` values `'success'`, `'warning'`, `'info'`, `'neutral'` | a `ButtonVariant` |
| `HeadingProps`, `InputProps`, `CheckboxProps`, `SelectProps`, `TextareaProps`, `ModalProps`, `BadgeProps`, `ProgressProps`, `ToggleProps`, `TooltipProps` | `className` | `class` |
| `AlertProps` | `type` | `variant` |
| `TooltipProps` | `position` | `placement` |

The codemod reports the member names. It does not look at values, so the four `variant` values are left to
`svelte-check`.

`ZabiCommonStrings` has three new keys, `chartNote`, `chartCompare` and `chartEstimated`. `ZabiStringsProvider` takes any
part of it, so nothing changes there. An object of your own that must have every key (`satisfies ZabiCommonStrings`, or typed as it)
needs them. Coming from 9.1 or earlier it needs the five that came in 9.2.0 as well: `working`, `signOut`,
`chartCategory`, `chartValue` and `chartShare`.

### Markup and accessible names

By hand, and on 10.0: none of these is a prop, so the codemod does not report them and `svelte-check` does not
either. They matter to a test or a stylesheet that finds the component by its role or its name. The app's own
markup does not change. The full table is under
[Markup and accessible names in the changelog](../CHANGELOG.md#markup-and-accessible-names).

**Date and time controls are comboboxes, not buttons.** DateField, TimeField, and DateRangeField with `locale` or
`picker="library"`, and a PickerField that has a name, have `role="combobox"` on the same `<button>` element. The
name is the label alone: the value and the word "(required)" are no longer part of it.

```ts
// 9
page.getByRole("button", { name: /Date/ });

// 10
page.getByRole("combobox", { name: "Date" });
```

CSS that selects `button[aria-haspopup="dialog"]` still matches. If you use PickerField yourself with `expanded`,
also pass `controls` (the id of what it opened) while it is open.

**Tabs: `role="tablist"` is on the inner box.** It moved from the outer row to the box that scrolls
(`.tabs-list`). The outer row is `<div data-tabs-row>`.

```css
/* 9 */
[role="tablist"] { border-color: transparent; }

/* 10: the row that keeps the line under the tabs */
[data-tabs-row] { border-color: transparent; }
```

`getByRole("tablist")` still finds one element, the inner one, whose size is the tabs' own. The tabs, the keys and
focus are unchanged. Only the selected tab has `aria-controls`: the panels of the other tabs are not in the
page, so there is nothing for them to point at. A test that read `aria-controls` from a tab that is not selected
finds none.

**ActionPanel has no default `aria-label`.** It was "Open " and the title with `href`, and the title without. The
link or button is now named by what it shows: title, description and badge.

```ts
// 9
page.getByRole("link", { name: "Open Billing" });

// 10: the visible text, here the title and the description
page.getByRole("link", { name: /^Billing/ });
```

An `aria-label` you pass is still the name.

**The sidebar's account button names the address too.** "Open account panel for Anna Lind" is now "Open account
panel for Anna Lind, anna@example.com" when the footer shows an e-mail address. Match the start of the name or
include the address.

**Card and Modal headers and footers are not landmarks.** `CardHeader` and `CardFooter` have `role="none"`, so
`getByRole("banner")` and `getByRole("contentinfo")` no longer match the header and footer of a card or a dialog.

**More Tab stops.** A Table that is wider than its room and holds no link or button, and a CodeBlock with a
line longer than the block, take focus so they can be scrolled with the arrow keys. So does the content of a Modal,
or of a SlideUp with a `footer`, when it is longer than its room and holds no control. A test that counts Tab presses
across one of them needs one more.

MultiSelect's open list scrolls on the `<ul role="listbox">` itself, not on a `<div>` around it.

**A ticked Checkbox with a `name` and no `value` is posted as `on`.** In 9 it was posted as an empty string. A
server that tested the entry for being there (`formData.has("terms")`) reads it as before; one that compared it
with the empty string needs `=== "on"`. A Checkbox with a `value` of its own, and a CheckboxGroup, post what they
did.

**Tests: a press on a ConfirmDialog's button right after it opened can do nothing.** The second tap of a double tap
is not taken for an answer. Until the dialog has been on the screen for 500 ms, a press within 40px of the press that
opened it is ignored, and so is one that began before it opened. It is ignored without an error, so the test fails
later. This is for real pointer presses, which Playwright's `click()` sends; a key, a script's `click()` and Testing
Library's `user-event` count at once. Use the key in the test, and wait for the result:

```ts
await page.getByRole("button", { name: "Delete trip" }).click();
await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).press("Enter");
await expect(page.getByRole("alertdialog")).toHaveCount(0);
```

**Tests: `unavailable` writes no `aria-disabled="false"`.** On Button, IconButton, ListItem and an option of
RadioGroup, `aria-disabled` is `"true"` while the control is unavailable and is not there otherwise. If you went from
your own `aria-disabled={busy}`, which Svelte writes as `"false"`, to `unavailable={busy}`, change the test:

```ts
// before
await expect(button).toHaveAttribute("aria-disabled", "false");

// after
await expect(button).not.toHaveAttribute("aria-disabled");
```

## Check the result

```sh
npx -p zabi-components@10 zabi-codemod v10 src --check   # exits 0 when nothing is left
npm run check                      # svelte-check: any old name the codemod could not see
npm test
```

Two more, if your project has them:

- **A formatter.** Run it on the files the codemod changed. `isOpen={open}` becomes `open={open}`, which Prettier writes
  as `{open}`, so a lint step that checks the format fails until then.
- **A theme file made by `zabi-theme`.** Make it again with 10.0 and commit it. The comment in it states another number of
  colour pairs, and a theme made with 9.0 gets new focus tints, so a check that the file is current fails on the old one.

## After 10.0

What a 10.x release may and may not change is written down in
[the changelog](../CHANGELOG.md#what-a-10x-release-may-change). In short: no breaking change and no intentional
restyle within 10.x, a deprecated name is kept for one full major, and a major comes with a codemod like this one
for whatever can be rewritten mechanically.
