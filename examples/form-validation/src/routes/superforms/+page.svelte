<script lang="ts">
    import { untrack } from "svelte";
    import { fromAction } from "svelte/attachments";
    import { superForm } from "sveltekit-superforms";
    import { Alert, Button, Checkbox, CheckboxGroup, DateField, FileUpload, Form, Input, Select, Textarea } from "zabi-components";
    import { MAX_NOTES, MAX_TOPICS, SESSIONS, TOPICS } from "$lib/signup";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();

    const { form, errors, message, enhance, submitting } = superForm(untrack(() => data.form));
</script>

{#if $message}
    <Alert variant="success" title="Signed up">{$message}</Alert>
{/if}

<Form novalidate enctype="multipart/form-data" {@attach fromAction(enhance)}>
    <Input label="Name" name="name" autocomplete="name" required bind:value={$form.name} error={$errors.name} />
    <Input
        label="Email"
        name="email"
        type="email"
        autocomplete="email"
        required
        hint="The joining instructions are sent here."
        bind:value={$form.email}
        error={$errors.email}
    />
    <Select label="Session" name="session" required options={SESSIONS} bind:value={$form.session} error={$errors.session} />
    <CheckboxGroup
        legend="Topics"
        name="topics"
        options={TOPICS}
        required
        max={MAX_TOPICS}
        hint="Choose one or two."
        bind:value={$form.topics}
        error={$errors.topics?._errors}
    />
    <DateField label="Date" name="date" required bind:value={$form.date} error={$errors.date} />
    <Textarea label="Anything we should know" name="notes" rows={3} maxlength={MAX_NOTES} bind:value={$form.notes} error={$errors.notes} />
    <FileUpload label="Talk outline" name="outline" accept="application/pdf" hint="A PDF of 256 KB or less." error={$errors.outline} />
    <Checkbox label="I accept the workshop terms" name="terms" bind:checked={$form.terms} error={$errors.terms} />
    <Button type="submit" loading={$submitting}>Sign up</Button>
</Form>
