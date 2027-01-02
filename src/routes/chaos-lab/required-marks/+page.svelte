<script lang="ts">
    import {
        CheckboxGroup, Chip, ChipGroup, CodeField, Combobox, DateField, DateRangeField, Drawer, Button, FileUpload, FormField,
        Input, MonthField, MultiSelect, NumberField, PickerField, RadioGroup, Rating, Select, Textarea, TimeField,
    } from "../../../components/index.js";

    /** Every field that draws an asterisk, for playwright/required-marks.spec.ts, which puts data-required-marks on the part. */
    const options = [
        { value: "s", label: "Small" },
        { value: "m", label: "Medium" },
    ];
    let open = $state(false);
</script>

<svelte:head>
    <title>Required marks lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-4">
    <h1 class="text-xl font-semibold text-headline">Required marks lab</h1>
    <form class="space-y-6" data-part novalidate>
        <div data-field="Input"><Input label="Name" name="name" required /></div>
        <div data-field="Textarea"><Textarea label="Notes" name="notes" required="mark" /></div>
        <div data-field="Select"><Select label="Team" name="team" {options} required /></div>
        <div data-field="Combobox"><Combobox label="City" name="city" search={() => []} required /></div>
        <div data-field="MultiSelect"><MultiSelect label="Tags" name="tags" {options} required /></div>
        <div data-field="NumberField"><NumberField label="Amount" name="amount" required /></div>
        <div data-field="CodeField"><CodeField label="Code" name="code" required /></div>
        <div data-field="DateField"><DateField label="Date" name="date" required /></div>
        <div data-field="TimeField"><TimeField label="Time" name="time" required /></div>
        <div data-field="MonthField"><MonthField label="Month" name="month" required /></div>
        <div data-field="DateRangeField"><DateRangeField label="Period" startName="from" endName="to" required /></div>
        <div data-field="PickerField"><PickerField label="Place" value="" required /></div>
        <div data-field="RadioGroup"><RadioGroup legend="Size" name="size" {options} required /></div>
        <div data-field="CheckboxGroup"><CheckboxGroup legend="Days" name="days" {options} required="mark" /></div>
        <div data-field="ChipGroup">
            <ChipGroup label="Plan" showLabel type="radio" name="plan" required><Chip value="a">Free</Chip><Chip value="b">Pro</Chip></ChipGroup>
        </div>
        <div data-field="Rating"><Rating label="Score" name="score" required /></div>
        <div data-field="FileUpload"><FileUpload label="Outline" name="outline" required /></div>
        <div data-field="FormField">
            <FormField label="Email" required>
                {#snippet control(props)}<input class="block border border-border" type="text" {...props} />{/snippet}
            </FormField>
        </div>
        <Input label="Phone (optional)" name="phone" />
        <Button type="button" onclick={() => (open = true)}>Open a drawer</Button>
        <Drawer bind:open title="In a drawer"><Input label="In the drawer" required /></Drawer>
    </form>
    <div data-outside><Input label="Outside" required /></div>
</main>
