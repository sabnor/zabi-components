<script lang="ts">
    import type { Snippet } from "svelte";
    import { getContext } from "svelte";
    import { cn } from "../util/cn.js";
    import {
        NAVIGATION_MENU_CONTEXT_KEY,
        navigationMenuPanelId,
        type NavigationMenuContextValue,
    } from "./navigation-menu-context.js";

    interface Props {
        value?: string;
        class?: string;
        /** @deprecated use `class`. */
        className?: string;
        children?: Snippet;
    }

    let {
        value = "",
        class: classAttr = "",
        className: legacyClass = "",
        children,
        ...restProps
    }: Props = $props();

    /** `class` is the public prop; `className` is a deprecated alias.
     * Both are merged here so existing call sites keep working. */
    const className = $derived(cn(`${classAttr} ${legacyClass}`));

    const context = getContext<NavigationMenuContextValue>(
        NAVIGATION_MENU_CONTEXT_KEY,
    );

    const isActive = $derived(context?.activeItem === value);

    const panelId = $derived(
        context
            ? navigationMenuPanelId(context.menuInstanceId, value)
            : "",
    );

    function handleClick() {
        if (context) {
            if (isActive) {
                context.setActiveItem(null);
            } else {
                context.setActiveItem(value);
            }
        }
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleClick();
        } else if (event.key === "Escape" && isActive) {
            event.preventDefault();
            context?.setActiveItem(null);
        } else if (event.key === "ArrowDown" && !isActive) {
            event.preventDefault();
            handleClick();
        }
    }
</script>

<button
    type="button"
    class={cn(
        "focus-ring focus-ring--nav inline-flex cursor-pointer items-center justify-center gap-2 rounded-control bg-transparent px-4 py-2 pointer-coarse:py-3 text-sm font-medium transition-colors duration-(--duration-base) outline-none",
        isActive
            ? "bg-nav-menu-active text-nav-menu-item-active"
            : "text-nav-menu-item hover:bg-nav-menu-hover hover:text-nav-menu-item-hover active:bg-nav-menu-active",
        className,
    )}
    aria-expanded={isActive ? 'true' : 'false'}
    aria-controls={panelId || undefined}
    onclick={handleClick}
    onkeydown={handleKeydown}
    data-navigation-menu-trigger
    data-active={isActive}
    {...restProps}
>
    {@render children?.()}
    <svg
        class="ml-1 h-4 w-4 transition-transform {isActive ? 'rotate-180' : ''}"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
    >
        <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
        />
    </svg>
</button>
