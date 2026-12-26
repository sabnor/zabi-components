<script lang="ts">
    import { page } from "$app/state";
    import Button from "../../../components/atoms/Button.svelte";
    import CopyButton from "../../../components/atoms/CopyButton.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Alert from "../../../components/molecules/Alert.svelte";
    import FileUpload from "../../../components/molecules/FileUpload.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import StickyActionBar from "../../../components/molecules/StickyActionBar.svelte";

    /** Small states only a browser can show: a bar that lets go, a kept live region, an edge, a clipboard. */
    let failed = $state(false);
    let copyFailed = $state(false);
    /** `?max=30rem`: the bar lets go on a screen that tall, whichever way it is held. */
    const max = $derived(page.url.searchParams.get("max"));
    const fields = Array.from({ length: 12 }, (_, index) => index + 1);
</script>

<svelte:head><title>Gap states</title></svelte:head>

<main class="p-4">
    <div class="flex flex-col gap-4" data-testid="stack">
        <Button text="Save" onclick={() => (failed = !failed)} />
        <Alert variant="error" live="always" bind:open={failed} title="Not saved" message="Try again." />
        <p data-testid="after">After the alert</p>
    </div>

    <div class="mt-8 flex items-center gap-2" data-testid="copy">
        <span>7F3K</span>
        <CopyButton value="7F3K" copyLabel="Copy the code" copiedLabel="Code copied" />
        <CopyButton value="7F3K" copyLabel="Copy" showLabel variant="outline" onresult={({ copied }) => (copyFailed = !copied)} />
        {#if copyFailed}<span data-testid="copy-failed">Select the code and copy it by hand.</span>{/if}
    </div>

    <div class="mt-8" data-testid="segments">
        <SegmentedControl
            label="Period"
            tone="text"
            value="week"
            options={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
            ]}
        />
    </div>

    <div class="mt-8"><FileUpload label="Result list" /></div>

    <form class="mt-8 flex flex-col gap-4">
        {#each fields as field (field)}
            <Input id="field-{field}" label="Field {field}" />
        {/each}
        <StickyActionBar label="Form" shortScreen={max ? { maxHeight: max } : "scroll"}>
            <Button size="lg">Save draft</Button>
            <Button size="lg">Save</Button>
        </StickyActionBar>
    </form>
</main>
