<script lang="ts">
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import type { Snippet } from "svelte";
    import { fixedSidebarFlyout } from "../util/fixed-sidebar-flyout.js";
    import { cn } from "../util/cn.js";
    import { cutTitle } from "../util/cut-title.js";
    import { DEFAULT_SIDEBAR_FOOTER_STRINGS, type SidebarFooterStrings } from "../util/sidebar.js";
    import User from "@lucide/svelte/icons/user";

    interface Props {
        collapsed?: boolean;
        /** The footer's name and the profile button's, for another language. */
        strings?: Partial<SidebarFooterStrings>;
        showProfile?: boolean;
        /** The signed-in person's name. Empty by default: the button then names nobody. */
        profileName?: string;
        /** A second line under the name, usually the email. Empty by default. */
        profileEmail?: string;
        /**
         * What the avatar shows. When empty it is the first letter or digit of
         * the first two words of `profileName`, and a person icon with no name.
         */
        profileInitials?: string;
        showLogout?: boolean;
        logoutLabel?: string;
        showThemeToggle?: boolean;
        lightModeLabel?: string;
        isLightMode?: boolean;
        onlogout?: () => void;
        /** @deprecated Use `onlogout`. Removed in the next major. */
        onLogout?: () => void;
        onthemetoggle?: (nextIsLightMode: boolean) => void;
        /** @deprecated Use `onthemetoggle`. Removed in the next major. */
        onThemeToggle?: (nextIsLightMode: boolean) => void;
        class?: string;
        /** @deprecated use `class`. */
        className?: string;
        profilePanelOpen?: boolean;
        profilePanelControlsId?: string;
        onprofileclick?: (event?: MouseEvent) => void;
        /** @deprecated Use `onprofileclick`. Removed in the next major. */
        onProfileClick?: (event?: MouseEvent) => void;
        profilePanel?: Snippet;
    }

    let {
        collapsed = false,
        strings,
        showProfile = true,
        profileName = "",
        profileEmail = "",
        profileInitials = "",
        showLogout = true,
        showThemeToggle = true,
        lightModeLabel = "Light mode",
        isLightMode = $bindable<Exclude<Props["isLightMode"], undefined>>(),
        onLogout: onLogoutDeprecated,
        onlogout,
        onThemeToggle: onThemeToggleDeprecated,
        onthemetoggle,
        class: classAttr = "",
        className: legacyClass = "",
        profilePanelOpen = false,
        profilePanelControlsId = "",
        onProfileClick: onProfileClickDeprecated,
        onprofileclick,
        profilePanel,
    }: Props = $props();

    // The lowercase names are the props going forward; the code below reads the older ones.
    const onLogout = $derived(onlogout ?? onLogoutDeprecated);
    const onThemeToggle = $derived(onthemetoggle ?? onThemeToggleDeprecated);
    const onProfileClick = $derived(onprofileclick ?? onProfileClickDeprecated);

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (isLightMode === undefined) isLightMode = false;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /** `class` is the public prop; `className` is a deprecated alias.
     * Both are merged here so existing call sites keep working. */
    const className = $derived(cn(`${classAttr} ${legacyClass}`));

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("sidebarFooter");
    const text = $derived(mergeStrings(DEFAULT_SIDEBAR_FOOTER_STRINGS, provided(), strings));

    const showFooter = $derived(showProfile || showLogout || showThemeToggle);
    const showPanelLauncher = $derived(showProfile);

    // Nested corners: the avatar sits 0.5rem (`px-2 py-2`) inside the profile
    // button, so its radius is the button's less that gap.
    const avatarClasses =
        "size-10 rounded-[calc(var(--radius-container)-0.5rem)] bg-action-primary text-action-primary flex items-center justify-center text-sm font-semibold shrink-0 ring-1 ring-border";

    // `?? ""`: a prop default only applies to `undefined`, and a profile read
    // from an auth session is often `null` until it loads.
    const name = $derived((profileName ?? "").trim());
    const email = $derived((profileEmail ?? "").trim());
    /**
     * `profileInitials` if the app gave them, else the first letter or digit
     * of the first two words of the name. With neither, the avatar draws a
     * person icon: the library has no identity of its own to show.
     */
    const initials = $derived(
        (profileInitials ?? "").trim() ||
            name
                .split(/\s+/)
                .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0] ?? "")
                .filter(Boolean)
                .slice(0, 2)
                .join("")
                .toLocaleUpperCase(),
    );

    function getTextToneClass(isMuted = false): string {
        return isMuted ? "text-description" : "text-headline";
    }

    function handleProfileClick(event: MouseEvent): void {
        onProfileClick?.(event);
    }
</script>

{#if showFooter}
    <div class="w-full shrink-0" data-sidebar-flyout-root>
        <footer
            class={cn(`flex w-full shrink-0 flex-col gap-3 border-t border-border-weak pt-3 pb-1 ${className}`)}
            aria-label={text.accountAndSettings}
        >
            {#if showPanelLauncher}
                <button
                    type="button"
                    data-sidebar-flyout-anchor="profile"
                    class="w-full cursor-pointer rounded-container px-2 py-2 outline-none transition-colors hover:bg-nav-menu-hover hover:text-nav-menu-item-hover hover:ring-1 hover:ring-border active:bg-surface-active focus-ring focus-ring--nav"
                    aria-haspopup="dialog"
                    aria-expanded={profilePanelOpen}
                    aria-controls={profilePanelControlsId.trim()
                        ? profilePanelControlsId.trim()
                        : undefined}
                    aria-label={collapsed || !(name || email)
                        ? text.openAccountPanel
                        : text.openAccountPanelFor(name || email)}
                    onclick={handleProfileClick}
                >
                    <span class="flex w-full items-center gap-3 text-left">
                        <span class={avatarClasses} aria-hidden="true">
                            {#if initials}
                                {initials}
                            {:else}
                                <User class="size-5" />
                            {/if}
                        </span>
                        {#if !collapsed && (name || email)}
                            <span class="min-w-0">
                                {#if name}
                                    <span
                                        class="block truncate text-sm font-semibold {getTextToneClass()}"
                                        {@attach cutTitle}
                                    >
                                        {name}
                                    </span>
                                {/if}
                                {#if email}
                                    <span
                                        class="block truncate text-xs {getTextToneClass(true)}"
                                        {@attach cutTitle}
                                    >
                                        {email}
                                    </span>
                                {/if}
                            </span>
                        {/if}
                    </span>
                </button>
            {/if}
        </footer>

        {#if showPanelLauncher && profilePanelOpen && profilePanel}
            <div
                class="max-h-[min(32rem,calc(100dvh-6rem))] overflow-y-auto overscroll-contain outline-none"
                role="presentation"
                use:fixedSidebarFlyout={{
                    open: profilePanelOpen,
                    align: "bottom",
                    gap: 12,
                    anchorRole: "profile",
                }}
            >
                {@render profilePanel()}
            </div>
        {/if}
    </div>
{/if}
