<script lang="ts">
    import { page } from "$app/stores";
    import Button from "../../../components/atoms/Button.svelte";
    import Table, { type TableStacked } from "../../../components/atoms/Table.svelte";
    import TableRowSelect from "../../../components/atoms/TableRowSelect.svelte";
    import TableSelectAll from "../../../components/atoms/TableSelectAll.svelte";
    import TableSortHeader from "../../../components/atoms/TableSortHeader.svelte";
    import TableBulkBar from "../../../components/molecules/TableBulkBar.svelte";
    import { summarizeSelection } from "../../../components/util/table-selection.js";

    /**
     * A table with selection that the page changes from outside, for
     * playwright/table-selection.spec.ts: rows that disappear or come back
     * while selected, a row that becomes disabled, an emptied table, an app
     * that refuses or answers late. The buttons are plain page controls, so the
     * spec needs no window hook.
     *
     * Options in the query:
     * - `stacked` (`true`, `sm`, or none), `sort=1` for sort headers beside the select-all box;
     * - `prune=0` for an app that does not drop the ids of vanished rows;
     * - `bar=after` puts the bar after the table;
     * - `mode=reject|some|later`: the app refuses a change, takes only the first
     *   two rows of a select-all, or applies the change 150ms late;
     * - `form=1` puts everything in a form with a reset button;
     * - `other=before|after` adds a second table beside the bar's, `tableid=1` gives the bar its table's id;
     * - `n=40` makes a long table, `nested=1` puts it in a scroller of its own;
     * - `delete=later` clears the selection first and removes the rows 150ms later;
     * - `flush=1` adds two full-width scrollers, one with the select column first and one with it last, its
     *   cells without padding (`px-0`) so the box is flush with the table's edge: the box's hit area must
     *   not add sideways scroll to the table, its scrollers or the page.
     */
    const params = $derived($page.url.searchParams);
    const stackedParam = $derived(params.get("stacked"));
    const stacked = $derived<TableStacked>(
        stackedParam === "true" ? true : stackedParam === "sm" ? "sm" : false,
    );
    const sortable = $derived(params.get("sort") === "1");
    const prune = $derived(params.get("prune") !== "0");
    const barAfter = $derived(params.get("bar") === "after");
    const mode = $derived(params.get("mode") ?? "accept");
    const inForm = $derived(params.get("form") === "1");
    const nested = $derived(params.get("nested") === "1");
    const deleteLater = $derived(params.get("delete") === "later");
    const flush = $derived(params.get("flush") === "1");
    /** A second table before or after the first (`other=before|after`), and the bar given its own table (`tableid=1`). */
    const other = $derived(params.get("other"));
    const tableIdOption = $derived(params.get("tableid") === "1");
    const total = $derived(Math.max(5, Number(params.get("n") ?? 5) || 5));

    type Row = { id: string; name: string; amount: number; disabled?: boolean };
    const NAMES: Row[] = [
        { id: "a", name: "Ada", amount: 30 },
        { id: "b", name: "Bo", amount: 10 },
        { id: "c", name: "Cia", amount: 20, disabled: true },
        { id: "d", name: "Dan", amount: 50 },
        { id: "e", name: "Eva", amount: 40 },
    ];
    const make = (count: number): Row[] => [
        ...NAMES,
        ...Array.from({ length: Math.max(0, count - NAMES.length) }, (_, index) => ({
            id: `r${index + 6}`,
            name: `Row ${index + 6}`,
            amount: index + 6,
        })),
    ];

    // The size is read once, as the page is made.
    // svelte-ignore state_referenced_locally
    const all = make(total);
    let rows = $state<Row[]>(all);
    let selected = $state(new Set<string>());
    let direction = $state<"asc" | "desc" | null>(null);
    let calls = $state(0);

    const shown = $derived(
        direction ? [...rows].sort((a, b) => (direction === "asc" ? a.amount - b.amount : b.amount - a.amount)) : rows,
    );
    const summary = $derived(summarizeSelection(selected, shown));

    $effect(() => {
        if (prune && summary.stale.length > 0) {
            selected = new Set([...selected].filter((id) => !summary.stale.includes(id)));
        }
    });

    function apply(change: () => void) {
        if (mode === "reject") return;
        if (mode === "later") setTimeout(change, 150);
        else change();
    }

    function toggle(id: string, on: boolean) {
        calls += 1;
        apply(() => {
            const next = new Set(selected);
            if (on) next.add(id);
            else next.delete(id);
            selected = next;
        });
    }

    function toggleAll(on: boolean) {
        calls += 1;
        apply(() => {
            const enabled = shown.filter((row) => !row.disabled).map((row) => row.id);
            selected = on ? new Set(mode === "some" ? enabled.slice(0, 2) : enabled) : new Set();
        });
    }

    function remove() {
        const ids = summary.ids;
        if (deleteLater) {
            selected = new Set();
            setTimeout(() => (rows = rows.filter((row) => !ids.includes(row.id))), 150);
        } else {
            rows = rows.filter((row) => !ids.includes(row.id));
        }
    }
</script>

<svelte:head>
    <title>Table selection lab</title>
</svelte:head>

