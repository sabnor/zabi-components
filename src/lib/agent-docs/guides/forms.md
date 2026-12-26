# Forms

## Fields carry their own label, hint and error

Pass `label`, `hint` and `error` to the field. The component draws them and ties them to the control (`for`, `aria-describedby`, `aria-invalid`), and announces the error. Do not write a separate `<label>` or error paragraph next to a field.

```svelte
<script lang="ts">
    import { Button, Checkbox, Form, Input, Select } from "zabi-components";

    let email = $state("");
    let role = $state("");
    let terms = $state(false);
    let errors = $state<{ email?: string; terms?: string }>({});

    function submit(event: SubmitEvent) {
        event.preventDefault();
        errors = {
            email: email.includes("@") ? undefined : "Enter an email address, for example ada@example.com.",
            terms: terms ? undefined : "Accept the terms to continue.",
        };
    }
</script>

<Form novalidate onsubmit={submit}>
    <Input label="Email" name="email" type="email" bind:value={email} hint="We only use it to sign you in." error={errors.email} />
    <Select label="Role" name="role" bind:value={role} options={[{ value: "admin", label: "Admin" }, { value: "member", label: "Member" }]} />
    <Checkbox label="I accept the terms" name="terms" bind:checked={terms} error={errors.terms} />
    <Button type="submit">Create account</Button>
</Form>
```

