<script lang="ts">
    import "../app.css";
    import "$lib/marketing/motion.css";
    import "$lib/marketing/looks.css";
    import type { Snippet } from "svelte";
    import { afterNavigate, onNavigate } from "$app/navigation";
    import { page } from "$app/state";
    import { shouldCrossFade } from "$lib/marketing/motion";
    import { watchReveals } from "../components/util/reveal.js";
    import TopNavbar, { type TopNavbarNavItem } from "../components/organisms/TopNavbar.svelte";
    import BrandSwitcher from "$lib/marketing/BrandSwitcher.svelte";
    import ZabiLogo from "$lib/marketing/ZabiLogo.svelte";
    import { GITHUB_URL, STORYBOOK_URL } from "$lib/marketing/content";
    import { watchDarkMode } from "$lib/marketing/brand-accents";
    import { brand } from "$lib/marketing/brand-state.svelte";

    interface Props {
        children: Snippet;
    }

    let { children }: Props = $props();

    // No "Home" item: the brand link already goes there. Five items, the
    // brand menu and the theme toggle need about 820px, so the bar folds into
    // the phone menu below `lg` (see `collapseAt` on the TopNavbar below).
    const navItems: TopNavbarNavItem[] = [
        { label: "Components", href: "/components" },
        { label: "Docs", href: "/docs" },
        { label: "Theming", href: "/theming" },
        { label: "Storybook", href: STORYBOOK_URL, external: true },
        { label: "GitHub", href: GITHUB_URL },
    ];

    /**
     * The catalog keeps its sidebar inside the content area, so its skip
     * target is the `main` beside that sidebar (src/routes/components/+layout.svelte).
     */
    const inCatalog = $derived(page.url.pathname.startsWith("/components"));

    /** QA pages that render whole app screens; see the note on safe areas below. */
    const isLab = $derived(
        page.url.pathname.startsWith("/chaos-lab") || page.url.pathname.startsWith("/phone-lab"),
    );

    /** The page background of each theme: `--color-surface-base`. */
    const THEME_COLOR = { light: "#fafafa", dark: "#18181b" };

    // Null until the page is running. After that the theme is whatever the
    // `dark` class says, which the toggle controls and the OS only seeds.
    let themeColor = $state<string | null>(null);

    // Read from the page a frame later, when the look and the mode are both on it.
    $effect(() => {
        void brand.accent;
        let frame = 0;
        const stop = watchDarkMode(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                themeColor = getComputedStyle(document.documentElement).backgroundColor;
            });
        });
        return () => {
            cancelAnimationFrame(frame);
            stop();
        };
    });

    // The page is served as markup and looks ready before its handlers are
    // attached: a click that lands in between does nothing. This runs once
    // the whole tree (this layout and the page inside it) has hydrated, since
    // a parent's effects run after its children's. The browser tests wait
    // for it before they press anything (playwright/helpers/hydration.ts).
    $effect(() => {
        document.documentElement.dataset.zabiHydrated = "true";
    });

    // Page to page, the old and the new page cross-fade where the browser has
    // view transitions (motion.css sets the timing). Without them, with
    // reduced motion, and inside the labs, a navigation is as it was.
    onNavigate((navigation) => {
        if (!shouldCrossFade(navigation.from?.url, navigation.to?.url)) return;
        return new Promise<void>((resolve) => {
            document.startViewTransition(async () => {
                resolve();
                await navigation.complete;
            });
        });
    });

    // Reveals are the library's: CSS where scroll-driven animations exist.
    // Elsewhere this watches the `data-zabi-reveal` blocks of each page as it
    // arrives (src/components/util/reveal.ts). It does nothing otherwise.
    let stopReveals: (() => void) | undefined;
    afterNavigate(() => {
        // The new page's blocks first, then let go of the last call's, so a
        // block on both is never released and hidden again.
        const previous = stopReveals;
        stopReveals = watchReveals();
        previous?.();
    });
    $effect(() => () => stopReveals?.());
</script>

<svelte:head>
    <!-- Server-rendered, these follow the OS preference, which is all that is
    known then. Once the page runs, both take the colour of the theme in use,
    so the browser chrome follows the toggle whichever query matches. -->
    <meta
        name="theme-color"
        media="(prefers-color-scheme: light)"
        content={themeColor ?? THEME_COLOR.light}
    />
    <meta
        name="theme-color"
        media="(prefers-color-scheme: dark)"
        content={themeColor ?? THEME_COLOR.dark}
    />
</svelte:head>

