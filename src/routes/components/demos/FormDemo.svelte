<script lang="ts">
    import { tick } from "svelte";
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Form from "../../../components/molecules/Form.svelte";
    import { focusFirstInvalid } from "../../../components/util/focus-first-invalid.js";
    import type { DemoRendererProps } from "./types";

    /**
     * The examples of /components/Form. None of them leaves the page: each
     * `onsubmit` calls `preventDefault`, since the docs site has no form
     * action to answer a POST. The example with SvelteKit's `enhance` needs
     * one, so it is shown as code only.
     */
    let { exampleIndex }: DemoRendererProps = $props();

    let saved = $state("");
    function save(event: SubmitEvent) {
        event.preventDefault();
        const data = new FormData(event.currentTarget as HTMLFormElement);
        saved = String(data.get("name") ?? "").trim();
    }

    let email = $state("");
    let emailError = $state("");
    let sentTo = $state("");
    function validate(event: SubmitEvent) {
        event.preventDefault();
        emailError = /^\S+@\S+\.\S+$/.test(email.trim()) ? "" : "Enter an email address, for example ada@example.com.";
        sentTo = emailError ? "" : email.trim();
    }

    let values = $state({ name: "", email: "" });
    let errors = $state<{ name?: string[]; email?: string[] }>({});
    let sent = $state(false);
    async function submit(event: SubmitEvent) {
        event.preventDefault();
        // Read before the await: currentTarget is null after it.
        const form = event.currentTarget as HTMLFormElement;
        errors = {
            name: values.name.trim() ? [] : ["Enter your name."],
            email: values.email.includes("@") ? [] : ["Enter an email address, for example ada@example.com.", "Use 80 characters or fewer."],
        };
        sent = false;
        await tick();
        if (!focusFirstInvalid(form)) sent = true;
    }
</script>

{#if exampleIndex === 0}
    <div class="w-full space-y-3">
        <Form onsubmit={save} data-testid="form-demo-basic">
            <div class="space-y-4">
                <Input label="Name" name="name" autocomplete="off" />
                <Button type="submit">Save</Button>
            </div>
        </Form>
        <p class="text-sm text-description" role="status" data-testid="form-demo-basic-status">
            {saved ? `Saved: ${saved}` : "Nothing saved yet."}
        </p>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full space-y-3">
        <Form novalidate onsubmit={validate} data-testid="form-demo-validation">
            <div class="space-y-4">
                <Input label="Email" name="email" type="email" autocomplete="off" bind:value={email} error={emailError} />
                <Button type="submit">Send</Button>
            </div>
        </Form>
        <p class="text-sm text-description" role="status" data-testid="form-demo-validation-status">
            {sentTo ? `Sent to ${sentTo}.` : "Nothing sent yet."}
        </p>
    </div>
{:else if exampleIndex === 2}
    <div class="w-full space-y-3">
        <Form novalidate onsubmit={submit} data-testid="form-demo-focus">
            <div class="space-y-4">
                <Input label="Name" name="name" autocomplete="off" required="mark" bind:value={values.name} error={errors.name} />
                <Input
                    label="Email"
                    name="email"
                    type="email"
                    autocomplete="off"
                    required="mark"
                    bind:value={values.email}
                    error={errors.email}
                />
                <Button type="submit">Send</Button>
            </div>
        </Form>
        <p class="text-sm text-description" role="status" data-testid="form-demo-focus-status">
            {sent ? `Sent for ${values.name.trim()}.` : "Nothing sent yet."}
        </p>
    </div>
{:else if exampleIndex === 4}
    <Form data-required-marks="none" class="w-full" onsubmit={(event) => event.preventDefault()} data-testid="form-demo-optional">
        <div class="space-y-4">
            <Input label="Name" name="name" autocomplete="off" required />
            <Input label="Phone (optional)" name="phone" type="tel" autocomplete="off" />
            <Button type="submit">Send</Button>
        </div>
    </Form>
{:else}
    <p class="w-full text-sm text-description" data-testid="form-demo-code-only">
        Code only: this example posts to a form action of the page it is on, and the docs site has none. The form
        validation guide has an app that runs it.
    </p>
{/if}
