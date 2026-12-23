# Form validation

One sign-up form, validated by a SvelteKit form action, by Superforms with a Zod schema, and in the browser alone with a Valibot schema. Each shows its messages through the fields' `error` props, moves focus to the first field that has one, and keeps what was typed.

The fields themselves, their value props and which control to choose are in [Forms](guide:forms). The code below is the code of [examples/form-validation](pkg:examples/form-validation/README.md), a SvelteKit app that was run against this version.

| Approach | Validates | Works without scripts | Use it when |
|---|---|---|---|
| [A form action and `fail()`](#a-form-action-and-fail) | On the server | Yes | The form posts to your own SvelteKit server and the rules are few |
| [Superforms with a Zod schema](#superforms-with-a-zod-schema) | On the server, from a schema | Yes | The rules are a schema, the data is typed from it, or the app has many forms |
| [In the browser, with a Valibot schema](#in-the-browser-with-a-valibot-schema) | In the browser | No | There is no form action: the data goes to an API, or stays in the page |

## The rules

- **Validate on submit.** A message that appears while a person is still typing, or when they leave a field, reports a mistake they have not made yet. It also moves every field below it: a press that started on the next control can land beside it.
- **The submit button stays enabled.** A disabled button cannot say what is missing. While the request runs, set `loading` on the [Button](component:Button): it ignores presses and keeps focus.
- **Each message goes to its field**, through `error`. A message that belongs to no field goes in an [Alert](component:Alert) above the form.
- **After a failed submit, the first field with a message takes focus.** Its message is read with it, since the field is described by it.
- **A failed submit empties nothing.** Every value the person entered is still in its field, also after a round trip to the server.
- **The server decides.** Rules checked in the browser are checked again by the action: a form posted without scripts, or by another client, has passed none of them.
- **`novalidate` on the [Form](component:Form).** `required` on a field draws the asterisk and says required to a screen reader; it also makes the browser hold the form and show a message of its own. `novalidate` leaves the first and turns the second off, so an empty form reaches your validation and every message is yours.

## Which prop carries what

| Prop | On | Carries |
|---|---|---|
| `name` | Every field | The key the value is posted under. A field without a `name` posts nothing. |
| `value` | Text, choice, date and number fields | The value. One-way (`value={…}`) when the server's answer is the source; `bind:value` when a variable or a store of the page is. |
| `checked` | Checkbox, Toggle | The same for an on or off field: `checked={…}` or `bind:checked`. |
| `error` | Every field | One message, a string. An empty string or `undefined` is no error. It sets `aria-invalid="true"`, draws the message as an alert and ties it to the control with `aria-describedby`. |
| `hint` | Every field | Help that is always shown. It stays next to an error and is read before it. |
| `required` | Every field | The asterisk and `aria-required`. It does not validate anything by itself once the Form has `novalidate`. |
| `novalidate` | Form | Turns the browser's own messages off. |
| `enctype="multipart/form-data"` | Form | Needed for a FileUpload: without it the file's name is posted, not the file. |
| `loading` | Button | The request is running. |
| `onsubmit` | Form | Called with the submit event. Call `event.preventDefault()` to handle the submit in the page. |

A library that gives a list of messages for each field (`string[]`) needs its first taken: `error={$errors.email?.[0]}`.

What a field posts is in [Forms: in a form post](guide:forms#in-a-form-post).

## Shared by every approach

The options of the choice fields and the limits, used by the page and by the validation:

`src/lib/signup.ts`

```ts
/** What the sign-up forms share: the options of the choice fields and the limits. */

export const SESSIONS = [
    { value: "morning", label: "Morning, 9 to 12" },
    { value: "afternoon", label: "Afternoon, 13 to 16" },
    { value: "evening", label: "Evening, 18 to 21" },
];

export const TOPICS = [
    { value: "runes", label: "Runes" },
    { value: "forms", label: "Forms" },
    { value: "testing", label: "Testing" },
    { value: "deploy", label: "Deploying" },
];

export const MAX_TOPICS = 2;
export const MAX_NOTES = 500;
export const MAX_FILE_BYTES = 1024 * 1024;
```

Moving focus to the first field with a message. A field marks its control with `aria-invalid="true"`; a group marks the element around its inputs, which cannot take focus itself:

`src/lib/focus-first-invalid.ts`

```ts
/**
 * Moves focus to the first field of the form that shows an error, and
 * scrolls it into view. Returns false when no field shows one.
 *
 * A field marks its control with aria-invalid="true". A group (RadioGroup,
 * CheckboxGroup, SegmentedControl, Rating) is marked on the element around
 * its inputs, a CheckboxGroup with data-invalid="true": that element cannot
 * take focus, so focus goes to the chosen input in it, or else the first.
 */
export function focusFirstInvalid(form: HTMLElement): boolean {
    const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]');
    if (!invalid) return false;
    const target = invalid.matches("input, select, textarea, button")
        ? invalid
        : (invalid.querySelector<HTMLElement>("input:checked:enabled") ?? invalid.querySelector<HTMLElement>("input:enabled, button:enabled"));
    if (!target) return false;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
    return true;
}
```

## A form action and `fail()`

Nothing to install. The action reads the posted form, and on a failure returns the values and one message for each field that has one.

`src/routes/actions/+page.server.ts`

```ts
import { fail } from "@sveltejs/kit";
import { MAX_FILE_BYTES, MAX_NOTES, MAX_TOPICS, SESSIONS, TOPICS } from "$lib/signup";
import type { Actions } from "./$types";

type Field = "name" | "email" | "session" | "topics" | "date" | "notes" | "outline" | "terms";

export const actions: Actions = {
    default: async ({ request }) => {
        const data = await request.formData();
        const text = (field: string) => String(data.get(field) ?? "").trim();
        const outline = data.get("outline");

        // What goes back to the page on a failure, so no field is emptied. A File cannot go back.
        const values = {
            name: text("name"),
            email: text("email"),
            session: text("session"),
            topics: data.getAll("topics").map(String),
            date: text("date"),
            notes: text("notes"),
            terms: data.get("terms") === "on",
        };

        const errors: Partial<Record<Field, string>> = {};
        if (!values.name) errors.name = "Enter your name.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = "Enter an email address, for example ada@example.com.";
        if (!SESSIONS.some((session) => session.value === values.session)) errors.session = "Choose a session.";
        if (values.topics.length < 1) errors.topics = "Choose at least one topic.";
        else if (values.topics.length > MAX_TOPICS || values.topics.some((topic) => !TOPICS.some((known) => known.value === topic)))
            errors.topics = `Choose up to ${MAX_TOPICS} topics from the list.`;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || Number.isNaN(Date.parse(values.date))) errors.date = "Choose a date.";
        if (values.notes.length > MAX_NOTES) errors.notes = `Use ${MAX_NOTES} characters or fewer.`;
        // An empty file input posts a File with no name and no bytes.
        if (outline instanceof File && outline.size > 0) {
            if (outline.type !== "application/pdf") errors.outline = "Attach a PDF file.";
            else if (outline.size > MAX_FILE_BYTES) errors.outline = "Attach a file of 1 MB or less.";
        }
        if (!values.terms) errors.terms = "Accept the terms to sign up.";

        if (Object.keys(errors).length > 0) return fail(400, { values, errors });

        // Save the sign-up here.
        return { saved: true as const, name: values.name, outline: outline instanceof File && outline.size > 0 ? outline.name : null };
    },
};
```

`src/routes/actions/+page.svelte`

```svelte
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
```

- **The values are passed one-way**, `value={form?.values?.name ?? ""}`. The action's answer is the source: the page rendered after a failed post, with scripts or without, has every value in it. Each field still keeps what is typed into it.
- **`enhance` is attached, not written as `use:enhance`.** [Form](component:Form) is a component, and an action cannot be put on a component; an attachment is passed on to the `<form>` element. In SvelteKit 3 `enhance` is an attachment itself: `{@attach enhance(submit)}`.
- **`update()` applies the result.** After a failure it leaves the fields alone; after a success it resets the form. Focus moves after `tick()`, when the messages are in the page.
- **Without scripts** the browser posts the form and the server renders the page again, with the messages and the values. Focus is the browser's then: it starts at the top of the page.
- **A file cannot be sent back.** With scripts the chosen file stays in the FileUpload after a failure. Without scripts the page is new, and the file is chosen again.
- **A ticked Checkbox is posted as `on`**, and not at all when it is not ticked: `data.get("terms") === "on"`.

## Superforms with a Zod schema

```bash
npm install sveltekit-superforms zod
```

The schema holds the rules and the messages, and types the data:

`src/lib/signup-schema.ts`

```ts
import { z } from "zod";
import { MAX_FILE_BYTES, MAX_NOTES, MAX_TOPICS } from "./signup";

/** One schema for the server action and for the browser. The messages are what the fields show. */
export const signupSchema = z.object({
    name: z.string().trim().min(1, "Enter your name."),
    email: z.email("Enter an email address, for example ada@example.com."),
    // Superforms starts an enum at its first value. This default starts the Select empty; "" still fails the enum.
    session: z.enum(["morning", "afternoon", "evening"], "Choose a session.").default("" as "morning"),
    topics: z
        .array(z.enum(["runes", "forms", "testing", "deploy"]))
        .min(1, "Choose at least one topic.")
        .max(MAX_TOPICS, `Choose up to ${MAX_TOPICS} topics.`),
    date: z.iso.date("Choose a date."),
    notes: z.string().trim().max(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`),
    terms: z.boolean().refine((accepted) => accepted, "Accept the terms to sign up."),
    outline: z.file().mime("application/pdf", "Attach a PDF file.").max(MAX_FILE_BYTES, "Attach a file of 1 MB or less.").optional(),
});

export type Signup = z.infer<typeof signupSchema>;
```

`src/routes/superforms/+page.server.ts`

```ts
import { fail, message, superValidate } from "sveltekit-superforms";
import { zod4 } from "sveltekit-superforms/adapters";
import { signupSchema } from "$lib/signup-schema";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
    return { form: await superValidate(zod4(signupSchema)) };
};

