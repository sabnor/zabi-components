<script lang="ts">
    import Checkbox from "../../../components/atoms/Checkbox.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <div class="w-full space-y-4">
        <Checkbox label="Accept terms" />
        <Checkbox label="Send me the newsletter" checked={true} />
    </div>
{:else if exampleIndex === 1}
    <Checkbox loading label="Saving…" checked={true} />
{:else if exampleIndex === 2}
    <div class="w-full space-y-4">
        <Checkbox disabled={true} label="Not available" />
        <Checkbox disabled={true} label="Always on" checked={true} />
    </div>
{/if}
