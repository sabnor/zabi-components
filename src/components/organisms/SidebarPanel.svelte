<script lang="ts">
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import Input from "../atoms/Input.svelte";
    import Badge from "../atoms/Badge.svelte";
    import Search from "@lucide/svelte/icons/search";
    import X from "@lucide/svelte/icons/x";
    import type { Component } from "svelte";
    import { cn } from "../util/cn.js";
    import { cutTitle } from "../util/cut-title.js";

    export interface SidebarPanelItem {
        id: string;
        label: string;
        icon?: Component<{ size?: number; class?: string }>;
        description?: string;
        badgeText?: string;
    }

    interface Props {
        class?: string;
        /** @deprecated use `class`. */
        className?: string;
        widthClass?: string;
        /** Both values draw the same flat card now (D127); the prop stays so existing usage compiles. */
        variant?: "plain" | "elevated";
        "aria-label"?: string;
        /** @deprecated Use `aria-label`. Removed in the next major. */
        ariaLabel?: string;
        title?: string;
        subtitle?: string;
        showSearch?: boolean;
        searchPlaceholder?: string;
        searchValue?: string;
        items?: SidebarPanelItem[];
        selectedItemId?: string;
        emptyStateTitle?: string;
        emptyStateDescription?: string;
        emptyStateActionLabel?: string;
        selectLabel?: string;
        closeLabel?: string;
        onselect?: (item: SidebarPanelItem) => void;
        /** @deprecated Use `onselect`. Removed in the next major. */
        onSelect?: (item: SidebarPanelItem) => void;
        onclose?: () => void;
        /** @deprecated Use `onclose`. Removed in the next major. */
        onClose?: () => void;
        onemptystateaction?: () => void;
        /** @deprecated Use `onemptystateaction`. Removed in the next major. */
        onEmptyStateAction?: () => void;
    }

    let {
        class: classAttr = "",
        className: legacyClass = "",
        widthClass = "w-80",
        variant = "elevated",
        ariaLabel: ariaLabelGiven,
        "aria-label": ariaLabelAttr,
        title = "Items",
        subtitle = "Choose an item to continue",
        showSearch = true,
        searchPlaceholder: searchPlaceholderGiven,
        searchValue = $bindable<Exclude<Props["searchValue"], undefined>>(),
        items = [],
        selectedItemId = $bindable<Exclude<Props["selectedItemId"], undefined>>(),
        emptyStateTitle = "No matches",
        emptyStateDescription = "Try a different keyword.",
        emptyStateActionLabel = "",
        selectLabel = "Select item",
        closeLabel = "Close panel",
        onSelect: onSelectDeprecated,
        onselect,
        onClose: onCloseDeprecated,
        onclose,
        onEmptyStateAction: onEmptyStateActionDeprecated,
        onemptystateaction,
        ...restProps
    }: Props = $props();

    // `aria-label` is the name going forward; `ariaLabel` is the older prop the code below reads.
    // An empty name is no name: it falls through to the next, and last to the default.
    const ariaLabel = $derived(ariaLabelAttr || ariaLabelGiven || "Picker panel");

    // The lowercase names are the props going forward; the code below reads the older ones.
    const onSelect = $derived(onselect ?? onSelectDeprecated);
    const onClose = $derived(onclose ?? onCloseDeprecated);
    const onEmptyStateAction = $derived(onemptystateaction ?? onEmptyStateActionDeprecated);

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (searchValue === undefined) searchValue = "";
        if (selectedItemId === undefined) selectedItemId = "";
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /** Words many components share: a `ZabiStringsProvider` above this one may give them; else English. */
    const common = zabiCommonStrings();
    const searchPlaceholder = $derived(searchPlaceholderGiven ?? common().search);

    /** `class` is the public prop; `className` is a deprecated alias.
     * Both are merged here so existing call sites keep working. */
    const className = $derived(cn(`${classAttr} ${legacyClass}`));

    const normalizedSearchTerm = $derived(searchValue.trim().toLowerCase());
    const filteredItems = $derived(
        normalizedSearchTerm
            ? items.filter((item) =>
                  item.label.toLowerCase().includes(normalizedSearchTerm),
              )
            : items,
    );

    const containerClasses = $derived.by(() => {
        const resolvedWidthClass = widthClass.trim() || "w-80";
        const shell = "rounded-container border border-border bg-card text-headline";
        return cn(`${resolvedWidthClass} shrink-0 p-5 ${shell} ${className}`);
    });

    function getItemClasses(itemId: string): string {
        const isActive = selectedItemId === itemId;
        const baseClasses =
            "focus-ring focus-ring--nav w-full cursor-pointer min-h-9 pointer-coarse:min-h-11 rounded-control px-3 py-2 text-left transition-colors duration-(--duration-base) ease-standard";
        if (isActive) {
            // The fill is dropped in forced colours; an outline is drawn
            // there, so the selected item keeps a shape of its own.
            return `${baseClasses} bg-nav-menu-active text-nav-menu-item-active forced-colors:outline-solid forced-colors:outline-2 forced-colors:-outline-offset-2`;
        }
        return `${baseClasses} text-nav-menu-item hover:bg-nav-menu-hover hover:text-nav-menu-item-hover active:bg-surface-active`;
    }

    function handleSelect(item: SidebarPanelItem): void {
        selectedItemId = item.id;
        if (onSelect) {
            onSelect(item);
        }
    }

    function handleClose(): void {
        if (onClose) {
            onClose();
        }
    }

    function handleEmptyStateAction(): void {
        if (onEmptyStateAction) {
            onEmptyStateAction();
        }
    }
