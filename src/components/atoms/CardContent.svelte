<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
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

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("CardContent", restProps));

    const className = $derived(cn(classAttr));
</script>

<div class={className} {...domProps}>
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
