<script lang="ts">
    import type { Snippet } from "svelte";
    import { afterNavigate, snapshot as navigationSnapshot } from "$app/navigation";
    import { page } from "$app/state";
    import AppBar from "../../../components/molecules/AppBar.svelte";
    import AppShell from "../../../components/organisms/AppShell.svelte";

    let { children }: { children: Snippet } = $props();

    /** `?plain` leaves SvelteKit alone; `?old` is the way for a SvelteKit without the `snapshot` function. */
    const way = $derived(page.url.searchParams.has("plain") ? "plain" : page.url.searchParams.has("old") ? "old" : "new");

    const scroller = () => document.querySelector("[data-app-shell-scroller]");

    navigationSnapshot({
        capture: () => scroller()?.scrollTop ?? 0,
        restore: (top) => {
            if (way === "new") scroller()?.scrollTo(0, top);
        },
        reset: () => {
            if (way === "new") scroller()?.scrollTo(0, 0);
        },
    });

    export const snapshot = {
        capture: () => scroller()?.scrollTop ?? 0,
        restore: (top: number) => {
            if (way === "old") scroller()?.scrollTo(0, top);
        },
    };

    afterNavigate(({ type }) => {
        if (way === "old" && type !== "popstate" && type !== "enter") scroller()?.scrollTo(0, 0);
    });
</script>

<div class="fixed inset-0 z-overlay bg-surface-base">
    <AppShell contentElement="div">
        {#snippet header()}<AppBar title="Trips" />{/snippet}
        <a class="p-4 underline" href="{page.url.pathname}{page.url.search}#row-30">To row 30</a>
        {@render children()}
    </AppShell>
</div>
