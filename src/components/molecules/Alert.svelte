<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { DEFAULT_ALERT_TEXTS, zabiStringsFor } from "../util/zabi-strings.js";
    import Check from "@lucide/svelte/icons/check";
    import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
    import X from "@lucide/svelte/icons/x";
    import Info from "@lucide/svelte/icons/info";
    import Zap from "@lucide/svelte/icons/zap";
    import type { HTMLAttributes } from "svelte/elements";
    import type { ExtendedSemanticVariant } from "../types/variants.js";
    import { cn } from "../util/cn.js";
    import { TOUCH_HIT_AREA } from "../util/touch-target.js";
    /** The shared variants plus the theme's brand tint, which only an alert has. */
    type AlertVariant = ExtendedSemanticVariant | "brand";
    type AlertVisualVariant = Exclude<AlertVariant, "default">;

    /**
     * Other attributes (`data-*`, `id`, `aria-*`, ...) land on the host
     * element, after the alert's own, so an `aria-live` or a `role` given
     * here wins. `title` is the heading and `onclick` the dismiss handler,
     * not the HTML attributes of those names.
     */
    type Props = Omit<HTMLAttributes<HTMLDivElement>, "title" | "class" | "onclick" | "children"> & {
        variant?: AlertVariant;
        title?: string;
        message?: string;
        closable?: boolean;
        /** Accessible name of the dismiss button a `closable` alert has. */
        closeLabel?: string;
        /** Visible state; `closable` dismiss sets it to `false`. Supports `bind:open`. */
        open?: boolean;
        /** Shrink to content instead of filling the container. */
        inline?: boolean;
        /**
         * Whether the alert is a live region of its own: `role` (`status`
         * for info, success and brand, else `alert`) and `aria-atomic`.
         * `false` leaves both off, for a page that already speaks the same
         * words from a region of its own that was there before the alert
         * (a region added with its text is often not read), so they are not
         * said twice. A `role` given here still wins. Default `true`.
         *
         * `"always"` keeps the region in the page while the alert is closed,
         * empty and out of the flow, so the words are put into a region that
         * is already there. Use it for an alert that opens in answer to
         * something, such as a failed save: leave the component in the page
         * and set `open`, not an `{#if}` around it. The region is an element
         * around the alert, and has the `role`, `aria-live` and name given
         * here; `class` and the rest stay on the alert inside it.
         * Keep `variant` as it will be while the alert is closed, since it
         * decides the region's role. For words that are only read out, and
         * not drawn at all, call `announce`.
         */
        live?: boolean | "always";
        /**
         * Draws the tinted edge. `false` makes it transparent and keeps the
         * 1px, so the box is the same size either way. The width itself
         * follows `--zabi-alert-border-width`, which is read through a
         * fallback and declared nowhere: an app (or any ancestor) sets it to
         * `0px` once and every alert under it has no edge, with no prop on
         * each. Default `true`, the edge an alert always had.
         */
        bordered?: boolean;
        class?: string;
        onclick?: (event: Event) => void;
    };

    let {
        variant = "info",
        title = "",
        message = "",
        closable = false,
        closeLabel: closeLabelGiven,
        open = $bindable<Exclude<Props["open"], undefined>>(),
        inline = false,
        live = true,
        bordered = true,
        class: classProp = "",
        onclick,
        children,
        ...restProps
    }: Props & { children?: any } = $props();

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("Alert", restProps));

    /** Each text: the prop, else the app-wide word from a `ZabiStringsProvider` above this one, else English. */
    const provided = zabiStringsFor("alert");
    const closeLabel = $derived(closeLabelGiven ?? provided()?.closeLabel ?? DEFAULT_ALERT_TEXTS.closeLabel);

    /** `live="always"`: what makes the region goes on the element that stays, the rest on the alert. */
    const regionKept = $derived(live === "always");
    const boxProps = $derived.by(() => {
        if (!regionKept) return domProps;
        const { role: _role, "aria-live": _live, "aria-atomic": _atomic, "aria-relevant": _relevant, "aria-label": _label, "aria-labelledby": _labelledby, ...rest } = domProps;
        return rest;
    });

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (open === undefined) open = true;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    function handleDismiss(event: MouseEvent) {
        open = false;
        if (onclick) {
            onclick(event);
        }
    }

    const visualVariant = $derived<AlertVisualVariant>(
        variant === "default" ? "info" : variant,
    );

    /**
     * A tinted fill plus a tinted edge, not a bare 1px outline on a
     * transparent ground — an outline-only alert on a light page barely
     * registers, and the pale warning and citron borders were close to
     * invisible. The icon carries the family colour at its `-text` step.
     */
    let alertClasses = $derived({
        info: "bg-info-subtle border-info-border text-info-text",
        success: "bg-success-subtle border-success-border text-success-text",
        // Roles an app can set with `--set`, declared nowhere (the library's own
        // warning tokens when unset): `--color-alert-warning-subtle` (fill),
        // `-border`, `-text` (the icon); `-title` and `-body` are below.
        warning:
            "bg-(color:--color-alert-warning-subtle,var(--color-warning-subtle)) border-(color:--color-alert-warning-border,var(--color-warning-border)) text-(color:--color-alert-warning-text,var(--color-warning-text))",
        error: "bg-error-subtle border-error-border text-error-text",
        neutral: "bg-neutral-subtle border-neutral-border text-neutral-text",
        energetic:
            "bg-energetic-subtle border-energetic-border text-energetic-text",
        // The primary brand tint. The accent is the link role, guarded on
        // this fill (as Badge's brand label is); read from the token, not
        // `text-link`, which darkens on hover and an alert is not a link.
        brand: "bg-action-primary-subtle border-action-primary-border text-(color:--color-link)",
    });

    // The title and the message are the headline and body inks; a warning's
    // can be set apart (`--color-alert-warning-title`, `--color-alert-warning-body`).
    let titleClass = $derived(
        visualVariant === "warning"
            ? "text-(color:--color-alert-warning-title,var(--color-headline))"
            : "text-headline",
    );
    let bodyClass = $derived(
        visualVariant === "warning"
            ? "text-(color:--color-alert-warning-body,var(--color-body))"
            : "text-body",
    );

    let alertRole = $derived(
        variant === "success" || variant === "info" || variant === "brand"
            ? "status"
            : "alert",
    );
