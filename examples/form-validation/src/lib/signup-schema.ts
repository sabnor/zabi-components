import { z } from "zod";
import { MAX_EMAIL, MAX_FILE_BYTES, MAX_NAME, MAX_NOTES, MAX_TOPICS, TOPICS } from "./signup";

const EMAIL = "Enter an email address, for example ada@example.com.";
const UP_TO = `Choose up to ${MAX_TOPICS} topics.`;

/** One schema for the server action and for the browser. The messages are what the fields show. */
export const signupSchema = z.object({
    name: z.string().trim().min(1, "Enter your name.").max(MAX_NAME, `Use ${MAX_NAME} characters or fewer.`),
    // Trimmed as the name is, and the length before the pattern. `z.email()` alone takes no `.trim()`: it is a
    // format, not a string, so the text is trimmed and measured as a string and then piped to the format.
    email: z.string().trim().max(MAX_EMAIL, EMAIL).pipe(z.email(EMAIL)),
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
    // The size only. Whether it is a PDF is read from the file's first bytes, which takes an await: the action
    // does that with isPdf(), as the two other forms do. The type a browser sends with a file is not asked.
    outline: z.file().max(MAX_FILE_BYTES, "Attach a file of 256 KB or less.").optional(),
});

export type Signup = z.infer<typeof signupSchema>;
