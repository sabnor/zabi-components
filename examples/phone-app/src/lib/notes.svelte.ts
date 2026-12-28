export interface Note {
    id: string;
    text: string;
}

/** The example's data, kept until the app is closed. */
export const notes = $state<{ list: Note[] }>({
    list: [
        { id: "1", text: "Buy oat milk" },
        { id: "2", text: "Call the plumber" },
        { id: "3", text: "Book the train" },
    ],
});

export function removeNote(id: string): void {
    notes.list = notes.list.filter((note) => note.id !== id);
}
