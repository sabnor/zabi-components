<script lang="ts">
    import Badge from "../atoms/Badge.svelte";
    import Heading from "../atoms/Heading.svelte";
    import type { ComponentCategory } from "../types/page.types";
    import { cn } from "../util/cn.js";

    interface Props {
        /** Extra classes for the host element. */
        class?: string;
        title: string;
        description: string;
        category: ComponentCategory;
        variantsStates?: string[];
    }

    let {
        class: className = "",
        title,
        description,
        category,
        variantsStates,
        ...restProps
    }: Props = $props();
</script>

<header class={cn("space-y-4", className)} {...restProps}>
    <div class="space-y-2">
        <!-- Breaks a word wider than the screen, instead of making the page wider. -->
        <Heading level={1} text={title} class="wrap-break-word" />
        <p class="text-lg whitespace-pre-line text-description">{description}</p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
        <Badge variant="info" text={category} />
        {#if variantsStates?.length}
            <Badge variant="info" text="{variantsStates.length} variants" />
        {/if}
    </div>

    {#if variantsStates?.length}
        <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-medium text-headline">
                Variants / states:
            </span>
            {#each variantsStates as v (v)}
                <span class="rounded-control bg-neutral-subtle px-2 py-1 text-xs text-headline">
                    {v}
                </span>
            {/each}
        </div>
    {/if}
</header>
