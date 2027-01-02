<script lang="ts">
    import Text from "../../../components/atoms/Text.svelte";
    import ImageUpload from "../../../components/molecules/ImageUpload.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let said = $state("");
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <ImageUpload label="Cover image" accept="image/jpeg,image/png,image/gif" placeholder="Choose an image" />
    </div>
{:else if exampleIndex === 1}
    <div class="w-full space-y-2">
        <ImageUpload label="Hero" accept="image/*,video/*" onbrowse={() => (said = "Your own library opens here.")} />
        <Text tone="description" size="sm" role="status">{said}</Text>
    </div>
{:else if exampleIndex === 2}
    <div class="w-full space-y-2">
        <ImageUpload
            variant="button"
            buttonVariant="tonal"
            label="Choose a photo"
            maxSize={5_000_000}
            onfileselect={({ file }) => (said = file ? `Picked ${file.name}.` : "")}
            onfilereject={(file) => (said = `${file.name} was not accepted.`)}
        />
        <Text tone="description" size="sm" role="status">{said}</Text>
    </div>
{/if}
