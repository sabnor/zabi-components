/**
 * Whether a text holds some words as words, in any script: "Back to Inbox"
 * holds "inbox", and "Back to Main" does not hold "In".
 *
 * Not `Intl.Segmenter`: the server and the browser may have different word
 * lists, and the name built from this has to be the same in both.
 */

/** Written without spaces between words, so a letter beside the match says nothing about where a word ends. */
const NO_SPACES =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/** A character that belongs to the word beside it. A mark always does. */
function joins(character: string | undefined): boolean {
    if (character === undefined) return false;
    return /\p{M}/u.test(character) || (/[\p{L}\p{N}]/u.test(character) && !NO_SPACES.test(character));
}

export function holdsWords(text: string, words: string): boolean {
    const whole = text.normalize().toLowerCase();
    const part = words.normalize().trim().toLowerCase();
    if (!part) return true;
    const letters = [...part];
    for (let at = whole.indexOf(part); at !== -1; at = whole.indexOf(part, at + 1)) {
        const before = [...whole.slice(0, at)].at(-1);
        const after = [...whole.slice(at + part.length)][0];
        const startsInside = joins(before) && joins(letters[0]);
        const endsInside = joins(after) && (joins(letters.at(-1)) || /\p{M}/u.test(after ?? ""));
        if (!startsInside && !endsInside) return true;
    }
    return false;
}
