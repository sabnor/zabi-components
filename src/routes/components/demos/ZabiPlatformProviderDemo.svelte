<script lang="ts">
    import CopyButton from "../../../components/atoms/CopyButton.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import ZabiPlatformProvider from "../../../components/atoms/ZabiPlatformProvider.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import type { DemoRendererProps } from "./types";

    // `openLink` is in the code example only: it takes the links of the whole page, also this site's own.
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
>
    <div class="w-full max-w-lg space-y-4">
        <Toggle label="Reminders" />
        <SegmentedControl label="View" options={views} bind:value={view} />
        <CopyButton value="7F3K" copyLabel="Copy the code" showLabel />
        <p class="text-sm text-description" data-testid="platform-last">{last}</p>
    </div>
</ZabiPlatformProvider>
