<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { DEFAULT_CODE_BLOCK_TEXTS, zabiStringsFor } from "../util/zabi-strings.js";
    import Check from "@lucide/svelte/icons/check";
    import Copy from "@lucide/svelte/icons/copy";
    import IconButton from "./IconButton.svelte";
    import { cn } from "../util/cn.js";
    import { scrollFocus } from "../util/scroll-focus.js";

    interface Props {
        /** Raw source; escaped unless `trustHtml` (e.g. highlighter HTML). */
        code: string;
        language?: string;
        class?: string;
        showCopyButton?: boolean;
        /** Accessible name of the copy button. */
        copyLabel?: string;
        /** Its name for the two seconds after the code was copied. */
        copiedLabel?: string;
        /** If true, `{@html code}` — only trusted, sanitized input. */
        trustHtml?: boolean;
        /** No title bar and less padding, for a one-line snippet. The copy button stays, in the corner. */
        compact?: boolean;
    }

    let {
        code,
        language = "svelte",
        class: className = "",
        showCopyButton = true,
        copyLabel: copyLabelGiven,
        copiedLabel: copiedLabelGiven,
        trustHtml = false,
        compact = false,
        ...restProps
    }: Props & Record<string, unknown> = $props();

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("CodeBlock", restProps));

    /** Each text: the prop, else the app-wide word from a `ZabiStringsProvider` above this one, else English. */
    const provided = zabiStringsFor("codeBlock");
    const copyLabel = $derived(copyLabelGiven ?? provided()?.copyLabel ?? DEFAULT_CODE_BLOCK_TEXTS.copyLabel);
    const copiedLabel = $derived(copiedLabelGiven ?? provided()?.copiedLabel ?? DEFAULT_CODE_BLOCK_TEXTS.copiedLabel);

    let copied = $state(false);

    async function copyToClipboard() {
        try {
            await navigator.clipboard.writeText(code);
            copied = true;
            setTimeout(() => {
                copied = false;
            }, 2000);
        } catch (err) {
            console.error("Failed to copy code:", err);
        }
    }
</script>

{#snippet copyControl()}
    <IconButton
        variant="ghost"
        size="sm"
        label={copied ? copiedLabel : copyLabel}
        onclick={copyToClipboard}
    >
        {#if copied}
            <Check size={16} class="shrink-0" aria-hidden="true" />
        {:else}
            <Copy size={16} class="shrink-0" aria-hidden="true" />
        {/if}
    </IconButton>
    <!-- A button's new name is not read out while it keeps focus.
    This says it: always in the page, filled when the code is copied. -->
    <span class="sr-only" role="status" data-code-block-status>{copied ? copiedLabel : ""}</span>
{/snippet}

<div
    class={cn("code-block relative bg-surface-1 border border-border rounded-control overflow-hidden", className)}
    {...domProps}
>
    {#if compact}
        {#if showCopyButton}
            <!-- end, not right: the corner follows the text direction. The
            block's own fill, so a line longer than the block is cut off at
            the button and is not drawn through its icon. Full height less the
            2px of the focus ring of the scrolling block; the block has a clear
            2px edge at the end, so no text shows in that strip either. -->
            <div class="absolute inset-y-0.5 end-0.5 bg-surface-1">
                {@render copyControl()}
            </div>
        {/if}
    {:else}
        <div
            class="flex items-center justify-between px-4 py-2 bg-surface-2 border-b border-border"
        >
            <div class="flex items-center gap-2" aria-hidden="true">
                <div class="w-3 h-3 rounded-full bg-error"></div>
                <div class="w-3 h-3 rounded-full bg-warning"></div>
                <div class="w-3 h-3 rounded-full bg-success"></div>
            </div>
            {#if showCopyButton}
                {@render copyControl()}
            {/if}
        </div>
    {/if}

    <!-- A line longer than the block scrolls sideways; while one does, the
    block is a Tab stop so the arrow keys can scroll it (scrollFocus). -->
    <pre {@attach scrollFocus} class={cn("focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring overflow-x-auto text-sm text-base-900 leading-relaxed", compact ? (showCopyButton ? "min-h-10 pointer-coarse:min-h-12 py-2 ps-3 pe-12 border-e-2 border-transparent" : "py-2 px-3") : "p-4")}><code
            class="language-{language}"
            >{#if trustHtml}{@html code}{:else}{code}{/if}</code
        ></pre>
</div>

<style>
    /* The token's default is this same stack. It is repeated as the fallback
       because Tailwind only emits theme variables it sees used, and it does
       not read a component's scoped styles. */
    .code-block {
        font-family: var(--font-family-mono, "Monaco", "Menlo", "Ubuntu Mono", monospace);
    }

    :global(.language-svelte .token.tag),
    :global(.language-html .token.tag) {
        color: var(--color-error-text);
    }

    :global(.language-svelte .token.attr-name),
    :global(.language-html .token.attr-name) {
        color: var(--color-success-text);
    }

    :global(.language-svelte .token.attr-value),
    :global(.language-html .token.attr-value) {
        color: var(--color-warning-text);
    }

    :global(.language-javascript .token.keyword),
    :global(.language-typescript .token.keyword) {
        color: var(--color-info-text);
    }

    :global(.language-javascript .token.string),
    :global(.language-typescript .token.string) {
        color: var(--color-warning-text);
    }

    :global(.language-javascript .token.function),
    :global(.language-typescript .token.function) {
        color: var(--color-success-text);
    }
</style>
