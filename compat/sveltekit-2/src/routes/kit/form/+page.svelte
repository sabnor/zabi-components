<script lang="ts">
    import { enhance } from "$app/forms";
    import type { SubmitFunction } from "@sveltejs/kit";
    import { tick } from "svelte";
    import { fromAction } from "svelte/attachments";
    import { Button, Checkbox, CheckboxGroup, Form, Input, NumberField, RadioGroup, Select, Textarea, focusFirstInvalid } from "zabi-components";
    import type { ActionData } from "./$types";

    /**
     * The library's fields in a form with a SvelteKit form action.
     *
     * Three forms post to the same action: `Form` as it is (a native post, which also works without scripts),
     * `Form` with `use:enhance` handed over as an attachment (an action cannot be put on a component), and a
     * plain `<form use:enhance>` around the same fields. `enhance` updates `form` without loading the page
     * again; the counter below is kept only when that is so.
     *
     * A fourth form is the one of the validation guide, cut down: its action can fail for two fields, each with
     * a list of messages, and once `form` holds the answer `focusFirstInvalid` moves focus to the first field
     * that shows one. Its Name is `required="mark"`: said to be required, with no native `required`.
     */
    let { form }: { form: ActionData } = $props();

    let renders = $state(0);

    /** What focusFirstInvalid returned after the last failed submit of the fourth form. */
    let moved = $state("");
    const focusAfterFailure: SubmitFunction = ({ formElement }) => {
        return async ({ result, update }) => {
            await update();
            if (result.type === "failure") {
                await tick();
                moved = String(focusFirstInvalid(formElement));
            }
        };
    };
    const ofFocus = $derived(form?.values?.via === "focus" ? form : null);
    const roles = [
        { value: "admin", label: "Admin" },
        { value: "member", label: "Member" },
    ];
    const channels = [
        { value: "email", label: "Email" },
        { value: "sms", label: "Text message" },
    ];
    const plans = [
        { value: "basic", label: "Basic" },
        { value: "pro", label: "Pro" },
    ];
</script>

<svelte:head><title>Form actions</title></svelte:head>

{#snippet fields(via: string)}
    <input type="hidden" name="via" value={via} />
    <Input label="Name" name="name" value={form?.values?.via === via ? form.values.name : ""} error={form?.values?.via === via ? form?.errors?.name : undefined} />
    <Select label="Role" name="role" options={roles} value="member" />
    <Checkbox label="I accept the terms" name="terms" checked />
    <Textarea label="Notes" name="notes" value="hello" />
    <NumberField label="Seats" name="seats" value={4} />
    <CheckboxGroup legend="Reach me by" name="channels" options={channels} value={["email", "sms"]} />
    <RadioGroup legend="Plan" name="plan" options={plans} value="pro" />
    <Button type="submit" data-testid={`submit-${via}`}>Save</Button>
{/snippet}

<main class="mx-auto max-w-xl space-y-8 p-4" data-testid="form-page">
    <h1 class="text-lg font-semibold text-headline">Form actions</h1>
    <p>
        <button type="button" class="underline" data-testid="count" onclick={() => (renders += 1)}>count</button>
        <output data-testid="count-value">{renders}</output>
    </p>

    <section aria-label="Native post">
        <Form action="?/save" novalidate data-testid="form-native">
            {@render fields("native")}
        </Form>
    </section>

    <section aria-label="Form with enhance">
        <Form action="?/save" novalidate data-testid="form-enhanced" {@attach fromAction(enhance)}>
            {@render fields("enhanced")}
        </Form>
    </section>

    <section aria-label="A form element with enhance">
        <form method="post" action="?/save" novalidate class="space-y-4" data-testid="form-plain" use:enhance>
            {@render fields("plain")}
        </form>
    </section>

    <section aria-label="A form that moves focus to the first field with an error">
        <form method="post" action="?/save" novalidate class="space-y-4" data-testid="form-focus" use:enhance={focusAfterFailure}>
            <input type="hidden" name="via" value="focus" />
            <Input label="Name" name="name" required="mark" value={ofFocus?.values.name ?? ""} error={ofFocus?.errors?.name} />
            <Textarea label="Notes" name="notes" value={ofFocus?.values.notes ?? ""} error={ofFocus?.errors?.notes} />
            <Button type="submit" data-testid="submit-focus">Save</Button>
        </form>
        <p>focusFirstInvalid returned <output data-testid="focus-moved">{moved}</output></p>
    </section>

    {#if form}
        <dl data-testid="result">
            <dt>saved</dt>
            <dd data-testid="result-saved">{form.saved === true}</dd>
            <dt>via</dt>
            <dd data-testid="result-via">{form.values.via}</dd>
            <dt>values</dt>
            <dd data-testid="result-values">{JSON.stringify(form.values)}</dd>
        </dl>
    {/if}
</main>
