<script lang="ts">
    import Button from "../../src/components/atoms/Button.svelte";
    import Table, { type TableStacked } from "../../src/components/atoms/Table.svelte";
    import TableRowSelect from "../../src/components/atoms/TableRowSelect.svelte";
    import TableSelectAll from "../../src/components/atoms/TableSelectAll.svelte";
    import TableSortHeader from "../../src/components/atoms/TableSortHeader.svelte";
    import TableBulkBar from "../../src/components/molecules/TableBulkBar.svelte";
    import { summarizeSelection } from "../../src/components/util/table-selection";

    interface Row {
        id: string;
        name: string;
        disabled?: boolean;
    }

    interface Props {
        rows?: Row[];
        initial?: string[];
        stacked?: TableStacked;
        sortable?: boolean;
        /** The app drops the ids of rows that are gone, as the demo does. */
        prune?: boolean;
        /**
         * What the app does with a change: `accept` applies it at once, `reject`
         * ignores it, `some` lets select-all take only the first two rows,
         * `later` applies it a moment after (a request that came back).
         */
        mode?: "accept" | "reject" | "some" | "later";
        /** The bar after the table instead of before it. */
        barAfter?: boolean;
        /** Everything in a form with a reset button. */
        inForm?: boolean;
        /** Delete removes the rows but clears the selection first, and the rows a moment later. */
        deleteLater?: boolean;
        /** How long `deleteLater` waits, in ms. */
        deleteDelay?: number;
        onselection?: (ids: string[]) => void;
    }

    let {
        rows: initialRows = [
            { id: "a", name: "Ada" },
            { id: "b", name: "Bo" },
            { id: "c", name: "Cia", disabled: true },
            { id: "d", name: "Dan" },
        ],
        initial = [],
        stacked,
        sortable = false,
        prune = true,
        mode = "accept",
        barAfter = false,
        inForm = false,
        deleteLater = false,
        deleteDelay = 30,
        onselection,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let rows = $state<Row[]>(initialRows);
    // svelte-ignore state_referenced_locally
    let selected = $state(new Set<string>(initial));
    let calls = $state(0);

    const summary = $derived(summarizeSelection(selected, rows));

    $effect(() => {
        if (prune && summary.stale.length > 0) {
            selected = new Set([...selected].filter((id) => !summary.stale.includes(id)));
        }
    });
    $effect(() => onselection?.(summary.ids));

    function apply(change: () => void) {
        if (mode === "reject") return;
        if (mode === "later") setTimeout(change, 30);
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
            const enabled = rows.filter((row) => !row.disabled).map((row) => row.id);
            selected = on ? new Set(mode === "some" ? enabled.slice(0, 2) : enabled) : new Set();
        });
    }

    function remove() {
        const ids = summary.ids;
        if (deleteLater) {
            selected = new Set();
            setTimeout(() => (rows = rows.filter((row) => !ids.includes(row.id))), deleteDelay);
        } else {
            rows = rows.filter((row) => !ids.includes(row.id));
        }
    }
</script>

{#snippet bar()}
    <TableBulkBar count={summary.count} onclear={() => (selected = new Set())} data-testid="bar">
        {#snippet actions()}
            <Button size="sm" data-testid="delete" onclick={remove}>Delete</Button>
        {/snippet}
    </TableBulkBar>
{/snippet}

{#snippet table()}
    <Table caption="People" {stacked}>
        <thead>
            <tr>
                <TableSelectAll selected={summary.count} total={summary.total} onchange={toggleAll} />
                {#if sortable}
                    <TableSortHeader label="Name" />
                {:else}
                    <th>Name</th>
                {/if}
            </tr>
        </thead>
        <tbody>
            {#each rows as row (row.id)}
                <tr data-testid="row-{row.id}">
                    <TableRowSelect
                        label={row.name}
                        checked={selected.has(row.id)}
                        disabled={row.disabled}
                        onchange={(on) => toggle(row.id, on)}
                    />
                    <td data-label="Name">{row.name}</td>
                </tr>
            {/each}
        </tbody>
    </Table>
{/snippet}

{#snippet page()}
    {#if !barAfter}{@render bar()}{/if}
    <div>{@render table()}</div>
    {#if barAfter}{@render bar()}{/if}
    <button type="button" data-testid="drop-a" onclick={() => (rows = rows.filter((row) => row.id !== "a"))}>Drop Ada</button>
    <button type="button" data-testid="empty" onclick={() => (rows = [])}>Empty</button>
    <button type="button" data-testid="back" onclick={() => (rows = initialRows)}>Back</button>
    <!-- Spans, not <output>: a form reset puts an output element's text back to what it started as. -->
    <span data-testid="raw">{[...selected].join(",")}</span>
    <span data-testid="calls">{calls}</span>
{/snippet}

{#if inForm}
    <form data-testid="form">
        {@render page()}
        <button type="reset" data-testid="reset">Reset</button>
    </form>
{:else}
    {@render page()}
{/if}
