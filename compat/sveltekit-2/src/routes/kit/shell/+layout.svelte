<script lang="ts">
    // $app/stores, not $app/state: the lowest SvelteKit 2 this app is built on has no $app/state.
    import { page } from "$app/stores";
    import Bell from "@lucide/svelte/icons/bell";
    import House from "@lucide/svelte/icons/house";
    import Trophy from "@lucide/svelte/icons/trophy";
    import type { Snippet } from "svelte";
    import { AppBar, AppNavigation, AppShell } from "zabi-components";

    /**
     * AppNavigation in an AppShell, as its docs example has it, with the address from SvelteKit: tabs below
     * 768px, a rail from 768px, a sidebar from 1024px. No live example of the docs site draws AppNavigation, so
     * this page is also where it is rendered (compat/coverage.json).
     */
    let { children }: { children: Snippet } = $props();

    const items = [
        { href: "/kit/shell", label: "Home", icon: House },
        { href: "/kit/shell/quiz", label: "Quiz", icon: Trophy },
        { href: "/kit/shell/inbox", label: "Inbox", icon: Bell, badge: 3 },
    ];
</script>

<AppShell>
    {#snippet navigation()}
        <AppNavigation {items} active={$page.url.pathname} />
    {/snippet}
    {#snippet header()}
        <AppBar title="Quiz" />
    {/snippet}
    <div class="p-4" data-testid="shell-content">
        <p>address <output data-testid="shell-address">{$page.url.pathname}</output></p>
        {@render children()}
    </div>
</AppShell>
