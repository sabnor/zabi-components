<script lang="ts">
    import FormField from "../../src/components/molecules/FormField.svelte";

    /** A FormField around a plain input, for the tables in tests/fixtures/form-fields.ts. */
    let props: Record<string, unknown> = $props();
</script>

<FormField label="Email" {...props}>
    {#snippet control(controlProps)}
        <input type="text" {...controlProps} />
    {/snippet}
</FormField>
