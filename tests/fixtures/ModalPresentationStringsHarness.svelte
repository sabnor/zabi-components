<script lang="ts">
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import Modal from "../../src/components/molecules/Modal.svelte";

    /** A Modal in a sheet under a provider: the close button is named in its language. */
    let isOpen = $state(false);
</script>

<button type="button" data-testid="opener" onclick={() => (isOpen = true)}>Otwórz</button>
<ZabiStringsProvider strings={{ common: { close: "Zamknij" } }}>
    <Modal bind:open={isOpen} title="Zmiana nazwy" presentation="sheet">
        <button type="button">Zapisz</button>
    </Modal>
</ZabiStringsProvider>
