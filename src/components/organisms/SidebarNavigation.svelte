<script lang="ts">
    import { createOpenAlias } from "../util/open-alias.js";
    import { cutTitle } from "../util/cut-title.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor, zabiCommonStrings } from "../util/zabi-strings.js";
    import Badge from "../atoms/Badge.svelte";
    import Button from "../atoms/Button.svelte";
    import IconButton from "../atoms/IconButton.svelte";
    import Input from "../atoms/Input.svelte";
    import SidebarBrandHeader from "../molecules/SidebarBrandHeader.svelte";
    import SidebarFooter from "../molecules/SidebarFooter.svelte";
    import SidebarNavSection from "../molecules/SidebarNavSection.svelte";
    import Tooltip from "../atoms/Tooltip.svelte";
    import SidebarShell from "./SidebarShell.svelte";
    import type {
        SidebarDrawerCloseReason,
        SidebarTriggerContext,
    } from "./SidebarShell.svelte";
    import Command from "@lucide/svelte/icons/command";
    import Search from "@lucide/svelte/icons/search";
    import type { Snippet } from "svelte";
    import type { Component } from "svelte";
    import type { ButtonVariant, SizeVariant } from "../types/variants.js";
    import {
        DEFAULT_SIDEBAR_NAVIGATION_STRINGS,
        type SidebarNavigationItem as SidebarNavigationRow,
        type SidebarNavigationStrings,
    } from "../util/sidebar.js";

    /** The type of one row. It lives in `util/sidebar.ts`, so the package can export it. */
    export type SidebarNavigationItem = SidebarNavigationRow;


    interface NavSectionGroup {
        sectionLabel: string | null;
        items: SidebarNavigationItem[];
    }

    interface Props {
        mode?: "expanded" | "collapsed";
        layout?: "rail" | "card";
        items?: SidebarNavigationItem[];
        currentPath?: string;
        "aria-label"?: string;
        /** @deprecated Use `aria-label`. Removed in the next major. */
        ariaLabel?: string;
        /**
         * The words the sidebar says by itself, for another language: the
         * names of its lists, the two lines shown when a search finds
         * nothing, and those of the footer and the brand header in it.
         */
        strings?: Partial<SidebarNavigationStrings>;
        class?: string;
        /** @deprecated use `class`. */
        className?: string;
        logoSrc?: string;
        logoAlt?: string;
        brandName?: string;
        showProfile?: boolean;
        profileName?: string;
        profileEmail?: string;
        profileInitials?: string;
        showSearch?: boolean;
        searchMode?: "input" | "button";
        searchPlaceholder?: string;
        searchValue?: string;
        /** Trigger icon when search is a button or rail is collapsed; input mode keeps `Search` on the field. */
        searchTriggerIcon?: Component<{ size?: number; class?: string }>;
        searchTriggerVariant?: ButtonVariant;
        searchTriggerSize?: SizeVariant;
        showLogout?: boolean;
        logoutLabel?: string;
        showThemeToggle?: boolean;
        lightModeLabel?: string;
        isLightMode?: boolean;
        emptyStateTitle?: string;
        emptyStateDescription?: string;
        emptyStateActionLabel?: string;
        onnavigate?: (item: SidebarNavigationItem, event: MouseEvent) => void;
        /** @deprecated Use `onnavigate`. Removed in the next major. */
        onNavigate?: (item: SidebarNavigationItem, event: MouseEvent) => void;
        onsearchclick?: () => void;
        /** @deprecated Use `onsearchclick`. Removed in the next major. */
        onSearchClick?: () => void;
        onlogout?: () => void;
        /** @deprecated Use `onlogout`. Removed in the next major. */
        onLogout?: () => void;
        onthemetoggle?: (nextIsLightMode: boolean) => void;
        /** @deprecated Use `onthemetoggle`. Removed in the next major. */
        onThemeToggle?: (nextIsLightMode: boolean) => void;
        onemptystateaction?: () => void;
        /** @deprecated Use `onemptystateaction`. Removed in the next major. */
        onEmptyStateAction?: () => void;
        onprofileclick?: (event?: MouseEvent) => void;
        /** @deprecated Use `onprofileclick`. Removed in the next major. */
        onProfileClick?: (event?: MouseEvent) => void;
        profilePanelOpen?: boolean;
        profilePanelControlsId?: string;
        profilePanel?: Snippet;
        /** Parent nav href to highlight when `currentPath` is a deeper leaf (e.g. category row). */
        activePrimaryHref?: string;
        /**
         * What the sidebar is below the `lg` breakpoint. `drawer`: the rail is
         * hidden there and the sidebar opens in a Drawer from the start edge.
         * This and the six props after it are SidebarShell's; see there.
         */
        mobile?: "none" | "drawer";
        /** Whether the drawer is open. Bindable. The name going forward; wins if `isOpen` is given too. */
        open?: boolean;
        /** @deprecated Use `open`. Still bindable, and removed in the next major. */
        isOpen?: boolean;
        /** The button that opens the drawer, rendered in the rail's place below `lg`. */
        trigger?: Snippet<[SidebarTriggerContext]>;
        /** Heading of the drawer. Without it, `ariaLabel` is. */
        drawerTitle?: string;
        /** Accessible name of the drawer's close button. */
        closeLabel?: string;
        /** Fired when the drawer closes itself, with why. */
        onclose?: (detail: { reason: SidebarDrawerCloseReason }) => void;
        /** Accessible name of the scrolling region between header and footer. */
        label?: string;
    }

    let {
        mode = "expanded",
        layout = "rail",
        items = [],
        currentPath = "",
        activePrimaryHref = "",
        ariaLabel: ariaLabelGiven,
        "aria-label": ariaLabelAttr,
        strings,
        class: classAttr = "",
        className: legacyClass = "",
        logoSrc = "",
        logoAlt = "",
        brandName = "",
        showProfile = true,
        profileName = "",
        profileEmail = "",
        profileInitials = "",
        showSearch = true,
        searchMode = "input",
        searchPlaceholder: searchPlaceholderGiven,
        searchValue = $bindable<Exclude<Props["searchValue"], undefined>>(),
        searchTriggerIcon = Command,
        searchTriggerVariant = "outline",
        searchTriggerSize = "sm",
        showLogout = true,
        logoutLabel,
        showThemeToggle = true,
        lightModeLabel = "Light mode",
        isLightMode = $bindable<Exclude<Props["isLightMode"], undefined>>(),
        emptyStateTitle = "Create your first navigation item",
        emptyStateDescription = "Add your first sidebar item so users can start navigating your product.",
        emptyStateActionLabel = "Add navigation item",
        onNavigate: onNavigateDeprecated,
        onnavigate,
        onSearchClick: onSearchClickDeprecated,
        onsearchclick,
        onLogout: onLogoutDeprecated,
        onlogout,
        onThemeToggle: onThemeToggleDeprecated,
        onthemetoggle,
        onEmptyStateAction: onEmptyStateActionDeprecated,
        onemptystateaction,
        onProfileClick: onProfileClickDeprecated,
        onprofileclick,
        profilePanelOpen = false,
        profilePanelControlsId = "",
        profilePanel,
        mobile = "none",
        isOpen: isOpenProp = $bindable<Exclude<Props["isOpen"], undefined>>(),
        open: openProp = $bindable<Exclude<Props["open"], undefined>>(),
        trigger,
        drawerTitle,
        closeLabel,
        onclose,
        label,
        ...restProps
    }: Props = $props();

    // `aria-label` is the name going forward; `ariaLabel` is the older prop the code below reads.
    // An empty name is no name: it falls through to the next, and last to the default.
    const ariaLabel = $derived(ariaLabelAttr || ariaLabelGiven || "Sidebar navigation");

    // The lowercase names are the props going forward; the code below reads the older ones.
    const onNavigate = $derived(onnavigate ?? onNavigateDeprecated);
    const onSearchClick = $derived(onsearchclick ?? onSearchClickDeprecated);
    const onLogout = $derived(onlogout ?? onLogoutDeprecated);
    const onThemeToggle = $derived(onthemetoggle ?? onThemeToggleDeprecated);
    const onEmptyStateAction = $derived(onemptystateaction ?? onEmptyStateActionDeprecated);
    const onProfileClick = $derived(onprofileclick ?? onProfileClickDeprecated);

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    // `open` and `isOpen` are one switch, and the state is kept here: see util/open-alias.ts.
    const openAlias = createOpenAlias();
    // svelte-ignore state_referenced_locally
    let isOpen = $state(openAlias.start(openProp, isOpenProp));
    const syncOpen = () => {
        const value = openAlias.next(openProp, isOpenProp, isOpen);
        if (isOpen !== value) isOpen = value;
        if (isOpenProp !== value) isOpenProp = value;
        if (openProp !== value) openProp = value;
    };
    /** A change the component makes itself reaches a bound variable of the parent at once. */
    const setOpen = (value: boolean) => {
        isOpen = value;
        syncOpen();
    };
    const applyDefaults = () => {
        if (searchValue === undefined) searchValue = "";
        if (isLightMode === undefined) isLightMode = false;
        syncOpen();
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /** Words many components share: a `ZabiStringsProvider` above this one may give them; else English. */
    const common = zabiCommonStrings();
    const searchPlaceholder = $derived(searchPlaceholderGiven ?? common().search);

    /** `class` is the public prop; `className` is a deprecated alias.
     * Both are merged here so existing call sites keep working. */

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("sidebarNavigation");
    const text = $derived(mergeStrings(DEFAULT_SIDEBAR_NAVIGATION_STRINGS, provided(), strings));
    /** For the brand header and the footer: the provider's words for this sidebar, then the instance's. */
    const handedOn = $derived(mergeStrings<Partial<SidebarNavigationStrings>>({}, provided(), strings));

    const isCollapsed = $derived(mode === "collapsed");
    const showBrandRow = $derived(
        Boolean(logoSrc.trim() || brandName.trim()),
    );

    const normalizedSearchTerm = $derived(searchValue.trim().toLowerCase());
    const primaryItems = $derived(
        items.filter((item) => item.group !== "secondary"),
    );
    const secondaryItems = $derived(
        items.filter((item) => item.group === "secondary"),
    );

    function itemMatchesSearch(item: SidebarNavigationItem): boolean {
        return item.label.toLowerCase().includes(normalizedSearchTerm);
    }

    function itemPinnedBySelection(item: SidebarNavigationItem): boolean {
        if (currentPath === item.href) {
            return true;
        }
        return Boolean(activePrimaryHref) && item.href === activePrimaryHref;
    }

    const filteredPrimaryItems = $derived(
        searchMode === "input" && normalizedSearchTerm
            ? primaryItems.filter(
                  (item) =>
                      itemMatchesSearch(item) || itemPinnedBySelection(item),
              )
            : primaryItems,
    );
    const filteredSecondaryItems = $derived(
        searchMode === "input" && normalizedSearchTerm
            ? secondaryItems.filter(
                  (item) =>
                      itemMatchesSearch(item) || itemPinnedBySelection(item),
              )
            : secondaryItems,
    );
    const hasFilteredItems = $derived(
        filteredPrimaryItems.length + filteredSecondaryItems.length > 0,
    );

    function partitionBySection(
        list: SidebarNavigationItem[],
    ): NavSectionGroup[] {
        const groups: NavSectionGroup[] = [];
        for (const item of list) {
            const label = item.section?.trim() || null;
            const last = groups[groups.length - 1];
            if (last && last.sectionLabel === label) {
                last.items = [...last.items, item];
            } else {
                groups.push({ sectionLabel: label, items: [item] });
            }
        }
        return groups;
    }

    const primarySectionGroups = $derived(
        partitionBySection(filteredPrimaryItems),
    );

    const iconContainerClasses = $derived(
        "flex size-5 shrink-0 items-center justify-center leading-none text-current",
    );
    /** With `searchMode: "input"`, the field stays visible even if `onSearchClick` is set (e.g. Storybook). */
    const shouldRenderSearchButton = $derived(
        isCollapsed ||
            searchMode === "button" ||
            (Boolean(onSearchClick) && searchMode !== "input"),
    );

    function getTextToneClass(isMuted = false): string {
        return isMuted ? "text-description" : "text-headline";
    }

    /**
     * One indicator marks the current row: the tinted fill, with the active
     * label colour (--color-nav-menu-item-active) and a heavier weight, so the
     * cue does not depend on telling two similar fills apart. (A 3px bar on
     * the leading edge used to mark it a second time; D127.)
     */
    function isItemActive(item: SidebarNavigationItem): boolean {
        return (
            currentPath === item.href ||
            (Boolean(activePrimaryHref) && item.href === activePrimaryHref)
        );
    }

    function getNavItemClasses(item: SidebarNavigationItem): string {
        const isActive = isItemActive(item);
        const layoutClasses = isCollapsed
            ? "flex min-h-9 pointer-coarse:min-h-11 items-center justify-center px-0 py-2"
            : "flex min-h-9 pointer-coarse:min-h-11 items-center gap-3 px-2 py-2";
        const structural =
            "focus-ring focus-ring--nav relative w-full cursor-pointer rounded-control no-underline transition-colors duration-(--duration-base) ease-standard outline-none";

        if (isActive) {
            // In forced colours the fill is gone and every link takes the
            // system's link colour. An outline is a shape and is drawn there,
            // so the current row keeps one. Inset, so a focused row's ring (2px
            // outside) reads as a different thing.
            return (
                `${structural} ${layoutClasses} bg-nav-menu-active ` +
                "font-semibold text-nav-menu-item-active hover:bg-nav-menu-active " +
                "active:bg-nav-menu-active-hover " +
                "forced-colors:outline-solid forced-colors:outline-2 forced-colors:-outline-offset-2"
            );
        }

        return `${structural} ${layoutClasses} font-medium text-nav-menu-item hover:bg-nav-menu-hover hover:text-nav-menu-item-hover active:bg-surface-active`;
    }

    function handleNavigate(item: SidebarNavigationItem, event: MouseEvent) {
        if (onNavigate) {
            onNavigate(item, event);
        }
    }

    function handleSearchClick() {
        if (onSearchClick) {
            onSearchClick();
        }
    }

    function handleEmptyStateAction() {
        if (onEmptyStateAction) {
            onEmptyStateAction();
        }
    }

    /** The `badge` text, or null when empty or not given. */
    function getItemMark(item: SidebarNavigationItem): string | null {
        const mark = item.badge?.trim();
        return mark ? mark : null;
    }

    /** Link name: "Pagination, New" when the row carries a `badge`, else the label. */
    function getItemName(item: SidebarNavigationItem): string {
        const mark = getItemMark(item);
        return mark ? `${item.label}, ${mark}` : item.label;
    }

    function getItemBadgeText(item: SidebarNavigationItem): string | null {
        if (getItemMark(item) !== null) return null;
        if (item.badgeText !== undefined) {
            return String(item.badgeText);
        }
        if (item.badgeCount !== undefined) {
            return String(item.badgeCount);
        }
        return null;
    }

    function getAriaCurrent(
        item: SidebarNavigationItem,
    ): "page" | "location" | undefined {
        if (currentPath === item.href) {
            return "page";
        }
        if (activePrimaryHref && item.href === activePrimaryHref) {
            return "location";
        }
        return undefined;
    }
</script>

{#snippet itemMark(mark: string)}
    {#if isCollapsed}
        <!-- Text does not fit in the icon-only row. A dot keeps the mark in
        sight; the words are in the link's name. `end`, not `right`, so the
        dot sits in the same corner in a right-to-left page. -->
        <span
            data-sidebar-item-badge
            class="absolute end-2 top-2 size-2 rounded-pill bg-info"
            aria-hidden="true"
        ></span>
    {:else}
        <!-- Hidden from the tree: the link's aria-label already says it. -->
        <span data-sidebar-item-badge class="ms-auto" aria-hidden="true">
            <Badge variant="info" size="sm" text={mark} />
        </span>
    {/if}
{/snippet}

<SidebarShell
    {mode}
    {layout}
    aria-label={ariaLabel}
    class={classAttr}
    className={legacyClass}
    {mobile}
    bind:open={() => isOpen, setOpen}
    {trigger}
    {drawerTitle}
    {closeLabel}
    {onclose}
    {label}
    {...restProps}
>
    {#snippet header()}
            {#if showBrandRow}
                <SidebarBrandHeader
                    strings={handedOn}
                    collapsed={isCollapsed}
                    {brandName}
                    logoSrc={logoSrc.trim()}
                    {logoAlt}
                />
            {/if}

            {#if showSearch}
                {#if shouldRenderSearchButton}
                    {@const TriggerIcon = searchTriggerIcon}
                    {#if isCollapsed}
                        <span
                            class="inline-flex"
                            data-sidebar-flyout-anchor="search"
                        >
                            <IconButton
                                variant={searchTriggerVariant}
                                size={searchTriggerSize}
                                label={searchPlaceholder}
                                onclick={handleSearchClick}
                            >
                                <TriggerIcon size={18} />
                            </IconButton>
                        </span>
                    {:else}
                        <div
                            class="w-full min-w-0"
                            data-sidebar-flyout-anchor="search"
                        >
                            <Button
                                variant={searchTriggerVariant}
                                size={searchTriggerSize}
                                class="min-h-9 pointer-coarse:min-h-11"
                                fullWidth
                                onclick={handleSearchClick}
                            >
                                <span class="flex w-full items-center justify-start gap-3">
                                    <span class={iconContainerClasses} aria-hidden="true">
                                        <TriggerIcon size={17} />
                                    </span>
                                    <span class="truncate text-sm text-inherit" {@attach cutTitle}>
                                        {searchValue || searchPlaceholder}
                                    </span>
                                </span>
                            </Button>
                        </div>
                    {/if}
                {:else}
                    <div class="relative w-full">
                        <span
                            class="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2"
                            aria-hidden="true"
                        >
                            <Search size={17} class={getTextToneClass(true)} />
                        </span>
                        <Input
                            type="search"
                            bind:value={searchValue}
                            placeholder={searchPlaceholder}
                            aria-label={searchPlaceholder}
                            class="focus-ring focus-ring--nav w-full min-w-0 min-h-9 pointer-coarse:min-h-11 rounded-container border-transparent !bg-transparent py-2 pl-10 text-sm ring-1 ring-input-border hover:!bg-input-hover focus:!bg-transparent"
                        />
                    </div>
                {/if}
            {/if}
    {/snippet}

        {#if hasFilteredItems}
            <div
                class="flex w-full min-w-0 flex-col gap-5"
            >
                {#each primarySectionGroups as group, gi (`${gi}-${group.sectionLabel ?? "x"}`)}
                    <div>
                        <SidebarNavSection
                            title={group.sectionLabel ?? ""}
                            sectionKey={`p-${gi}`}
                            listAriaLabel={group.sectionLabel
                                ? text.sectionNavigation(group.sectionLabel)
                                : text.primaryNavigation}
                            collapsed={isCollapsed}
                        >
                            {#each group.items as item (item.id)}
                                {@const Icon = item.icon}
                                <li>
                                    <!--
                                      Collapsed rows are icon-only. aria-label
                                      covers screen readers, but a sighted user
                                      got an unlabelled glyph with no hover
                                      affordance at all.
                                    -->
                                    <Tooltip
                                        content={getItemName(item)}
                                        placement="right"
                                        disabled={!isCollapsed}
                                        block
                                        fixed
                                    >
                                    <a
                                        href={item.href}
                                        class={getNavItemClasses(item)}
                                        onclick={(event) => handleNavigate(item, event)}
                                        aria-current={getAriaCurrent(item)}
                                        aria-label={getItemMark(item) !== null || isCollapsed ? getItemName(item) : undefined}
                                    >
                                        {#if Icon}
                                            <span
                                                class={iconContainerClasses}
                                                aria-hidden="true"
                                            >
                                                <Icon size={20} />
                                            </span>
                                        {/if}
                                        {#if !isCollapsed}
                                            <span
                                                class="text-sm leading-snug text-inherit"
                                                >{item.label}</span
                                            >
                                        {/if}
                                        {#if getItemMark(item) !== null}
                                            {@render itemMark(getItemMark(item) ?? "")}
                                        {/if}
                                        {#if getItemBadgeText(item) !== null}
                                            {#if isCollapsed}
                                                <!--
                                                  A notification count that
                                                  disappears when you collapse
                                                  the rail is a real loss; the
                                                  count becomes a dot rather
                                                  than nothing.
                                                -->
                                                <span
                                                    class="absolute right-2 top-2 size-2 rounded-pill bg-error"
                                                    aria-hidden="true"
                                                ></span>
                                            {:else}
                                                <span class="ml-auto">
                                                    <Badge
                                                        variant="default"
                                                        size="sm"
                                                        text={getItemBadgeText(item) ?? ""}
                                                    />
                                                </span>
                                            {/if}
                                        {/if}
                                    </a>
                                    </Tooltip>
                                </li>
                            {/each}
                        </SidebarNavSection>
                    </div>
                {/each}
            </div>

            {#if filteredSecondaryItems.length > 0}
                <div
                    class="mt-5"
                    role="presentation"
                >
                    <SidebarNavSection
                        sectionKey="secondary"
                        listAriaLabel={text.secondaryNavigation}
                        collapsed={isCollapsed}
                    >
                        {#each filteredSecondaryItems as item (item.id)}
                            {@const Icon = item.icon}
                            <li>
                                <a
                                    href={item.href}
                                    class={getNavItemClasses(item)}
                                    onclick={(event) =>
                                        handleNavigate(item, event)}
                                    aria-current={getAriaCurrent(item)}
                                    aria-label={getItemMark(item) !== null || isCollapsed
                                        ? getItemName(item)
                                        : undefined}
                                >
                                    {#if Icon}
                                        <span
                                            class={iconContainerClasses}
                                            aria-hidden="true"
                                        >
                                            <Icon size={20} />
                                        </span>
                                    {/if}
                                    {#if !isCollapsed}
                                        <span
                                            class="text-sm leading-snug text-inherit"
                                            >{item.label}</span
                                        >
                                    {/if}
                                    {#if getItemMark(item) !== null}
                                        {@render itemMark(getItemMark(item) ?? "")}
                                    {/if}
                                </a>
                            </li>
                        {/each}
                    </SidebarNavSection>
                </div>
            {/if}
        {:else}
            <div
                class="rounded-container border border-border border-dashed bg-transparent px-4 py-4"
            >
                <h3 class="text-sm font-semibold {getTextToneClass()}">
                    {normalizedSearchTerm && searchMode === "input"
                        ? text.noMatchesTitle
                        : emptyStateTitle}
                </h3>
                <p class="mt-1 text-sm {getTextToneClass(true)}">
                    {normalizedSearchTerm && searchMode === "input"
                        ? text.noMatchesDescription(searchValue)
                        : emptyStateDescription}
                </p>
                {#if !(normalizedSearchTerm && searchMode === "input")}
                    <button
                        type="button"
                        class="focus-ring focus-ring--nav mt-3 inline-flex min-h-9 pointer-coarse:min-h-11 cursor-pointer items-center rounded-control bg-action-primary px-3 py-2 text-sm font-medium text-action-primary outline-none transition-colors hover:bg-action-primary-hover"
                        onclick={handleEmptyStateAction}
                    >
                        {emptyStateActionLabel}
                    </button>
                {/if}
            </div>
        {/if}
    {#snippet footer({ insetX })}
        <SidebarFooter
            collapsed={isCollapsed}
            strings={handedOn}
        {showProfile}
        {profileName}
        {profileEmail}
        {profileInitials}
        {showLogout}
        {logoutLabel}
        {showThemeToggle}
        {lightModeLabel}
        bind:isLightMode
        onlogout={onLogout}
        onthemetoggle={onThemeToggle}
        onprofileclick={onProfileClick}
        {profilePanelOpen}
        {profilePanelControlsId}
        {profilePanel}
            className={insetX}
        />
    {/snippet}
</SidebarShell>
