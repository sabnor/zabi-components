<script lang="ts">
    import Checkbox from "../../../components/atoms/Checkbox.svelte";
</script>

<!-- A row with the box at its end (playwright/alpha-14.spec.ts). -->
<main class="p-4">
    <h1>Checkbox at the end of a row</h1>
    <div class="w-full" data-testid="checkbox-end-row">
        <Checkbox label="Bar Kaja" controlPosition="end" />
    </div>
</main>
