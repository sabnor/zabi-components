<script lang="ts">
    import House from "@lucide/svelte/icons/house";
    import Menu from "@lucide/svelte/icons/menu";
    import Settings from "@lucide/svelte/icons/settings";
    import IconButton from "../../../components/atoms/IconButton.svelte";
    import SidebarBrandHeader from "../../../components/molecules/SidebarBrandHeader.svelte";
    import SidebarFooter from "../../../components/molecules/SidebarFooter.svelte";
    import SidebarNavSection from "../../../components/molecules/SidebarNavSection.svelte";
    import SidebarShell from "../../../components/organisms/SidebarShell.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let menuOpen = $state(false);
    const links = [
        { href: "#dashboard", label: "Dashboard", icon: House },
        { href: "#settings", label: "Settings", icon: Settings },
    ];
</script>

{#snippet nav(collapsed: boolean)}
    <SidebarNavSection title="Main" listAriaLabel="Example links" sectionKey="main" {collapsed}>
        {#each links as link (link.href)}
            <li>
                <a
                    href={link.href}
                    aria-label={collapsed ? link.label : undefined}
                    onclick={(event) => event.preventDefault()}
                    class="focus-ring flex min-h-11 items-center gap-3 rounded-control px-3 text-sm text-body hover:bg-surface-hover"
                >
                    <link.icon size={20} aria-hidden="true" />
                    {#if !collapsed}{link.label}{/if}
                </a>
            </li>
        {/each}
    </SidebarNavSection>
{/snippet}

<!-- A frame. In an app the sidebar is beside the page. -->
<div class="flex h-80 w-full overflow-hidden rounded-container border border-border">
    {#if exampleIndex === 0}
        <SidebarShell mode="collapsed" label="Example">
            {#snippet header({ collapsed })}
                <SidebarBrandHeader {collapsed} brandName="Zabi" />
            {/snippet}
            {#snippet children({ collapsed })}
                {@render nav(collapsed)}
            {/snippet}
            {#snippet footer({ collapsed, insetX })}
                <SidebarFooter {collapsed} class={insetX} />
            {/snippet}
        </SidebarShell>
        <p class="min-w-0 flex-1 p-4 text-body">The page.</p>
    {:else}
        <div class="p-3">
            <SidebarShell mobile="drawer" bind:open={menuOpen} drawerTitle="Menu" label="Example menu">
                {#snippet trigger({ open, toggle, props })}
                    <IconButton variant="ghost" label={open ? "Close menu" : "Menu"} onclick={toggle} {...props}>
                        <Menu size={20} />
                    </IconButton>
                {/snippet}
                {#snippet children({ collapsed })}
                    {@render nav(collapsed)}
                {/snippet}
            </SidebarShell>
        </div>
        <p class="min-w-0 flex-1 p-4 text-body">The page. The button opens the menu in a drawer.</p>
    {/if}
</div>
