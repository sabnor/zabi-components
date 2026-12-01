<script lang="ts">
    import Upload from "@lucide/svelte/icons/upload";
    import { untrack } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import FieldMessages from "../atoms/FieldMessages.svelte";
    import { cn } from "../util/cn.js";
    import { fieldDescribedBy, fieldMessageState } from "../util/field.js";
    import {
        FILE_UPLOAD_STRINGS,
        fileMatchesAccept,
        type FileUploadRejectReason,
        type FileUploadStrings,
    } from "../util/file-upload.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { generateId } from "../util/ssr-safe.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";

    /**
     * A file chooser and drop area for any kind of file (SIE, CSV, PDF). What
     * passes goes to `onfiles`. For pictures, use `ImageUpload`.
     *
     * With neither `name` nor `required` it holds no files: the app shows what
     * it did with them, and the same file can be chosen again at once. With
     * either, it is a form field: the input keeps the files that passed (so
     * they are submitted and satisfy `required`) and their names are shown. A
     * new choice replaces them; one where nothing passes, or a cancelled one,
     * leaves them. `clear()` and a form reset empty it.
     */
    type Props = Omit<HTMLAttributes<HTMLDivElement>, "class" | "id" | "children"> & {
        /** The visible label, and the input's accessible name. */
        label: string;
        /** Id of the input. */
        id?: string;
        /** Submits the files that passed under this name, with the form. */
        name?: string;
        /** Native `accept`: extensions, MIME types or `type/*`. Also applied to a drop. */
        accept?: string;
        /** Take several files at once. */
        multiple?: boolean;
        /** The largest file taken, in bytes. */
        maxSize?: number;
        /** With `multiple`: how many files are taken from one choice. */
        maxFiles?: number;
        disabled?: boolean;
        /** A file must be chosen before the form is submitted. */
        required?: boolean;
        /** Help under the drop area. */
        hint?: string;
        /** Error under the drop area. Marks the input invalid, and shows instead of a rejection. */
        error?: string;
        /** Says under the drop area why files were turned away. `false` when the app says it. */
        showRejections?: boolean;
        /** Ids of other elements that describe the input. The hint and the message are added after them. */
        "aria-describedby"?: string | null;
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
        name,
        accept = "",
        multiple = false,
        maxSize,
        maxFiles,
        disabled = false,
        required = false,
        hint = "",
        error = "",
        showRejections = true,
        "aria-describedby": describedBy,
        strings,
        onfiles,
        onfilereject,
        class: className = "",
        ...restProps
    }: Props = $props();

    const fallbackId = generateId("file-upload");
    const controlId = $derived(idProp ?? fallbackId);
    const labelId = $derived(`${controlId}-label`);
    const provided = zabiStringsFor("fileUpload");
    const texts = $derived(mergeStrings(FILE_UPLOAD_STRINGS, provided(), strings));

    let input = $state<HTMLInputElement>();
    /** A form field keeps its files; otherwise they are only handed over. */
    const keepsFiles = $derived(!!name || required);
    let kept = $state.raw<File[]>([]);
    /** What the last choice turned away. Kept as files, not words, so the text follows a change of language. */
    let rejected = $state.raw<{ file: File; reason: FileUploadRejectReason }[]>([]);

    /** Counts the choices that turned files away: the same words twice are only announced if drawn anew. */
    let rejections = $state(0);

    const limit = $derived(
        !multiple ? 1 : maxFiles !== undefined && maxFiles >= 0 ? Math.floor(maxFiles) : Infinity,
    );
    const rejection = $derived.by(() => {
        if (!showRejections) return "";
        const names = (reason: FileUploadRejectReason) =>
            rejected.filter((item) => item.reason === reason).map((item) => item.file.name);
        const [type, size, count] = [names("type"), names("size"), names("count")];
        return [
            type.length > 0 ? texts.rejectedType(type, accept) : "",
            size.length > 0 ? texts.rejectedSize(size, maxSize ?? 0) : "",
            count.length > 0 ? texts.rejectedCount(count, limit) : "",
        ]
            .filter(Boolean)
            .join(" ");
    });
    const status = $derived(fieldMessageState({ hint, error: error || rejection }));

    // dragenter and dragleave also fire for children; counted instead of toggled.
    let dragDepth = $state(0);

    /** Empties the field: the files it keeps and what it says about the last choice. */
    export function clear() {
        kept = [];
        rejected = [];
        if (input) input.value = "";
    }

    /** Makes the input hold exactly `files`, which a drop or a partly rejected choice does not do by itself. */
    function writeInput(files: File[]) {
        if (!input) return;
        const held = Array.from(input.files ?? []);
        if (held.length === files.length && held.every((file, index) => file === files[index])) return;
        input.value = "";
        // No constructor outside a browser (jsdom): left empty, never holding a rejected file.
        if (files.length === 0 || typeof DataTransfer === "undefined") return;
        const transfer = new DataTransfer();
        for (const file of files) transfer.items.add(file);
        input.files = transfer.files;
    }

    function take(files: File[]) {
        const taken: File[] = [];
        const turnedAway: typeof rejected = [];
        for (const file of files) {
            if (!fileMatchesAccept(file, accept)) turnedAway.push({ file, reason: "type" });
            else if (maxSize !== undefined && file.size > maxSize) turnedAway.push({ file, reason: "size" });
            else if (taken.length >= limit) turnedAway.push({ file, reason: "count" });
            else taken.push(file);
        }
        if (files.length > 0) rejected = turnedAway;
        if (turnedAway.length > 0) rejections += 1;
        // Before the callbacks, so an app that calls `clear()` in one has the last word.
        if (keepsFiles) {
            if (taken.length > 0) kept = taken;
            writeInput(kept);
        } else if (input) {
            // Nothing here holds the files: cleared so the same one can be chosen again.
            input.value = "";
        }
        for (const { file, reason } of turnedAway) onfilereject?.(file, reason);
        if (taken.length > 0) onfiles?.(taken);
    }

    function handleChange(event: Event) {
        if (!disabled) take(Array.from((event.currentTarget as HTMLInputElement).files ?? []));
    }

    // No longer a form field: it holds nothing, so nothing stays in the input unseen.
    $effect(() => {
        if (keepsFiles) return;
        untrack(() => {
            if (kept.length > 0) clear();
        });
    });

    // A reset empties the input natively; what is shown about it follows. The
    // event comes before the reset and any later listener can cancel it. A task,
    // not a microtask: after a real press, microtasks run between listeners.
    $effect(() => {
        const field = input;
        if (!field) return;
        const onreset = (event: Event) => {
            if (event.target !== field.form) return;
            setTimeout(() => {
                if (!event.defaultPrevented) clear();
            });
        };
        // On the document: the form can be another one later (the `form` attribute, a moved field).
        document.addEventListener("reset", onreset);
        return () => document.removeEventListener("reset", onreset);
    });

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

