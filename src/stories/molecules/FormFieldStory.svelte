<script lang="ts">
    import FormField from '../../components/molecules/FormField.svelte';
    import Input from '../../components/atoms/Input.svelte';

    interface Props {
        /** Leaves the asterisk out with data-required-marks="none" around the field. */
        withoutAsterisk?: boolean;
    }

    let { withoutAsterisk = false }: Props = $props();

    let email = $state('');
</script>

<div data-required-marks={withoutAsterisk ? 'none' : undefined}>
<FormField
    label="Email"
    description="We will never share your email."
    error={email && !email.includes('@') ? 'Enter a valid email.' : ''}
    required
>
    {#snippet control(props)}
        <Input
            {...props}
            type="email"
            bind:value={email}
            placeholder="you@example.com"
            hideLabel
            label="Email"
        />
    {/snippet}
</FormField>
</div>
