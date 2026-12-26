<script lang="ts">
    import QrCode from "../../../components/atoms/QrCode.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const url = "https://example.com/menu";
</script>

{#if exampleIndex === 0}
    <div class="flex flex-col items-center gap-3 text-center text-body">
        <QrCode value="https://example.com/join" label="QR code: join the quiz" />
        <p>
            Or go to
            <a class="focus-ring relative rounded-sm text-link underline before:absolute before:inset-x-0 before:-inset-y-3" href="https://example.com/join">example.com/join</a>
        </p>
    </div>
{:else}
    <div class="flex flex-wrap items-center justify-center gap-4">
        <QrCode size="sm" value={url} label="QR code: menu, small" />
        <QrCode size="sm" errorCorrection="H" value={url} label="QR code: menu, for a printed table sign" />
    </div>
{/if}
