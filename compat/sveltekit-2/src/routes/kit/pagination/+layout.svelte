<script lang="ts">
    import { afterNavigate, beforeNavigate } from "$app/navigation";
    import { onMount, type Snippet } from "svelte";
    import { Pagination } from "zabi-components";

    /**
     * Pagination with `href` on SvelteKit's own navigation: the page of src/routes/chaos-lab/pagination-nav in
     * the main repository, written against the package. The page is in the address (`?p=`); the layout's load
     * reads it, the page's load returns the rows for it, and `?mode=` says how the app uses the control:
     *
     *   unbound   page={data.page}
     *   bound     bind:page, brought back to data.page when the data changes
     *   callback  page={data.page} and an `onpagechange` that only records
     *
     * A window event, `pagination-nav-lab` with `{ block: boolean }`, makes the next navigations be cancelled.
     * The app sets no data-sveltekit-keepfocus: the component does.
     */
    let { data, children }: { data: { mode: string; page: number; address: string }; children: Snippet } = $props();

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

    const href = (n: number) => `/kit/pagination?mode=${data.mode}&p=${n}`;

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
    <title>Pagination on SvelteKit navigation</title>
</svelte:head>

<main class="space-y-4 px-4 py-4" data-testid="nav-lab">
    <h1 class="text-lg font-semibold text-headline">Pagination on SvelteKit navigation</h1>
    {#if data.mode === "bound"}
        <Pagination bind:page={bound} pageCount={12} {href} label="Lab pages" data-testid="nav-pagination" />
    {:else if data.mode === "callback"}
        <Pagination
            page={data.page}
            pageCount={12}
            {href}
            onpagechange={(n) => (told = [...told, n])}
            label="Lab pages"
            data-testid="nav-pagination"
        />
    {:else}
        <Pagination page={data.page} pageCount={12} {href} label="Lab pages" data-testid="nav-pagination" />
    {/if}
    {@render children()}
    <ul class="text-sm text-description">
        <li>mode <output data-testid="nav-mode">{data.mode}</output></li>
        <li>address <output data-testid="nav-url">{data.address}</output></li>
        <li>
            navigations started <output data-testid="nav-started">{started}</output>, cancelled
            <output data-testid="nav-cancelled">{cancelled}</output>, completed
            <output data-testid="nav-completed">{completed}</output>
        </li>
        <li>onpagechange was told <output data-testid="nav-told">{told.join(",")}</output></li>
    </ul>
</main>
