<script lang="ts">
    import { onMount } from "svelte";
    import { Alert, Button, RadioGroup, Skeleton } from "zabi-components";
    import { buy, loadPlans, restore, type Plan } from "#lib/purchases.ts";

    let plans = $state<Plan[]>([]);
    let chosen = $state("");
    let busy = $state<"load" | "buy" | "restore" | null>("load");
    let answer = $state<{ variant: "success" | "info" | "error"; message: string }>();

    const plan = $derived(plans.find((candidate) => candidate.id === chosen));

    /** One request to the App Store at a time, and an answer for each way it can end. */
    async function ask(what: "load" | "buy" | "restore", request: () => Promise<typeof answer>) {
        busy = what;
        answer = undefined;
        try {
            answer = await request();
        } catch {
            answer = { variant: "error", message: "The App Store did not answer. Check the connection and try again." };
        } finally {
            busy = null;
        }
    }

    const load = () =>
        ask("load", async () => {
            plans = await loadPlans();
            chosen = plans[0]?.id ?? "";
            return undefined;
        });
    const subscribe = () =>
        ask("buy", async () => {
            const result = await buy(chosen);
            return result === "bought" ? { variant: "success", message: "You have Notes Plus. Thank you!" } : undefined;
        });
    const restorePurchases = () =>
        ask("restore", async () =>
            (await restore())
                ? { variant: "success", message: "Notes Plus is back on this phone." }
                : { variant: "info", message: "There is nothing to restore for this Apple account." },
        );

    onMount(() => void load());
</script>

<div class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold text-headline">Notes on all your devices</h2>
    <p class="text-body">Notes Plus keeps your notes in step on every device and lets you share a list with others.</p>
</div>

{#if busy === "load"}
    <Skeleton class="h-32" />
{:else if plans.length === 0}
    <Button variant="outline" onclick={load}>Load the prices again</Button>
{:else}
    <RadioGroup
        legend="Choose a plan"
        options={plans.map(({ id, name, price, period }) => ({ value: id, label: `${price} a ${period}`, description: name }))}
        bind:value={chosen}
    />
{/if}

{#if answer}
    <Alert variant={answer.variant} message={answer.message} />
{/if}

{#if plan}
    <div class="flex flex-col gap-3">
        <Button size="lg" loading={busy === "buy"} disabled={busy === "restore"} onclick={subscribe}>
            Subscribe for {plan.price} a {plan.period}
        </Button>
        <p class="text-sm text-description">
            Renews every {plan.period} for {plan.price} until you cancel, in the phone's settings at the latest 24 hours before it renews.
        </p>
    </div>
{/if}

<!-- Always here, also when the prices did not load: someone who has paid does not need them. -->
<Button variant="outline" loading={busy === "restore"} disabled={busy === "buy"} onclick={restorePurchases}>Restore purchases</Button>

<p class="flex flex-wrap gap-x-4 text-sm">
    <a class="inline-flex min-h-11 items-center text-link underline" href="https://example.com/terms">Terms of use</a>
    <a class="inline-flex min-h-11 items-center text-link underline" href="https://example.com/privacy">Privacy policy</a>
</p>
