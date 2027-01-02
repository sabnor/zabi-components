<script lang="ts">
    import { onDestroy, onMount } from "svelte";

    /** Says when it mounts and when it is destroyed: a child that loads data as it mounts. */
    interface Props {
        onmount?: () => void;
        ondestroy?: () => void;
    }
    let { onmount, ondestroy }: Props = $props();

    onMount(() => onmount?.());
    onDestroy(() => ondestroy?.());
</script>

<span data-testid="mount-probe">Probe</span>
