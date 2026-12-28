<script module lang="ts">
    // Outside the page, so the choice is still there when it opens again.
    let theme = $state("auto");
</script>

<script lang="ts">
    import { Button, CopyButton, List, SegmentedControl, Toggle } from "zabi-components";
    import { goto } from "$app/navigation";
    import { session } from "#lib/account.svelte.ts";

    let reminders = $state(false);
    $effect(() => {
        document.documentElement.dataset.theme = theme;
    });

    // Pages on your website: they open over the app, through the `openLink` of the provider.
    const about = [
        { id: "privacy", label: "Privacy policy", href: "https://example.com/privacy" },
        { id: "terms", label: "Terms of use", href: "https://example.com/terms" },
    ];
</script>

<section class="flex flex-col gap-4">
    <Toggle label="Reminders" bind:checked={reminders} />
    <SegmentedControl
        label="Theme"
        options={[
            { value: "auto", label: "As the phone" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
        ]}
        bind:value={theme}
    />
    <div class="flex items-center justify-between gap-4">
        <p class="text-body">Your invitation code is 7F3K</p>
        <CopyButton value="7F3K" copyLabel="Copy the code" />
    </div>
</section>

<List items={about} aria-label="About the app" />

<section class="flex flex-col gap-2">
    <h2 class="text-base font-semibold text-headline">Account</h2>
    {#if session.account}
        <p class="text-sm text-description">Signed in as {session.account.email}</p>
        <Button variant="outline" onclick={() => goto("/settings/delete-account")}>Delete account</Button>
    {:else}
        <p class="text-sm text-description">You are not signed in</p>
    {/if}
</section>
