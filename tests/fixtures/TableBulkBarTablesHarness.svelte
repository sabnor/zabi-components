<script lang="ts">
    import Button from "../../src/components/atoms/Button.svelte";
    import Table from "../../src/components/atoms/Table.svelte";
    import TableSelectAll from "../../src/components/atoms/TableSelectAll.svelte";
    import TableBulkBar from "../../src/components/molecules/TableBulkBar.svelte";

    /**
     * Where the bar stands among tables, for the focus it falls back to when the box it came
     * from is gone. Each table has one select-all box, named by its table ("Select all A").
     * `hold` raises the bar and is taken away, so it is not a place to return to.
     */
    type Layout =
        | "bar-table"
        | "table-bar"
        | "barA-A-barB-B"
        | "A-bar-B"
        | "A-bar-heading-B"
        | "wrapped"
        | "nested"
        | "none";

    let {
        layout,
        tableId,
        withReturnFocus = false,
    }: { layout: Layout; tableId?: string; withReturnFocus?: boolean } = $props();

    let count = $state(0);
    let used = $state(false);
    let chosen = $state<HTMLElement>();
</script>

{#snippet table(name: string, id?: string)}
    <div>
        <Table caption="Table {name}" {id}>
            <thead>
                <tr>
                    <TableSelectAll selected={0} total={1} label="Select all {name}" />
                </tr>
            </thead>
            <tbody>
                <tr><td>{name}</td></tr>
            </tbody>
        </Table>
    </div>
{/snippet}

{#snippet bar(testid: string, forTable?: string)}
    <TableBulkBar
        {count}
        data-testid={testid}
        tableId={forTable}
        returnFocus={withReturnFocus ? () => chosen : undefined}
    >
        {#snippet actions()}
            <Button size="sm" data-testid="drop-{testid}" onclick={() => (count = 0)}>Drop</Button>
        {/snippet}
    </TableBulkBar>
{/snippet}

{#if !used}
    <button type="button" data-testid="hold" onclick={() => ((count = 1), (used = true))}>Hold</button>
{/if}

{#if layout === "bar-table"}
    {@render bar("bar", tableId)}
    {@render table("A")}
{:else if layout === "table-bar"}
    {@render table("A")}
    {@render bar("bar", tableId)}
{:else if layout === "barA-A-barB-B"}
    {@render bar("barA")}
    {@render table("A")}
    {@render bar("barB", tableId)}
    {@render table("B", "table-b")}
{:else if layout === "A-bar-B"}
    {@render table("A", "table-a")}
    {@render bar("bar", tableId)}
    {@render table("B", "table-b")}
{:else if layout === "A-bar-heading-B"}
    {@render table("A")}
    {@render bar("bar")}
    <h2>Heading</h2>
    {@render table("B")}
{:else if layout === "wrapped"}
    <section>
        {@render bar("bar")}
        <div class="wrapper"><div>{@render table("A")}</div></div>
    </section>
    <section>{@render table("B")}</section>
{:else if layout === "nested"}
    {@render bar("bar")}
    <Table caption="Outer">
        <tbody>
            <tr>
                <td>{@render table("Inner")}</td>
            </tr>
        </tbody>
    </Table>
{:else}
    {@render bar("bar")}
{/if}

<button type="button" data-testid="chosen" bind:this={chosen}>Chosen</button>
<button type="button" data-testid="after">After</button>
