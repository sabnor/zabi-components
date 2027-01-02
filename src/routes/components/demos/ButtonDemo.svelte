<script lang="ts">
    import Filter from "@lucide/svelte/icons/funnel";
    import Button from "../../../components/atoms/Button.svelte";
    import IconButton from "../../../components/atoms/IconButton.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import Tooltip from "../../../components/atoms/Tooltip.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const edge =
        "disabled:border disabled:border-(--color-action-disabled-border) aria-disabled:border aria-disabled:border-(--color-action-disabled-border)";

    let place = $state("The Crown");

    let ready = $state(false);
    let started = $state(0);

    let waiting = $state(false);
    let question = $state(1);
    /** Milliseconds: the first wait is over before the look changes, the second is not. */
    function next(wait: number) {
        waiting = true;
        setTimeout(() => {
            waiting = false;
            question += 1;
        }, wait);
    }
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <Button>Save changes</Button>
    </div>
{:else if exampleIndex === 1}
    <div class="flex flex-wrap items-center gap-2">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="link">Link</Button>
        <Button variant="danger">Delete</Button>
        <Button variant="accent">Accent</Button>
    </div>
{:else if exampleIndex === 2}
    <div class="flex flex-wrap items-center gap-2">
        <Button disabled>Saving…</Button>
        <Button variant="secondary" disabled>Cancel</Button>
    </div>
{:else if exampleIndex === 3}
    <div class="w-full space-y-3">
        <div class="flex flex-wrap items-center gap-2">
            <Button href="#log-in" data-testid="button-demo-link">Log in</Button>
            <Button href="#docs" variant="outline" target="_blank" rel="noopener">Open the docs</Button>
            <Button href="#log-in" disabled data-testid="button-demo-link-disabled">Not yet</Button>
        </div>
        <p class="text-sm text-body" data-testid="button-demo-sentence">
            No account yet? You can
            <Button href="#register" variant="link" data-testid="button-demo-inline">
                create one with your e-mail address
            </Button>
            and log in straight away.
        </p>
    </div>
{:else if exampleIndex === 4}
    <div class="w-full space-y-3" data-testid="button-demo-wrap">
        <Button size="lg" fullWidth data-testid="button-demo-long">
            Email me a sign-in link
        </Button>
        <div class="flex flex-wrap items-start gap-2">
            <Button data-testid="button-demo-short">Save</Button>
            <Button variant="outline" loading>Saving the visit</Button>
        </div>
        <!-- One line each: on the shared height scale, beside a field of the same size. -->
        {#each ["sm", "md", "lg"] as const as size (size)}
            <div class="flex flex-wrap items-start gap-2" data-testid="button-demo-row-{size}">
                <Button {size}>Save</Button>
                <Button {size} variant="outline">Cancel</Button>
                <div class="min-w-0 flex-[1_1_8rem]">
                    <Input {size} aria-label="Place" value="The Crown" />
                </div>
                <div class="min-w-0 flex-[1_1_8rem]">
                    <Select
                        {size}
                        searchable={false}
                        aria-label="Team"
                        placeholder="Team"
                        options={[{ value: "a", label: "Quizzly Bears" }]}
                    />
                </div>
            </div>
        {/each}
    </div>
{:else if exampleIndex === 5}
    <div class="w-full space-y-3" data-testid="button-demo-unavailable">
        <Toggle label="Everyone is here" bind:checked={ready} />
        <div class="flex flex-wrap items-center gap-3">
            <Tooltip content={ready ? "" : "Waiting for the other players"}>
                <Button unavailable={!ready} onclick={() => (started += 1)}>Start the game</Button>
            </Tooltip>
            <span class="text-sm text-description">Started {started} times</span>
        </div>
    </div>
{:else if exampleIndex === 6}
    <div class="flex flex-wrap items-center gap-3" data-testid="button-demo-delayed">
        <Button unavailable={waiting} unavailableLook="delayed" onclick={() => next(400)}>Next question</Button>
        <Button variant="outline" unavailable={waiting} unavailableLook="delayed" onclick={() => next(2500)}>Next, on a slow network</Button>
        <span class="text-sm text-description">Question {question}</span>
    </div>
{:else if exampleIndex === 7}
    <div class="flex w-full flex-wrap items-center gap-2" data-testid="button-demo-tall">
        <Input class="h-11" aria-label="Place" bind:value={place} />
        <Button class="min-h-11">Search</Button>
        <IconButton class="size-11" variant="outline" label="Filter">
            <Filter size={16} aria-hidden="true" />
        </IconButton>
    </div>
{:else if exampleIndex === 8}
    <div class="flex flex-wrap items-center gap-2" data-testid="button-demo-disabled-edge">
        <Button disabled class={edge}>Save</Button>
        <Button loading class={edge}>Save</Button>
        <Button unavailable class={edge}>Save</Button>
    </div>
{:else if exampleIndex === 9}
    <div
        class="on-fill flex w-full flex-wrap items-center gap-2 rounded-container p-4"
        style="background: #4338ca; --zabi-on-fill: #fff"
        data-testid="button-demo-block-edge"
    >
        <Button class="border border-(--color-action-outline-border)">Get started</Button>
        <Button>Without the edge</Button>
    </div>
{:else if exampleIndex === 10}
    <div class="w-full" data-testid="button-demo-flush">
        <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-headline">Payment</h2>
            <Button variant="text" flush>See all</Button>
        </div>
        <p class="text-sm text-body">The card ending in 4242 is used for every order.</p>
        <div class="flex flex-wrap gap-4">
            <Button variant="text" flush>Change card</Button>
            <Button variant="ghost" flush>Remove</Button>
        </div>
    </div>
{:else}
    <div class="flex flex-wrap items-center gap-2">
        <Button>Button</Button>
    </div>
{/if}