</script>

<aside class={containerClasses} aria-label={ariaLabel} {...restProps}>
    <div class="mb-5 flex items-start justify-between gap-3">
        <div class="min-w-0 pr-1">
            <h3 class="truncate text-base font-semibold tracking-tight text-headline" {@attach cutTitle}>
                {title}
            </h3>
            <p class="mt-0.5 text-sm leading-relaxed text-description">{subtitle}</p>
        </div>
        <button
            type="button"
            class="-mr-0.5 -mt-0.5 inline-flex size-9 pointer-coarse:min-h-11 pointer-coarse:min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-control text-nav-menu-item transition-colors hover:bg-nav-menu-hover hover:text-nav-menu-item-hover active:bg-nav-menu-active focus-ring focus-ring--nav"
            aria-label={closeLabel}
            onclick={handleClose}
        >
            <X size={18} />
        </button>
    </div>

    {#if showSearch}
        <div class="relative mb-5">
            <span
                class="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-description"
                aria-hidden="true"
            >
                <Search size={17} />
            </span>
            <Input
                type="search"
                bind:value={searchValue}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                class="w-full min-w-0 min-h-9 pointer-coarse:min-h-11 rounded-container border-transparent !bg-transparent py-2 pl-10 text-sm ring-1 ring-input-border hover:!bg-nav-menu-hover focus:!bg-transparent focus-ring focus-ring--nav"
            />
        </div>
    {/if}

    {#if filteredItems.length > 0}
        <ul class="space-y-1" role="listbox" aria-label={selectLabel}>
            {#each filteredItems as item (item.id)}
                <li role="presentation">
                    <button
                        type="button"
                        role="option"
                        class={getItemClasses(item.id)}
                        onclick={() => handleSelect(item)}
                        aria-selected={selectedItemId === item.id}
                    >
                        <span class="flex items-center justify-between gap-3">
                            <span class="flex min-w-0 items-start gap-3">
                                {#if item.icon}
                                    {@const Icon = item.icon}
                                    <span
                                        class="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center text-current"
                                        aria-hidden="true"
                                    >
                                        <Icon size={20} />
                                    </span>
                                {/if}
                                <span class="min-w-0">
                                    <span
                                        class={cn("block truncate text-sm text-current", selectedItemId === item.id ? "font-semibold" : "font-medium")} {@attach cutTitle}
                                    >
                                        {item.label}
                                    </span>
                                    {#if item.description}
                                        <span
                                            class="mt-0.5 block truncate text-xs text-description" {@attach cutTitle}
                                        >
                                            {item.description}
                                        </span>
                                    {/if}
                                </span>
                            </span>
                            {#if item.badgeText}
                                <Badge text={item.badgeText} size="sm" />
                            {/if}
                        </span>
                    </button>
                </li>
            {/each}
        </ul>
    {:else}
        <div
            class="rounded-container border border-dashed border-border bg-transparent px-4 py-4"
        >
            <h4 class="text-sm font-semibold text-headline">{emptyStateTitle}</h4>
            <p class="mt-1 text-sm leading-relaxed text-description">{emptyStateDescription}</p>
            {#if emptyStateActionLabel.trim() && onEmptyStateAction}
                <button
                    type="button"
                    class="mt-3 inline-flex min-h-9 pointer-coarse:min-h-11 cursor-pointer items-center rounded-control bg-action-primary px-3 py-2 text-sm font-medium text-action-primary transition-colors hover:bg-action-primary-hover focus-ring focus-ring--nav"
                    onclick={handleEmptyStateAction}
                >
                    {emptyStateActionLabel.trim()}
                </button>
            {/if}
        </div>
    {/if}
</aside>
