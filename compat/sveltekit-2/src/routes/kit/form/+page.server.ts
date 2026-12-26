import { fail } from "@sveltejs/kit";
import type { Actions } from "./$types";

/** A field's messages: one, or every rule that failed, as a validation library gives them. */
type Errors = { name?: string | string[]; notes?: string[] };

/** What a form action sees of the library's fields: the names and values a native form post carries. */
export const actions: Actions = {
    save: async ({ request }) => {
        const data = await request.formData();
        const name = String(data.get("name") ?? "");
        const values = {
            name,
            role: String(data.get("role") ?? ""),
            terms: data.get("terms") !== null,
            notes: String(data.get("notes") ?? ""),
            seats: String(data.get("seats") ?? ""),
            channels: data.getAll("channels").map(String).join(","),
            plan: String(data.get("plan") ?? ""),
            via: String(data.get("via") ?? ""),
        };
        if (values.via === "focus") {
            // The form that tries focusFirstInvalid: two fields can fail, each with a list of messages.
            const errors: Errors = {};
            if (name.trim() === "") errors.name = ["Enter a name.", "A name has at least two letters."];
            if (values.notes.trim() === "") errors.notes = ["Enter a note."];
            if (errors.name || errors.notes) return fail(400, { values, errors });
            return { values, saved: true };
        }
        const errors: Errors = { name: "Enter a name." };
        if (name.trim() === "") return fail(400, { values, errors });
        return { values, saved: true };
    },
};
