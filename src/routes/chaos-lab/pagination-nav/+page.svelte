<script lang="ts">
    /** The rows: what the load returned for the address. The Pagination is in the layout, see +layout.svelte. */
    let { data } = $props();
</script>

<p class="px-4 text-sm text-description">
    rows are for page <output data-testid="nav-data-page">{data.page}</output>
</p>
