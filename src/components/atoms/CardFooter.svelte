<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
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

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("CardFooter", restProps));

</script>

<!-- `role="none"`: a `<footer>` that is not inside `main` or a sectioning
element is the page's contentinfo landmark, and a card's footer never is.
That is where the footer of a Modal ends up, since the dialog is moved to `<body>`. -->
<footer
    class={cn("flex items-center p-6 pt-0", className)}
    role="none"
    {...domProps}
>
    {#if children}
        {@render children()}
    {/if}
</footer>

