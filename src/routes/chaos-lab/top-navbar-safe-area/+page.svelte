<script lang="ts">
    import { page } from "$app/state";
    import Button from "../../../components/atoms/Button.svelte";
    import AppShell from "../../../components/organisms/AppShell.svelte";
    import AppShellHeaderPart from "../../../components/organisms/AppShellHeaderPart.svelte";
    import TopNavbar from "../../../components/organisms/TopNavbar.svelte";

    /**
     * A TopNavbar with a status bar and a notch around it, for
     * playwright/top-navbar-safe-area.spec.ts. `?in=header` puts it in the
     * header of an AppShell and `?in=part` in a part of that header;
     * `?menu=inline` opens the menu under the bar; `?class` is one of the
     * app's own. The site header is hidden here (see +layout.svelte).
     */
    const asked = (name: string) => page.url.searchParams.get(name);
    /** Written out, so Tailwind makes them. */
    const CLASSES = ["pt-[env(safe-area-inset-top)]", "pt-0", "ps-4"];
    const own = $derived(CLASSES.find((name) => name === asked("class")));
    const items = Array.from({ length: 12 }, (_, index) => ({ label: `Link ${index + 1}`, href: `#${index + 1}` }));
</script>

<svelte:head>
    <title>TopNavbar safe area lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet bar()}
    <TopNavbar
        brand="Brand"
        brandHref="#brand"
        aria-label="Lab"
        class={own}
        {items}
        collapseAt="xl"
        menu={asked("menu") === "inline" ? "inline" : undefined}
        showThemeToggle={false}
    />
{/snippet}

{#snippet text()}
    <h1 class="p-4 text-lg font-semibold text-headline" data-lab-text>TopNavbar safe area lab</h1>
    <Button>A control in the page</Button>
    <div class="h-[1600px]"></div>
{/snippet}

{#if asked("in") === "header"}
    <div class="fixed inset-0">
        <AppShell header={bar} contentElement="div">{@render text()}</AppShell>
    </div>
{:else if asked("in") === "part"}
    <div class="fixed inset-0">
        <AppShell contentElement="div">
            {#snippet header()}<AppShellHeaderPart>{@render bar()}</AppShellHeaderPart>{/snippet}
            {@render text()}
        </AppShell>
    </div>
{:else}
    {@render bar()}
    {@render text()}
{/if}
