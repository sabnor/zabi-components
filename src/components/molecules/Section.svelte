<script lang="ts">
    import type { Snippet } from "svelte";
    import type { SizeVariant } from "../types/variants.js";
    import Heading from "../atoms/Heading.svelte";
    import { cn } from "../util/cn.js";

    interface Props {
        title?: string;
        description?: string;
        /** Title heading level (1–6). */
        headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
        size?: SizeVariant;
        maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full" | "none";
        background?: "default" | "muted" | "accent" | "transparent";
        /**
         * Vertical padding of the section; the horizontal gutter stays.
         * `"none"` removes only the vertical padding. `"flush"` removes the
         * vertical and the horizontal padding, for a parent that owns the gutter.
         */
        padding?: "none" | "flush" | "sm" | "md" | "lg" | "xl";
        centered?: boolean;
        class?: string;
        /** @deprecated use `class`. */
        className?: string;
        children?: Snippet;
    }

    let {
        title = "",
        description = "",
        headingLevel = 2,
        size = "md",
        maxWidth = "xl",
        background = "default",
        padding = "lg",
        centered = false,
        class: classAttr = "",
        className: legacyClass = "",
        children,
        ...restProps
    }: Props = $props();

    /** `class` is the public prop; `className` is a deprecated alias.
     * Both are merged here so existing call sites keep working. */
    const className = $derived(cn(`${classAttr} ${legacyClass}`));

    const sizeClasses = $derived.by(() => {
        switch (size) {
            case "sm":
                return "text-sm";
            case "lg":
                return "text-lg";
            default:
                return "text-base";
        }
    });

    const maxWidthClasses = $derived.by(() => {
        switch (maxWidth) {
            case "sm":
                return "max-w-screen-sm";
            case "md":
                return "max-w-screen-md";
            case "lg":
                return "max-w-screen-lg";
            case "xl":
                return "max-w-screen-xl";
            case "2xl":
                return "max-w-screen-2xl";
            case "full":
                return "max-w-full";
            case "none":
                return "";
            default:
                return "max-w-screen-xl";
        }
    });

    const backgroundClasses = $derived.by(() => {
        switch (background) {
            case "muted":
                return "bg-base-50";
            case "accent":
                return "bg-brand-50";
            case "transparent":
                return "bg-transparent";
            default:
                return "bg-background";
        }
    });

    const paddingClasses = $derived.by(() => {
        switch (padding) {
            case "none":
            case "flush":
                return "";
            case "sm":
                return "py-8 sm:py-12";
            case "md":
                return "py-12 sm:py-16";
            case "lg":
                return "py-16 sm:py-24";
            case "xl":
                return "py-24 sm:py-32";
            default:
                return "py-16 sm:py-24";
        }
    });

    const containerClasses = $derived.by(() => {
        const base = "w-full";
        const maxWidthClass = maxWidthClasses;
        const centeredClass = centered ? "mx-auto" : "";
        return cn(`${base} ${maxWidthClass} ${centeredClass}`);
    });

    const contentClasses = $derived.by(() => {
        // Only "flush" drops the gutter; "none" is vertical-only, as it was in 9.0.
        const base = padding === "flush" ? "" : "px-4 sm:px-6 lg:px-8";
        const centeredClass = centered ? "text-center" : "";
        return cn(`${base} ${centeredClass}`);
    });
</script>

<section
    class="section {backgroundClasses} {paddingClasses} {className}"
    {...restProps}
>
    <div class={containerClasses}>
        <div class={contentClasses}>
            {#if title}
                <div class="mb-6 {centered ? 'mx-auto' : ''}">
                    <Heading level={headingLevel} text={title} />
                    {#if description}
                        <p
                            class="mt-4 {sizeClasses} text-description {centered
                                ? 'mx-auto'
                                : ''}"
                        >
                            {description}
                        </p>
                    {/if}
                </div>
            {/if}

            {#if children}
                <div class="section-content {centered ? 'mx-auto' : ''}">
                    {@render children()}
                </div>
            {/if}
        </div>
    </div>
</section>

<style>
    .section {
        position: relative;
        width: 100%;
    }

    .section-content {
        width: 100%;
    }
</style>
