import * as v from "valibot";
import { MAX_EMAIL, MAX_FILE_BYTES, MAX_NAME, MAX_NOTES, MAX_TOPICS, isCalendarDate, isPdf } from "./signup";

const EMAIL = "Enter an email address, for example ada@example.com.";

/**
 * The messages are what the fields show. The schema is an async one for the file's sake: whether it is a PDF is
 * read from its first bytes. Parse with `v.safeParseAsync`.
 */
export const signupSchema = v.objectAsync({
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
    notes: v.pipe(
        v.string(),
        v.trim(),
        // A line break is one character, as the field counts it and as the two server forms count it.
        v.transform((notes) => notes.replace(/\r\n/g, "\n")),
        v.maxLength(MAX_NOTES, `Use ${MAX_NOTES} characters or fewer.`),
    ),
    terms: v.literal(true, "Accept the terms to sign up."),
    // The size, then the first bytes: the rule of the two server forms. The type the browser gives the file is not asked.
    outline: v.optionalAsync(
        v.pipeAsync(v.file(), v.maxSize(MAX_FILE_BYTES, "Attach a file of 256 KB or less."), v.checkAsync(isPdf, "Attach a PDF file.")),
    ),
});

export type Signup = v.InferOutput<typeof signupSchema>;
