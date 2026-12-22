<script lang="ts">
    import Badge from "./Badge.svelte";
    import type { ExtendedSemanticVariant } from "../types/variants.js";

    import { cn } from "../util/cn.js";

    import { cutTitle } from "../util/cut-title.js";
    interface Props {
        title: string;
        description: string;
        href?: string;
        onclick?: (event: MouseEvent) => void | Promise<void>;
        disabled?: boolean;
        loading?: boolean;
        badgeText?: string;
        badgeVariant?: ExtendedSemanticVariant;
        /** Overrides the default accessible name for the clickable region. */
        "aria-label"?: string;
        /** @deprecated Use `aria-label`. Removed in the next major. */
        ariaLabel?: string;
        class?: string;
        /** @deprecated use `class`. */
        className?: string;
        target?: HTMLAnchorElement["target"];
        rel?: string;
    }

    let {
        title,
        description,
        href,
        onclick,
        disabled = false,
        loading = false,
        badgeText,
        badgeVariant = "neutral",
        ariaLabel: ariaLabelGiven,
        "aria-label": ariaLabelAttr,
        class: classAttr = "",
        className: legacyClass = "",
        target,
        rel,
        ...restProps
    }: Props = $props();

    // `aria-label` is the name going forward; `ariaLabel` is the older prop the code below reads.
    const ariaLabel = $derived(ariaLabelAttr ?? ariaLabelGiven);

    /** `class` is the public prop; `className` is a deprecated alias.
     * Both are merged here so existing call sites keep working. */
    const className = $derived(`${classAttr} ${legacyClass}`.trim());

    const isDisabled = $derived(disabled || loading);

    const computedAriaLabel = $derived(
        ariaLabel ?? (href ? `Open ${title}` : title),
    );

    const baseClasses =
        "group focus-ring focus-ring--muted block rounded-container border border-border bg-card p-6 text-left transition-colors duration-(--duration-base)";

    /**
     * The hover and pressed tints are translucent, so they are drawn as a
     * background image over the card fill rather than in place of it: swapping
     * `bg-card` for a tint would let the page show through the panel. (A
     * `hover:bg-*` beside `bg-card` also never applies; see THEMING.md, state
     * variants.)
     */
    const interactiveClasses =
        "cursor-pointer bg-linear-to-b from-transparent to-transparent hover:border-border-medium hover:from-surface-hover hover:to-surface-hover active:scale-[0.99] active:from-surface-active active:to-surface-active";

    const disabledClasses = "opacity-50 cursor-not-allowed pointer-events-none";

    const panelClasses = $derived(
        cn(baseClasses, isDisabled ? disabledClasses : interactiveClasses, className),
    );


    function handleKeydown(event: KeyboardEvent) {
        if (isDisabled) return;
        if (!href && onclick && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            onclick(event as unknown as MouseEvent);
        }
    }
</script>

{#snippet body()}
    <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
            <h3
                class="truncate text-lg font-semibold text-headline transition-colors group-hover:text-headline/90" {@attach cutTitle}
            >
                {title}
            </h3>
            <p class="mt-3 line-clamp-2 text-description" {@attach cutTitle}>{description}</p>
        </div>
        <div class="flex shrink-0 items-center gap-3">
            {#if badgeText}
                <Badge variant={badgeVariant} text={badgeText} />
            {/if}
            {#if loading}
                <span
                    class="inline-block size-5 shrink-0 animate-spin rounded-full border-2 border-description border-t-transparent opacity-70 motion-reduce:animate-pulse"
                    aria-hidden="true"
                ></span>
            {/if}
        </div>
    </div>
{/snippet}

{#if href}
    <a
        class={panelClasses}
        href={isDisabled ? undefined : href}
        aria-label={computedAriaLabel}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-busy={loading ? "true" : undefined}
        tabindex={isDisabled ? -1 : undefined}
        target={target}
        rel={rel}
        {...restProps}
    >
        {@render body()}
    </a>
{:else}
    <button
        type="button"
        class={panelClasses}
        aria-label={computedAriaLabel}
        aria-busy={loading ? "true" : undefined}
        disabled={isDisabled}
        onclick={onclick}
        onkeydown={handleKeydown}
        {...restProps}
    >
        {@render body()}
    </button>
{/if}
