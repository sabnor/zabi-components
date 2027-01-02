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
- **After a failed submit, the first field with a message takes focus**, with `focusFirstInvalid`. Its message is tied to it with `aria-describedby`.
- **A failed submit empties nothing.** Every value the person entered is still in its field, also after a round trip to the server.
- **The server decides.** Rules checked in the browser are checked again by the action: a form posted without scripts, or by another client, has passed none of them.
- **`novalidate` on the [Form](component:Form).** `required` on a field draws the asterisk and sets `aria-required`; it also makes the browser hold the form and show a message of its own. `novalidate` leaves the first and turns the second off, so an empty form reaches your validation and every message is yours.

## Which prop carries what

| Prop | On | Carries |
|---|---|---|
| `name` | A field | The key the value is posted under. A field without a `name` posts nothing. |
| `value` | Text, choice, date and number fields | The value. One-way (`value={…}`) when the server's answer is the source; `bind:value` when a variable or a store of the page is. |
| `checked` | Checkbox, Toggle | The same for an on or off field: `checked={…}` or `bind:checked`. |
| `error` | A field | One message, or the list of messages a validation library gives for the field: the field shows the first. An empty string, an empty list and `undefined` are no error. It sets `aria-invalid="true"`, draws the message as an alert and ties it to the control with `aria-describedby`. |
| `hint` | A field | Help that is always shown. It stays next to an error and comes before it in `aria-describedby`. |
| `required` | A field | The asterisk and `aria-required`. It does not validate anything by itself once the Form has `novalidate`. `required="mark"` is the same without the native attribute, for a form that is not `novalidate`: see [Superforms](#superforms-with-a-zod-schema). |
| `files` | FileUpload | The files the field holds, with `bind:files`. Set to `[]`, it empties the field. |
| `novalidate` | Form | Turns the browser's own messages off. |
| `enctype="multipart/form-data"` | Form | Needed for a FileUpload: without it the file's name is posted, not the file. |
| `loading` | Button | The request is running. |
| `onsubmit` | Form | Called with the submit event. Call `event.preventDefault()` to handle the submit in the page. |

`focusFirstInvalid(form)`, from `zabi-components`, moves focus to the first field of the form that shows an error and scrolls it into view; it returns `false` when no field shows one. A field marks its control with `aria-invalid="true"` or `data-invalid="true"`, and a group the element around its options: in a group, the chosen radio takes focus, or else its first option. Call it after `tick()`, when the messages are in the page.

What a field posts is in [Forms: in a form post](guide:forms#in-a-form-post).

## Shared by every approach

The options of the choice fields, the limits and the checks, used by the page and by the validation:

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

export const MAX_NAME = 100;
/** The longest address a mail server takes. Checked before the pattern, so a long text is turned away at once. */
export const MAX_EMAIL = 254;
export const MAX_TOPICS = 2;
export const MAX_NOTES = 500;
/** Below the 512 KB that adapter-node takes for a whole request unless BODY_SIZE_LIMIT says otherwise. */
export const MAX_FILE_BYTES = 256 * 1024;

/** A date as a date field posts it, that is also a day of the calendar: 2025-02-30 is not. */
export function isCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Whether the file starts as a PDF does. The three forms go by this and not by the type a browser sends with
 * a file, which is the sender's word for it: a PDF sent as "application/octet-stream" is taken, and a picture
 * sent as "application/pdf" is not.
 */
export async function isPdf(file: File): Promise<boolean> {
    const start = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    return String.fromCharCode(...start) === "%PDF-";
}
```

## A form action and `fail()`

Nothing to install. The action reads the posted form, and on a failure returns the values and one message for each field that has one.

`src/routes/actions/+page.server.ts`

```ts
import { fail } from "@sveltejs/kit";
import { MAX_EMAIL, MAX_FILE_BYTES, MAX_NAME, MAX_NOTES, MAX_TOPICS, SESSIONS, TOPICS, isCalendarDate, isPdf } from "$lib/signup";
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
            // Each topic once, whatever was posted.
            topics: [...new Set(data.getAll("topics").map(String))],
            date: text("date"),
            // A browser posts a line break as CR LF; the field counts it as one character.
            notes: text("notes").replace(/\r\n/g, "\n"),
            terms: data.get("terms") === "on",
        };

        const errors: Partial<Record<Field, string>> = {};
        if (!values.name) errors.name = "Enter your name.";
        else if (values.name.length > MAX_NAME) errors.name = `Use ${MAX_NAME} characters or fewer.`;
        // The length first: the pattern is slow on a text of many thousand characters.
        if (values.email.length > MAX_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
            errors.email = "Enter an email address, for example ada@example.com.";
        if (!SESSIONS.some((session) => session.value === values.session)) errors.session = "Choose a session.";
        if (values.topics.length < 1) errors.topics = "Choose at least one topic.";
        else if (values.topics.length > MAX_TOPICS || values.topics.some((topic) => !TOPICS.some((known) => known.value === topic)))
            errors.topics = `Choose up to ${MAX_TOPICS} topics.`;
        if (!isCalendarDate(values.date)) errors.date = "Choose a date.";
        if (values.notes.length > MAX_NOTES) errors.notes = `Use ${MAX_NOTES} characters or fewer.`;
        // An empty file input posts a File with no name and no bytes. The size, then the first bytes: the type
        // the browser sent with the file is not asked.
        if (outline instanceof File && outline.size > 0) {
            if (outline.size > MAX_FILE_BYTES) errors.outline = "Attach a file of 256 KB or less.";
            else if (!(await isPdf(outline))) errors.outline = "Attach a PDF file.";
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
    import { Alert, Button, Checkbox, CheckboxGroup, DateField, FileUpload, Form, Input, Select, Textarea, focusFirstInvalid } from "zabi-components";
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
    <FileUpload label="Talk outline" name="outline" accept="application/pdf" hint="A PDF of 256 KB or less." error={form?.errors?.outline} />
    <Checkbox label="I accept the workshop terms" name="terms" checked={form?.values?.terms ?? false} error={form?.errors?.terms} />
    <Button type="submit" loading={sending}>Sign up</Button>
</Form>
```

- **The values are passed one-way**, `value={form?.values?.name ?? ""}`. The action's answer is the source: the page rendered after a failed post, with scripts or without, has every value in it. Each field still keeps what is typed into it.
- **`enhance` is attached, not written as `use:enhance`.** [Form](component:Form) is a component, and an action cannot be put on a component; an attachment is passed on to the `<form>` element. On SvelteKit 3 the line above works as written; `enhance` can also be attached directly there, `{@attach enhance(submit)}`, which is the form SvelteKit 3 asks for in a development build.
- **`update()` applies the result.** After a failure it leaves the fields alone; after a success it resets the form. Focus moves after `tick()`, when the messages are in the page.
- **Without scripts** the browser posts the form and the server renders the page again, with the messages and the values. Focus is the browser's then: it starts at the top of the page.
- **A file cannot be sent back.** With scripts the chosen file stays in the FileUpload after a failure. Without scripts the page is new, and the file is chosen again.
- **A ticked Checkbox is posted as `on`**, and not at all when it is not ticked: `data.get("terms") === "on"`.
- **The length is checked before the pattern.** The pattern for an address takes time that grows with the square of the length on a text with no `@` in the right place, and the field is as long as the sender makes it.
- **A date is a day of the calendar.** `Date.parse` takes 2025-02-30 and moves it into March; `isCalendarDate` writes the date back out and compares.
- **A PDF is told by its first bytes.** The type that comes with a file is what the sender says it is; `isPdf` reads the start of the file. The three forms have this one rule, in this order: 256 KB or less, then the first bytes. None of them asks for the type, so a PDF sent as `application/octet-stream` is taken and a picture sent as `application/pdf` is not. `accept` on the FileUpload is help for the person choosing, not a check.
- **The texts are trimmed** before they are checked and before they go back to the page, the address included: a space after an address is how a phone's keyboard leaves it.
- **What was posted is put in order first**: each topic once, and a line break in the notes as one character. A browser posts it as two (CR LF), so a text that fits the field's `maxlength` would be over the limit.
- **A file of 256 KB or less.** The server that `adapter-node` builds takes a request of 512 KB at most. A larger one does not reach the checks of the action: this route answers it with 413 and an error page, and the Superforms route with 400 and the form, empty and with no message. To take larger files, raise `MAX_FILE_BYTES` and start the server with `BODY_SIZE_LIMIT` set above it, for example `BODY_SIZE_LIMIT=2M`.

## Superforms with a Zod schema

```bash
npm install sveltekit-superforms zod
```

The schema holds the rules and the messages, and types the data:

`src/lib/signup-schema.ts`

```ts
import { z } from "zod";
import { MAX_EMAIL, MAX_FILE_BYTES, MAX_NAME, MAX_NOTES, MAX_TOPICS, TOPICS } from "./signup";

const EMAIL = "Enter an email address, for example ada@example.com.";
const UP_TO = `Choose up to ${MAX_TOPICS} topics.`;

/** One schema for the server action and for the browser. The messages are what the fields show. */
export const signupSchema = z.object({
    name: z.string().trim().min(1, "Enter your name.").max(MAX_NAME, `Use ${MAX_NAME} characters or fewer.`),
    // Trimmed as the name is, and the length before the pattern. `z.email()` alone takes no `.trim()`: it is a
    // format, not a string, so the text is trimmed and measured as a string and then piped to the format.
    email: z.string().trim().max(MAX_EMAIL, EMAIL).pipe(z.email(EMAIL)),
    // Superforms starts an enum at its first value. This default starts the Select empty; "" still fails the enum.
    session: z.enum(["morning", "afternoon", "evening"], "Choose a session.").default("" as "morning"),
    topics: z
        .array(z.string())
        // Each topic once, whatever was posted.
        .overwrite((topics) => [...new Set(topics)])
        .min(1, "Choose at least one topic.")
        .max(MAX_TOPICS, UP_TO)
        .refine((topics) => topics.every((topic) => TOPICS.some((known) => known.value === topic)), UP_TO),
    date: z.iso.date("Choose a date."),
    notes: z
        .string()
        .trim()
        // A browser posts a line break as CR LF; the field counts it as one character.
        .overwrite((notes) => notes.replace(/\r\n/g, "\n"))
        .max(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`),
    terms: z.boolean().refine((accepted) => accepted, "Accept the terms to sign up."),
    // The size only. Whether it is a PDF is read from the file's first bytes, which takes an await: the action
    // does that with isPdf(), as the two other forms do. The type a browser sends with a file is not asked.
    outline: z.file().max(MAX_FILE_BYTES, "Attach a file of 256 KB or less.").optional(),
});

export type Signup = z.infer<typeof signupSchema>;
```

`src/routes/superforms/+page.server.ts`

```ts
import { fail, message, setError, superValidate } from "sveltekit-superforms";
import { zod4 } from "sveltekit-superforms/adapters";
import { isPdf } from "$lib/signup";
import { signupSchema } from "$lib/signup-schema";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
    return { form: await superValidate(zod4(signupSchema)) };
};

export const actions: Actions = {
    default: async ({ request }) => {
        const form = await superValidate(request, zod4(signupSchema));
        // The schema checks the size. The first bytes say whether the file is a PDF: the same rule, in the same
        // order, as the form action without a library.
        if (form.data.outline && !form.errors.outline && !(await isPdf(form.data.outline))) setError(form, "outline", "Attach a PDF file.");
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
```

- **`$errors` holds a list for each field**, and `error` takes it: `error={$errors.email}`. The field shows the first. For a field whose value is an array, the messages about the array itself are in `_errors`: `$errors.topics?._errors`.
- **Superforms moves focus itself.** After a failed submit it looks for `[aria-invalid="true"], [data-invalid]`, which is how the fields mark themselves, scrolls to the first and focuses it. On a phone it scrolls and does not focus, so the keyboard does not cover the message.
- **Its `enhance` is an action**, so it goes through `fromAction` to reach the `<form>` inside Form.
- **Keep `name` on every field.** Superforms posts the form as the browser would, with scripts and without; the bindings keep `$form` and the fields the same.
- **A select starts empty by a default.** Superforms starts an enum at its first value, which would choose the first session for the person. The default `""` is not one of the values, so it shows the placeholder and fails the schema until a session is chosen.
- **`fail` comes from Superforms when the form has a file.** A file cannot be sent back to the page, and its `fail` leaves it out.
- **Its client-side `validators` do not run on a form with `novalidate`.** This form is validated by the action, as the one above is. To validate in the browser as well, before the post, pass `validators: zod4Client(signupSchema)` and `validationMethod: "onsubmit"` to `superForm`, take `novalidate` off the Form and write `required="mark"` where the fields have `required`: the asterisk and `aria-required` stay, and with no native `required` the browser holds nothing. An Input with `type="email"` is still checked by the browser on such a form; `type="text"` with `inputmode="email"` is not. This page was run that way too: an empty form showed the same messages and posted nothing.
- **The action reads the file's first bytes** after the schema has passed its size, and adds its message with `setError`. Reading a file takes an `await`, and the schema is kept one that can be parsed without: it does not ask for the type sent with the file, so the rule is the one of the form action above.
- **The address is a string that is piped to a format**: `z.string().trim().max(…).pipe(z.email(…))`. `z.email()` is a format and has no `.trim()`; written this way the text is trimmed and measured first, as the other two forms do it.
- **A ticked Checkbox is `true`** in a `z.boolean()`: it is posted as `on`.

## In the browser, with a Valibot schema

```bash
npm install valibot
```

For a form with no action behind it. It needs scripts: without them the browser posts the form to the page's own address.

`src/lib/signup-valibot.ts`

```ts
import * as v from "valibot";
import { MAX_EMAIL, MAX_FILE_BYTES, MAX_NAME, MAX_NOTES, MAX_TOPICS, isCalendarDate, isPdf } from "./signup";

const EMAIL = "Enter an email address, for example ada@example.com.";

/**
 * The messages are what the fields show. The schema is an async one for the file's sake: whether it is a PDF is
 * read from its first bytes. Parse with `v.safeParseAsync`.
 */
export const signupSchema = v.objectAsync({
    name: v.pipe(v.string(), v.trim(), v.nonEmpty("Enter your name."), v.maxLength(MAX_NAME, `Use ${MAX_NAME} characters or fewer.`)),
    email: v.pipe(v.string(), v.trim(), v.maxLength(MAX_EMAIL, EMAIL), v.email(EMAIL)),
    session: v.picklist(["morning", "afternoon", "evening"], "Choose a session."),
    topics: v.pipe(
        v.array(v.picklist(["runes", "forms", "testing", "deploy"], `Choose up to ${MAX_TOPICS} topics.`)),
        v.minLength(1, "Choose at least one topic."),
        v.maxLength(MAX_TOPICS, `Choose up to ${MAX_TOPICS} topics.`),
    ),
    // isoDate goes by the shape alone and takes 2025-02-30.
    date: v.pipe(v.string(), v.check(isCalendarDate, "Choose a date.")),
    notes: v.pipe(
        v.string(),
        v.trim(),
        // A line break is one character, as the field counts it and as the two server forms count it.
        v.transform((notes) => notes.replace(/\r\n/g, "\n")),
        v.maxLength(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`),
    ),
    terms: v.literal(true, "Accept the terms to sign up."),
    // The size, then the first bytes: the rule of the two server forms. The type the browser gives the file is not asked.
    outline: v.optionalAsync(
        v.pipeAsync(v.file(), v.maxSize(MAX_FILE_BYTES, "Attach a file of 256 KB or less."), v.checkAsync(isPdf, "Attach a PDF file.")),
    ),
});

export type Signup = v.InferOutput<typeof signupSchema>;
```

`src/routes/client/+page.svelte`

```svelte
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
```

- **The values are bound**, `bind:value` and `bind:checked`, to one object the schema reads on submit.
- **`flatten` gives a list of messages for each path**, and a path is folded to its field: a topic that is not one of the options is an issue at `topics.0`, and its message is the group's. `error` takes the list.
- **The schema is an async one**, parsed with `safeParseAsync`, because it reads the file's first bytes: the same rule for the file as on the server, in the same order.
- **The file is bound**, `bind:files`, and set to `[]` with the other values after a success.
- **`event.currentTarget` is read before the `await`.** It is `null` once the event has been handled.
- **The endpoint that receives the data validates it again**, with the same schema if it is yours.

## What this was run with

`zabi-components` 10.0.0, `svelte` 5.63.0, `@sveltejs/kit` 2.70.4 and 3.7.0, `tailwindcss` 4.3.5, `sveltekit-superforms` 3.1.0, `zod` 4.6.7, `valibot` 1.6.0. In an app created with SvelteKit 3 the alias `$lib` is `#lib`, and an import through it names the file with its extension: `#lib/signup.ts`. Nothing else in the pages was changed for it; the example's README lists what its configuration files need on SvelteKit 3.
