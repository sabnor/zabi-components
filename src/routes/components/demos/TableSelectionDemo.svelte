<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Table from "../../../components/atoms/Table.svelte";
    import TableRowSelect from "../../../components/atoms/TableRowSelect.svelte";
    import TableSelectAll from "../../../components/atoms/TableSelectAll.svelte";
    import TableSortHeader from "../../../components/atoms/TableSortHeader.svelte";
    import TableBulkBar from "../../../components/molecules/TableBulkBar.svelte";
    import { summarizeSelection } from "../../../components/util/table-selection.js";
    import type { TableSortDirection } from "../../../components/util/table-sort.js";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    // Example 1 puts the bar after the table, for a long one: the person who picks row 20 is already there.
    const barAfter = $derived(exampleIndex === 1);

    type Invoice = { id: string; customer: string; status: string; amount: number; locked?: boolean };

    const INVOICES: Invoice[] = [
        { id: "a", customer: "Björk AB", status: "Paid", amount: 4200 },
        { id: "b", customer: "Alm & Co", status: "Sent", amount: 12800 },
        { id: "c", customer: "Cedern HB", status: "Archived", amount: 950, locked: true },
        { id: "d", customer: "Dahl Bygg", status: "Draft", amount: 7300 },
    ];

    // The app owns the rows, the selection and the sorting.
    let invoices = $state<Invoice[]>(INVOICES);
    let selected = $state(new Set<string>());
    let column = $state<"customer" | "amount">("customer");
    let direction = $state<TableSortDirection>("asc");

    const rows = $derived(
        [...invoices].sort((a, b) => {
            const order =
                column === "customer" ? a.customer.localeCompare(b.customer, "sv") : a.amount - b.amount;
            return direction === "asc" ? order : -order;
        }),
    );

    // What is really selected: rows that are there and not disabled.
    const summary = $derived(
        summarizeSelection(
            selected,
            rows.map((row) => ({ id: row.id, disabled: row.locked })),
        ),
    );

    // The table never edits the selection. The app drops the ids of rows that are gone.
    $effect(() => {
        if (summary.stale.length > 0) {
            selected = new Set([...selected].filter((id) => !summary.stale.includes(id)));
        }
    });

    function sortBy(next: "customer" | "amount", order: TableSortDirection) {
        column = next;
        direction = order;
    }

    function toggle(id: string, on: boolean) {
        const next = new Set(selected);
        if (on) next.add(id);
        else next.delete(id);
        selected = next;
    }

    function toggleAll(on: boolean) {
        selected = on ? new Set(rows.filter((row) => !row.locked).map((row) => row.id)) : new Set();
    }

    function removeSelected() {
        invoices = invoices.filter((row) => !summary.ids.includes(row.id));
    }
</script>

{#snippet bar()}
    <!-- tableId: this page shows several of these demos, each with a table of its own. Ids are unique per example. -->
    <TableBulkBar
        count={summary.count}
        onclear={() => (selected = new Set())}
        tableId="table-selection-demo-table-{exampleIndex}"
        data-testid="table-selection-demo-bar-{exampleIndex}"
    >
        {#snippet actions()}
            <Button variant="danger" size="sm" onclick={removeSelected}>Delete</Button>
        {/snippet}
    </TableBulkBar>
{/snippet}

<div class="w-full" data-testid="table-selection-demo-{exampleIndex}">
    {#if !barAfter}{@render bar()}{/if}
    <Table caption="Invoices" captionHidden stacked="sm" id="table-selection-demo-table-{exampleIndex}">
        <thead>
            <tr class="border-b border-border bg-surface-elevated">
                <TableSelectAll selected={summary.count} total={summary.total} onchange={toggleAll} />
                <TableSortHeader
                    label="Customer"
                    direction={column === "customer" ? direction : null}
                    onsort={(next) => sortBy("customer", next)}
                />
                <th class="px-4 py-3 font-medium text-headline">Status</th>
                <TableSortHeader
                    label="Amount"
                    align="end"
                    direction={column === "amount" ? direction : null}
                    onsort={(next) => sortBy("amount", next)}
                />
            </tr>
        </thead>
        <tbody class="divide-y divide-border">
            {#each rows as row (row.id)}
                <tr>
                    <TableRowSelect
                        label={row.customer}
                        checked={selected.has(row.id)}
                        disabled={row.locked}
                        onchange={(on) => toggle(row.id, on)}
                    />
                    <td class="px-4 py-3" data-label="Customer">{row.customer}</td>
                    <td class="px-4 py-3" data-label="Status">{row.status}</td>
                    <td class="px-4 py-3 text-end tabular-nums" data-label="Amount">{row.amount}</td>
                </tr>
            {/each}
        </tbody>
    </Table>
    {#if barAfter}{@render bar()}{/if}
    {#if invoices.length < INVOICES.length}
        <div class="mt-2">
            <Button variant="ghost" size="sm" onclick={() => (invoices = INVOICES)}>Restore invoices</Button>
        </div>
    {/if}
</div>
