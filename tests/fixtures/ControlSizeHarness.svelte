<script lang="ts">
    import Button from "../../src/components/atoms/Button.svelte";
    import ZabiSizeProvider from "../../src/components/atoms/ZabiSizeProvider.svelte";
    import Modal from "../../src/components/molecules/Modal.svelte";
    import type { SizeVariant } from "../../src/components/types/variants.js";
    import ControlRow from "../../src/routes/chaos-lab/size-provider/ControlRow.svelte";

    interface Props {
        /** `false`: no provider at all. */
        provider?: SizeVariant | false;
        inner?: SizeVariant;
        /** The controls' own `size`. */
        own?: SizeVariant;
        kind?: "row" | "nested" | "modal";
    }
    let { provider = false, inner, own, kind = "row" }: Props = $props();
</script>

{#if provider === false && kind === "row"}
    <ControlRow size={own} />
{:else}
    <ZabiSizeProvider size={provider || undefined}>
        {#if kind === "row"}
            <ControlRow size={own} />
        {:else if kind === "nested"}
            <Button data-testid="outer">Outer</Button>
            <ZabiSizeProvider size={inner}><Button data-testid="inner">Inner</Button></ZabiSizeProvider>
        {:else}
            <Modal open title="Modal"><Button data-testid="in-modal">In the modal</Button></Modal>
        {/if}
    </ZabiSizeProvider>
{/if}
