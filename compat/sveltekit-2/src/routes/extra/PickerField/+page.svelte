<script lang="ts">
    import { PickerField } from "zabi-components";

    let open = $state(false);
</script>

<svelte:head><title>PickerField</title></svelte:head>

<PickerField label="Pub" value="The Bishops Arms" expanded={open} onclick={() => (open = !open)} data-testid="picker" />
<p>expanded <output data-testid="picker-expanded">{open}</output></p>
<PickerField label="Pub" placeholder="Choose a pub" href="/" hint="A link to a page that does the picking." />
<PickerField label="Date" value="6 October" appearance="row" error="Choose a later date." required />
