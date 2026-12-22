<script lang="ts">
    import type { Snippet } from "svelte";
    import { cn } from "../util/cn.js";

    interface Props {
        class?: string;
        children?: Snippet;
    }

    let {
        class: className = "",
        children,
        ...restProps
    }: Props = $props();

</script>

<footer
    class={cn("flex items-center p-6 pt-0", className)}
    {...restProps}
>
    {#if children}
        {@render children()}
    {/if}
</footer>

