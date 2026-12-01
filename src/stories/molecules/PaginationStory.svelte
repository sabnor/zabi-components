<script lang="ts">
    import Pagination from "../../components/molecules/Pagination.svelte";

    interface Props {
        /** How many pages there are. */
        pageCount?: number;
        /** The page to start at, counted from 1. */
        start?: number;
        /** Pages shown either side of the current one. */
        siblings?: number;
        /**
         * Real links instead of buttons: each goes to a hash, so the story stays where it is. With
         * `href` a click does not change the page; the page changes when the (simulated) navigation
         * ends, as an app's page changes when its address does. See `navigate` below.
         */
        links?: boolean;
        /** Swedish strings. */
        swedish?: boolean;
        /** Width of the box around the row, in px. */
        frameWidth?: number;
    }

    let {
        pageCount = 20,
        start = 5,
        siblings = 1,
        links = false,
        swedish = false,
        frameWidth = 640,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let page = $state(start);

    /**
     * A stand-in for an app's router, for the links mode. In an app the address decides the page: a click
     * follows the link, the app loads the rows, and the page it passes changes when that navigation has
     * finished (it may be cancelled or fail, and then it does not change). Here nothing is loaded and
     * nothing is cancelled, so the "navigation" is a short wait, and the page changes only when it ends;
     * a newer click replaces one still waiting, as a newer navigation does. `onpagechange` is the click
     * ("the person asked for this page"), never the change itself.
     *
     * The links are `#page-n`. In Storybook the story is in an iframe, so a hash only changes the
     * iframe's own address and never Storybook's (the manager is another window), and nothing here reads it.
     */
    let navigation: ReturnType<typeof setTimeout> | undefined;
    function navigate(n: number) {
        clearTimeout(navigation);
        navigation = setTimeout(() => (page = n), 250);
    }
    $effect(() => () => clearTimeout(navigation));
</script>

<div class="space-y-3" style:width="min(100%, {frameWidth}px)">
    <Pagination
        bind:page
        {pageCount}
        {siblings}
        href={links ? (n) => `#page-${n}` : undefined}
        onpagechange={links ? navigate : undefined}
        label={swedish ? "Sidor i beställningar" : "Orders pages"}
        strings={swedish
            ? {
                  previous: "Föregående",
                  next: "Nästa",
                  pageLabel: (n) => `Sida ${n}`,
                  status: (n, total) => `Sida ${n} av ${total}`,
              }
            : undefined}
    />
    <p class="text-center text-sm text-description">{swedish ? "Sida" : "Page"} {page}</p>
</div>
