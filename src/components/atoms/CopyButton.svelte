<script lang="ts">
    import type { HTMLButtonAttributes } from "svelte/elements";
    import type { ButtonVariant, SizeVariant } from "../types/variants.js";
    import { zabiPlatform } from "../util/platform.js";
    import { DEFAULT_COPY_BUTTON_TEXTS, zabiStringsFor } from "../util/zabi-strings.js";
    import Check from "@lucide/svelte/icons/check";
    import Copy from "@lucide/svelte/icons/copy";
    import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
    import Button from "./Button.svelte";
    import IconButton from "./IconButton.svelte";

    /**
     * Copies a text to the clipboard and says how it went: the icon and the
     * label change for a few seconds, and a status region reads the words.
     *
     * The browser can refuse: it has no clipboard on a page served without
     * HTTPS, and a user or a frame can deny it. The button then says so in
     * place of doing nothing, so show the text beside it, where it can be
     * selected by hand.
     */
    type Props = Omit<HTMLButtonAttributes, "class" | "value" | "type" | "children" | "onclick" | "aria-label"> & {
        /** The text put on the clipboard. */
        value: string;
        /** The button's name. Say what is copied when a page has more than one: "Copy the link". */
        copyLabel?: string;
        /** Its name for two seconds after the text was copied. */
        copiedLabel?: string;
        /** Its name for five seconds after the browser refused. */
        failedLabel?: string;
        /** Draw the label beside the icon. Without it the button is the icon alone, with the label as its name. */
        showLabel?: boolean;
        /**
         * Called when the browser has answered a press: `copied` is false
         * when it refused. For something the app does besides, such as a
         * message with the text to select by hand that stays until the next
         * try. The button shows and says its own words either way. Of two
         * quick presses only the last one is answered, and it is not called
         * once the button is gone from the page.
         */
        onresult?: (detail: { copied: boolean }) => void;
        variant?: ButtonVariant;
        /** Without it, that of the nearest `ZabiSizeProvider`, or `md`. */
        size?: SizeVariant;
        class?: string;
    };

    let {
        value,
        copyLabel: copyLabelGiven,
        copiedLabel: copiedLabelGiven,
        failedLabel: failedLabelGiven,
        showLabel = false,
        onresult,
        variant = "ghost",
        size,
        ...restProps
    }: Props = $props();

    /** Each text: the prop, else the app-wide word from a `ZabiStringsProvider` above this one, else English. */
    const provided = zabiStringsFor("copyButton");
    const copyLabel = $derived(copyLabelGiven ?? provided()?.copyLabel ?? DEFAULT_COPY_BUTTON_TEXTS.copyLabel);
    const copiedLabel = $derived(copiedLabelGiven ?? provided()?.copiedLabel ?? DEFAULT_COPY_BUTTON_TEXTS.copiedLabel);
    const failedLabel = $derived(failedLabelGiven ?? provided()?.failedLabel ?? DEFAULT_COPY_BUTTON_TEXTS.failedLabel);

    /** The app's own clipboard, from a `ZabiPlatformProvider` above this one, if there is one. */
    const platform = zabiPlatform();

    let outcome = $state<"idle" | "copied" | "failed">("idle");
    const label = $derived(outcome === "copied" ? copiedLabel : outcome === "failed" ? failedLabel : copyLabel);

    /**
     * A no-break space after the words, on every second answer: a live region
     * whose text ends up the same as before is not read again.
     */
    let mark = $state(String.fromCharCode(160));

    /** Only the last press may change the button: an earlier one can be answered after it, or after the button is gone. */
    let press = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    $effect(() => () => {
        press += 1;
        clearTimeout(timer);
    });

    async function copy() {
        const mine = ++press;
        clearTimeout(timer);
        outcome = "idle";
        let copied = true;
        try {
            // No `navigator.clipboard` without HTTPS: that throws here too.
            await (platform.copy ? platform.copy({ text: value }) : navigator.clipboard.writeText(value));
        } catch {
            copied = false;
        }
        if (mine !== press) return;
        outcome = copied ? "copied" : "failed";
        mark = mark ? "" : String.fromCharCode(160);
        timer = setTimeout(() => (outcome = "idle"), copied ? 2000 : 5000);
        // Last, so a handler that throws leaves the button working.
        onresult?.({ copied });
    }
</script>

{#snippet icon()}
    {#if outcome === "copied"}
        <Check size={16} class="shrink-0" aria-hidden="true" />
    {:else if outcome === "failed"}
        <TriangleAlert size={16} class="shrink-0" aria-hidden="true" />
    {:else}
        <Copy size={16} class="shrink-0" aria-hidden="true" />
    {/if}
{/snippet}

{#if showLabel}
    <Button {...restProps} type="button" {variant} {size} onclick={copy}>
        {@render icon()}
        {label}
    </Button>
{:else}
    <IconButton {...restProps} type="button" {variant} {size} {label} onclick={copy}>
        {@render icon()}
    </IconButton>
{/if}
<!-- A button's new name is not read out while it keeps focus.
This says it: always in the page, filled when there is something to say. -->
<span class="sr-only" role="status" data-copy-status>{outcome === "idle" ? "" : label + mark}</span>
