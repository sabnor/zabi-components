<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import CheckboxGroup from "../../../components/molecules/CheckboxGroup.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const days = [
        { value: "mon", label: "Monday" },
        { value: "tue", label: "Tuesday" },
        { value: "wed", label: "Wednesday", description: "Half day" },
        { value: "thu", label: "Thursday", disabled: true },
    ];
    const channels = [
        { value: "email", label: "Email" },
        { value: "sms", label: "Text message" },
        { value: "push", label: "Push notification" },
    ];
    const toppings = [
        { value: "cheese", label: "Cheese" },
        { value: "ham", label: "Ham" },
        { value: "olives", label: "Olives" },
        { value: "rocket", label: "Rocket" },
    ];

    let chosenDays = $state<string[]>(["mon"]);
    let chosenChannels = $state<string[]>([]);
    let chosenToppings = $state<string[]>(["cheese"]);
    let tried = $state(false);

    const channelError = $derived(tried && chosenChannels.length === 0 ? "Choose at least one way to reach you." : "");
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <CheckboxGroup legend="Days" name="days" options={days} bind:value={chosenDays} data-testid="checkbox-group-demo-days" />
        <p class="mt-3 text-sm text-description">
            Value: <span data-testid="checkbox-group-demo-days-value">{chosenDays.join(", ") || "none"}</span>
        </p>
    </div>
{:else if exampleIndex === 1}
    <form
        class="w-full space-y-4"
        novalidate
        onsubmit={(event) => {
            event.preventDefault();
            tried = true;
        }}
    >
        <CheckboxGroup
            legend="Reach me by"
            name="channels"
            options={channels}
            bind:value={chosenChannels}
            required
            hint="You can change this later."
            error={channelError}
            data-testid="checkbox-group-demo-channels"
        />
        <Button type="submit" variant="secondary">Save</Button>
    </form>
{:else}
    <div class="w-full">
        <CheckboxGroup
            legend="Toppings"
            options={toppings}
            bind:value={chosenToppings}
            max={2}
            hint="Included in the price."
            data-testid="checkbox-group-demo-toppings"
        />
    </div>
{/if}
