<script lang="ts">
    import DateField from "../../src/components/atoms/DateField.svelte";
    import FormField from "../../src/components/molecules/FormField.svelte";
</script>

<FormField label="Outer">
    {#snippet control(props)}
        <DateField {...props} hideLabel label="Inner" locale="sv" />
    {/snippet}
</FormField>
