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

<!-- `role="none"`: a `<footer>` that is not inside `main` or a sectioning
element is the page's contentinfo landmark, and a card's footer never is.
That is where the footer of a Modal ends up, since the dialog is moved to `<body>`. -->
<footer
    class={cn("flex items-center p-6 pt-0", className)}
    role="none"
    {...restProps}
>
    {#if children}
        {@render children()}
    {/if}
</footer>