export const actions: Actions = {
    default: async ({ request }) => {
        const form = await superValidate(request, zod4(signupSchema));
        // `fail` from Superforms, not from SvelteKit: it leaves the File out of what goes back.
        if (!form.valid) return fail(400, { form });

        // Save the sign-up here: form.data is typed by the schema.
        const { name, outline } = form.data;
        return message(form, `We have saved a place for ${name}.${outline ? ` Outline received: ${outline.name}.` : ""}`);
    },
};
```

`src/routes/superforms/+page.svelte`

```svelte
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
    <Input label="Name" name="name" autocomplete="name" required bind:value={$form.name} error={$errors.name?.[0]} />
    <Input
        label="Email"
        name="email"
        type="email"
        autocomplete="email"
        required
        hint="The joining instructions are sent here."
        bind:value={$form.email}
        error={$errors.email?.[0]}
    />
    <Select label="Session" name="session" required options={SESSIONS} bind:value={$form.session} error={$errors.session?.[0]} />
    <CheckboxGroup
        legend="Topics"
        name="topics"
        options={TOPICS}
        required
        max={MAX_TOPICS}
        hint="Choose one or two."
        bind:value={$form.topics}
        error={$errors.topics?._errors?.[0]}
    />
    <DateField label="Date" name="date" required bind:value={$form.date} error={$errors.date?.[0]} />
    <Textarea label="Anything we should know" name="notes" rows={3} maxlength={MAX_NOTES} bind:value={$form.notes} error={$errors.notes?.[0]} />
    <FileUpload label="Talk outline" name="outline" accept="application/pdf" hint="A PDF of 1 MB or less. Not required." error={$errors.outline?.[0]} />
    <Checkbox label="I accept the workshop terms" name="terms" bind:checked={$form.terms} error={$errors.terms?.[0]} />
    <Button type="submit" loading={$submitting}>Sign up</Button>
