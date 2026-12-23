<script lang="ts">
    import Menu from "@lucide/svelte/icons/menu";
    import { IconButton, SidebarBrandHeader, SidebarFooter, SidebarNavSection, SidebarShell } from "zabi-components";

    let menuOpen = $state(false);
</script>

<svelte:head><title>SidebarShell</title></svelte:head>

<div class="h-96">
    <SidebarShell mode="collapsed">
        {#snippet header({ collapsed })}
            <SidebarBrandHeader {collapsed} brandName="Zabi" />
        {/snippet}

        {#snippet children({ collapsed })}
            <SidebarNavSection title="Main" sectionKey="main" listAriaLabel="Main" {collapsed}>
                <li><a href="/">Dashboard</a></li>
            </SidebarNavSection>
        {/snippet}

        {#snippet footer({ collapsed, insetX })}
            <SidebarFooter {collapsed} class={insetX} />
        {/snippet}
    </SidebarShell>
</div>

<div class="h-96">
    <SidebarShell mobile="drawer" bind:open={menuOpen} drawerTitle="Menu" aria-label="Main">
        {#snippet trigger({ open, toggle, props })}
            <IconButton label={open ? "Close menu" : "Menu"} onclick={toggle} {...props}>
                <Menu size={20} />
            </IconButton>
        {/snippet}

        {#snippet children({ collapsed })}
            <SidebarNavSection title="Main" sectionKey="main-drawer" listAriaLabel="Main" {collapsed}>
                <li><a href="/">Dashboard</a></li>
            </SidebarNavSection>
        {/snippet}
    </SidebarShell>
</div>
