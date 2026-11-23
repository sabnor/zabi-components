<script lang="ts">
    import Upload from "@lucide/svelte/icons/upload";
    import type { HTMLAttributes } from "svelte/elements";
    import { cn } from "../util/cn.js";
    import {
        FILE_UPLOAD_STRINGS,
        fileMatchesAccept,
        type FileUploadRejectReason,
        type FileUploadStrings,
    } from "../util/file-upload.js";
    import { generateId } from "../util/ssr-safe.js";

    /**
     * A file chooser and drop area for any kind of file (SIE, CSV, PDF). It
     * holds no files and shows no preview: what passes goes to `onfiles`, and
     * the app shows what it did with them. For pictures, use `ImageUpload`.
     */
    type Props = Omit<HTMLAttributes<HTMLDivElement>, "class" | "id" | "children"> & {
        /** The visible label, and the input's accessible name. */
        label: string;
        /** Id of the input. */
        id?: string;
        /** Native `accept`: extensions, MIME types or `type/*`. Also applied to a drop. */
        accept?: string;
        /** Take several files at once. */
        multiple?: boolean;
        /** The largest file taken, in bytes. */
        maxSize?: number;
        /** With `multiple`: how many files are taken from one choice. */
        maxFiles?: number;
        disabled?: boolean;
        required?: boolean;
        /** Help under the drop area. */
        hint?: string;
        /** Error under the drop area. Marks the input invalid. */
        error?: string;
        /** Replaces the default texts. */
        strings?: Partial<FileUploadStrings>;
        /** The files that passed, together. */
        onfiles?: (files: File[]) => void;
        /** Called once for each file turned away, with why. */
        onfilereject?: (file: File, reason: FileUploadRejectReason) => void;
        class?: string;
    };

    let {
        label,
        id: idProp,
        accept = "",
        multiple = false,
        maxSize,
        maxFiles,
        disabled = false,
        required = false,
        hint = "",
        error = "",
        strings,
        onfiles,
        onfilereject,
        class: className = "",
        ...restProps
    }: Props = $props();

    const fallbackId = generateId("file-upload");
    const controlId = $derived(idProp ?? fallbackId);
    const labelId = $derived(`${controlId}-label`);
    const hintId = $derived(`${controlId}-hint`);
    const errorId = $derived(`${controlId}-error`);
    const describedBy = $derived(
        [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined,
    );
    const texts = $derived({ ...FILE_UPLOAD_STRINGS, ...strings });

    // dragenter and dragleave also fire for children; counted instead of toggled.
    let dragDepth = $state(0);

    function take(files: File[]) {
        const limit = !multiple ? 1 : maxFiles !== undefined && maxFiles >= 0 ? Math.floor(maxFiles) : Infinity;
        const taken: File[] = [];
        for (const file of files) {
            if (!fileMatchesAccept(file, accept)) onfilereject?.(file, "type");
            else if (maxSize !== undefined && file.size > maxSize) onfilereject?.(file, "size");
            else if (taken.length >= limit) onfilereject?.(file, "count");
            else taken.push(file);
        }
        if (taken.length > 0) onfiles?.(taken);
    }

    function handleChange(event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        const files = Array.from(input.files ?? []);
        // Nothing here holds the files: cleared so the same one can be chosen again.
        input.value = "";
        if (!disabled) take(files);
    }

    function carriesFiles(event: DragEvent) {
        return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    // A disabled upload still cancels a file drag: left alone, the browser
    // opens the dropped file in the tab and the form around it is lost.
    function handleDragEnter(event: DragEvent) {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        if (!disabled) dragDepth += 1;
    }

    function handleDragOver(event: DragEvent) {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = disabled ? "none" : "copy";
    }

    function handleDragLeave() {
        if (dragDepth > 0) dragDepth -= 1;
    }

    function handleDrop(event: DragEvent) {
        dragDepth = 0;
        if (!carriesFiles(event)) return;
        event.preventDefault();
        if (!disabled) take(Array.from(event.dataTransfer?.files ?? []));
    }
</script>

<div class={cn("flex min-w-0 flex-col gap-2", className)} {...restProps}>
    <span id={labelId} class="text-sm font-medium text-headline">{label}</span>
    <label
        for={controlId}
        class={cn(
            "flex min-h-24 flex-col items-center justify-center gap-2 rounded-control border border-dashed p-4 text-center text-sm text-description transition-colors motion-reduce:transition-none",
            "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring",
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-surface-hover",
            error ? "border-error" : "border-border",
            dragDepth > 0 && "border-solid border-action-primary bg-surface-hover",
        )}
        data-dragging={dragDepth > 0 ? "true" : undefined}
        ondragenter={handleDragEnter}
        ondragover={handleDragOver}
        ondragleave={handleDragLeave}
        ondrop={handleDrop}
    >
        <input
            id={controlId}
            type="file"
            class="sr-only"
            accept={accept || undefined}
            {multiple}
            {disabled}
            {required}
            aria-labelledby={labelId}
            aria-describedby={describedBy}
            aria-invalid={error ? "true" : undefined}
            onchange={handleChange}
        />
        <Upload size={20} aria-hidden="true" />
        <span>{texts.prompt}</span>
    </label>
    {#if hint}
        <p id={hintId} class="text-sm text-description">{hint}</p>
    {/if}
    {#if error}
        <p id={errorId} class="text-sm text-error">{error}</p>
    {/if}
</div>
