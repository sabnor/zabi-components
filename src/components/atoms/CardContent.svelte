<script lang="ts">
    import type { Snippet } from "svelte";
    import { cn } from "../util/cn.js";

    interface Props {
        image?: string;
        imageAlt?: string;
        class?: string;
        children?: Snippet;
    }

    let {
        image = "",
        imageAlt = "",
        class: classAttr = "",
        children,
        ...restProps
    }: Props = $props();

    const className = $derived(cn(classAttr));
</script>

<div class={className} {...restProps}>
    {#if image}
        <img
            src={image}
            alt={imageAlt}
            class="w-full h-48 object-cover rounded-control mb-4"
        />
    {/if}
    {#if children}
        {@render children()}
    {/if}
</div>
