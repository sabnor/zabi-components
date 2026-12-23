import { z } from "zod";
import { MAX_FILE_BYTES, MAX_NOTES, MAX_TOPICS } from "./signup";

/** One schema for the server action and for the browser. The messages are what the fields show. */
export const signupSchema = z.object({
    name: z.string().trim().min(1, "Enter your name."),
    email: z.email("Enter an email address, for example ada@example.com."),
    // Superforms starts an enum at its first value. This default starts the Select empty; "" still fails the enum.
    session: z.enum(["morning", "afternoon", "evening"], "Choose a session.").default("" as "morning"),
    topics: z
        .array(z.enum(["runes", "forms", "testing", "deploy"]))
        .min(1, "Choose at least one topic.")
        .max(MAX_TOPICS, `Choose up to ${MAX_TOPICS} topics.`),
    date: z.iso.date("Choose a date."),
    notes: z.string().trim().max(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`),
    terms: z.boolean().refine((accepted) => accepted, "Accept the terms to sign up."),
    outline: z.file().mime("application/pdf", "Attach a PDF file.").max(MAX_FILE_BYTES, "Attach a file of 1 MB or less.").optional(),
});

export type Signup = z.infer<typeof signupSchema>;
