import * as v from "valibot";
import { MAX_EMAIL, MAX_FILE_BYTES, MAX_NAME, MAX_NOTES, MAX_TOPICS, isCalendarDate } from "./signup";

const EMAIL = "Enter an email address, for example ada@example.com.";

/** The messages are what the fields show. */
export const signupSchema = v.object({
    name: v.pipe(v.string(), v.trim(), v.nonEmpty("Enter your name."), v.maxLength(MAX_NAME, `Use ${MAX_NAME} characters or fewer.`)),
    email: v.pipe(v.string(), v.trim(), v.maxLength(MAX_EMAIL, EMAIL), v.email(EMAIL)),
    session: v.picklist(["morning", "afternoon", "evening"], "Choose a session."),
    topics: v.pipe(
        v.array(v.picklist(["runes", "forms", "testing", "deploy"], `Choose up to ${MAX_TOPICS} topics.`)),
        v.minLength(1, "Choose at least one topic."),
        v.maxLength(MAX_TOPICS, `Choose up to ${MAX_TOPICS} topics.`),
    ),
    // isoDate goes by the shape alone and takes 2025-02-30.
    date: v.pipe(v.string(), v.check(isCalendarDate, "Choose a date.")),
    notes: v.pipe(v.string(), v.trim(), v.maxLength(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`)),
    terms: v.literal(true, "Accept the terms to sign up."),
    outline: v.optional(
        v.pipe(v.file(), v.maxSize(MAX_FILE_BYTES, "Attach a file of 256 KB or less."), v.mimeType(["application/pdf"], "Attach a PDF file.")),
    ),
});

export type Signup = v.InferOutput<typeof signupSchema>;