{#snippet bar()}
    <TableBulkBar
        count={summary.count}
        onclear={() => (selected = new Set())}
        tableId={tableIdOption ? "lab-main-table" : undefined}
        data-testid="lab-bar"
    >
        {#snippet actions()}
            <Button variant="danger" size="sm" data-testid="lab-delete" onclick={remove}>Delete</Button>
        {/snippet}
    </TableBulkBar>
{/snippet}

{#snippet otherTable()}
    <div data-testid="lab-other">
        <Table caption="Other people" captionHidden>
            <thead>
                <tr>
                    <TableSelectAll selected={0} total={1} label="Select all other" />
                </tr>
            </thead>
            <tbody>
                <tr><td class="px-4 py-3">Another table, with a selection of its own</td></tr>
            </tbody>
        </Table>
    </div>
{/snippet}

{#snippet table()}
    <div data-testid="lab-table">
        <Table caption="People" captionHidden {stacked} id="lab-main-table">
            <thead>
                <tr class="border-b border-border bg-surface-elevated">
                    <TableSelectAll selected={summary.count} total={summary.total} onchange={toggleAll} />
                    <th class="px-4 py-3 font-medium text-headline">Name</th>
                    {#if sortable}
                        <TableSortHeader
                            label="Amount"
                            align="end"
                            direction={direction}
                            onsort={(next) => (direction = next)}
                        />
                    {:else}
                        <th class="px-4 py-3 text-end font-medium text-headline">Amount</th>
                    {/if}
                </tr>
            </thead>
            <tbody class="divide-y divide-border">
                {#each shown as row (row.id)}
                    <tr>
                        <TableRowSelect
                            label={row.name}
                            checked={selected.has(row.id)}
                            disabled={row.disabled}
                            onchange={(on) => toggle(row.id, on)}
                        />
                        <td class="px-4 py-3" data-label="Name">{row.name}</td>
                        <td class="px-4 py-3 text-end tabular-nums" data-label="Amount">{row.amount}</td>
                    </tr>
                {/each}
            </tbody>
        </Table>
    </div>
{/snippet}

{#snippet content()}
    <div class="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" data-testid="drop-first" onclick={() => (rows = rows.filter((row) => row.id !== "a"))}>
            Drop Ada
        </Button>
        <Button size="sm" variant="secondary" data-testid="disable-bo" onclick={() => (rows = rows.map((row) => (row.id === "b" ? { ...row, disabled: true } : row)))}>
            Disable Bo
        </Button>
        <Button size="sm" variant="secondary" data-testid="empty" onclick={() => (rows = [])}>Empty the table</Button>
        <Button size="sm" variant="secondary" data-testid="restore" onclick={() => (rows = all)}>Restore rows</Button>
        {#if inForm}
            <button type="reset" data-testid="lab-reset" class="rounded border border-border px-3 py-1 text-sm">Reset form</button>
        {/if}
    </div>

    {#if flush}
        <!-- Full-width scrollers. `w-px` shrinks the select column to its box, so the box is flush with the table's edge. -->
        <div data-testid="lab-flush-start" class="relative w-full overflow-x-auto">
            <Table caption="Flush at the start" captionHidden>
                <thead>
                    <tr>
                        <TableSelectAll class="px-0 w-px" selected={0} total={1} label="Select all flush start" />
                        <th class="px-4 py-3">Name</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <TableRowSelect class="px-0 w-px" label="Flush start row" checked={false} />
                        <td class="px-4 py-3">Ada</td>
                    </tr>
                </tbody>
            </Table>
        </div>
        <div data-testid="lab-flush-end" class="relative w-full overflow-x-auto">
            <Table caption="Flush at the end" captionHidden>
                <thead>
                    <tr>
                        <th class="px-4 py-3">Name</th>
                        <TableSelectAll class="px-0 w-px" selected={0} total={1} label="Select all flush end" />
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td class="px-4 py-3">Ada</td>
                        <TableRowSelect class="px-0 w-px" label="Flush end row" checked={false} />
                    </tr>
                </tbody>
            </Table>
        </div>
    {/if}
    {#if other === "before"}{@render otherTable()}{/if}
    {#if !barAfter}{@render bar()}{/if}
    {#if nested}
        <div class="h-80 overflow-y-auto" data-testid="lab-scroller">{@render table()}</div>
    {:else}
        {@render table()}
    {/if}
    {#if barAfter}{@render bar()}{/if}
    {#if other === "after"}{@render otherTable()}{/if}

    <p class="text-sm text-description">
        Held by the app: <span data-testid="lab-held">{[...selected].sort().join(",")}</span>. Acted on:
        <span data-testid="lab-acts-on">{summary.ids.join(",")}</span>. Changes heard:
        <span data-testid="lab-calls">{calls}</span>.
    </p>
    <button type="button" data-testid="lab-after" class="self-start rounded border border-border px-3 py-2 text-sm">
        A control after the table
    </button>
{/snippet}

<main class="mx-auto flex max-w-3xl flex-col gap-4 p-4">
    <h1 class="text-xl font-semibold">Table selection lab</h1>
    {#if inForm}
        <form class="flex flex-col gap-4" data-testid="lab-form">{@render content()}</form>
    {:else}
        {@render content()}
    {/if}
</main>
