<script lang="ts">
    import TableSortHeaderDemo from '../../routes/components/demos/TableSortHeaderDemo.svelte';

    let { stacked = false }: { stacked?: boolean } = $props();
</script>

<TableSortHeaderDemo exampleIndex={stacked ? 1 : 0} />
