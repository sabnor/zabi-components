<script lang="ts">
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
        class: classAttr = "",
        children,
        ...restProps
    }: Props = $props();

    const className = $derived(cn(classAttr));

    const context = getContext<NavigationMenuContextValue>(
        NAVIGATION_MENU_CONTEXT_KEY,
    );

    const isActive = $derived(context?.activeItem === value);
</script>

<li
    class={cn("relative", className)}
    data-navigation-menu-item
    data-active={isActive}
    {...restProps}
>
    {@render children?.()}
</li>
