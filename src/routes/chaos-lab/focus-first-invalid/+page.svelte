<script lang="ts">
    import { tick } from "svelte";
    import { page } from "$app/state";
    import Checkbox from "../../../components/atoms/Checkbox.svelte";
    import Chip from "../../../components/atoms/Chip.svelte";
    import CodeField from "../../../components/atoms/CodeField.svelte";
    import DateField from "../../../components/atoms/DateField.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import MonthField from "../../../components/atoms/MonthField.svelte";
    import NumberField from "../../../components/atoms/NumberField.svelte";
    import PickerField from "../../../components/atoms/PickerField.svelte";
    import Radio from "../../../components/atoms/Radio.svelte";
    import Rating from "../../../components/atoms/Rating.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import Textarea from "../../../components/atoms/Textarea.svelte";
    import TimeField from "../../../components/atoms/TimeField.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import CheckboxGroup from "../../../components/molecules/CheckboxGroup.svelte";
    import ChipGroup from "../../../components/molecules/ChipGroup.svelte";
    import Collapsible from "../../../components/molecules/Collapsible.svelte";
    import Combobox from "../../../components/molecules/Combobox.svelte";
    import DateRangeField from "../../../components/molecules/DateRangeField.svelte";
    import FileUpload from "../../../components/molecules/FileUpload.svelte";
    import Form from "../../../components/molecules/Form.svelte";
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";
    import RadioGroup from "../../../components/molecules/RadioGroup.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import { focusFirstInvalid } from "../../../components/util/focus-first-invalid.js";

    /**
     * Every field of the library in one form, for
     * playwright/focus-first-invalid.spec.ts. "Send" gives an error to the
     * fields named in `?invalid=` (comma-separated; all of them when it is
     * left out), waits for the page to update and calls `focusFirstInvalid`.
     * What it returned is in the output under the form.
     *
     * `?required=mark` gives the fields `required="mark"` and takes
     * `novalidate` off the form: the browser must then hold nothing.
     * `?list=1` passes each error as a list of two messages.
     */
    const options = [
        { value: "s", label: "Small" },
        { value: "m", label: "Medium" },
        { value: "l", label: "Large" },
    ];

    const NAMES = [
        "name", "notes", "team", "city", "tags", "amount", "code", "date", "time", "month", "period", "place", "sort",
        "terms", "single", "news", "days", "size", "view", "stars", "plan", "extras", "outline", "tucked", "off",
    ] as const;
    type Name = (typeof NAMES)[number];

    const asked = $derived(page.url.searchParams.get("invalid"));
    const invalid = $derived<readonly string[]>(asked === null ? NAMES : asked.split(",").filter(Boolean));
    const mark = $derived(page.url.searchParams.get("required") === "mark");
    const list = $derived(page.url.searchParams.get("list") === "1");
    const required = $derived(mark ? ("mark" as const) : undefined);

    let errors = $state<Partial<Record<Name, string | string[]>>>({});
    let found = $state("");
    let submits = $state(0);
    let size = $state<string | undefined>("m");

    const message = (name: string) => (list ? [`Check ${name}.`, `A second message for ${name}.`] : `Check ${name}.`);

    async function submit(event: SubmitEvent) {
        event.preventDefault();
        const form = event.currentTarget as HTMLFormElement;
        submits += 1;
        errors = Object.fromEntries(invalid.map((name) => [name, message(name)]));
        await tick();
        found = String(focusFirstInvalid(form));
    }
</script>

<svelte:head>
    <title>focusFirstInvalid lab</title>
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-6">
    <h1 class="text-xl font-semibold text-headline">focusFirstInvalid lab</h1>

    <Form novalidate={!mark} onsubmit={submit} data-lab="form">
        <Input label="Name" name="name" {required} error={errors.name} />
        <Textarea label="Notes" name="notes" {required} error={errors.notes} />
        <Select label="Team" name="team" {options} {required} error={errors.team} />
        <Combobox label="City" name="city" search={() => []} {required} error={errors.city} />
        <MultiSelect label="Tags" name="tags" {options} {required} error={errors.tags} />
        <NumberField label="Amount" name="amount" {required} error={errors.amount} />
        <CodeField label="Code" name="code" {required} error={errors.code} />
        <DateField label="Date" name="date" locale="en-GB" {required} error={errors.date} />
        <TimeField label="Time" name="time" locale="en-GB" {required} error={errors.time} />
        <MonthField label="Month" name="month" {required} error={errors.month} />
        <DateRangeField label="Period" {required} error={errors.period} />
        <PickerField label="Place" value="" placeholder="Choose a place" {required} error={errors.place} />
        <PickerField label="Sort" value="Newest" haspopup="menu" error={errors.sort} />
        <Checkbox label="I accept the terms" name="terms" error={errors.terms} />
        <Radio label="Only this one" name="single" value="yes" error={errors.single} />
        <Toggle label="News" name="news" error={errors.news} />
        <CheckboxGroup legend="Days" name="days" options={[{ value: "mon", label: "Monday", disabled: true }, { value: "tue", label: "Tuesday" }, { value: "wed", label: "Wednesday" }]} {required} error={errors.days} />
        <RadioGroup legend="Size" name="size" {options} bind:value={size} {required} error={errors.size} />
        <SegmentedControl label="View" name="view" {options} {required} error={errors.view} />
        <Rating label="Stars" name="stars" {required} error={errors.stars} />
        <ChipGroup label="Plan" showLabel type="radio" name="plan" {required} error={errors.plan}>
            <Chip value="free">Free</Chip>
            <Chip value="pro">Pro</Chip>
        </ChipGroup>
        <ChipGroup label="Extras" showLabel type="checkbox" name="extras" error={errors.extras}>
            <Chip value="gift">Gift wrap</Chip>
            <Chip value="card">Card</Chip>
        </ChipGroup>
        <FileUpload label="Outline" name="outline" {required} error={errors.outline} />
        <!-- A field in a closed panel is in the page and not shown: it is passed over. -->
        <Collapsible title="More">
            <Input label="Tucked away" name="tucked" error={errors.tucked} />
        </Collapsible>
        <Input label="Switched off" name="off" disabled error={errors.off} />
        <button type="submit" class="rounded-control border border-border px-4 py-2 text-body">Send</button>
    </Form>

    <p>Found: <output data-testid="found">{found}</output></p>
    <p>Submits: <output data-testid="submits">{submits}</output></p>
</main>