<div class={cn("flex min-w-0 flex-col", className)} {...restProps}>
    <!-- The asterisk is drawn with an empty text alternative, as on Input: the name stays the words alone. -->
    <span
        id={labelId}
        class={cn(
            "mb-2 text-sm font-medium text-label",
            required && "after:ms-1 after:text-error after:content-['*'_/_'']",
        )}>{label}</span
    >
    <label
        for={controlId}
        class={cn(
            "relative flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-control border border-dashed p-4 text-center text-sm text-description transition-colors motion-reduce:transition-none",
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
            bind:this={input}
            id={controlId}
            type="file"
            {name}
            class="sr-only"
            accept={accept || undefined}
            {multiple}
            {disabled}
            {required}
            aria-labelledby={labelId}
            aria-describedby={fieldDescribedBy(controlId, status, describedBy)}
            aria-invalid={error ? "true" : undefined}
            onchange={handleChange}
        />
        <Upload size={20} aria-hidden="true" />
        <span>{texts.prompt}</span>
        {#if keepsFiles && kept.length > 0}
            <span class="w-full min-w-0 font-medium break-words text-headline" data-file-upload-names>
                {kept.map((file) => file.name).join(", ")}
            </span>
        {/if}
    </label>
    <!-- The app's own error is not announced again for a choice: only a rejection is drawn anew. -->
    {#key error ? 0 : rejections}
        <FieldMessages fieldId={controlId} {status} {hint} />
    {/key}
</div>
