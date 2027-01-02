<script lang="ts">
    import ColorPicker from "../../../components/atoms/ColorPicker.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <ColorPicker label="Choose a color" />
{:else if exampleIndex === 1}
    <ColorPicker value="#3b82f6" label="Background Color" />
{:else if exampleIndex === 2}
    <ColorPicker disabled={true} label="Disabled Picker" />
{/if}