</Form>
```

- **`$errors` holds a list for each field**: take the first, `$errors.email?.[0]`. For a field whose value is an array, the messages about the array itself are in `_errors`: `$errors.topics?._errors?.[0]`.
- **Superforms moves focus itself.** After a failed submit it looks for `[aria-invalid="true"], [data-invalid]`, which is how the fields mark themselves, scrolls to the first and focuses it. On a phone it scrolls and does not focus, so the keyboard does not cover the message.
- **Its `enhance` is an action**, so it goes through `fromAction` to reach the `<form>` inside Form.
- **Keep `name` on every field.** Superforms posts the form as the browser would, with scripts and without; the bindings keep `$form` and the fields the same.
- **A select starts empty by a default.** Superforms starts an enum at its first value, which would choose the first session for the person. The default `""` is not one of the values, so it shows the placeholder and fails the schema until a session is chosen.
- **`fail` comes from Superforms when the form has a file.** A file cannot be sent back to the page, and its `fail` leaves it out.
- **Its client-side `validators` do not run on a form with `novalidate`.** This form is validated by the action, as the one above is.
- **A ticked Checkbox is `true`** in a `z.boolean()`: it is posted as `on`.

## In the browser, with a Valibot schema

```bash
npm install valibot
```

For a form with no action behind it. It needs scripts: without them the browser posts the form to the page's own address.

`src/lib/signup-valibot.ts`

```ts
import * as v from "valibot";
import { MAX_FILE_BYTES, MAX_NOTES, MAX_TOPICS } from "./signup";

