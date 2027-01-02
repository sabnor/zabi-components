<script lang="ts">
    import { ActionPanel, Breadcrumbs, Button, Chip, List, NavigationMenu, PickerField, TopNavbar } from "zabi-components";

    /**
     * Components that take an `href` and draw a link. SvelteKit's router picks up a press on any `<a href>`
     * of the same origin, so each of these has to navigate without loading the page again.
     */
    const to = (from: string) => `/kit/links/target?from=${from}`;
</script>

<svelte:head><title>Links</title></svelte:head>

<main class="mx-auto max-w-2xl space-y-6 p-4" data-testid="links-page">
    <h1 class="text-lg font-semibold text-headline">Links</h1>

    <div data-link="button"><Button href={to("button")}>Button</Button></div>
    <div data-link="action-panel">
        <ActionPanel title="Action panel" description="A card that is a link." href={to("action-panel")} />
    </div>
    <div data-link="list">
        <List items={[{ id: "one", label: "List row", href: to("list") }]} aria-label="Rows" />
    </div>
    <div data-link="breadcrumbs">
        <Breadcrumbs items={[{ label: "Breadcrumb", href: to("breadcrumbs") }, { label: "Here" }]} />
    </div>
    <div data-link="chip"><Chip href={to("chip")}>Chip</Chip></div>
    <div data-link="picker-field"><PickerField label="Pub" placeholder="Picker field" href={to("picker-field")} /></div>
    <div data-link="top-navbar">
        <TopNavbar brand="Brand" items={[{ label: "Top navbar", href: to("top-navbar") }]} showThemeToggle={false} embedded />
    </div>
    <div data-link="navigation-menu">
        <NavigationMenu items={[{ value: "one", label: "Navigation menu", href: to("navigation-menu") }]} aria-label="Menu" />
    </div>
</main>
