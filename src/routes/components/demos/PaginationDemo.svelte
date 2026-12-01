<script lang="ts">
    import { onMount } from "svelte";
    import Pagination from "../../../components/molecules/Pagination.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    /** Orders to page through: the app's data. */
    const orders = Array.from({ length: 47 }, (_, index) => `Order #${1001 + index}`);
    const perPage = 10;

    let page = $state(1);
    const rows = $derived(orders.slice((page - 1) * perPage, page * perPage));

    /**
     * The links example keeps its page in the address, as an app with a route would: here, in a hash
     * (`#page-5`). The page is read from the address and nothing else: a click follows the link, the hash
     * changes, and the page with it, so the control can never say a page the address does not.
     * Without a hash it is page 3. Read after mount, so the server and the first render agree.
     */
    let hash = $state("");
    const linkPage = $derived(Number(/^#page-(\d+)$/.exec(hash)?.[1] ?? 3));
    onMount(() => {
        const read = () => (hash = window.location.hash);
        read();
        window.addEventListener("hashchange", read);
        return () => window.removeEventListener("hashchange", read);
    });
    let large = $state(500);
    let wide = $state(500);
    let narrow = $state(500);
    let translated = $state(4);
</script>

{#if exampleIndex === 0}
    <div class="w-full space-y-4">
        <ul class="divide-y divide-border rounded-container border border-border" data-testid="pagination-demo-rows">
            {#each rows as row (row)}
                <li class="px-4 py-2 text-sm text-headline">{row}</li>
            {/each}
        </ul>
        <Pagination
            bind:page
            pageCount={Math.ceil(orders.length / perPage)}
            label="Orders pages"
            data-testid="pagination-demo-basic"
        />
        <p class="text-center text-sm text-description">
            page: <span data-testid="pagination-demo-basic-value">{page}</span>
        </p>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full space-y-3">
        <Pagination
            page={linkPage}
            pageCount={12}
            href={(n) => `#page-${n}`}
            label="Orders pages"
            data-testid="pagination-demo-links"
        />
        <p class="text-center text-sm text-description">
            Every control is a link: open one in a new tab. Page
            <span data-testid="pagination-demo-links-value">{linkPage}</span>.
        </p>
    </div>
{:else if exampleIndex === 2}
    <div class="w-full space-y-4" data-testid="pagination-demo-large">
        <Pagination bind:page={large} pageCount={1000} label="Large total" />
        <Pagination bind:page={wide} pageCount={1000} siblings={2} label="Two siblings" />
        <Pagination bind:page={narrow} pageCount={1000} siblings={0} label="No siblings" />
    </div>
{:else if exampleIndex === 3}
    <div class="w-full">
        <Pagination
            bind:page={translated}
            pageCount={12}
            strings={{
                label: "Sidnumrering",
                previous: "Föregående",
                next: "Nästa",
                pageLabel: (n) => `Sida ${n}`,
                status: (n, total) => `Sida ${n} av ${total}`,
            }}
            data-testid="pagination-demo-translated"
        />
    </div>
{/if}
