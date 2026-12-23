<script lang="ts">
    import { tick } from "svelte";
    import * as v from "valibot";
    import { Alert, Button, Checkbox, CheckboxGroup, DateField, FileUpload, Form, Input, Select, Textarea } from "zabi-components";
    import { focusFirstInvalid } from "$lib/focus-first-invalid";
    import { MAX_NOTES, MAX_TOPICS, SESSIONS, TOPICS } from "$lib/signup";
    import { signupSchema, type Signup } from "$lib/signup-valibot";

    const empty = () => ({ name: "", email: "", session: "", topics: [] as string[], date: "", notes: "", terms: false, outline: undefined as File | undefined });

    let values = $state(empty());
    let errors = $state<Partial<Record<keyof Signup, string>>>({});
    let saved = $state<Signup>();
    let upload = $state<FileUpload>();

    async function submit(event: SubmitEvent) {
        event.preventDefault();
        const form = event.currentTarget as HTMLFormElement;
        const result = v.safeParse(signupSchema, values);

        if (!result.success) {
            saved = undefined;
            // One message for each field: the first the schema gives.
            const nested = v.flatten<typeof signupSchema>(result.issues).nested ?? {};
            errors = Object.fromEntries(Object.entries(nested).map(([field, messages]) => [field.split(".")[0], messages?.[0]]));
            // The messages are in the page after the next update; then the first field that has one takes focus.
            await tick();
            focusFirstInvalid(form);
            return;
        }

        // Send result.output here: it is typed by the schema, and trimmed.
        errors = {};
        saved = result.output;
        values = empty();
        upload?.clear();
    }
</script>

{#if saved}
    <Alert variant="success" title="Signed up">
        We have saved a place for {saved.name}.
        {#if saved.outline}Outline received: {saved.outline.name}.{/if}
    </Alert>
{/if}

<Form novalidate onsubmit={submit}>
    <Input label="Name" name="name" autocomplete="name" required bind:value={values.name} error={errors.name} />
    <Input
        label="Email"
        name="email"
        type="email"
        autocomplete="email"
        required
        hint="The joining instructions are sent here."
        bind:value={values.email}
        error={errors.email}
    />
    <Select label="Session" name="session" required options={SESSIONS} bind:value={values.session} error={errors.session} />
    <CheckboxGroup
        legend="Topics"
        name="topics"
        options={TOPICS}
        required
        max={MAX_TOPICS}
        hint="Choose one or two."
        bind:value={values.topics}
        error={errors.topics}
    />
    <DateField label="Date" name="date" required bind:value={values.date} error={errors.date} />
    <Textarea label="Anything we should know" name="notes" rows={3} maxlength={MAX_NOTES} bind:value={values.notes} error={errors.notes} />
    <FileUpload
        bind:this={upload}
        label="Talk outline"
        name="outline"
        accept="application/pdf"
        hint="A PDF of 1 MB or less. Not required."
        error={errors.outline}
        onfiles={(files) => (values.outline = files[0])}
    />
    <Checkbox label="I accept the workshop terms" name="terms" bind:checked={values.terms} error={errors.terms} />
    <Button type="submit">Sign up</Button>
</Form>
