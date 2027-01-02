<script lang="ts">
    import TopNavbar from "../../../components/organisms/TopNavbar.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const navItems = [
        { label: "Home", href: "/" },
        { label: "Components", href: "/components" },
        { label: "Docs", href: "/docs" },
    ];
</script>

{#if exampleIndex === 0}
    <TopNavbar brand="App" brandHref="/" showThemeToggle={false} items={navItems} navVariant="header" currentPath="/components" />
{:else if exampleIndex === 1}
    <TopNavbar brand="App" brandHref="/" showThemeToggle={false} items={navItems} menu="inline" currentPath="/components" />
{:else if exampleIndex === 2}
    <div class="rounded-container border border-border bg-surface-inset p-4">
        <TopNavbar embedded aria-label="Demo navigation" navVariant="header" items={navItems} currentPath="/docs" />
    </div>
{/if}
