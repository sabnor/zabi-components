import * as v from "valibot";
import { MAX_FILE_BYTES, MAX_NOTES, MAX_TOPICS } from "./signup";

/** The messages are what the fields show. */
export const signupSchema = v.object({
    name: v.pipe(v.string(), v.trim(), v.nonEmpty("Enter your name.")),
    email: v.pipe(v.string(), v.trim(), v.email("Enter an email address, for example ada@example.com.")),
    session: v.picklist(["morning", "afternoon", "evening"], "Choose a session."),
    topics: v.pipe(
        v.array(v.picklist(["runes", "forms", "testing", "deploy"])),
        v.minLength(1, "Choose at least one topic."),
        v.maxLength(MAX_TOPICS, `Choose up to ${MAX_TOPICS} topics.`),
    ),
    date: v.pipe(v.string(), v.isoDate("Choose a date.")),
    notes: v.pipe(v.string(), v.trim(), v.maxLength(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`)),
    terms: v.literal(true, "Accept the terms to sign up."),
    outline: v.optional(
        v.pipe(v.file(), v.mimeType(["application/pdf"], "Attach a PDF file."), v.maxSize(MAX_FILE_BYTES, "Attach a file of 1 MB or less.")),
    ),
});

export type Signup = v.InferOutput<typeof signupSchema>;
