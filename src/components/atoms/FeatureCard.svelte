<script lang="ts">
    import type { Component, Snippet } from "svelte";
    import { cn } from "../util/cn.js";

    interface Props {
        title: string;
        description?: string;
        icon?: Component<{ size?: number; class?: string }>;
        children?: Snippet;
        class?: string;
    }

    let {
        title,
        description,
        icon: Icon,
        children,
        class: className = "",
    }: Props = $props();
</script>

<article
    class={cn("flex flex-col gap-3 p-6 rounded-container bg-surface-1 border border-border transition-colors duration-(--duration-moderate) hover:border-border-medium", className)}
>
    {#if Icon}
        <span
            class="inline-flex items-center justify-center w-10 h-10 rounded-control bg-brand-50 text-brand-600"
            aria-hidden="true"
        >
            <Icon size={20} />
        </span>
    {/if}

    <div class="flex flex-col gap-2">
        <h3 class="text-base font-semibold leading-snug text-headline">
            {title}
        </h3>
        {#if description}
            <p class="text-sm leading-relaxed text-description">
                {description}
            </p>
        {/if}
    </div>

    {#if children}
        <div class="mt-2">
            {@render children()}
        </div>
    {/if}
</article>
