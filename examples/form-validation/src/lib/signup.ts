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

export const MAX_TOPICS = 2;
export const MAX_NOTES = 500;
export const MAX_FILE_BYTES = 1024 * 1024;
