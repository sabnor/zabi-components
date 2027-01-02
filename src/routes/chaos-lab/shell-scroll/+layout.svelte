<script lang="ts">
    import type { Snippet } from "svelte";
    import { afterNavigate, goto, snapshot as navigationSnapshot } from "$app/navigation";
    import { page } from "$app/state";
    import AppBar from "../../../components/molecules/AppBar.svelte";
    import AppShell from "../../../components/organisms/AppShell.svelte";

    let { children }: { children: Snippet } = $props();

    /** `?plain` leaves SvelteKit alone; `?old` is the way for a SvelteKit without the `snapshot` function. */
    const way = $derived(page.url.searchParams.has("plain") ? "plain" : page.url.searchParams.has("old") ? "old" : "new");

    const scroller = () => document.querySelector("[data-app-shell-scroller]");

    let left = "";
    navigationSnapshot({
        capture: () => {
            left = location.pathname;
            return scroller()?.scrollTop ?? 0;
        },
        restore: (top) => {
            if (way === "new") scroller()?.scrollTo(0, top);
        },
        reset: () => {
            if (way === "new" && location.pathname !== left && !location.hash) scroller()?.scrollTo(0, 0);
        },
    });

    export const snapshot = {
        capture: () => scroller()?.scrollTop ?? 0,
        restore: (top: number) => {
            if (way === "old") scroller()?.scrollTo(0, top);
        },
    };

    afterNavigate(({ from, to, type }) => {
        if (way !== "old" || type === "popstate" || type === "enter") return;
        if (to?.url.pathname !== from?.url.pathname && !to?.url.hash) scroller()?.scrollTo(0, 0);
    });
</script>

<div class="fixed inset-0 z-overlay bg-surface-base">
    <AppShell contentElement="div">
        {#snippet header()}<AppBar title="Trips" />{/snippet}
        <a class="p-4 underline" href="{page.url.pathname}{page.url.search}#row-30">To row 30</a>
        <a class="p-4 underline" href="/chaos-lab/shell-scroll/{page.url.pathname.endsWith("list") ? "detail" : "list"}{page.url.search}#row-50">To row 50 of the other</a>
        <button type="button" onclick={() => goto(`?${way === "new" ? "" : `${way}&`}f=1`, { reset: false })}>Filter</button>
        {@render children()}
    </AppShell>
</div>
