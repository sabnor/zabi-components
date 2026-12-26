# Overlays: `open` and `onclose`

[Modal](component:Modal), [Drawer](component:Drawer), [BottomSheet](component:BottomSheet), [SlideUp](component:SlideUp), [ConfirmDialog](component:ConfirmDialog), [Dropdown](component:Dropdown) and [PhotoViewer](component:PhotoViewer) share one contract.

## `open`

`open` is a boolean and it is bindable. The app owns it: there is no `show()` method and no `isOpen` prop.

```svelte
<script lang="ts">
    import { Button, Modal } from "zabi-components";

    let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Edit</Button>

<Modal bind:open title="Edit profile">
    <p class="text-description">Change your name and photo.</p>
    {#snippet footer()}
        <Button variant="secondary" onclick={() => (open = false)}>Cancel</Button>
        <Button onclick={() => (open = false)}>Save</Button>
    {/snippet}
</Modal>
```

- Bound (`bind:open`), a close from inside (Escape, the backdrop, the close button) is already in your variable when `onclose` runs.
- Passed one-way (`open={value}`), the component follows your value. When it closes itself, write that back in `onclose`, or your value still says open.
- To close from your own button, set the variable to `false`.

## `onclose`

Modal, Drawer, BottomSheet, SlideUp, Dropdown and PhotoViewer call `onclose` when the user closes them, with what the user did. On Modal and Drawer:

```svelte
<Modal bind:open title="Confirm changes" onclose={({ reason }) => (lastClose = reason)}>
    …
</Modal>
```

`reason` is `"escape"`, `"backdrop"` or `"close-button"`, and `"swipe"` where a drag down can close it: BottomSheet, SlideUp with `swipeToClose`, and a Modal shown as a sheet. `onclose` is not called when the app sets `open` to `false` itself. The type of each is exported:

```ts
import type {
    BottomSheetCloseReason,
    DrawerCloseReason,
    ModalCloseReason,
    PhotoViewerCloseReason,
    SlideUpCloseReason,
} from "zabi-components";
```

Dropdown has reasons of its own: `"escape"`, `"outside"` (a press outside the menu) and `"tab"` (Tab left the list), in a sheet the three a sheet has, and `"back"` for the browser's Back, only inside an overlay with [`pickersFirst`](#back-with-a-picker-open-inside). Choosing an item is not one of them, because the menu does not close itself then: the handler of the item sets `open`.

One differs: ConfirmDialog has `onconfirm` and `oncancel` in place of `onclose`. No overlay reports a close through `onclick`.

## Keeping it open

`dismissible={false}` on Modal, Drawer and BottomSheet stops Escape, the backdrop and the close button from closing it, for the moment a save is in flight. Setting `open` yourself still closes it.

```svelte
<Modal bind:open title="Delete project" dismissible={!saving}>
    <p class="text-description">This cannot be undone.</p>
    {#snippet footer()}
        <Button variant="secondary" disabled={saving} onclick={() => (open = false)}>Cancel</Button>
        <Button variant="danger" loading={saving} onclick={remove}>Delete</Button>
    {/snippet}
</Modal>
```

## Asking before an action

Use ConfirmDialog, not a hand-built Modal. `onconfirm` may return a promise: the dialog shows a loading state, blocks closing until it settles, and stays open if it rejects or resolves to `false`.

```svelte
<ConfirmDialog
    bind:open
    variant="danger"
    title="Delete this project?"
    message="Its files are removed for everyone."
    confirmLabel="Delete project"
    onconfirm={deleteProject}
/>
```

