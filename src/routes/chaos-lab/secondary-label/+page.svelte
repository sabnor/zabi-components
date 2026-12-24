<script lang="ts">
    import { Button, IconButton, ImageUpload, PullToRefresh, SegmentedControl, SwipeableListItem, ThemeToggle } from "../../../components/index.js";

    /**
     * Everything that writes on the secondary fill, in every scope that moves
     * the text roles, for playwright/secondary-label.spec.ts. `probe` paints
     * the text role each of them falls back to, in the same place.
     */
    type Scope = { id: string; class?: string; theme?: "dark"; style?: string; inner?: string };

    const TOKENS = "--color-action-secondary: #ffe08a; --color-action-secondary-hover: #ffd766; --color-action-secondary-active: #ffcd42; --color-action-secondary-text: #3b2a00";

    const SCOPES: Scope[] = [
        { id: "page" },
        { id: "dark", class: "dark bg-background" },
        { id: "dark-attribute", class: "bg-background", theme: "dark" },
        { id: "theme-scope-dark", class: "zabi-theme-scope bg-background", theme: "dark" },
        { id: "on-brand", class: "bg-action-primary on-brand" },
        { id: "on-accent", class: "bg-accent on-accent" },
        { id: "on-fill", class: "on-fill", style: "background: #14532d; --zabi-on-fill: #ffffff" },
        { id: "surface-on-brand", class: "bg-action-primary on-brand", inner: "bg-card" },
        { id: "surface-on-accent", class: "bg-accent on-accent", inner: "bg-card" },
        { id: "own-headline", style: "--color-headline: #7c2d12; --color-body: #7c2d12" },
        { id: "set", style: TOKENS },
        { id: "set-dark", class: "dark bg-background", style: TOKENS },
        { id: "set-around-brand", style: TOKENS, inner: "bg-action-primary on-brand" },
        { id: "set-around-accent", style: TOKENS, inner: "bg-accent on-accent" },
        { id: "set-around-dark", style: TOKENS, inner: "dark bg-background" },
    ];

    const options = [
        { value: "a", label: "Day" },
        { value: "b", label: "Week" },
    ];
</script>

<svelte:head>
    <title>Secondary label lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet controls(id: string)}
    <div class="flex flex-wrap items-center gap-3 p-3">
        <span data-probe="headline" class="text-headline">{id}</span>
        <span data-probe="body" class="text-body">body</span>
        <span data-probe="label" class="text-label">label</span>
        <span data-probe="description" class="text-description">description</span>
        <Button variant="secondary" data-part="button">Secondary</Button>
        <Button variant="secondary" href="#x" data-part="link">Link</Button>
        <Button variant="secondary" disabled data-part="disabled">Disabled</Button>
        <IconButton variant="secondary" label="Icon" data-part="icon-button"><span aria-hidden="true">I</span></IconButton>
        <IconButton variant="secondary" pressed label="On" data-part="icon-button-on"><span aria-hidden="true">I</span></IconButton>
        <ThemeToggle data-part="theme-toggle" />
        <ThemeToggle variant="outline" data-part="theme-toggle-outline" />
        <ThemeToggle variant="ghost" data-part="theme-toggle-ghost" />
        <div data-part="segmented"><SegmentedControl label="Range {id}" value="a" {options} /></div>
        <div data-part="segmented-text"><SegmentedControl label="Text range {id}" tone="text" value="a" {options} /></div>
        <div class="w-56" data-part="image-upload"><ImageUpload label="Photo {id}" /></div>
        <div class="w-56" data-part="swipe">
            <SwipeableListItem actions={[{ id: "archive", label: "Archive", onselect: () => {} }]}>Row</SwipeableListItem>
        </div>
        <div class="w-56" data-part="pull"><PullToRefresh onrefresh={async () => {}}>List</PullToRefresh></div>
    </div>
{/snippet}

<main class="space-y-4 p-4">
    <h1 class="text-lg font-semibold text-headline">Secondary label lab</h1>
    {#each SCOPES as scope (scope.id)}
        <section data-scope={scope.id} class={scope.class} data-theme={scope.theme} style={scope.style}>
            {#if scope.inner}
                <div class="p-3"><div class={scope.inner}>{@render controls(scope.id)}</div></div>
            {:else}
                {@render controls(scope.id)}
            {/if}
        </section>
    {/each}
</main>
