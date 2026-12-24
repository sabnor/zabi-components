<script lang="ts">
    import BottomSheet from "../../src/components/molecules/BottomSheet.svelte";
    import Modal from "../../src/components/molecules/Modal.svelte";
    import { createBackToClose } from "../../src/components/util/back-to-close";

    interface Props {
        push: () => void | Promise<void>;
        onbeforeclose?: () => unknown;
        onclose?: (detail: { reason: string }) => void;
    }
    let { push, onbeforeclose, onclose }: Props = $props();

    // svelte-ignore state_referenced_locally
    const outer = createBackToClose({ push });
    // svelte-ignore state_referenced_locally
    const inner = createBackToClose({ push });

    /** What a test does to the two from outside. */
    export const sheets = { outer, inner };
</script>

<output data-testid="state">{outer.open ? "outer" : "-"} {inner.open ? "inner" : "-"}</output>
<BottomSheet bind:open={outer.open} title="Outer" {onbeforeclose} {onclose}>One</BottomSheet>
<Modal bind:open={inner.open} title="Inner">Two</Modal>
