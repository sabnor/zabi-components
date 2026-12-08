/** Why a file was turned away. */
export type FileUploadRejectReason = "type" | "size" | "count";

export interface FileUploadStrings {
    /** The line inside the drop area. */
    prompt: string;
    /** Under the area: files `accept` does not allow. Given their names and `accept`. */
    rejectedType: (names: string[], accept: string) => string;
    /** Under the area: files over `maxSize`. Given their names, `maxSize` in bytes and the component's `locale`, if it has one. */
    rejectedSize: (names: string[], maxSize: number, locale?: string) => string;
    /** Under the area: more files than are taken at once. Given the names left out and how many are taken (1 or more). */
    rejectedCount: (names: string[], maxFiles: number) => string;
}

/**
 * Bytes as "512 bytes", "1.5 KB" or "10 MB" (1 KB is 1024 bytes), rounded down so a limit is never overstated.
 *
 * Without `locale`, or with an English one, the words are English as before.
 * With another, the number follows the locale (Swedish: "1,5 MB", with a
 * no-break space) and "bytes" is the locale's word where there is one
 * ("byte" in Swedish) and "B" otherwise. Units are KB, MB and GB everywhere.
 */
export function readableFileSize(bytes: number, locale?: string): string {
    const english = !locale || /^en(-|$)/i.test(locale);
    const [unit, size] =
        bytes < 1024 ? ["", 1] : bytes < 1024 ** 2 ? ["KB", 1024] : bytes < 1024 ** 3 ? ["MB", 1024 ** 2] : ["GB", 1024 ** 3];
    if (english) {
        if (!unit) return `${bytes} ${bytes === 1 ? "byte" : "bytes"}`;
        return `${Math.floor((bytes / Number(size)) * 10) / 10} ${unit}`;
    }
    const floored = unit ? Math.floor((bytes / Number(size)) * 10) / 10 : bytes;
    let number: string;
    try {
        number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(floored);
    } catch {
        // Not a language tag: the plain number.
        number = String(floored);
    }
    return `${number} ${unit || (/^sv(-|$)/i.test(locale) ? "byte" : "B")}`;
}

/**
 * A file name that right-to-left letters in it cannot reorder the text around
 * (first strong isolate, then pop): what `<bdi>` does, for text.
 */
const isolated = (name: string) => `\u2068${name}\u2069`;

/** Up to three files by name, and how many more there are. */
function filesNamed(names: string[]): string {
    const shown = names.slice(0, 3).map((name) => `"${isolated(name)}"`).join(", ");
    return names.length > 3 ? `${shown} and ${names.length - 3} more` : shown;
}

/** `.csv,.sie` as ".csv, .sie". */
const spaced = (accept: string) =>
    accept
        .split(",")
        .map((token) => token.trim())
        .filter(Boolean)
        .join(", ");

export const FILE_UPLOAD_STRINGS: FileUploadStrings = {
    prompt: "Choose a file or drop it here",
    rejectedType: (names, accept) =>
        `${filesNamed(names)} can't be used. Accepted types: ${spaced(accept)}.`,
    rejectedSize: (names, maxSize, locale) =>
        `${filesNamed(names)} ${names.length === 1 ? "is" : "are"} too large. Choose files of ${readableFileSize(maxSize, locale)} or less.`,
    rejectedCount: (names, maxFiles) =>
        `${filesNamed(names)} ${names.length === 1 ? "was" : "were"} left out. ${maxFiles === 1 ? "Choose one file" : `Choose up to ${maxFiles} files`} at a time.`,
};

/**
 * The rules the browser applies to the `accept` attribute. A drop, and "All
 * files" in a file chooser, skip the browser's own check. An empty `accept`
 * takes everything. Extensions compare by name, because many files (SIE, CSV)
 * arrive with an empty or varying MIME type.
 */
export function fileMatchesAccept(file: Pick<File, "name" | "type">, accept: string): boolean {
    const tokens = accept
        .split(",")
        .map((token) => token.trim().toLowerCase())
        .filter(Boolean);
    if (tokens.length === 0) return true;
    const type = file.type.toLowerCase();
    const name = file.name.toLowerCase();
    return tokens.some((token) => {
        if (token.startsWith(".")) return name.endsWith(token);
        if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
        return type === token;
    });
}
