/** Why a file was turned away. */
export type FileUploadRejectReason = "type" | "size" | "count";

export interface FileUploadStrings {
    /** The line inside the drop area. */
    prompt: string;
}

export const FILE_UPLOAD_STRINGS: FileUploadStrings = {
    prompt: "Choose a file or drop it here",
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
