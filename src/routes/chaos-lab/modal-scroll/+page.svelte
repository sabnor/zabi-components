<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Collapsible from "../../../components/molecules/Collapsible.svelte";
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
    /** Short dialogs, for the order Tab goes in: what comes last, or before the last button. */
    const orders = ["svg", "collapsible", "collapsible-last", "radios", "radios-empty", "radios-empty-z", "fieldset-last", "inert-last", "hidden-last", "editable", "radio-first", "radios-behind", "radios-hidden", "radios-inert", "radios-inert-z", "hands-on", "editable-nested"];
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
    {#each orders as name (name)}
        <Button data-testid="open-{name}" onclick={() => (shown = name)}>Open {name}</Button>
    {/each}
    <input type="radio" name="radios-behind" aria-label="Chosen on the page" checked />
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

{#snippet field(id: string)}<input data-testid={id} aria-label={id} class="border border-border" />{/snippet}
{#snippet last()}<button type="button" data-testid="z">Z</button>{/snippet}
{#each orders as name (name)}
    <Modal bind:open={() => shown === name, close} title="Terms of play" initialFocus={name === "radio-first" ? '[data-testid="r2"]' : undefined}>
        <button type="button" data-testid="a">A</button>
        {#if name === "svg"}
            <svg width="80" height="20" role="group" aria-label="Chart">
                <g data-testid="s1" tabindex="0" role="button" aria-label="First bar"><rect width="20" height="20" /></g>
                <g data-testid="s2" tabindex="0" role="button" aria-label="Second bar"><rect x="40" width="20" height="20" /></g>
            </svg>
            {@render last()}
        {:else if name === "collapsible" || name === "collapsible-last"}
            <Collapsible title="More">{@render field("inside")}</Collapsible>
            {#if name === "collapsible"}{@render last()}{/if}
        {:else if name.startsWith("radio")}
            <input type="radio" name={name} data-testid="r1" aria-label="One" checked={name === "radios"} />
            <input type="radio" name={name} data-testid="r2" aria-label="Two" />
            {#if name === "radios-hidden"}
                <div class="hidden"><input type="radio" {name} aria-label="Three" checked /></div>
            {:else if name.startsWith("radios-inert")}
                <div inert><input type="radio" {name} aria-label="Three" checked /></div>
            {/if}
            {#if name.endsWith("-z")}{@render last()}{/if}
        {:else if name === "fieldset-last"}
            <fieldset disabled>{@render field("off")}</fieldset>
        {:else if name === "inert-last"}
            <div inert>{@render field("off")}</div>
        {:else if name === "hidden-last"}
            <div class="hidden">{@render field("off")}</div>
        {:else if name === "hands-on"}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <div tabindex="0" role="group" aria-label="Hands on" onfocus={(event) => event.currentTarget.querySelector("input")?.focus()}>
                {@render field("inside")}
            </div>
        {:else if name === "editable-nested"}
            <div contenteditable="true" data-testid="text" role="textbox" aria-label="Text"><b contenteditable="true">part</b></div>
        {:else}
            <div contenteditable="true" data-testid="text" role="textbox" tabindex="0" aria-label="Text"></div>
            <div contenteditable="true" data-testid="text2" role="textbox" aria-label="More text"></div>
        {/if}
    </Modal>
{/each}
