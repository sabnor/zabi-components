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

Modal, Drawer, BottomSheet and PhotoViewer call `onclose` when the user closes them, with what the user did. On Modal and Drawer:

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

## What the library already does

- Focus moves into the overlay when it opens, stays inside while it is open and returns to the control that opened it. `initialFocus` takes a CSS selector for the control that should take focus first.
- The page behind does not scroll. With one overlay open over another, Escape closes only the top one.
- Each has an accessible name from `title`. Name the close button in another language with `closeLabel`, or once for the app through the [strings provider](guide:strings).

## Which one

| Need | Use |
|---|---|
| A short task or form in the middle of the screen | Modal. `fullScreen="mobile"` fills the screen on a phone. |
| A yes or no before an action | ConfirmDialog |
| A side panel: filters, details, a picker | Drawer |
| A panel from the bottom of a phone screen, with snap points | BottomSheet |
| A simpler panel from the bottom | SlideUp |
| A menu of actions on a trigger | Dropdown. `presentation="auto"` makes it a sheet on a phone. |
| A short hint on hover or focus | Tooltip. Do not put information the user needs in one. |
| A message that needs no answer | `pushToast({ message, type })` with one [Toaster](component:Toaster) mounted at the root |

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

Drawer and ConfirmDialog render in `document.body` by default; Modal does with `portal`. Put the theme class or `data-theme` on `<html>`, so it reaches an overlay drawn there.
