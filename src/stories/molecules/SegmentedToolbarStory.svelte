<script lang="ts">
    import SegmentedControl from "../../components/molecules/SegmentedControl.svelte";

    const periods = [
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
        { value: "year", label: "This year" },
    ];

    let period = $state<string | undefined>("week");
</script>

<!-- A toolbar: a heading and the control in one flex row that wraps where it is too narrow for both. -->
<div class="flex flex-wrap items-center justify-between gap-3 rounded-container border border-border p-3">
    <h3 class="text-base font-semibold text-headline">Bookings</h3>
    <SegmentedControl label="Period" fullWidth={false} options={periods} bind:value={period} />
</div>
