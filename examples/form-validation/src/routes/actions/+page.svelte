<script lang="ts">
    import { enhance } from "$app/forms";
    import { tick } from "svelte";
    import { Alert, Button, Checkbox, CheckboxGroup, DateField, FileUpload, Form, Input, Select, Textarea } from "zabi-components";
    import { focusFirstInvalid } from "$lib/focus-first-invalid";
    import { MAX_NOTES, MAX_TOPICS, SESSIONS, TOPICS } from "$lib/signup";
    import type { PageProps, SubmitFunction } from "./$types";

    let { form }: PageProps = $props();

    let sending = $state(false);

    const submit: SubmitFunction = ({ formElement }) => {
        sending = true;
        return async ({ result, update }) => {
            // Applies the result: `form` gets the action's answer. A failure leaves the fields as they are.
            await update();
            sending = false;
            if (result.type === "failure") {
                await tick();
                focusFirstInvalid(formElement);
            }
        };
    };
</script>

{#if form?.saved}
    <Alert variant="success" title="Signed up">
        We have saved a place for {form.name}.
        {#if form.outline}Outline received: {form.outline}.{/if}
    </Alert>
{/if}

<Form novalidate enctype="multipart/form-data" {@attach (element) => enhance(element, submit).destroy}>
    <Input label="Name" name="name" autocomplete="name" required value={form?.values?.name ?? ""} error={form?.errors?.name} />
    <Input
        label="Email"
        name="email"
        type="email"
        autocomplete="email"
        required
        hint="The joining instructions are sent here."
        value={form?.values?.email ?? ""}
        error={form?.errors?.email}
    />
    <Select label="Session" name="session" required options={SESSIONS} value={form?.values?.session ?? ""} error={form?.errors?.session} />
    <CheckboxGroup
        legend="Topics"
        name="topics"
        options={TOPICS}
        required
        max={MAX_TOPICS}
        hint="Choose one or two."
        value={form?.values?.topics ?? []}
        error={form?.errors?.topics}
    />
    <DateField label="Date" name="date" required value={form?.values?.date ?? ""} error={form?.errors?.date} />
    <Textarea
        label="Anything we should know"
        name="notes"
        rows={3}
        maxlength={MAX_NOTES}
        value={form?.values?.notes ?? ""}
        error={form?.errors?.notes}
    />
    <FileUpload label="Talk outline" name="outline" accept="application/pdf" hint="A PDF of 1 MB or less. Not required." error={form?.errors?.outline} />
    <Checkbox label="I accept the workshop terms" name="terms" checked={form?.values?.terms ?? false} error={form?.errors?.terms} />
    <Button type="submit" loading={sending}>Sign up</Button>
</Form>
