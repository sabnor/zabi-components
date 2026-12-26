<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import ConnectionStatus from "../../../components/molecules/ConnectionStatus.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let joined = $state(true);
</script>

{#if exampleIndex === 1}
    <!-- `contain: layout` makes the box what `fixed` is measured from, as the screen is in an app. -->
    <div class="relative w-full rounded-container border border-border [contain:layout]">
        <div class="flex h-14 items-center border-b border-border px-4 font-semibold text-headline">Game 4</div>
        <ConnectionStatus online={joined} style="--connection-status-top-offset: 3.5rem; --app-shell-top-inset: 0px" />
        <div class="flex justify-center px-4 pt-20 pb-6">
            <Button onclick={() => (joined = !joined)}>{joined ? "Drop the channel" : "Join again"}</Button>
        </div>
    </div>
{/if}
