<script lang="ts">
    import Dropdown from "../../src/components/molecules/Dropdown.svelte";
    import type { DropdownOption } from "../../src/components/util/dropdown.js";
    import type { ReturnFocusTarget } from "../../src/components/util/focus-utils.js";

    /** A row menu whose items close it, as "Delete" does before the row goes. */
    interface Props {
        returnFocus?: ReturnFocusTarget;
        presentation?: "auto" | "popover" | "sheet";
        /** The handler moves focus itself, as one that opens a dialog would. */
        focusElsewhereOnChoose?: boolean;
        onclose?: (detail: { reason: string }) => void;
        /** `open={value}` with no binding: the close is written back in `onclose`. */
        oneWay?: boolean;
        /** Choosing an item removes the row the menu is in, as "Delete" does. */
        removeRowOnChoose?: boolean;
    }
    let {
        returnFocus = undefined,
        presentation = undefined,
        focusElsewhereOnChoose = false,
        onclose,
        oneWay = false,
        removeRowOnChoose = false,
    }: Props = $props();

    let isOpen = $state(false);
    let rowThere = $state(true);
    let elsewhere = $state<HTMLButtonElement>();

    const options: DropdownOption[] = [
        { value: "edit", label: "Edit" },
        { value: "delete", label: "Delete", tone: "danger" },
    ];

    function choose() {
        if (focusElsewhereOnChoose) elsewhere?.focus();
        if (removeRowOnChoose) rowThere = false;
        isOpen = false;
    }
</script>

{#snippet opener(props: Record<string, unknown>)}
    <button type="button" onclick={() => (isOpen = !isOpen)} {...props}>Actions</button>
{/snippet}

{#if oneWay}
    <Dropdown
        open={isOpen}
        aria-label="Row actions"
        {presentation}
        {options}
        onoptionclick={choose}
        onclose={(detail) => {
            isOpen = false;
            onclose?.(detail);
        }}
        trigger={opener}
    />
{:else if rowThere}
    <div data-testid="row">
        <Dropdown
            bind:open={isOpen}
            aria-label="Row actions"
            {presentation}
            {returnFocus}
            {options}
            onoptionclick={choose}
            {onclose}
            trigger={opener}
        />
    </div>
{/if}
<output data-testid="state">{isOpen ? "open" : "closed"}</output>
<button type="button" data-testid="next-row">Next row</button>
<button type="button" bind:this={elsewhere}>Elsewhere</button>
<!-- Something other than the menu removes the row: a list that reloads, a filter. -->
<button type="button" data-testid="remove-row" onclick={() => (rowThere = false)}>Remove the row</button>
