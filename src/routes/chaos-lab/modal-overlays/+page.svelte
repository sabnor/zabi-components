<script lang="ts">
    import { page } from "$app/state";
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";

    /**
     * For playwright/modal-presentation.spec.ts and
     * playwright/return-focus.spec.ts.
     *
     * A list of trips. "New trip" opens a Modal that is a sheet on a phone and
     * a dialog on a desktop (`presentation="auto"`), and puts focus on the row
     * it added (`returnFocus`). "Delete" on a row asks first, and focus then
     * goes to the next row, or to the heading of the list when none is left.
     * With `?open=1` the modal is open in the markup the server sends.
     */
    let trips = $state([
        { id: 1, name: "Lisboa" },
        { id: 2, name: "Porto" },
    ]);
    let nextId = 3;

    let formOpen = $state(page.url.searchParams.has("open"));
    let name = $state("");
    let lastClose = $state("");

    let deleting = $state<number | null>(null);
    let confirmOpen = $state(false);
    /** The row after the one being deleted, or the one before it: where focus goes when it is gone. */
    let neighbour = $state<number | null>(null);

    function add() {
        if (!name.trim()) return;
        trips.push({ id: nextId++, name: name.trim() });
        name = "";
        formOpen = false;
    }

    function askDelete(id: number) {
        const at = trips.findIndex((trip) => trip.id === id);
        neighbour = (trips[at + 1] ?? trips[at - 1])?.id ?? null;
        deleting = id;
        confirmOpen = true;
    }

    function remove() {
        trips = trips.filter((trip) => trip.id !== deleting);
    }
</script>

<svelte:head>
    <title>Modal overlays lab</title>
</svelte:head>

<main class="mx-auto max-w-lg space-y-6 p-4">
    <h1 id="trips-heading" tabindex="-1" class="text-xl font-semibold text-headline">Trips</h1>

    <ul class="m-0 list-none space-y-2 p-0" data-testid="trips">
        {#each trips as trip (trip.id)}
            <li class="flex items-center justify-between gap-3" data-trip={trip.id}>
                <a href="#trip-{trip.id}" class="text-body" data-testid="trip-link-{trip.id}">{trip.name}</a>
                <Button variant="ghost" size="sm" data-testid="trip-delete-{trip.id}" onclick={() => askDelete(trip.id)}>
                    Delete {trip.name}
                </Button>
            </li>
        {/each}
    </ul>

    <!-- WebKit paints nothing before the load event while a page has 200 characters or fewer, and a test here holds that event back. -->
    <p class="text-sm text-description">
        A list of trips. Each can be renamed or deleted in a dialog, and a new one is added in a dialog that is a sheet on a phone.
        After the dialog has closed, focus goes back to the trip it was about, or to the list.
    </p>

    <Button data-testid="new-trip" onclick={() => (formOpen = true)}>New trip</Button>
    <p class="text-sm text-description" data-testid="last-close">Last close: {lastClose || "none"}</p>

    <Modal
        bind:open={formOpen}
        title="New trip"
        description="It is added to the end of the list."
        presentation="auto"
        initialFocus="#trip-name"
        returnFocus={() => document.querySelector<HTMLElement>("[data-trip]:last-child a")}
        onclose={({ reason }) => (lastClose = reason)}
        data-testid="trip-form"
    >
        <Input id="trip-name" label="Name" bind:value={name} />
        {#snippet footer()}
            <Button variant="secondary" data-testid="trip-cancel" onclick={() => (formOpen = false)}>Cancel</Button>
            <Button data-testid="trip-add" onclick={add}>Add trip</Button>
        {/snippet}
    </Modal>

    <ConfirmDialog
        bind:open={confirmOpen}
        variant="danger"
        title="Delete this trip?"
        message="It is removed from the list."
        confirmLabel="Delete"
        onconfirm={remove}
        returnFocus={() =>
            (neighbour === null
                ? null
                : document.querySelector<HTMLElement>(`[data-trip="${neighbour}"] a`)) ?? "#trips-heading"}
    />
</main>
