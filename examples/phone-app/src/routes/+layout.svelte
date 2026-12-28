<script lang="ts">
    import "../app.css";
    import NotebookPen from "@lucide/svelte/icons/notebook-pen";
    import Settings from "@lucide/svelte/icons/settings";
    import Sparkles from "@lucide/svelte/icons/sparkles";
    import { AppBar, AppShell, BottomTabBar, ConnectionStatus, Toaster, ZabiPlatformProvider } from "zabi-components";
    import { page } from "$app/state";
    import { native } from "#lib/native.ts";

    let { children } = $props();

    const tabs = [
        { href: "/", label: "Notes", icon: NotebookPen },
        { href: "/plus", label: "Plus", icon: Sparkles },
        { href: "/settings", label: "Settings", icon: Settings },
    ];
    const titles: Record<string, string> = {
        "/": "Notes",
        "/plus": "Notes Plus",
        "/settings": "Settings",
        "/settings/delete-account": "Delete account",
    };
    const title = $derived(titles[page.url.pathname] ?? "Notes");
    // An iPhone has no Back button: a page below a tab needs one of its own.
    const back = $derived(page.url.pathname === "/settings/delete-account" ? "/settings" : undefined);
</script>

<svelte:head>
    <title>{title}</title>
</svelte:head>

<ZabiPlatformProvider {...native}>
    <AppShell>
        {#snippet header()}
            <AppBar {title} backHref={back} backText={back && "Settings"} />
        {/snippet}

        <ConnectionStatus />
        <div class="mx-auto flex max-w-[34rem] flex-col gap-6 p-4">
            {@render children()}
        </div>

        {#snippet footer()}
            <BottomTabBar items={tabs} active={page.url.pathname} />
        {/snippet}
    </AppShell>
    <Toaster mode="auto" />
</ZabiPlatformProvider>
