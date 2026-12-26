<script lang="ts">
    import { Chip, ChipGroup } from "zabi-components";

    let plan = $state<string | string[] | undefined>("basic");
    let days = $state<string | string[] | undefined>(["mon"]);
</script>

<svelte:head><title>ChipGroup</title></svelte:head>

<ChipGroup label="Plan" showLabel type="radio" name="plan" bind:value={plan} data-testid="chips-radio">
    <Chip value="basic">Basic</Chip>
    <Chip value="pro">Pro</Chip>
</ChipGroup>
<p>plan <output data-testid="chips-radio-value">{plan}</output></p>

<ChipGroup label="Days" type="checkbox" name="days" bind:value={days} hint="Choose any." layout="grid" columns={3}>
    <Chip value="mon">Mon</Chip>
    <Chip value="tue">Tue</Chip>
    <Chip value="wed">Wed</Chip>
</ChipGroup>

<ChipGroup label="Filter" layout="row">
    <Chip href="/extra/ChipGroup?f=all">All</Chip>
    <Chip href="/extra/ChipGroup?f=open" selected>Open</Chip>
</ChipGroup>
