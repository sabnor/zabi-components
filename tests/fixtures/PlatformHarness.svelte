<script lang="ts">
    import Toggle from "../../src/components/atoms/Toggle.svelte";
    import ZabiPlatformProvider from "../../src/components/atoms/ZabiPlatformProvider.svelte";
    import type { ZabiPlatform } from "../../src/components/util/platform.js";
    import PlatformLab from "../../src/routes/chaos-lab/platform/PlatformLab.svelte";

    interface Props {
        /** `false`: no provider at all. */
        platform?: ZabiPlatform | false;
        /** A provider inside the first, around a Toggle of its own. */
        inner?: ZabiPlatform;
    }
    let { platform = false, inner }: Props = $props();
</script>

{#if !platform}
    <PlatformLab />
{:else}
    <ZabiPlatformProvider {...platform}>
        <PlatformLab />
        {#if inner}
            <ZabiPlatformProvider {...inner}><Toggle label="Inner" /></ZabiPlatformProvider>
        {/if}
    </ZabiPlatformProvider>
{/if}
