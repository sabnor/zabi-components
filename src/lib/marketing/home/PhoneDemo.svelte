<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import Text from "../../../components/atoms/Text.svelte";
    import AppBar from "../../../components/molecules/AppBar.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import StickyActionBar from "../../../components/molecules/StickyActionBar.svelte";
    import AppShell from "../../../components/organisms/AppShell.svelte";

    /*
     * One screen of a phone app, working: an app shell with its bar, a Select
     * and an action bar whose button opens a sheet. The frame has a fixed
     * height, so the page does not move when the shell measures itself. The
     * sheet and, on a small touch screen, the Select's list open over the
     * whole page, as they would in an app.
     */

    const tables = [
        { value: "window", label: "By the window" },
        { value: "bar", label: "At the bar" },
        { value: "garden", label: "In the garden" },
    ];

    const times = ["17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"];

    let table = $state<string | number | undefined>("window");
    let time = $state<string | null>(null);
    let open = $state(false);

    function choose(value: string) {
        time = value;
        open = false;
    }
</script>

<!-- A phone-sized frame. In an app the shell fills the screen and has no frame. -->
<div
    class="mx-auto h-[30rem] w-full overflow-hidden rounded-container border border-border-medium bg-background sm:w-96"
    data-testid="phone-demo"
>
    <!-- `div`, because the page has its own `<main>`. In an app, leave it out. -->
    <AppShell class="h-full" contentElement="div">
        {#snippet header()}
            <AppBar title="Book a table" headingLevel={3} />
        {/snippet}
        <!-- A column as tall as the screen, so the bar is at the bottom of it. -->
        <div class="flex min-h-full flex-col">
            <div class="space-y-4 p-4">
                <Select label="Where" options={tables} bind:value={table} />
                <Text size="sm" tone="description" aria-live="polite">
                    {time ? `Time chosen: ${time}.` : "No time chosen yet."}
                </Text>
            </div>
            <StickyActionBar label="Booking" class="mt-auto">
                <Button size="lg" fullWidth onclick={() => (open = true)}>
                    {time ? "Change the time" : "Choose a time"}
                </Button>
            </StickyActionBar>
        </div>
    </AppShell>
</div>

<BottomSheet
    bind:open
    title="Choose a time"
    description="Drag the grip, or press it to change the height."
    snapPoints={["half", "full"]}
>
    <ul class="m-0 grid list-none grid-cols-2 gap-2 p-0">
        {#each times as value (value)}
            <li>
                <Button
                    variant={value === time ? "primary" : "secondary"}
                    size="lg"
                    fullWidth
                    aria-pressed={value === time}
                    onclick={() => choose(value)}
                >
                    {value}
                </Button>
            </li>
        {/each}
    </ul>
</BottomSheet>
