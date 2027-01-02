<script lang="ts">
    import { tick } from "svelte";
    import * as v from "valibot";
    import { Alert, Button, Checkbox, CheckboxGroup, DateField, FileUpload, Form, Input, Select, Textarea, focusFirstInvalid } from "zabi-components";
    import { MAX_NOTES, MAX_TOPICS, SESSIONS, TOPICS } from "$lib/signup";
    import { signupSchema, type Signup } from "$lib/signup-valibot";

    const empty = () => ({ name: "", email: "", session: "", topics: [] as string[], date: "", notes: "", terms: false });

    let values = $state(empty());
    let files = $state<File[]>([]);
    let errors = $state<Partial<Record<keyof Signup, string[]>>>({});
    let saved = $state<Signup>();

    /**
     * Every message of each field, under the field's name. Valibot files an issue of one topic under
     * "topics.0": that is the group's message, so a path is folded to its first part.
     */
    function byField(issues: [v.InferIssue<typeof signupSchema>, ...v.InferIssue<typeof signupSchema>[]]) {
        const nested: Record<string, string[] | undefined> = v.flatten<typeof signupSchema>(issues).nested ?? {};
        const folded: Partial<Record<keyof Signup, string[]>> = {};
        for (const [path, messages] of Object.entries(nested)) {
            const field = path.split(".")[0] as keyof Signup;
            folded[field] = [...(folded[field] ?? []), ...(messages ?? [])];
        }
        return folded;
    }

    async function submit(event: SubmitEvent) {
        event.preventDefault();
        // Read before the await: currentTarget is null after it.
        const form = event.currentTarget as HTMLFormElement;
        // Async: the schema reads the first bytes of the file.
        const result = await v.safeParseAsync(signupSchema, { ...values, outline: files[0] });

        if (!result.success) {
            saved = undefined;
            // Every message of each field; the field shows the first.
            errors = byField(result.issues);
            // The messages are in the page after the next update; then the first field that has one takes focus.
            await tick();
            focusFirstInvalid(form);
            return;
        }

        // Send result.output here: it is typed by the schema, and trimmed.
        errors = {};
        saved = result.output;
        values = empty();
        files = [];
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
    <FileUpload label="Talk outline" name="outline" accept="application/pdf" hint="A PDF of 256 KB or less." bind:files error={errors.outline} />
    <Checkbox label="I accept the workshop terms" name="terms" bind:checked={values.terms} error={errors.terms} />
    <Button type="submit">Sign up</Button>
</Form>
