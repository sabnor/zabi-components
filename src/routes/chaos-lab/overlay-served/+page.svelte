<script lang="ts">
    import { onMount } from "svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";

    let open = $state(true);
    let hydrated = $state(false);
    onMount(() => (hydrated = true));
</script>

<svelte:head><title>A Modal that is open on the server</title></svelte:head>

{#if hydrated}<span data-testid="hydrated">hydrated</span>{/if}
<Modal bind:open title="Trip" portal={false}>
    <Input label="Name" name="name" />
    <Input label="Note" name="note" data-testid="note" />
</Modal>
