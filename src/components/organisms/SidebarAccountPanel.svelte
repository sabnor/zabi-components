<script lang="ts">
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiCommonStrings, zabiStringsFor } from "../util/zabi-strings.js";
    import SidebarPanel, {
        type SidebarPanelItem,
    } from "./SidebarPanel.svelte";
    import { generateId } from "../util/ssr-safe.js";
    import {
        DEFAULT_SIDEBAR_ACCOUNT_PANEL_STRINGS,
        type SidebarAccountPanelStrings,
    } from "../util/sidebar.js";
    import {
        getThemeMode,
        isThemeDark,
        setThemeMode,
        THEME_MODES,
        type ThemeMode,
        watchThemeMode,
    } from "../util/theme-mode.js";
    import LogOut from "@lucide/svelte/icons/log-out";
    import Monitor from "@lucide/svelte/icons/monitor";
    import Moon from "@lucide/svelte/icons/moon";
    import Sun from "@lucide/svelte/icons/sun";
    import User from "@lucide/svelte/icons/user";

    interface Props {
        /** Extra classes for the host element. */
        class?: string;
        /** Target id for `aria-controls` from the sidebar footer/nav. */
        panelId?: string;
        style?: string;
        profileName?: string;
        profileEmail?: string;
        logoutLabel?: string;
        showThemeToggle?: boolean;
        showLogout?: boolean;
        isLightMode?: boolean;
        onthemetoggle?: (nextIsLightMode: boolean) => void;
        /** @deprecated Use `onthemetoggle`. Removed in the next major. */
        onThemeToggle?: (nextIsLightMode: boolean) => void;
        /**
         * `"two"` (the default): the theme row flips `isLightMode` and calls
         * `onThemeToggle`; the app switches the page. `"three"`: the row
         * steps through system, light and dark, switches the page itself
         * (`data-theme` on `<html>`, as ThemeToggle does) and calls
         * `onThemeModeChange`.
         */
        themeModes?: "two" | "three";
        /** With `themeModes="three"`: called with the mode the row has switched to. */
        onthememodechange?: (mode: ThemeMode) => void;
        /** @deprecated Use `onthememodechange`. Removed in the next major. */
        onThemeModeChange?: (mode: ThemeMode) => void;
        /**
         * With `themeModes="three"`: the `localStorage` key the choice is kept
         * under. Default `"theme"`, as ThemeToggle; `null` keeps nothing.
         */
        themeStorageKey?: string | null;
        /** Every word the panel says by itself, for another language. `logoutLabel` is its own prop. */
        strings?: Partial<SidebarAccountPanelStrings>;
        onlogout?: () => void;
        /** @deprecated Use `onlogout`. Removed in the next major. */
        onLogout?: () => void;
        onaccount?: () => void;
        /** @deprecated Use `onaccount`. Removed in the next major. */
        onAccount?: () => void;
        onclose?: () => void;
        /** @deprecated Use `onclose`. Removed in the next major. */
        onClose?: () => void;
        widthClass?: string;
        variant?: "plain" | "elevated";
    }

    let {
        class: className = "",
        panelId = generateId("account-panel"),
        style = "",
        profileName = "Account",
        profileEmail = "",
        logoutLabel: logoutLabelGiven,
        showThemeToggle = true,
        showLogout = true,
        isLightMode = $bindable<Exclude<Props["isLightMode"], undefined>>(),
        onThemeToggle: onThemeToggleDeprecated,
        onthemetoggle,
        themeModes = "two",
        onThemeModeChange: onThemeModeChangeDeprecated,
        onthememodechange,
        themeStorageKey,
        strings,
        onLogout: onLogoutDeprecated,
        onlogout,
        onAccount: onAccountDeprecated,
        onaccount,
        onClose: onCloseDeprecated,
        onclose,
        widthClass = "w-[320px]",
        variant = "plain",
        ...restProps
    }: Props = $props();

    // The lowercase names are the props going forward; the code below reads the older ones.
    const onThemeToggle = $derived(onthemetoggle ?? onThemeToggleDeprecated);
    const onThemeModeChange = $derived(onthememodechange ?? onThemeModeChangeDeprecated);
    const onLogout = $derived(onlogout ?? onLogoutDeprecated);
    const onAccount = $derived(onaccount ?? onAccountDeprecated);
    const onClose = $derived(onclose ?? onCloseDeprecated);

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

    let selectedItemId = $state("");

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const common = zabiCommonStrings();
    const logoutLabel = $derived(logoutLabelGiven ?? common().signOut);
    const provided = zabiStringsFor("sidebarAccountPanel");
    const text = $derived(mergeStrings(DEFAULT_SIDEBAR_ACCOUNT_PANEL_STRINGS, provided(), strings));

    /**
     * With three modes: the page's mode, read when the panel mounts, after
     * each step, and when something else switches the page (a ThemeToggle in
     * the bar, the app's own script) while the panel is there.
     */
    let themeMode = $state<ThemeMode>("light");
    $effect(() => {
        if (themeModes !== "three") return;
        themeMode = getThemeMode();
        return watchThemeMode(() => {
            themeMode = getThemeMode();
        });
    });

    const items = $derived.by((): SidebarPanelItem[] => {
        const list: SidebarPanelItem[] = [
            {
                id: "account",
                label: text.account,
                description: profileName,
                icon: User,
            },
        ];

        if (showThemeToggle && themeModes === "three") {
            list.push({
                id: "theme",
                label: text.theme,
                description:
                    themeMode === "auto"
                        ? text.systemMode
                        : themeMode === "light"
                          ? text.lightMode
                          : text.darkMode,
                badgeText:
                    themeMode === "auto" ? text.system : themeMode === "light" ? text.light : text.dark,
                icon: themeMode === "auto" ? Monitor : themeMode === "light" ? Sun : Moon,
            });
        } else if (showThemeToggle) {
            list.push({
                id: "theme",
                label: text.theme,
                description: isLightMode ? text.lightMode : text.darkMode,
                badgeText: isLightMode ? text.light : text.dark,
                icon: isLightMode ? Sun : Moon,
            });
        }

        if (showLogout) {
            list.push({
                id: "logout",
                label: logoutLabel,
                description: text.signOut,
                icon: LogOut,
            });
        }

        return list;
    });

    function toggleTheme(): void {
        if (themeModes === "three") {
            // From where the page is now, which another control may have changed.
            const current = getThemeMode();
            const next = THEME_MODES[(THEME_MODES.indexOf(current) + 1) % THEME_MODES.length];
            setThemeMode(next, themeStorageKey === undefined ? {} : { storageKey: themeStorageKey });
            themeMode = next;
            isLightMode = !isThemeDark();
            onThemeModeChange?.(next);
            return;
        }
        isLightMode = !isLightMode;
        onThemeToggle?.(isLightMode);
    }

    function handleSelect(item: SidebarPanelItem): void {
        if (item.id === "theme") {
            toggleTheme();
        } else if (item.id === "logout") {
            onLogout?.();
        } else if (item.id === "account") {
            onAccount?.();
        }

        onClose?.();
    }
</script>

<div
    id={panelId}
    {style}
    class={className}
    role="dialog"
    aria-modal="false"
    aria-label={text.panelLabel}
    {...restProps}
>
    <SidebarPanel
        title={text.title}
        subtitle={profileEmail}
        aria-label={text.panelLabel}
        closeLabel={text.closeLabel}
        selectLabel={text.listLabel}
        {widthClass}
        {variant}
        showSearch={false}
        items={items}
        bind:selectedItemId={selectedItemId}
        onselect={handleSelect}
        onclose={onClose}
    />
</div>

