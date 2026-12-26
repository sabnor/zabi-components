import type { ComponentDoc } from "../../../types/page.types";
import { componentsCatalog } from "../components-catalog";
import { makeDoc, demoId } from "./_shared";

const props = componentsCatalog.atoms.find((c) => c.name === "Button")!.props;

export const doc: ComponentDoc = makeDoc({
    name: "Button",
    category: "atoms",
    description:
        "Accessible button with a small set of visual variants and sizes. Use it for primary and secondary actions across forms, dialogs, and toolbars.",
    defaultExample: {
        title: "Default",
        description: "Primary action button with a clear label.",
        demoId: demoId("Button", "default"),
        code: `<Button>Save changes</Button>`,
    },
    examples: [
        {
            title: "Variants",
            description:
                "Use variants to communicate intent. Keep the page to one clear primary action.",
            demoId: demoId("Button", "variants"),
            code: `<div class="flex flex-wrap items-center gap-2">
  <Button variant="primary">Primary</Button>
  <Button variant="secondary">Secondary</Button>
  <Button variant="outline">Outline</Button>
  <Button variant="ghost">Ghost</Button>
  <Button variant="link">Link</Button>
  <Button variant="danger">Delete</Button>
  <Button variant="accent">Accent</Button>
</div>`,
        },
        {
            title: "Disabled",
            description:
                "Disable actions while submitting or when prerequisites aren’t met.",
            demoId: demoId("Button", "disabled"),
            code: `<div class="flex flex-wrap items-center gap-2">
  <Button disabled>Saving…</Button>
  <Button variant="secondary" disabled>Cancel</Button>
</div>`,
        },
        {
            title: "Links",
            description:
                "With href it is a real link that looks like a button. A disabled link has no address and cannot be followed. variant link on a link is a text link that flows with its sentence.",
            demoId: demoId("Button", "links"),
            code: `<Button href="/login">Log in</Button>
<Button href="/docs" variant="outline" target="_blank" rel="noopener">Open the docs</Button>
<Button href="/login" disabled>Not yet</Button>

<p>
  No account yet? You can
  <Button href="/register" variant="link">create one with your e-mail address</Button>
  and log in straight away.
</p>`,
        },
        {
            title: "Long labels",
            description:
                "A label that does not fit on one line wraps and the button grows; one that fits is 32, 40 or 48px tall as before.",
            demoId: demoId("Button", "long"),
            code: `<Button size="lg" fullWidth>Email me a sign-in link</Button>`,
        },
        {
            title: "Unavailable for a moment",
            description:
                "unavailable looks as disabled does and ignores a press, but the button keeps focus and its place in the Tab order, so a tooltip on it can say why.",
            demoId: demoId("Button", "unavailable"),
            code: `<script lang="ts">
  import { Button, Toggle, Tooltip } from "zabi-components";

  let ready = $state(false);
</script>

<Toggle label="Everyone is here" bind:checked={ready} />
<Tooltip content={ready ? "" : "Waiting for the other players"}>
  <Button unavailable={!ready} onclick={start}>Start the game</Button>
</Tooltip>`,
        },
        {
            title: "A short wait after every press",
            description:
                "unavailableLook=\"delayed\" keeps the ordinary look for the first second. A button that is held for a moment each time it is pressed does not flash grey, and a second press is refused all the same.",
            demoId: demoId("Button", "delayed"),
            code: `<script lang="ts">
  import { Button } from "zabi-components";

  let waiting = $state(false);

  async function next() {
    waiting = true;
    await loadNextQuestion();
    waiting = false;
  }
</script>

<Button unavailable={waiting} unavailableLook="delayed" onclick={next}>Next question</Button>`,
        },
        {
            title: "44px tall with a mouse too",
            description:
                "sm and md are 44px tall on a touch screen only. class=\"min-h-11\" sets that height for a mouse as well and keeps the text of md; size-11 does it for an IconButton and h-11 for an Input in the same row.",
            demoId: demoId("Button", "tall"),
            code: `<div class="flex items-center gap-2">
  <Input class="h-11" aria-label="Place" bind:value={place} />
  <Button class="min-h-11">Search</Button>
  <IconButton class="size-11" variant="outline" label="Filter">
    <Filter size={16} aria-hidden="true" />
  </IconButton>
</div>`,
        },
        {
            title: "An edge while it cannot be used",
            description:
                "There is no edge by default. The states can be selected on: disabled is :disabled on a button and aria-disabled on a link, loading is aria-disabled with aria-busy, and unavailable is aria-disabled. --color-action-disabled-border is the colour for the edge, in both themes. A border adds 1px at each side unless the button has one already or a width of its own.",
            demoId: demoId("Button", "disabled-edge"),
            code: `<Button
  disabled
  class="disabled:border disabled:border-(--color-action-disabled-border) aria-disabled:border aria-disabled:border-(--color-action-disabled-border)"
>
  Save
</Button>`,
        },
        {
            title: "An edge on a colour block",
            description:
                "A filled button on a block in a colour close to its own is hard to see as a shape. The outline variant's edge is the block's label colour inside on-fill, on-brand and on-accent, and a filled button takes it from a class. The border adds 1px at each side; the height is the same. It works on an IconButton too.",
            demoId: demoId("Button", "block-edge"),
            code: `<div class="on-fill p-4" style="background: #4338ca; --zabi-on-fill: #fff">
  <Button class="border border-(--color-action-outline-border)">Get started</Button>
</div>`,
        },
        {
            title: "In line with the page's text",
            description:
                "flush on a text or ghost button starts its label where the text above it starts, and ends it where the column ends when the button is at the end of a row. The hover fill reaches 8px past the label at both sides, so the column needs that much margin. Leave 16px between two of them.",
            demoId: demoId("Button", "flush"),
            code: `<div class="flex items-center justify-between">
  <h2>Payment</h2>
  <Button variant="text" flush>See all</Button>
</div>
<p>The card ending in 4242 is used for every order.</p>
<div class="flex flex-wrap gap-4">
  <Button variant="text" flush>Change card</Button>
  <Button variant="ghost" flush>Remove</Button>
</div>`,
        },
    ],
    variantsStates: ["primary", "secondary", "outline", "ghost", "link", "danger", "accent", "disabled", "unavailable"],
    props,
    guidelines: {
        whenToUse: [
            "Use for actions that change state (submit, save, delete, open dialog).",
            "Prefer one primary button per view to keep the main action obvious.",
            "Use size lg (48px) for the main action on a phone. sm and md are 44px tall on a touch screen and 32 and 40px with a mouse.",
            "Use unavailable for a button that cannot be used right now and may have focus when that changes, or whose tooltip says why. Use disabled for one nobody has to find, and loading while its own action runs.",
        ],
        whenToAvoid: [
            "Avoid a button with an onclick that navigates — pass `href`, and it is a link.",
            "Avoid icon-only buttons without an accessible label (use `IconButton`).",
        ],
    },
});

