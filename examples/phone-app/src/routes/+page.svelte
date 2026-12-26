<script lang="ts">
    import Share2 from "@lucide/svelte/icons/share-2";
    import Trash2 from "@lucide/svelte/icons/trash-2";
    import { ConfirmDialog, EmptyState, PullToRefresh, SwipeableListItem, pushToast } from "zabi-components";
    import { share } from "#lib/native.ts";
    import { notes, removeNote, type Note } from "#lib/notes.svelte.ts";

    let asking = $state(false);
    let chosen = $state<Note>();

    const shareNote = (note: Note) =>
        share({ title: "A note", text: note.text }).catch(() => pushToast({ type: "error", message: "The note could not be shared" }));

    /** Your own request goes here. */
    const reload = () => new Promise<void>((resolve) => setTimeout(resolve, 600));
</script>

<PullToRefresh onrefresh={reload}>
    <ul class="divide-y divide-border rounded-container border border-border bg-surface-raised">
        {#each notes.list as note (note.id)}
            <li>
                <SwipeableListItem
                    actions={[
                        { id: "share", label: "Share", icon: Share2, onselect: () => void shareNote(note) },
                        {
                            id: "delete",
                            label: "Delete",
                            icon: Trash2,
                            tone: "danger",
                            onselect: () => {
                                chosen = note;
                                asking = true;
                            },
                        },
                    ]}
                >
                    <p class="p-4 text-body">{note.text}</p>
                </SwipeableListItem>
            </li>
        {:else}
            <li><EmptyState title="No notes" description="Your notes are shown here." /></li>
        {/each}
    </ul>
</PullToRefresh>

<ConfirmDialog
    bind:open={asking}
    variant="danger"
    title="Delete the note?"
    message={chosen?.text}
    confirmLabel="Delete"
    onconfirm={() => {
        if (chosen) removeNote(chosen.id);
    }}
/>
