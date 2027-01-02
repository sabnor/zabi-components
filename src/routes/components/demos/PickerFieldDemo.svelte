<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import PickerField from "../../../components/atoms/PickerField.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const pubs = ["The Bishops Arms", "The Night Owl", "Harbour Inn"];
    let pub = $state(pubs[0]);
    let open = $state(false);

    function choose(name: string) {
        pub = name;
        open = false;
    }
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <PickerField label="Pub" value={pub} expanded={open} onclick={() => (open = true)} />
    </div>
    <BottomSheet bind:open title="Choose a pub">
        <div class="flex flex-col gap-2 pb-4">
            {#each pubs as name (name)}
                <Button variant={name === pub ? "primary" : "secondary"} text={name} aria-pressed={name === pub} onclick={() => choose(name)} />
            {/each}
        </div>
    </BottomSheet>
{:else}
    <div class="w-full">
        <!-- This page has no page for picking, so the link leads to the props below. -->
        <PickerField label="Pub" placeholder="Choose a pub" href="#props" />
    </div>
{/if}
