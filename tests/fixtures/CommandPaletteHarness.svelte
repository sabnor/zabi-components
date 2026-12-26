<script lang="ts">
    import CommandPalette from "../../src/components/molecules/CommandPalette.svelte";
    import type {
        CommandPaletteCloseReason,
        CommandPaletteItem,
        CommandPaletteStrings,
    } from "../../src/components/util/command-palette.js";
    import type { ModalPresentation } from "../../src/components/util/modal.js";

    /** A CommandPalette with an opener, bound to state the test can read: for tests/command-palette.test.ts. */
    interface Props {
        items: CommandPaletteItem[];
        initialOpen?: boolean;
        initialQuery?: string;
        loading?: boolean;
        shortcut?: string;
        presentation?: ModalPresentation;
        filter?: (item: CommandPaletteItem, query: string) => boolean;
        strings?: Partial<CommandPaletteStrings>;
        onselect?: (detail: { item: CommandPaletteItem }) => void;
        onclose?: (detail: { reason: CommandPaletteCloseReason }) => void;
    }
    let {
        items,
        initialOpen = false,
        initialQuery = "",
        loading = false,
        shortcut = undefined,
        presentation = undefined,
        filter = undefined,
        strings = undefined,
        onselect,
        onclose,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let isOpen = $state(initialOpen);
    // svelte-ignore state_referenced_locally
    let text = $state(initialQuery);
</script>

<button type="button" data-testid="opener" onclick={() => (isOpen = true)}>Commands</button>
<input data-testid="page-field" aria-label="Page field" />
<p data-testid="state">{isOpen ? "open" : "closed"}</p>
<p data-testid="query">{text}</p>

<CommandPalette
    bind:open={isOpen}
    bind:query={text}
    {items}
    {loading}
    {shortcut}
    {presentation}
    {filter}
    {strings}
    {onselect}
    {onclose}
    class="extra-class"
    data-testid="palette"
/>
