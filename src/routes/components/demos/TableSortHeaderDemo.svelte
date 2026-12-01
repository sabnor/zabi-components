<script lang="ts">
    import Table from "../../../components/atoms/Table.svelte";
    import TableSortHeader from "../../../components/atoms/TableSortHeader.svelte";
    import type { TableSortDirection } from "../../../components/util/table-sort.js";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const invoices = [
        { customer: "Björk AB", status: "Paid", amount: 4200 },
        { customer: "Alm & Co", status: "Sent", amount: 12800 },
        { customer: "Cedern HB", status: "Draft", amount: 950 },
    ];

    let column = $state<"customer" | "amount">("customer");
    let direction = $state<TableSortDirection>("asc");

    const rows = $derived(
        [...invoices].sort((a, b) => {
            const order =
                column === "customer" ? a.customer.localeCompare(b.customer, "sv") : a.amount - b.amount;
            return direction === "asc" ? order : -order;
        }),
    );

    function sortBy(next: "customer" | "amount", order: TableSortDirection) {
        column = next;
        direction = order;
    }
</script>

<div class="w-full" data-testid="table-sort-demo-{exampleIndex}">
    <Table
        caption={exampleIndex === 0 ? "Invoices" : "Invoices, stacked on a phone"}
        stacked={exampleIndex === 0 ? false : "sm"}
    >
        <thead>
            <tr class="border-b border-border bg-surface-elevated">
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
            {#each rows as row (row.customer)}
                <tr>
                    <td class="px-4 py-3" data-label="Customer">{row.customer}</td>
                    <td class="px-4 py-3" data-label="Status">{row.status}</td>
                    <td class="px-4 py-3 text-end tabular-nums" data-label="Amount">{row.amount}</td>
                </tr>
            {/each}
        </tbody>
    </Table>
</div>
