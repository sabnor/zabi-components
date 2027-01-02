<script lang="ts">
    import RadioGroup from "../../src/components/molecules/RadioGroup.svelte";
    import type { RadioGroupOption } from "../../src/components/util/radio-group.js";

    interface Props {
        options: RadioGroupOption[];
        initial?: string | undefined;
        appearance?: "list" | "tile";
    }
    let { options, initial, appearance = "list" }: Props = $props();
    // svelte-ignore state_referenced_locally
    let value = $state(initial);
</script>

<form data-testid="form">
    <RadioGroup legend="Plan" name="plan" bind:value {options} {appearance} />
</form>
<output data-testid="value">{value ?? "none"}</output>
