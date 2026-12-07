<script lang="ts">
    import Pagination from "../../src/components/molecules/Pagination.svelte";
    import type { PaginationStrings } from "../../src/components/util/pagination";

    interface Props {
        pageCount?: number;
        initial?: number;
        siblings?: number;
        href?: (page: number) => string;
        label?: string;
        strings?: Partial<PaginationStrings>;
        onpagechange?: (page: number) => void;
    }

    let {
        pageCount = 10,
        initial = 5,
        siblings,
        href,
        label,
        strings,
        onpagechange,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let page = $state(initial);
</script>

<Pagination
    bind:page
    {pageCount}
    {siblings}
    {href}
    {label}
    {strings}
    {onpagechange}
    class="from-the-app"
    data-testid="pagination"
/>
<output data-testid="bound">{page}</output>
<button type="button" onclick={() => (page = 1)}>First</button>
<button type="button" onclick={() => (page = pageCount - 1)}>Almost last</button>
<button type="button" onclick={() => (page = 99999)}>Far</button>
