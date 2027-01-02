<script lang="ts">
    import Bell from "@lucide/svelte/icons/bell";
    import House from "@lucide/svelte/icons/house";
    import Trophy from "@lucide/svelte/icons/trophy";
    import AppBar from "../../../components/molecules/AppBar.svelte";
    import AppNavigation from "../../../components/organisms/AppNavigation.svelte";
    import AppShell from "../../../components/organisms/AppShell.svelte";
    import type { DemoRendererProps } from "./types";

    // One example, so the index is not read.
    const _props: DemoRendererProps = $props();

    const items = [
        { href: "/", label: "Home", icon: House },
        { href: "/quiz", label: "Quiz", icon: Trophy },
        { href: "/inbox", label: "Inbox", icon: Bell, badge: 3 },
    ];
    let active = $state("/quiz");
    const title = $derived(items.find((item) => item.href === active)?.label ?? "");

    /** The items are real links; this page has nowhere for them to go. */
    function stayHere(event: MouseEvent) {
        const link = (event.target as Element).closest("a");
        if (!link) return;
        event.preventDefault();
        active = link.getAttribute("href") ?? active;
    }
</script>

<!-- A frame. In an app the shell fills the screen. `div`, because this page has its own `<main>`. -->
<div class="h-96 w-full overflow-hidden rounded-container border border-border">
    <AppShell class="h-full" contentElement="div">
        {#snippet navigation()}
            <AppNavigation {items} {active} label="Example" onclick={stayHere} />
        {/snippet}
        {#snippet header()}
            <AppBar {title} headingLevel={3} />
        {/snippet}
        <p class="p-4 text-body">The items are tabs on a phone, a rail on a tablet and a sidebar on a wide screen.</p>
    </AppShell>
</div>
