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
    }
    let { returnFocus = undefined, presentation = undefined, focusElsewhereOnChoose = false }: Props = $props();

    let isOpen = $state(false);
    let elsewhere = $state<HTMLButtonElement>();

    const options: DropdownOption[] = [
        { value: "edit", label: "Edit" },
        { value: "delete", label: "Delete", tone: "danger" },
    ];

    function choose() {
        if (focusElsewhereOnChoose) elsewhere?.focus();
        isOpen = false;
    }
</script>

<Dropdown
    bind:open={isOpen}
    aria-label="Row actions"
    {presentation}
    {returnFocus}
    {options}
    onoptionclick={choose}
>
    {#snippet trigger(props)}
        <button type="button" onclick={() => (isOpen = !isOpen)} {...props}>Actions</button>
    {/snippet}
</Dropdown>
<button type="button" data-testid="next-row">Next row</button>
<button type="button" bind:this={elsewhere}>Elsewhere</button>
