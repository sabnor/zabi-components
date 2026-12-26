import type { ComponentDoc } from "../../../types/page.types";
import { componentsCatalog } from "../components-catalog";
import { makeDoc, demoId } from "./_shared";

const props = componentsCatalog.molecules.find((c) => c.name === "Modal")!.props;

export const doc: ComponentDoc = makeDoc({
    name: "Modal",
    category: "molecules",
    description:
        "Dialog overlay for focused tasks. Use it for confirmations, short forms, and critical flows that should not lose context.",
    defaultExample: {
        title: "Default",
        description: "A modal with a title and a clear primary action.",
        demoId: demoId("Modal", "default"),
        code: `<Button onclick={() => (open = true)}>Open modal</Button>

<Modal title="Confirm changes" bind:open={open}>
  <p class="text-description">This change affects all team members.</p>
  <div class="mt-4 flex justify-end gap-2">
    <Button variant="secondary" onclick={() => (open = false)}>Cancel</Button>
    <Button variant="primary" onclick={() => (open = false)}>Confirm</Button>
  </div>
</Modal>`,
    },
    examples: [
        {
            title: "Close reason",
            description:
                "The onclose callback reports whether Escape, the backdrop or the close button closed the modal.",
            demoId: demoId("Modal", "onclose"),
            code: `<Modal
  title="Confirm changes"
  bind:open={open}
  onclose={({ reason }) => (lastClose = reason)}
>
  <p class="text-description">Close me with Escape, the backdrop or the close button.</p>
</Modal>`,
        },
        {
            title: "Focus on the row that was added",
            description:
                "returnFocus is called as the modal closes, once the page has been updated: the new row is there to take focus. If it is not, focus goes back to what opened the modal.",
            demoId: demoId("Modal", "return-focus"),
            code: `<Modal bind:open={open} title="New trip" returnFocus={() => document.querySelector("[data-trip]:last-child a")}>
  <Input label="Name" bind:value={name} />
  {#snippet footer()}
    <Button onclick={addTripAndClose}>Add trip</Button>
  {/snippet}
</Modal>`,
        },
        {
            title: "A sheet on a phone, a dialog on a desktop",
            description:
                "One short form for both. On a touch screen narrower than 640px it is a BottomSheet as tall as its content; everywhere else it is the dialog.",
            demoId: demoId("Modal", "presentation"),
            code: `<Modal bind:open={open} title="Rename trip" presentation="auto" onclose={({ reason }) => (lastClose = reason)}>
  <Input label="Name" bind:value={name} />
  {#snippet footer()}
    <Button variant="secondary" onclick={() => (open = false)}>Cancel</Button>
    <Button onclick={save}>Save</Button>
  {/snippet}
</Modal>`,
        },
        {
            title: "Locked while saving",
            description:
                "While dismissible is false nothing the user does closes it. The overlay renders in document.body, as every modal does unless portal is false.",
            demoId: demoId("Modal", "portal"),
            code: `<Modal
  title="Delete project"
  bind:open={open}
  dismissible={!saving}
>
  <p class="text-description">This cannot be undone.</p>
  {#snippet footer()}
    <Button variant="secondary" disabled={saving} onclick={() => (open = false)}>Cancel</Button>
    <Button variant="danger" loading={saving} onclick={remove}>Delete</Button>
  {/snippet}
</Modal>`,
        },
        {
            title: "Full screen on a phone",
            description:
                "With fullScreen=\"mobile\" the modal fills the screen below 768px and is the usual dialog from there up; fullScreen fills it at every width. The title and the close button stay at the top, the footer at the bottom, and the form scrolls between them.",
            demoId: demoId("Modal", "full-screen"),
            code: `<Modal fullScreen="mobile" title="New quiz round" bind:open={open}>
  <div class="space-y-4">
    <Input label="Round name" />
    <Input label="Question 1" />
    <!-- … a long form … -->
  </div>
  {#snippet footer()}
    <Button variant="secondary" onclick={() => (open = false)}>Cancel</Button>
    <Button onclick={save}>Save round</Button>
  {/snippet}
</Modal>`,
        },
    ],
    variantsStates: ["sm", "md", "lg", "portal", "dismissible", "fullScreen"],
    props,
    guidelines: {
        whenToUse: [
            "Use for confirmations and short, self-contained tasks.",
            "Ensure a clear primary action and an obvious way to cancel/close.",
            "The modal renders in `document.body`, so an ancestor with a transform, a filter or clipped overflow does not position or clip it. `portal={false}` keeps it where it is written, for a subtree with a theme or styles of its own.",
            "Set `presentation=\"auto\"` for a short form that should be a bottom sheet on a phone and a dialog on a desktop.",
            "Set `returnFocus` when what opened the modal is gone when it closes, or when something the modal added should have focus next.",
            "Use `onclose` to learn why the modal closed. `onclick` reported a close until 10.0 and is not a prop any more.",
            "Set `role=\"alertdialog\"` when the dialog interrupts to ask for a response; for a plain confirmation, use `ConfirmDialog`, which does this for you.",
            "Translate the close button with `closeLabel`.",
            "Set `initialFocus` to a selector when the first control is not where a user should start (a search field, or the safe choice in a confirmation).",
            "A `keydown` listener of your own on `document` can run before the modal has handled Escape, and then sees `defaultPrevented` still false; for a portalled modal this is the usual order. Use `onclose` to learn that the modal closed, not your own Escape listener.",
            "Set `dismissible={false}` while an action is pending, so the dialog cannot be closed from under it. Keep a visible sign of progress in the dialog.",
            "Set `fullScreen=\"mobile\"` for a form that is longer than a phone screen: the header and the footer stay in place inside the safe areas and only the form scrolls. Put the actions in the `footer` snippet, so they are the part that stays.",
            "The safe-area insets a full-screen modal keeps clear of are zero until the page's viewport meta tag has `viewport-fit=cover`.",
        ],
        whenToAvoid: [
            "Avoid deep multi-step flows in a modal; use a dedicated page when complexity grows.",
            "Avoid opening modals without moving focus into the dialog.",
            "Avoid setting the theme class (`.dark`) on an element below `<body>`: put it on `<html>` or `<body>`. A portalled modal is outside such a subtree, and a modal rendered in place inside one does not get a consistent theme either.",
            "Avoid leaving a modal non-dismissible with no action inside that can end it.",
            "Avoid `fullScreen` for a confirmation or a short message: a small dialog keeps the page behind it in view. `ConfirmDialog` is never full screen.",
            "Avoid a long title in a full-screen modal. With very large text on a small screen, or over the on-screen keyboard on a phone held sideways, the header and footer can leave the form less than 120px; the whole panel then scrolls, and the footer is reached by scrolling instead of being always in view.",
        ],
    },
});

