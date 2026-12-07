<script lang="ts">
    import { onMount } from "svelte";
    import Button from "../../../components/atoms/Button.svelte";
    import Pagination from "../../../components/molecules/Pagination.svelte";

    /**
     * One Pagination and a control outside it, for playwright/pagination.spec.ts.
     *
     * The app changing the page or the count by itself, while focus stays on
     * the control being tested: a button to press would move focus, so the
     * changes come as a window event, `pagination-lab`, with `{ page?, pageCount? }`.
     * Only this page listens, and there is one Pagination here, so the event
     * cannot reach another copy.
     */
    let page = $state(3);
    let pageCount = $state(5);
    let changes = $state(0);

    onMount(() => {
        const listener = (event: Event) => {
            const detail = (event as CustomEvent<{ page?: number; pageCount?: number }>).detail ?? {};
            if (detail.pageCount !== undefined) pageCount = detail.pageCount;
            if (detail.page !== undefined) page = detail.page;
            changes += 1;
        };
        window.addEventListener("pagination-lab", listener);
        return () => window.removeEventListener("pagination-lab", listener);
    });
</script>

<svelte:head>
    <title>Pagination lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<!-- A phone's page: the whole width with the usual 16px of padding, which is
what a Pagination sits in in an app. The docs card around a demo is narrower. -->
<main class="space-y-4 px-4 py-4" data-testid="lab">
    <h1 class="text-lg font-semibold text-headline">Pagination lab</h1>
    <Pagination bind:page {pageCount} label="Lab pages" data-testid="lab-pagination" />
    <p class="text-sm text-description">
        page <output data-testid="lab-page">{page}</output> of <output data-testid="lab-count">{pageCount}</output>,
        changes from outside: <output data-testid="lab-changes">{changes}</output>
    </p>
    <Button variant="outline" size="sm" data-testid="lab-outside">A control outside</Button>
</main>
