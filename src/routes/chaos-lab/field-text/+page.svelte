<script lang="ts">
    import Checkbox from "../../../components/atoms/Checkbox.svelte";
    import DateField from "../../../components/atoms/DateField.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import Slider from "../../../components/atoms/Slider.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import FormField from "../../../components/molecules/FormField.svelte";
    import RadioGroup from "../../../components/molecules/RadioGroup.svelte";

    const options = [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta" },
    ];
    const hint = "Shown on your profile";
</script>

<svelte:head><title>Type of labels and hints</title></svelte:head>

{#snippet fields(name: string)}
    <Input label="Name" {hint} required />
    <Select label="Team" {hint} {options} />
    <DateField label="Date" {hint} />
    <Slider label="Volume" message={hint} />
    <RadioGroup legend="Answer" {hint} {options} name="answer-{name}" />
    <Checkbox label="I agree to the terms" {hint} />
    <Toggle label="Send me news" {hint} />
    <FormField label="Email" description={hint}>
        {#snippet control(props)}<input class="border" {...props} />{/snippet}
    </FormField>
{/snippet}

<main class="grid gap-8 p-4 md:grid-cols-2">
    <h1 class="text-xl md:col-span-2">Type of labels and hints</h1>
    <div class="space-y-4" data-testid="own">{@render fields("own")}</div>
    <div class="field-text space-y-4" data-testid="themed">{@render fields("themed")}</div>
</main>

<style>
    /* The example in THEMING.md, on one half of the page. */
    .field-text :global([data-field-label=""]) {
        font-family: monospace;
        font-size: 0.75rem;
        letter-spacing: 0.06em;
        text-transform: uppercase;
    }
    .field-text :global([data-field-hint]) {
        font-size: 0.75rem;
    }
</style>