</script>

{#snippet icon()}
    {#if visualVariant === "info"}
        <Info size={20} strokeWidth={2.5} aria-hidden="true" />
    {:else if visualVariant === "success"}
        <Check size={20} strokeWidth={2.5} aria-hidden="true" />
    {:else if visualVariant === "warning"}
        <TriangleAlert size={20} strokeWidth={2.5} aria-hidden="true" />
    {:else if visualVariant === "error"}
        <X size={20} strokeWidth={2.5} aria-hidden="true" />
    {:else if visualVariant === "neutral" || visualVariant === "brand"}
        <Info size={20} strokeWidth={2.5} aria-hidden="true" />
    {:else}
        <Zap size={20} strokeWidth={2.5} aria-hidden="true" />
    {/if}
{/snippet}

{#snippet box()}
<div
    class={cn(
        'relative rounded-container p-4 border-[length:var(--zabi-alert-border-width,1px)]',
        inline ? 'inline-block' : 'block w-full',
        alertClasses[visualVariant],
        !bordered && 'border-transparent',
        'transition-colors duration-(--duration-base) motion-reduce:transition-none',
        classProp,
    )}
    role={live && !regionKept ? alertRole : undefined}
    aria-atomic={live && !regionKept ? "true" : undefined}
    {...boxProps}
>
    {#if closable}
        <!-- At the end edge (`end-2`), so it is on the left in a right-to-left
        layout, and the text keeps clear of it on that side (`pe-8`).
        Nested corners: 0.5rem (`end-2 top-2`) and the 1px border inside
        the alert's corner, so the radius is the alert's less that gap. -->
        <button
            onclick={handleDismiss}
            class="absolute end-2 top-2 z-10 flex size-6 cursor-pointer items-center justify-center rounded-[calc(var(--radius-container)-0.5rem-var(--zabi-alert-border-width,1px))] text-description transition-colors duration-(--duration-base) hover:bg-surface-hover hover:text-body active:bg-surface-active motion-reduce:transition-none focus-ring focus-ring--muted {TOUCH_HIT_AREA}"
            aria-label={closeLabel}
            type="button"
        >
            <X size={16} aria-hidden="true" />
        </button>
    {/if}

    <div class="flex items-start gap-3 {closable ? 'pe-8' : ''}">
        <div class="shrink-0 mt-0.5">
            {@render icon()}
        </div>

        <div class="flex-1 min-w-0">
            {#if title}
                <h4 class="font-semibold text-sm mb-1 [overflow-wrap:anywhere] {titleClass}">
                    {title}
                </h4>
            {/if}
            {#if message}
                <p class="text-sm leading-relaxed [overflow-wrap:anywhere] {bodyClass}">
                    {message}
                </p>
            {/if}
            {@render children?.()}
        </div>
    </div>
</div>
{/snippet}

{#if regionKept}
    <!-- Out of the flow while it is empty, so a gap between siblings is not
    counted for it. Never `hidden`: a hidden region is not a region. -->
    <div
        class={open ? (inline ? "inline-block" : "block w-full") : "absolute"}
        role={domProps.role ?? alertRole}
        aria-live={domProps["aria-live"]}
        aria-atomic={domProps["aria-atomic"] ?? "true"}
        aria-relevant={domProps["aria-relevant"]}
        aria-label={domProps["aria-label"]}
        aria-labelledby={domProps["aria-labelledby"]}
        data-alert-region
    >
        {#if open}{@render box()}{/if}
    </div>
{:else if open}
    {@render box()}
{/if}
