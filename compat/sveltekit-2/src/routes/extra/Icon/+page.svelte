<script lang="ts">
    import Heart from "@lucide/svelte/icons/heart";
    import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
    import { Icon } from "zabi-components";
</script>

<svelte:head><title>Icon</title></svelte:head>

<p class="flex items-center gap-2">
    <Icon icon={Heart} size="sm" /> Decorative, next to text that says it.
</p>
<p><Icon icon={TriangleAlert} label="Warning" class="text-error" /></p>
<p class="text-2xl"><Icon icon={Heart} size="inherit" strokeWidth={1.5} /> The size of the text.</p>
