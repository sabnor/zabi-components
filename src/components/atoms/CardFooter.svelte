<script lang="ts">
    import type { Snippet } from "svelte";
    import { cn } from "../util/cn.js";

    interface Props {
        class?: string;
        children?: Snippet;
    }

    let {
        class: classAttr = "",
        children,
        ...restProps
    }: Props = $props();

    const className = $derived(cn(classAttr));
</script>

<footer
    class={cn("flex items-center p-6 pt-0", className)}
    {...restProps}
>
    {#if children}
        {@render children()}
    {/if}
</footer>

