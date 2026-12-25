<script lang="ts">
    import Button from "../../src/components/atoms/Button.svelte";
    import Card from "../../src/components/atoms/Card.svelte";
    import Dropdown from "../../src/components/molecules/Dropdown.svelte";
    import SlideUp from "../../src/components/molecules/SlideUp.svelte";
    import { portal } from "../../src/components/util/portal";

    /** Controls inside a card with `onclick`, for tests/card-controls.test.ts. */
    interface Props {
        oncard: (event: MouseEvent) => void;
        oninner?: () => void;
        sheet?: boolean;
    }

    let { oncard, oninner = () => {}, sheet = false }: Props = $props();
    let removed = $state(false);

    /** A button in an open shadow root, as a custom element draws one. */
    function shadow(node: HTMLElement) {
        const inner = document.createElement("button");
        inner.textContent = "Shadow";
        node.attachShadow({ mode: "open" }).append(inner);
    }
</script>

<Card onclick={oncard} data-testid="card" aria-label="Card">
    <p data-testid="text">Plain <strong data-testid="strong">content</strong></p>
    <!-- svelte-ignore a11y_missing_attribute -->
    <a data-testid="placeholder">No address</a>
    <button data-testid="button" onclick={oninner}><span data-testid="in-button">Save</span></button>
    <Button data-testid="library-button" onclick={oninner}>Save</Button>
    <a data-testid="link" href="#x">Link</a>
    <label data-testid="label">Name <input data-testid="input" /></label>
    <label data-testid="caption">Status</label>
    <Dropdown open options={[{ value: "a", label: "Archive" }]}>
        {#snippet header()}<p data-testid="in-popup">Text over the menu</p>{/snippet}
        {#snippet trigger(aria)}<button {...aria}>Menu</button>{/snippet}
    </Dropdown>
    <select data-testid="select"><option>One</option></select>
    <textarea data-testid="textarea"></textarea>
    <details><summary data-testid="summary">More</summary><p data-testid="detail">Text</p></details>
    <span data-testid="switch" role="switch" aria-checked="false" tabindex="0">Switch</span>
    <span data-testid="disabled-link" role="link" aria-disabled="true">Link</span>
    <div data-testid="editable" contenteditable="true"><b data-testid="in-editable">Edit</b></div>
    <div data-testid="not-editable" contenteditable="false">Read</div>
    <span data-testid="shadow" {@attach shadow}></span>
    {#if !removed}<button data-testid="removes-itself" onclick={() => (removed = true)}>Remove</button>{/if}
    <div use:portal data-testid="portalled">Elsewhere</div>
    {#if sheet}<SlideUp open portal={false} title="Sheet"><p data-testid="in-sheet">Text</p></SlideUp>{/if}
</Card>
