<script lang="ts">
    import FileUpload from "../../src/components/molecules/FileUpload.svelte";

    /** A FileUpload with `bind:files`, in a form, for tests/file-upload-bind-files.test.ts. */
    interface Props {
        name?: string;
        required?: boolean | "mark";
        multiple?: boolean;
        accept?: string;
        /** Told every value `files` takes. */
        onvalue?: (files: File[]) => void;
        onfiles?: (files: File[]) => void;
    }

    let { name, required, multiple, accept, onvalue, onfiles }: Props = $props();

    let files = $state<File[]>([]);
    let upload = $state<FileUpload>();

    $effect(() => onvalue?.([...files]));
</script>

<form>
    <FileUpload bind:this={upload} bind:files label="SIE" {name} {required} {multiple} {accept} {onfiles} />
    <!-- Not an <output>: a form reset puts that back to its first text. -->
    <p data-testid="names">{files.map((file) => file.name).join(",")}</p>
    <button type="button" onclick={() => (files = [])}>Empty</button>
    <!-- Changed in place: the list is the same one, with other contents. -->
    <button type="button" onclick={() => (files.length = 0)}>Truncate</button>
    <button type="button" onclick={() => files.splice(0, 1)}>Remove first</button>
    <button type="button" onclick={() => files.pop()}>Remove last</button>
    <button type="button" onclick={() => upload?.clear()}>Clear</button>
    <button type="reset">Reset</button>
</form>
