<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import type { Snippet } from "svelte";
    import { getContext } from "svelte";
    import { cn } from "../util/cn.js";
    import {
        NAVIGATION_MENU_CONTEXT_KEY,
        type NavigationMenuContextValue,
    } from "./navigation-menu-context.js";

    interface Props {
        value?: string;
        class?: string;
        children?: Snippet;
    }

    let {
        value = "",
        class: className = "",
        children,
        ...restProps
    }: Props = $props();

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("NavigationMenuItem", restProps));

    const context = getContext<NavigationMenuContextValue>(
        NAVIGATION_MENU_CONTEXT_KEY,
    );

    const isActive = $derived(context?.activeItem === value);
</script>

<li
    class={cn("relative", className)}
    data-navigation-menu-item
    data-active={isActive}
    {...domProps}
>
    {@render children?.()}
</li>
