<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import CopyButton from "../../../components/atoms/CopyButton.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import ZabiPlatformProvider from "../../../components/atoms/ZabiPlatformProvider.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import type { DemoRendererProps } from "./types";

    // One example, so the index is not read.
    const _props: DemoRendererProps = $props();

    const views = [
        { value: "list", label: "List" },
        { value: "map", label: "Map" },
    ];
    let view = $state("list");
    let last = $state("Nothing yet");
</script>

<ZabiPlatformProvider
    haptic={({ moment }) => {
        last = `Vibrate: ${moment}`;
    }}
    copy={({ text }) => {
        last = `Copy: ${text}`;
    }}
    openLink={({ url }) => {
        last = `Open: ${url}`;
    }}
>
    <div class="w-full max-w-lg space-y-4">
        <Toggle label="Reminders" />
        <SegmentedControl label="View" options={views} bind:value={view} />
        <div class="flex flex-wrap gap-2">
            <CopyButton value="7F3K" copyLabel="Copy the code" showLabel />
            <Button variant="secondary" href="https://svelte.dev">Svelte</Button>
        </div>
        <p class="text-sm text-description" data-testid="platform-last">{last}</p>
    </div>
</ZabiPlatformProvider>