/** The messages are what the fields show. */
export const signupSchema = v.object({
    name: v.pipe(v.string(), v.trim(), v.nonEmpty("Enter your name.")),
    email: v.pipe(v.string(), v.trim(), v.email("Enter an email address, for example ada@example.com.")),
    session: v.picklist(["morning", "afternoon", "evening"], "Choose a session."),
    topics: v.pipe(
        v.array(v.picklist(["runes", "forms", "testing", "deploy"])),
        v.minLength(1, "Choose at least one topic."),
        v.maxLength(MAX_TOPICS, `Choose up to ${MAX_TOPICS} topics.`),
    ),
    date: v.pipe(v.string(), v.isoDate("Choose a date.")),
    notes: v.pipe(v.string(), v.trim(), v.maxLength(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`)),
    terms: v.literal(true, "Accept the terms to sign up."),
    outline: v.optional(
        v.pipe(v.file(), v.mimeType(["application/pdf"], "Attach a PDF file."), v.maxSize(MAX_FILE_BYTES, "Attach a file of 1 MB or less.")),
    ),
});

export type Signup = v.InferOutput<typeof signupSchema>;
```

`src/routes/client/+page.svelte`

```svelte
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
```

- **The values are bound**, `bind:value` and `bind:checked`, to one object the schema reads on submit.
- **`flatten` gives a list of messages for each path.** A path into an array (`topics.0`) is folded onto its field.
- **FileUpload reports a choice through `onfiles`**; it has no value to bind. `clear()`, reached with `bind:this`, empties it when the form is reset from code.
- **The endpoint that receives the data validates it again**, with the same schema if it is yours.

## What this was run with

`zabi-components` 10.0.0, `svelte` 5.63.0, `@sveltejs/kit` 2.70.4 and 3.7.0, `tailwindcss` 4.3.5, `sveltekit-superforms` 3.1.0, `zod` 4.6.7, `valibot` 1.6.0. In an app created with SvelteKit 3 the alias `$lib` is `#lib`, and an import through it names the file with its extension: `#lib/signup.ts`.
