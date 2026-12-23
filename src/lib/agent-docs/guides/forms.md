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
- `name` is what the value is submitted under in a native form post. Fields work in a `<form>` with a SvelteKit form action as native inputs do.

## Values

| Field | Value prop | Type |
|---|---|---|
| Input, Textarea, CodeField | `bind:value` | `string` |
| NumberField | `bind:value` | `number \| null` |
| Select, Combobox, RadioGroup, SegmentedControl | `bind:value` | the chosen option's `value` |
| MultiSelect | `bind:value` | an array of values |
| Checkbox, Toggle | `bind:checked` | `boolean` |
| Slider | `bind:value` | `number` |
| Rating | `bind:value` | `number \| null` |
| DateField, TimeField | `bind:value` | `"2026-10-06"`, `"19:00"` |
| MonthField | `bind:value` | `"2026-10"` |
| DateRangeField | `bind:start`, `bind:end` | two date strings |

Take the exact types from each component's file.

## Choosing a control

| Need | Use |
|---|---|
| One of two to five options, all visible | RadioGroup, or SegmentedControl for a compact switch between views |
| One of many | Select; Combobox when the user types to filter or the options load as they type |
| Several of many | MultiSelect; ChipGroup for a handful of visible choices |
| On or off, applied at once | Toggle |
| Agreeing, or picking items in a list | Checkbox |
| A number with steps, a currency or a unit | NumberField, not `<Input type="number">` |
| A one-time code | CodeField |
| A date, a time, a period | DateField, TimeField, DateRangeField |
| A month and a year, without a day | MonthField, not a Select with an option a month |
| Files, a picture | FileUpload, ImageUpload |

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

- Validate on submit, and show each message through the field's `error`. Keep the submit button enabled; a disabled button cannot say what is missing.
- While the request runs, set `loading` on the submit [Button](component:Button): it shows a spinner and ignores presses without losing focus.
- Report the result with `pushToast({ message: "Saved.", type: "success" })` (one [Toaster](component:Toaster) mounted at the root), or an [Alert](component:Alert) above the form for an error that is not one field's.
- For a settings page that saves on demand, [UnsavedChangesBar](component:UnsavedChangesBar) shows Save and Discard while `dirty` is true.
- To find the first wrong field after a failed submit, look for `[aria-invalid="true"], [data-invalid="true"]`.

## Ready-made

[ContactForm](component:ContactForm) is a whole name, email and message form with English texts; pass `strings` to translate it, or build your own from Form and the fields above.
