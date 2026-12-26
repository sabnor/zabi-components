<script lang="ts">
    import Chip from "../../src/components/atoms/Chip.svelte";
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import type { ChipStrings } from "../../src/components/util/chip";
    import type { ZabiStrings } from "../../src/components/util/zabi-strings";

    interface Props {
        words: ZabiStrings;
        own: Partial<ChipStrings>;
    }

    let { words, own }: Props = $props();
</script>

<ZabiStringsProvider strings={words}>
    <Chip progress={0.4}>Share</Chip>
    <Chip progress>Unknown</Chip>
    <Chip progress strings={own}>Own</Chip>
</ZabiStringsProvider>