On a phone a button of the dialog can land where the button that opened it was. The second tap of a double tap is therefore ignored, on both buttons and on the backdrop: until the dialog has been on the screen for half a second, a press at the opener's spot does nothing, and neither does one that began before the dialog opened. A press anywhere else counts at once, and so do the keyboard, a screen reader and Testing Library's user-event. A test that drives a real pointer (Playwright's `click()` and `tap()`) has to wait that half second only when both buttons are at one spot.

On BottomSheet, and on a Modal shown as a sheet, `swipeToClose={false}` turns off only the swipe down. Use it for a long form, where a scroll that goes too far would close the sheet. The grip still moves it between snap points. SlideUp has the same prop, off by default there.

## Asking before it closes

`onbeforeclose` on Modal, Drawer, BottomSheet and SlideUp is called before the overlay closes itself, with the same `reason` as `onclose`. Return `false` and it stays open: a swiped sheet goes back to where it was. Return a promise to ask first and answer later.

```svelte
<script lang="ts">
    import { BottomSheet, Button, ConfirmDialog, Textarea } from "zabi-components";

    let open = $state(false);
    let note = $state("");
    let asking = $state(false);
    let answer: (leave: boolean) => void = () => {};

    function mayClose() {
        if (!note) return true;
        asking = true;
        return new Promise<boolean>((resolve) => (answer = resolve));
    }
</script>

<Button onclick={() => (open = true)}>Write a note</Button>

<BottomSheet bind:open title="Note" onbeforeclose={mayClose} onclose={() => (note = "")}>
    <Textarea label="Note" bind:value={note} />
</BottomSheet>

<ConfirmDialog
    bind:open={asking}
    title="Leave without saving?"
    message="What you typed is lost."
    confirmLabel="Leave"
    cancelLabel="Keep writing"
    confirmVariant="ghost"
    cancelVariant="primary"
    onconfirm={() => answer(true)}
    oncancel={() => answer(false)}
/>
```

- Only `false` keeps it open. An `async` handler that forgets to return `false` closes it.
- A handler that throws, or whose promise rejects, keeps it open, and the error goes to the page's error handling.
- While a promise is pending, the overlay stays open and other ways to close it do nothing.
- It is not asked when the app sets `open` to `false`: a Cancel button of yours calls your own check first. Nor is it asked when the user leaves the page; use SvelteKit's `beforeNavigate` for that.
- `dismissible={false}` comes first: the overlay does not close, and nothing is asked. Setting it while an answer is awaited does not stop the close that the answer allows.

## The browser's Back

On a phone Back is the usual way out, and by itself it leaves the page with the overlay still open. `createBackToClose` makes it close the overlay instead. It works for everything with an `open` prop. Hand it your router's `pushState`:

```svelte
<script lang="ts">
    import { pushState } from "$app/navigation";
    import { page } from "$app/state";
    import { BottomSheet, Button, createBackToClose } from "zabi-components";

    const sheet = createBackToClose({ push: () => pushState("", { ...page.state }) });
</script>

<Button onclick={() => (sheet.open = true)}>Filters</Button>

<BottomSheet bind:open={sheet.open} title="Filters">
    <Button onclick={() => (sheet.open = false)}>Done</Button>
</BottomSheet>
```

Opening makes one more entry in the history. Back takes that entry, and any other way to close the overlay takes it off again.

Taking it off is a step back, and SvelteKit drops whatever it is loading when a step back comes: an `invalidate()`, the `update()` of `use:enhance`, a `goto()`. The page then keeps its old data, and nothing says so. Save, close, and only then read the data again:

```ts
async function save() {
    const response = await fetch("/api/notes", { method: "POST", body: note });
    if (!response.ok) {
        problem = "The note was not saved. Try again."; // Shown in the sheet, which stays open.
        return;
    }
    await sheet.close();
    await invalidate("app:notes");
}
```

In a form, close only when the action has succeeded. After `fail()` the sheet stays open, with the form and its errors:

```svelte
<form
    method="POST"
    use:enhance={() =>
        async ({ result, update }) => {
            if (result.type === "success" || result.type === "redirect") await sheet.close();
            await update();
        }}
>
```

- A refresh that is already running when the user closes the overlay is dropped too, with Escape as with Back. Where that can happen, start it again: in `onclose` after `await sheet.close()`, and in `onback`.

With a question before it closes, both overlays get a helper. Back closes the question without calling `oncancel`, so `onback` gives the answer. Without that the promise stays open, and the sheet does not close any more:

```svelte
<script lang="ts">
    import { pushState } from "$app/navigation";
    import { page } from "$app/state";
    import { BottomSheet, ConfirmDialog, Textarea, createBackToClose } from "zabi-components";

    const push = () => pushState("", { ...page.state });
    const sheet = createBackToClose({ push });
    const question = createBackToClose({ push, onback: () => answer(false) });
    let note = $state("");
    let answer: (leave: boolean) => void = () => {};

    function mayClose() {
        if (!note) return true;
        question.open = true;
        return new Promise<boolean>((resolve) => (answer = resolve));
    }
</script>

<BottomSheet bind:open={sheet.open} title="Note" onbeforeclose={mayClose} onclose={() => (note = "")}>
    <Textarea label="Note" bind:value={note} />
</BottomSheet>

<ConfirmDialog
    bind:open={question.open}
    title="Leave without saving?"
    confirmLabel="Leave"
    cancelLabel="Keep writing"
    confirmVariant="ghost"
    cancelVariant="primary"
    onconfirm={() => answer(true)}
    oncancel={() => answer(false)}
/>
```

### Back with a picker open inside

A date sheet over a form looks like a step of its own, and one Back that closes the form with it can lose what was typed. For an overlay with fields in it, pass `pickersFirst`:

```ts
const sheet = createBackToClose({ push, pickersFirst: true });
```

Back then closes the open picker, on a phone and in a pop-over on a wide screen alike, as Escape does. It covers Select, MultiSelect, Combobox, DateField, DateRangeField, TimeField, MonthField, ColorPicker and Dropdown. There is nothing to bind on them. The list or picker that the browser draws itself (`presentation="native"`, `picker="native"`) is the browser's to close.

- The first picker opened makes one more history entry, which stays until the overlay closes. Choosing something therefore takes no step back, and does not stop an `invalidate()` or a `goto()` in your `onchange`. `sheet.close()` takes off both entries.
- After a navigation with the overlay still open, both entries stay behind: two Backs more on the way back, one of them for the pickers. `await sheet.close()` before `goto()` leaves none.
- Where the overlay stays open over a `goto()` in `onchange` (filters in the address, say), each choice leaves an entry for the pickers besides its own: after three choices it takes seven Backs to leave the page, and five without `pickersFirst`. Do not use the replace option of `goto()` against that: Back from the overlay then undoes the address. Keep the choices in variables, `await sheet.close()`, and call `goto()` once.
- After a reload with that entry there, two Backs do nothing, not one.
- It is not for one picker alone but for all of them in that overlay. A dialog over it has its own `pickersFirst`.
- A picker that your script opens without a press may have its entry passed over by the browser. Back then closes both.
- Back on an open Dropdown calls its `onclose` with the reason `"back"`: with a one-way `open={value}`, write the close back there. A Dropdown can also have a helper of its own (`bind:open={menu.open}`), whether or not the overlay has `pickersFirst`. Each close of that menu is then a step back, so wait for `menu.close()` before you load anything.

### What to know about Back

- Call it once for each overlay, while the component starts. An overlay opened over another needs one of its own: Back then closes the top one first. That goes for a ConfirmDialog too.
- With the list of a Select, the calendar of a DateField or another picker open inside the overlay, Back closes both. With `pickersFirst: true` it closes the picker, and the next Back the overlay (see [above](#back-with-a-picker-open-inside)).
- Open the overlay from a press. A browser may pass over an entry that was made without one, and Back then leaves the page.
- Back cannot be refused: a browser lets the next Back leave the page when an entry is put back without a press. So `onbeforeclose` is not asked, and `onclose` is not called; `onback` is. Back on the sheet above keeps `note`, so the text is there when it is opened again.
- To go to another page from the overlay, `await sheet.close()` and then `goto()`. Without the wait, the step back stops the navigation.
- A plain link in the overlay works too, and its entry stays behind: one Back more on the way back. Do not set `open` to `false` in the click handler of the link, for the same reason. An overlay in a layout, which stays through a navigation, is closed in `afterNavigate`.
- Do not put `data-sveltekit-replacestate` on a link in the overlay, and do not call `goto()` with its replace option while it is open. SvelteKit takes the new page for a part of the one before it, and Back then changes the address and not the page.
- Do not change the address with `replaceState` from inside the overlay (filters in a sheet, say): the step back undoes it. Keep the choice in a variable, `await sheet.close()`, and change the address then.
- To scroll the page after closing, `await sheet.close()` first: SvelteKit 2 puts the scroll position back on the step back.
- Close it with `sheet.open = false` or `sheet.close()`, not with a `history.back()` of your own: the two together can go back twice.
- In a browser without the Navigation API, two cases leave the overlay open: holding Back and choosing an entry further down than the one before the overlay, and Back when the overlay was opened right after a link to a place on the same page. Close it with its own button there.
- Forward, or a reload while the overlay is open, shows the page with the overlay closed, and Back is needed once more there.
- Do not read `open` from `page.state`. `invalidate()` empties it, and the overlay would close when the page's data is read again. Do not call `history.pushState` yourself: SvelteKit then shows the wrong page after Back.
- SvelteKit 3 writes once in development that `pushState` has a newer form. It works all the same. Before SvelteKit 2.12, take the state from `$app/stores`: `get(page).state`.

## What the library already does

- Focus moves into the overlay when it opens, stays inside while it is open and returns to the control that opened it. `initialFocus` takes a CSS selector for the control that should take focus first, and `returnFocus` says where focus goes on close when the opener is the wrong place (see below).
- The page behind does not scroll. With one overlay open over another, Escape closes only the top one.
- Each has an accessible name from `title`. Name the close button in another language with `closeLabel`, or once for the app through the [strings provider](guide:strings).

## Where focus goes on close

By default, back to what opened the overlay. That is wrong when the overlay removed the row it was opened from, or added one that should have focus next. Do not work around it with a timeout and `focus()`: pass `returnFocus`, which every one of these overlays has.

```svelte
<Modal bind:open title="New trip" returnFocus={() => document.querySelector("[data-trip]:last-child a")}>
    …
</Modal>

<ConfirmDialog bind:open title="Delete this trip?" onconfirm={removeTrip} returnFocus="#trips-heading" />
```

- It takes an element, a CSS selector, a function that returns either, or `false`.
- The selector is looked up, and the function called, as the overlay closes and after the page has been updated: a row added by the same handler that closed the overlay is found. A row that arrives later (after an `await`) is not: close the overlay once it is in the page.
- `false` leaves focus alone, for code that places it itself.
- When the target is missing, detached, disabled, hidden or inert, focus goes to the opener; then to the element that now has the opener's `id`; then to the nearest ancestor of the opener that can hold focus (give the list a heading or a wrapper with `tabindex="-1"`); then to the overlay that is still open underneath. It is never left on a removed element.
- Leaving the prop out (or passing `undefined`) is the behavior before 10.0: the opener, or the element that now has its `id`, and nothing else. `null`, or a function that returns `null` or `undefined`, names no target and still walks the whole chain above, so `returnFocus={null}` is how to get the ancestor step without a target.
- All of it applies once, at the close. A Dropdown item that removes its row in a later turn (it awaits a delete, then drops the row) finds the row still in the page when the menu closes: focus goes back to the trigger and is lost when the row goes. `returnFocus={null}` does not help, because the ancestor step is taken at the close too. Give `returnFocus` a target that outlives the row (the heading of the list), or call `focus()` yourself when the row is removed.
- With one overlay open over another, closing the top one always puts focus inside the one underneath, whatever the target. When what opened the top one is not in the one underneath (the action of a toast), focus goes to the panel of the one underneath, with or without `returnFocus`.
- Closing the one underneath while the top one stays open does not move focus out of the top one, with or without `returnFocus`: focus that is inside the top one stays where it is, and focus that is on `<body>` goes to the panel of the top one. It is never sent behind the top one.
- When one handler closes both, each follows its own `returnFocus`, and the overlay that was opened first decides where focus ends: `false` on it leaves focus on nothing, whatever the other one names. Focus your code places itself right after closing them stays where you put it.
- Dropdown uses it when the menu closes with focus in it and the item's handler has not moved focus itself.

## A sheet on a phone, a dialog on a desktop

Do not render a Modal and a BottomSheet from one snippet and choose with `innerWidth`. Modal has `presentation`:

```svelte
<Modal bind:open title="Rename trip" presentation="auto">
    <Input label="Name" bind:value={name} />
    {#snippet footer()}
        <Button variant="secondary" onclick={() => (open = false)}>Cancel</Button>
        <Button onclick={save}>Save</Button>
    {/snippet}
</Modal>
```

- `"dialog"` is the default. `"sheet"` is always a BottomSheet. `"auto"` is a sheet on a touch screen narrower than 640px and the dialog everywhere else, the same rule Select and Dropdown use.
- The sheet is as tall as its content and has BottomSheet's grip, swipe down to close, safe areas and keyboard handling. Everything else is the Modal's: `title`, `description`, `footer`, `dismissible`, `initialFocus`, `returnFocus`, `portal`, `onclose`. `onclose` can report `"swipe"`. `size` does nothing in a sheet; `fullScreen` makes the sheet full height.
- It is decided each time the modal opens and kept while it is open: a resize or a turn of the phone does not swap it.
- On the server `"auto"` is the dialog, because the server cannot know the screen. A modal that is open in the server's markup stays that dialog after hydration and is a sheet the next time it opens.

## Which one

| Need | Use |
|---|---|
| A short task or form in the middle of the screen | Modal. `presentation="auto"` makes it a sheet on a phone; `fullScreen="mobile"` fills the screen there. |
| A yes or no before an action | ConfirmDialog |
| A side panel: filters, details, a picker | Drawer |
| A panel from the bottom of a phone screen, with snap points | BottomSheet |
| A simpler panel from the bottom | SlideUp |
| A menu of actions on a trigger | Dropdown. `presentation="auto"` makes it a sheet on a phone. |
| A short hint on hover or focus | Tooltip. Do not put information the user needs in one. |
| A message that needs no answer | `pushToast({ message, type })` with one [Toaster](component:Toaster) mounted at the root |
| The same, for a screen reader only | `announce(message)`: see below |

## A message that is read out

A screen reader reads what changes only where the page says so. Do not write an `aria-live` element of your own. Choose by who needs the message:

| The message | Use |
|---|---|
| Everybody needs it, for a moment | `pushToast`. It is drawn and read out. |
| Everybody needs it, and it stays where it is about something | [Alert](component:Alert) with `live="always"` and `open`: a save that failed, above the form |
| The connection is lost, or is back | One [ConnectionStatus](component:ConnectionStatus) in the root layout. It is drawn and read out. |
| It is on the screen already in another form: whose turn it is, a new count, a row that moved | `announce`. It is for a screen reader and is not drawn. |

```svelte
<script lang="ts">
    import { announce, Button } from "zabi-components";

    let score = $state(0);

    function answer() {
        score += 1;
        announce(`Right. Your score is ${score}.`);
    }
</script>

<p class="text-body">{score}</p>
<Button onclick={answer}>Answer</Button>
```

- Call it from a handler or an `$effect`. An effect says it again each time it runs, which is each time a value it reads has changed.
- The same words again are added as a new message, and one message does not replace another, so the markup asks for each to be read. For a value that changes many times a second, call it when the value has come to rest.
- It is out of the flow and adds no flex or grid gap and no `space-y-*` or `divide-y` step. While it is there it is the first child of `<body>` or of the modal, so a `:first-child` or `* + *` rule of yours on those two sees it. It is removed after ten seconds. There is nothing to mount, and on the server it does nothing.
- It works with a modal open: the message is put inside that modal, since a screen reader may leave out everything outside it. A modal that closes takes its messages with it, read or not: what has to be heard after a close is announced in the handler that closes it, or after.
- `announce(message, { assertive: true })` asks for what is being read to be interrupted. Keep it for what cannot wait, such as a session that ends in a minute.
- Do not announce what a component says by itself: an Alert, a toast, a field's `error`, a [CopyButton](component:CopyButton). It could be heard twice.
- This has been tested in a browser for where the message is and what moves, not with a screen reader. What is read, and when, is the screen reader's decision.
- In a test, the message is in an element with `role="log"`, a tenth of a second after the call: `await screen.findByText("Right. Your score is 1.")`.

## Dropdown

Dropdown renders your own trigger. Spread the ARIA props it hands the snippet onto your button, and toggle `open` yourself:

```svelte
<Dropdown bind:open aria-label="Project actions" options={actions} onoptionclick={run}>
    {#snippet trigger(aria)}
        <Button onclick={() => (open = !open)} {...aria}>Actions</Button>
    {/snippet}
</Dropdown>
```

## Portals and themes

Modal, SlideUp, ConfirmDialog, Drawer, BottomSheet and PhotoViewer render in `document.body` by default (`portal`), so an ancestor with a transform, a filter or clipped overflow cannot trap them. Put the theme class or `data-theme` on `<html>`, so it reaches an overlay drawn there. `portal={false}` renders one where it is written, for an overlay that has to stay inside a themed subtree (`zabi-theme-scope`). A `<form>` goes inside the overlay, not around it: fields in an overlay drawn in `<body>` are not inside a form written around the component. An event from inside the overlay does not bubble to a listener on a wrapper around the component. A Modal shown as a sheet uses the same `portal` prop and the same default. In a test, find the dialog from the document (`screen.getByRole("dialog")`), not inside the render container.
