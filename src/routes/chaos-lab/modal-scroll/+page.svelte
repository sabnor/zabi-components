<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";
    import SlideUp from "../../../components/molecules/SlideUp.svelte";

    /**
     * For playwright/modal-scroll-keyboard.spec.ts: overlays whose content is
     * longer than the window, and what the keyboard can do with it.
     */
    let shown = $state("");
    /** The text of "grows": a picture that arrives late makes it long. */
    let late = $state(false);
    /** The only field of "fields" can be disabled; in the next three, the part it is in. */
    let locked = $state(false);
    const cases = ["text", "text-footer", "no-header", "short", "fields", "fieldset", "inert", "hidden", "grows", "nested", "slide", "slide-short", "slide-fields"];
    const close = () => (shown = "");
</script>

<svelte:head>
    <title>Modal scroll lab</title>
</svelte:head>

{#snippet text(count: number)}
    {#each { length: count }, index (index)}
        <p class="mb-4 text-body">
            Term {index + 1}. A team hands in one answer for each question, and an answer handed in after the bell is not counted.
        </p>
    {/each}
{/snippet}
{#snippet footer()}
    <Button data-testid="accept" onclick={close}>Accept</Button>
{/snippet}

<main class="mx-auto max-w-lg space-y-4 p-4">
    <h1 class="text-xl font-semibold text-headline">Long text in a dialog</h1>
    {#each cases as name (name)}
        <Button data-testid="open-{name}" onclick={() => (shown = name)}>Open {name}</Button>
    {/each}
    <button type="button" data-testid="late" onclick={() => (late = true)}>The picture arrives</button>
    <button type="button" data-testid="lock" onclick={() => (locked = !locked)}>Disable the field, or enable it</button>
</main>

<Modal bind:open={() => shown === "text", close} title="Terms of play">{@render text(30)}</Modal>
<Modal bind:open={() => shown === "text-footer", close} title="Terms of play" {footer}>{@render text(30)}</Modal>
<Modal bind:open={() => shown === "no-header", close} showClose={false} aria-label="Terms of play" {footer}>{@render text(30)}</Modal>
<Modal bind:open={() => shown === "short", close} title="Terms of play" {footer}>{@render text(1)}</Modal>
<Modal bind:open={() => shown === "fields", close} title="Terms of play" {footer}>
    {@render text(30)}
    <Input label="Name" disabled={locked} />
</Modal>
<Modal bind:open={() => shown === "fieldset", close} title="Terms of play">
    {@render text(30)}
    <fieldset disabled={locked}><Input label="Name" /></fieldset>
</Modal>
<Modal bind:open={() => shown === "inert", close} title="Terms of play">
    {@render text(30)}
    <div inert={locked}><Input label="Name" /></div>
</Modal>
<Modal bind:open={() => shown === "hidden", close} title="Terms of play">
    {@render text(30)}
    <div hidden={locked}><Input label="Name" /></div>
</Modal>
<Modal bind:open={() => shown === "grows", close} title="Terms of play" {footer}>
    <div style:height={late ? "2000px" : "40px"}>A picture</div>
</Modal>
<Modal bind:open={() => shown === "nested", close} title="Terms of play">
    <Button data-testid="last">Last control</Button>
    <div data-testid="box" class="mt-4 h-32 overflow-y-auto">{@render text(10)}</div>
</Modal>
<SlideUp bind:open={() => shown === "slide", close} title="Terms of play" {footer}>{@render text(30)}</SlideUp>
<SlideUp bind:open={() => shown === "slide-short", close} title="Terms of play" {footer}>{@render text(1)}</SlideUp>
<SlideUp bind:open={() => shown === "slide-fields", close} title="Terms of play" {footer}>
    {@render text(30)}
    <Input label="Name" />
</SlideUp>
