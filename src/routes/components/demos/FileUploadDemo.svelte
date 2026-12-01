<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import FileUpload from "../../../components/molecules/FileUpload.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let imported = $state("none yet");
    let sent = $state("nothing yet");

    function submit(event: SubmitEvent) {
        event.preventDefault();
        const files = new FormData(event.currentTarget as HTMLFormElement).getAll("receipts");
        sent = files.map((file) => (file as File).name).join(", ");
    }
</script>

{#if exampleIndex === 0}
    <div class="w-full max-w-xs">
        <FileUpload
            label="SIE file"
            accept=".se,.si"
            maxSize={10 * 1024 * 1024}
            hint="SE or SI, up to 10 MB"
            onfiles={(files) => (imported = files.map((file) => file.name).join(", "))}
        />
        <p class="mt-2 text-sm text-description" data-testid="file-upload-demo-imported">
            Imported: {imported}
        </p>
    </div>
{:else}
    <form class="w-full max-w-xs space-y-3" onsubmit={submit} data-testid="file-upload-demo-form">
        <FileUpload
            label="Receipts"
            name="receipts"
            accept=".pdf"
            multiple
            maxFiles={2}
            required
            hint="Up to 2 PDF files"
        />
        <div class="flex flex-wrap gap-2">
            <Button type="submit">Send receipts</Button>
            <Button type="reset" variant="ghost">Start over</Button>
        </div>
        <p class="text-sm text-description" data-testid="file-upload-demo-sent">Sent: {sent}</p>
    </form>
{/if}
