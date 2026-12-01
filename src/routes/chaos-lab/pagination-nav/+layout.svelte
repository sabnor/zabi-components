<script lang="ts">
    import { afterNavigate, beforeNavigate } from "$app/navigation";
    import { page as route } from "$app/state";
    import { onMount, type Snippet } from "svelte";
    import Pagination from "../../../components/molecules/Pagination.svelte";

    /**
     * Pagination with `href` on real SvelteKit navigation, for
     * playwright/pagination.spec.ts. The page is in the address (`?p=`); the
     * layout's load reads it, the page's load returns the rows for it
     * (+page.ts), and the app says how it uses the control with `?mode=`:
     *
     *   unbound   page={data.page}
     *   bound     bind:page, brought back to data.page when the data changes
     *   callback  page={data.page} and an `onpagechange` that only records
     *
     * The control is in the LAYOUT, so it stays when the page's load fails and
     * the error page (+error.svelte) takes the place of the rows. What a
     * navigation did is counted here (started, cancelled, completed) so a test
     * can see the outcome before it looks at the control. A window event,
     * `pagination-nav-lab` with `{ block: boolean }`, makes the next
     * navigations be cancelled, like `beforeNavigate` does for unsaved
     * changes; it moves no focus. Page 7 is refused (redirect to 3) and page 10
     * fails (error 500). `data-sveltekit-keepfocus` is on the control, as the
     * docs advise, so what the component does with focus can be seen.
     */
    let { data, children }: { data: { mode: string; page: number }; children: Snippet } = $props();

    let block = $state(false);
    let started = $state(0);
    let cancelled = $state(0);
    let completed = $state(0);
    let told = $state<number[]>([]);

    // svelte-ignore state_referenced_locally
    let bound = $state(data.page);
    $effect.pre(() => {
        bound = data.page;
    });

    const href = (n: number) => `/chaos-lab/pagination-nav?mode=${data.mode}&p=${n}`;

    beforeNavigate((navigation) => {
        started += 1;
        if (block && navigation.type === "link") {
            navigation.cancel();
            cancelled += 1;
        }
    });
    afterNavigate(() => {
        completed += 1;
    });

    onMount(() => {
        const listener = (event: Event) => {
            block = Boolean((event as CustomEvent<{ block?: boolean }>).detail?.block);
        };
        window.addEventListener("pagination-nav-lab", listener);
        return () => window.removeEventListener("pagination-nav-lab", listener);
    });
</script>

<svelte:head>
    <title>Pagination navigation lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-4 px-4 py-4" data-testid="nav-lab">
    <h1 class="text-lg font-semibold text-headline">Pagination navigation lab</h1>
    {#if data.mode === "bound"}
        <Pagination
            bind:page={bound}
            pageCount={12}
            {href}
            label="Lab pages"
            data-sveltekit-keepfocus
            data-testid="nav-pagination"
        />
    {:else if data.mode === "callback"}
        <Pagination
            page={data.page}
            pageCount={12}
            {href}
            onpagechange={(n) => (told = [...told, n])}
            label="Lab pages"
            data-sveltekit-keepfocus
            data-testid="nav-pagination"
        />
    {:else}
        <Pagination
            page={data.page}
            pageCount={12}
            {href}
            label="Lab pages"
            data-sveltekit-keepfocus
            data-testid="nav-pagination"
        />
    {/if}
    {@render children()}
    <ul class="text-sm text-description">
        <li>mode <output data-testid="nav-mode">{data.mode}</output></li>
        <li>address <output data-testid="nav-url">{route.url.pathname}{route.url.search}</output></li>
        <li>
            navigations started <output data-testid="nav-started">{started}</output>, cancelled
            <output data-testid="nav-cancelled">{cancelled}</output>, completed
            <output data-testid="nav-completed">{completed}</output>
        </li>
        <li>onpagechange was told <output data-testid="nav-told">{told.join(",")}</output></li>
    </ul>
</main>
