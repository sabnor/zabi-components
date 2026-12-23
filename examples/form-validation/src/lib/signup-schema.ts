import { z } from "zod";
import { MAX_EMAIL, MAX_FILE_BYTES, MAX_NAME, MAX_NOTES, MAX_TOPICS, TOPICS } from "./signup";

const EMAIL = "Enter an email address, for example ada@example.com.";
const UP_TO = `Choose up to ${MAX_TOPICS} topics.`;

/** One schema for the server action and for the browser. The messages are what the fields show. */
export const signupSchema = z.object({
    name: z.string().trim().min(1, "Enter your name.").max(MAX_NAME, `Use ${MAX_NAME} characters or fewer.`),
    email: z.email(EMAIL).max(MAX_EMAIL, EMAIL),
    // Superforms starts an enum at its first value. This default starts the Select empty; "" still fails the enum.
    session: z.enum(["morning", "afternoon", "evening"], "Choose a session.").default("" as "morning"),
    topics: z
        .array(z.string())
        // Each topic once, whatever was posted.
        .overwrite((topics) => [...new Set(topics)])
        .min(1, "Choose at least one topic.")
        .max(MAX_TOPICS, UP_TO)
        .refine((topics) => topics.every((topic) => TOPICS.some((known) => known.value === topic)), UP_TO),
    date: z.iso.date("Choose a date."),
    notes: z
        .string()
        .trim()
        // A browser posts a line break as CR LF; the field counts it as one character.
        .overwrite((notes) => notes.replace(/\r\n/g, "\n"))
        .max(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`),
    terms: z.boolean().refine((accepted) => accepted, "Accept the terms to sign up."),
    // The type is what the browser says the file is. The action reads the file's first bytes as well.
    outline: z.file().max(MAX_FILE_BYTES, "Attach a file of 256 KB or less.").mime("application/pdf", "Attach a PDF file.").optional(),
});

export type Signup = z.infer<typeof signupSchema>;
