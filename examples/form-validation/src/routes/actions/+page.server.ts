import { fail } from "@sveltejs/kit";
import { MAX_FILE_BYTES, MAX_NOTES, MAX_TOPICS, SESSIONS, TOPICS } from "$lib/signup";
import type { Actions } from "./$types";

type Field = "name" | "email" | "session" | "topics" | "date" | "notes" | "outline" | "terms";

export const actions: Actions = {
    default: async ({ request }) => {
        const data = await request.formData();
        const text = (field: string) => String(data.get(field) ?? "").trim();
        const outline = data.get("outline");

        // What goes back to the page on a failure, so no field is emptied. A File cannot go back.
        const values = {
            name: text("name"),
            email: text("email"),
            session: text("session"),
            topics: data.getAll("topics").map(String),
            date: text("date"),
            notes: text("notes"),
            terms: data.get("terms") === "on",
        };

        const errors: Partial<Record<Field, string>> = {};
        if (!values.name) errors.name = "Enter your name.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = "Enter an email address, for example ada@example.com.";
        if (!SESSIONS.some((session) => session.value === values.session)) errors.session = "Choose a session.";
        if (values.topics.length < 1) errors.topics = "Choose at least one topic.";
        else if (values.topics.length > MAX_TOPICS || values.topics.some((topic) => !TOPICS.some((known) => known.value === topic)))
            errors.topics = `Choose up to ${MAX_TOPICS} topics from the list.`;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || Number.isNaN(Date.parse(values.date))) errors.date = "Choose a date.";
        if (values.notes.length > MAX_NOTES) errors.notes = `Use ${MAX_NOTES} characters or fewer.`;
        // An empty file input posts a File with no name and no bytes.
        if (outline instanceof File && outline.size > 0) {
            if (outline.type !== "application/pdf") errors.outline = "Attach a PDF file.";
            else if (outline.size > MAX_FILE_BYTES) errors.outline = "Attach a file of 1 MB or less.";
        }
        if (!values.terms) errors.terms = "Accept the terms to sign up.";

        if (Object.keys(errors).length > 0) return fail(400, { values, errors });

        // Save the sign-up here.
        return { saved: true as const, name: values.name, outline: outline instanceof File && outline.size > 0 ? outline.name : null };
    },
};