- `error` takes the message. An empty string or `undefined` is no error. It marks the control invalid and is announced.
- `hint` is help text that is always there. It is not a live region.
- `required` marks the field; the words read after the label come from the [strings provider](guide:strings).
- `name` is what the value is submitted under in a native form post. Fields work in a `<form>` with a SvelteKit form action as native inputs do: see [In a form post](#in-a-form-post).

## Values

| Field | Value prop | Type |
|---|---|---|
| Input, Textarea, CodeField | `bind:value` | `string` |
| NumberField | `bind:value` | `number \| null` |
| Select, Combobox, RadioGroup, SegmentedControl | `bind:value` | the chosen option's `value` |
| MultiSelect, CheckboxGroup | `bind:value` | an array of values |
| Checkbox, Toggle | `bind:checked` | `boolean` |
| Slider | `bind:value` | `number` |
| Rating | `bind:value` | `number \| null` |
| DateField, TimeField | `bind:value` | `"2026-10-06"`, `"19:00"` |
| MonthField | `bind:value` | `"2026-10"` |
| DateRangeField | `bind:start`, `bind:end` | two date strings |

Take the exact types from each component's file.

## In a form post

With a `name`, a field is part of the form around it. This is what the server finds in the form data:

| Field | Posted under its `name` | Read it with |
|---|---|---|
| Input, Textarea, Combobox, CodeField | The text; an empty string while empty | `get` |
| Select | The chosen option's `value`; an empty string while nothing is chosen | `get` |
| RadioGroup, SegmentedControl | The chosen option's `value`; no entry while nothing is chosen | `get` |
| CheckboxGroup, MultiSelect | One entry for each chosen value; no entry while none is | `getAll` |
| Checkbox, Toggle | `on`, or the field's own `value`; no entry while it is off | `get(…) === "on"`, or `has` |
| DateField, TimeField, MonthField | `2026-10-06`, `19:00`, `2026-10`; an empty string while empty | `get` |
| DateRangeField | Two entries, under `startName` and `endName` | `get`, for each |
| NumberField | A plain number such as `1234.5`, whatever the field shows. It needs scripts: without them no entry is posted | `get`, then `Number` |
| Rating | The number of stars; no entry without a rating | `get`, then `Number` |
| FileUpload | The file, or each file with `multiple`. An empty one posts a file with no name and no bytes. The form needs `enctype="multipart/form-data"` | `get` or `getAll` |

A field without a `name` posts nothing.

## Choosing a control

| Need | Use |
|---|---|
| One of two to five options, all visible | RadioGroup, or SegmentedControl for a compact switch between views |
| One of many | Select; Combobox when the user types to filter or the options load as they type |
| Several of a few, all visible | CheckboxGroup: a list of boxes with a legend, a hint and an error; ChipGroup for a compact row of chips |
| Several of many | MultiSelect |
| On or off, applied at once | Toggle |
| Agreeing to one thing, or ticking rows of a list of your own | Checkbox |
| A number with steps, a currency or a unit | NumberField, not `<Input type="number">` |
| A one-time code | CodeField |
| A date, a time, a period | DateField, TimeField, DateRangeField |
| A month and a year, without a day | MonthField, not a Select with an option a month |
| Files, a picture | FileUpload, ImageUpload |

## A group of choices

[RadioGroup](component:RadioGroup) and [CheckboxGroup](component:CheckboxGroup) are a `<fieldset>` with a `<legend>`, and take the same `options`, `hint` and `error`. Do not wrap a list of Checkboxes in a fieldset of your own.

An option of RadioGroup that cannot be chosen now takes `unavailable: true` and the reason in `description`: the arrow keys stop on it without choosing it. Use `disabled` for one nobody has to find.

```svelte
<CheckboxGroup
    legend="Reach me by"
    name="channels"
    options={[
        { value: "email", label: "Email" },
        { value: "sms", label: "Text message" },
    ]}
    bind:value={channels}
    required
    error={channelsError}
/>
```

- `channels` is a `string[]` of the ticked values. In a native form post the group arrives as one `channels` field for each ticked option: read it with `formData.getAll("channels")`.
- `required` means at least one, `min` and `max` set other limits. The message is yours, in `error`. The browser holds the form only once the page has run: in the markup of the server no box is natively required (that would ask for every box), so a form posted before or without scripts arrives unchecked. Count the ticked values on the server, as for any other rule.
- Each option needs a `value` of its own. A dev build warns about a repeated one.
- `onchange` is called with one object, `{ value }`.

## A control of your own: `FormField`

[FormField](component:FormField) gives a control that is not a library field the same label, description and error. Spread the props its `control` snippet receives onto your element:

```svelte
<FormField label="Colour" description="Used for the project's badge." error={colourError} required>
    {#snippet control(props)}
        <input type="color" bind:value={colour} {...props} />
    {/snippet}
</FormField>
```

## Submitting

- Validate on submit, and show each message through the field's `error`. Keep the submit button enabled; a disabled button cannot say what is missing. [Form validation](guide:form-validation) has one whole form validated by a SvelteKit form action, by Superforms and in the browser.
- While the request runs, set `loading` on the submit [Button](component:Button): it shows a spinner and ignores presses without losing focus.
- Report the result with `pushToast({ message: "Saved.", type: "success" })` (one [Toaster](component:Toaster) mounted at the root), or an [Alert](component:Alert) above the form for an error that is not one field's.
- For a settings page that saves on demand, [UnsavedChangesBar](component:UnsavedChangesBar) shows Save and Discard while `dirty` is true.
- After a failed submit, `focusFirstInvalid(form)` from `zabi-components` moves focus to the first field that shows an error and scrolls it into view. Call it after `tick()`, when the messages are in the page. It finds a field by `[aria-invalid="true"], [data-invalid="true"]`; for a group (RadioGroup, CheckboxGroup, SegmentedControl, Rating, ChipGroup) that is the element around the options, and the chosen radio in it takes focus, or else the first option.
- `error` takes one message or a list of them and shows the first, so what a validation library gives for a field can be passed as it is: `error={$errors.email}`.
- `required` is the native attribute: on a form without `novalidate` the browser holds the form and shows a message of its own. `required="mark"` keeps the asterisk and `aria-required` and leaves the native attribute out, for a form whose checking is all your own.
- Where most fields are required, mark the optional ones in their labels ("Phone (optional)") and put `data-required-marks="none"` on the form or on `<html>`: the asterisks go, and `required` and `aria-required` stay.

## Ready-made

[ContactForm](component:ContactForm) is a whole name, email and message form with English texts; pass `strings` to translate it, or build your own from Form and the fields above.
