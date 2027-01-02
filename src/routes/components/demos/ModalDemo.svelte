<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
    let modalOpen = $state(false);
    let lastClose = $state("");
    let saving = $state(false);

    /** The list a modal adds to, for `returnFocus`. */
    let trips = $state(["Lisboa", "Porto"]);
    let tripName = $state("");
    let list = $state<HTMLUListElement>();

    function addTrip() {
        if (!tripName.trim()) return;
        trips.push(tripName.trim());
        tripName = "";
        modalOpen = false;
    }

    /** Stands in for a request: the modal cannot be dismissed until it settles. */
    function remove() {
        saving = true;
        setTimeout(() => {
            saving = false;
            modalOpen = false;
        }, 1500);
    }
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <Button onclick={() => (modalOpen = true)}>Open modal</Button>
        <Modal bind:open={modalOpen} title="Confirm changes">
            <p class="text-description">
                This change affects all team members.
            </p>
            <div class="mt-4 flex justify-end gap-2">
                <Button variant="secondary" onclick={() => (modalOpen = false)}>
                    Cancel
                </Button>
                <Button variant="primary" onclick={() => (modalOpen = false)}>
                    Confirm
                </Button>
            </div>
        </Modal>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full space-y-3">
        <Button onclick={() => (modalOpen = true)}>Open modal</Button>
        <p class="text-sm text-description" aria-live="polite">
            Last close: {lastClose || "none yet"}
        </p>
        <Modal
            bind:open={modalOpen}
            title="Confirm changes"
            onclose={({ reason }) => (lastClose = reason)}
        >
            <p class="text-description">
                Close me with Escape, the backdrop or the close button.
            </p>
        </Modal>
    </div>
{:else if exampleIndex === 2}
    <div class="w-full space-y-3">
        <ul bind:this={list} class="m-0 list-none space-y-1 p-0">
            {#each trips as trip (trip)}
                <li>
                    <a href="#{trip}" class="focus-ring inline-flex items-center rounded-control text-body underline pointer-coarse:min-h-11 pointer-coarse:min-w-11" onclick={(event) => event.preventDefault()}>{trip}</a>
                </li>
            {/each}
        </ul>
        <Button onclick={() => (modalOpen = true)}>New trip</Button>
        <p class="text-sm text-description">
            Add a trip: focus lands on its row, not back on the button.
        </p>
        <Modal
            bind:open={modalOpen}
            title="New trip"
            initialFocus="#modal-demo-trip"
            returnFocus={() => list?.querySelector<HTMLElement>("li:last-child a")}
        >
            <Input id="modal-demo-trip" label="Name" bind:value={tripName} />
            {#snippet footer()}
                <Button variant="secondary" onclick={() => (modalOpen = false)}>Cancel</Button>
                <Button onclick={addTrip}>Add trip</Button>
            {/snippet}
        </Modal>
    </div>
{:else if exampleIndex === 3}
    <div class="w-full space-y-3">
        <Button onclick={() => (modalOpen = true)}>Rename trip</Button>
        <p class="text-sm text-description" aria-live="polite">
            A sheet on a phone, a dialog on a desktop. Last close: {lastClose || "none yet"}
        </p>
        <Modal
            bind:open={modalOpen}
            title="Rename trip"
            presentation="auto"
            onclose={({ reason }) => (lastClose = reason)}
        >
            <Input label="Name" value="Lisboa" />
            {#snippet footer()}
                <Button variant="secondary" onclick={() => (modalOpen = false)}>Cancel</Button>
                <Button onclick={() => (modalOpen = false)}>Save</Button>
            {/snippet}
        </Modal>
    </div>
{:else if exampleIndex === 4}
    <div class="w-full">
        <Button onclick={() => (modalOpen = true)}>Open modal</Button>
        <Modal
            bind:open={modalOpen}
            title="Delete project"
            dismissible={!saving}
        >
            <p class="text-description">This cannot be undone.</p>
            {#snippet footer()}
                <Button
                    variant="secondary"
                    disabled={saving}
                    onclick={() => (modalOpen = false)}
                >
                    Cancel
                </Button>
                <Button variant="danger" loading={saving} onclick={remove}>
                    Delete
                </Button>
            {/snippet}
        </Modal>
    </div>
{:else if exampleIndex === 5}
    <div class="w-full">
        <Button onclick={() => (modalOpen = true)}>Open form</Button>
        <Modal bind:open={modalOpen} fullScreen="mobile" title="New quiz round">
            <div class="space-y-4">
                <Input label="Round name" />
                {#each [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as number (number)}
                    <Input label={`Question ${number}`} />
                {/each}
            </div>
            {#snippet footer()}
                <Button variant="secondary" onclick={() => (modalOpen = false)}>
                    Cancel
                </Button>
                <Button variant="primary" onclick={() => (modalOpen = false)}>
                    Save round
                </Button>
            {/snippet}
        </Modal>
    </div>
{:else}
    <div class="w-full">
        <Button onclick={() => (modalOpen = true)}>Open modal</Button>
        <Modal bind:open={modalOpen} title="Confirm changes">
            <p class="text-description">Modal content</p>
        </Modal>
    </div>
{/if}

