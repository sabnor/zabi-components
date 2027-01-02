/** What the sign-up forms share: the options of the choice fields and the limits. */

export const SESSIONS = [
    { value: "morning", label: "Morning, 9 to 12" },
    { value: "afternoon", label: "Afternoon, 13 to 16" },
    { value: "evening", label: "Evening, 18 to 21" },
];

export const TOPICS = [
    { value: "runes", label: "Runes" },
    { value: "forms", label: "Forms" },
    { value: "testing", label: "Testing" },
    { value: "deploy", label: "Deploying" },
];

export const MAX_NAME = 100;
/** The longest address a mail server takes. Checked before the pattern, so a long text is turned away at once. */
export const MAX_EMAIL = 254;
export const MAX_TOPICS = 2;
export const MAX_NOTES = 500;
/** Below the 512 KB that adapter-node takes for a whole request unless BODY_SIZE_LIMIT says otherwise. */
export const MAX_FILE_BYTES = 256 * 1024;

/** A date as a date field posts it, that is also a day of the calendar: 2025-02-30 is not. */
export function isCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Whether the file starts as a PDF does. The three forms go by this and not by the type a browser sends with
 * a file, which is the sender's word for it: a PDF sent as "application/octet-stream" is taken, and a picture
 * sent as "application/pdf" is not.
 */
export async function isPdf(file: File): Promise<boolean> {
    const start = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    return String.fromCharCode(...start) === "%PDF-";
}
