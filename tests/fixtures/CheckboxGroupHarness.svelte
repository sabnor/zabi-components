<script lang="ts">
    import CheckboxGroup from "../../src/components/molecules/CheckboxGroup.svelte";

    /** A CheckboxGroup in a form, bound to state the test can read and set: for tests/checkbox-group.test.ts. */
    interface Props {
        value?: string[] | undefined;
        name?: string;
        required?: boolean;
        min?: number;
        max?: number;
        disabled?: boolean;
        onchange?: (detail: { value: string[] }) => void;
    }

    let { value: initial = undefined, name = "days", required, min, max, disabled, onchange }: Props = $props();

    const options = [
        { value: "mon", label: "Monday" },
        { value: "tue", label: "Tuesday", description: "Half day" },
        { value: "wed", label: "Wednesday" },
        { value: "thu", label: "Thursday", disabled: true },
    ];

    // svelte-ignore state_referenced_locally
    let value = $state(initial);
</script>

<form data-testid="form">
    <CheckboxGroup legend="Days" {name} {options} {required} {min} {max} {disabled} {onchange} bind:value />
    <button type="reset">Reset</button>
</form>

<output data-testid="state">{JSON.stringify(value ?? null)}</output>
<button type="button" onclick={() => (value = ["wed"])}>Set Wednesday</button>
<button type="button" onclick={() => (value = undefined)}>Clear</button>