<!-- First in the tab order, shown only while it has focus. The labs render
     app screens of their own and have no site content to skip to. -->
{#if !isLab}
    <a href="#content" class="skip-link focus-ring">Skip to content</a>
{/if}

<!-- The labs under /chaos-lab that test a TopNavbar of their own leave this one out, and so does the
     table selection lab: this sticky site header would cover the focused control, and the lab asks
     whether the table's own bar does. -->
{#if
    page.url.pathname !== "/chaos-lab" &&
    page.url.pathname !== "/chaos-lab/top-navbar" &&
    page.url.pathname !== "/chaos-lab/top-navbar-safe-area" &&
    page.url.pathname !== "/chaos-lab/table-selection"
}
    <TopNavbar
        brand="Zabi Components"
        brandHref="/"
        class="z-fixed"
        aria-label="Main navigation"
        items={navItems}
        navVariant="header"
        collapseAt="lg"
        currentPath={page.url.pathname}
    >
        {#snippet logo()}
            <ZabiLogo />
        {/snippet}
        {#snippet actions()}
            <BrandSwitcher />
        {/snippet}
    </TopNavbar>
{/if}

<!-- Reading progress, drawn by the page's own scroll position (motion.css).
     The catalog scrolls inside its own area on a wide screen, so it has none. -->
{#if !isLab && !inCatalog}
    <div class="m-progress site-progress" aria-hidden="true"></div>
{/if}

{#if isLab}
    {@render children()}
{:else}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <!-- -1 keeps it out of the tab order; it only lets the skip link move
    focus here, so the next Tab starts in the page. -->
    <!-- A word wider than the screen breaks instead of making the page wider. Not in the live examples: there a component shows what it does in an app. -->
    <div class="site-content wrap-break-word [&_[data-demo-preview]]:wrap-normal" id={inCatalog ? undefined : "content"} tabindex={inCatalog ? undefined : -1}>
        {@render children()}
    </div>
{/if}

<style>
    /*
     * Safe areas. src/app.html asks for the whole screen (viewport-fit=cover),
     * so on a phone with a notch or a home indicator the page reaches under
     * them and has to keep its own content clear.
     *
     * - The header's bar runs edge to edge; TopNavbar keeps its content clear
     *   by itself.
     * - Page content is padded left and right here. The strips beside it show
     *   the document background, which is the page surface.
     * - The footer and the component catalog's scroll area add the bottom
     *   inset themselves.
     *
     * The labs are left alone: they render app screens that keep clear on
     * their own (AppShell, Page), which is what they test.
     */
    :global(html) {
        background-color: var(--color-surface-base);
    }

    /*
     * The site's heading face, set the way an app sets it: through the token.
     * Marketing headings (`.display`) and every component heading read it, so
     * a brand that sets --font-family-heading restyles all of them. The inline
     * values a look puts on <html> win over this rule.
     */
    :global(:root) {
        --font-family-heading:
            "Familjen Grotesk", "Familjen Grotesk Fallback",
            var(--font-family-sans);
    }

    /* The header's height, for layouts that fill the rest of the screen. */
    :global(:root) {
        --site-header-height: calc(4rem + 1px + env(safe-area-inset-top, 0px));
    }

    .site-content {
        padding-left: env(safe-area-inset-left, 0px);
        padding-right: env(safe-area-inset-right, 0px);
    }

    /* The skip link moves focus here; a region this size needs no ring. The
       margin keeps the jump from sliding the content under the sticky header. */
    :global(#content) {
        scroll-margin-top: var(--site-header-height);
    }

    :global(#content:focus) {
        outline: none;
    }

    /* Clipped away until focused, then above the sticky header. Colors are the
       primary action's, a pair the contrast check covers. */
    .skip-link {
        position: fixed;
        top: calc(0.5rem + env(safe-area-inset-top, 0px));
        left: calc(0.5rem + env(safe-area-inset-left, 0px));
        z-index: var(--z-toast);
        display: inline-flex;
        align-items: center;
        min-height: 2.75rem;
        padding: 0 1rem;
        border-radius: var(--radius-control, 0.75rem);
        background-color: var(--color-action-primary);
        color: var(--color-action-primary-text);
        font-weight: 600;
        clip-path: inset(50%);
    }

    .skip-link:focus {
        clip-path: none;
    }

    /* Right under the header, and one step below it in the stack: the
       header and the menus it opens are drawn over the bar, never under it.
       The header is `z-fixed`, a step above the bars in the live examples:
       theirs are `z-sticky`, and come later in the page. */
    .site-progress {
        position: fixed;
        top: var(--site-header-height);
        left: 0;
        right: 0;
        z-index: calc(var(--z-fixed) - 1);
        height: 2px;
        background-color: var(--color-brand-solid);
        pointer-events: none;
    }

    @media (forced-colors: active) {
        .site-progress {
            background-color: Highlight;
        }
    }
</style>
