/**
 * The looks of the marketing site.
 *
 * Shared by every control that changes the look (the menu in the top bar, the
 * home page and the theming page), so each applies the same thing: what
 * `createTheme` returned for the inputs in brand-inputs.ts, on the document.
 *
 * The default look has no values of its own: switching to it removes the
 * custom properties, and the stylesheet decides again.
 *
 * A look replaces the physical ramps (`--zabi-brand-*`, `--zabi-base-*`), and
 * the roles are resolved from them on the root element, so it goes on the
 * document and not on one card.
 */

import generatedThemes, { defaultBrandRamp } from "virtual:zabi-brand-themes";

import { LOOKS, type Look } from "./brand-inputs";

export type Accent = "default" | Look;
export type TokenMap = Record<string, string>;

export interface AccentOption {
    id: Accent;
    label: string;
    /** What sets the look apart, in a few words. */
    summary: string;
    /** The brand colour and the corner of the look, for its swatch. */
    swatch: string;
    corner: string;
}

const look = (id: Look, label: string, summary: string, corner: string): AccentOption => ({
    id,
    label,
    summary,
    swatch: generatedThemes[id].tokens["--zabi-brand-500"],
    corner,
});

export const ACCENTS: AccentOption[] = [
    // A fixed value, not var(--zabi-brand-500): with a look on the document
    // that variable is the look's own colour.
    {
        id: "default",
        label: "Default",
        summary: "Black and white",
        swatch: defaultBrandRamp["--zabi-brand-500"],
        corner: "0.25rem",
    },
    look("ledger", "Ledger", "Serif and square", "0"),
    look("candy", "Candy", "Round and soft", "9999px"),
    look("terminal", "Terminal", "Monospaced", "1px"),
];

/** What `createTheme` returned for a look or an example: css, tokens, warnings, closest. */
export function generatedTheme(id: string) {
    return id in generatedThemes ? generatedThemes[id as keyof typeof generatedThemes] : undefined;
}

/** The inputs of a look as the code an app writes. */
export function settingsCode(id: Accent): string {
    if (id === "default") return "// The theme as it ships. Nothing to set.";
    const print = (value: unknown, indent: string): string => {
        if (typeof value !== "object" || value === null) return JSON.stringify(value);
        const inner = `${indent}  `;
        const lines = Object.entries(value).map(
            ([key, item]) => `${inner}${/^\w+$/.test(key) ? key : JSON.stringify(key)}: ${print(item, inner)},`,
        );
        return `{\n${lines.join("\n")}\n${indent}}`;
    };
    return `createTheme(${print(LOOKS[id], "")});`;
}

/** Every property any look can set: needed to clear back to the default. */
const ALL_TOKEN_NAMES = [
    ...new Set(
        (Object.keys(LOOKS) as Look[]).flatMap((id) => [
            ...Object.keys(generatedThemes[id].tokens),
            ...Object.keys(generatedThemes[id].darkTokens ?? {}),
        ]),
    ),
];

/** The generated file's own rules for one mode. Empty for the default. */
export function tokensFor(id: Accent, dark: boolean): TokenMap {
    if (id === "default") return {};
    const { tokens, darkTokens } = generatedThemes[id];
    return dark ? { ...tokens, ...darkTokens } : tokens;
}

/**
 * Call `onChange` with the current theme, then on every change to it.
 * Returns the teardown, so it drops straight into an `$effect`.
 *
 * The accent maps differ per theme, so anything scoping an accent has to
 * re-apply when the theme flips.
 */
export function watchDarkMode(
    onChange: (dark: boolean) => void,
): () => void {
    const root = document.documentElement;
    const system = window.matchMedia?.("(prefers-color-scheme: dark)");
    // The same three ways the stylesheet goes dark: the class,
    // data-theme="dark", and data-theme="auto" on a dark system.
    const sync = () =>
        onChange(
            root.classList.contains("dark") ||
                root.dataset.theme === "dark" ||
                (root.dataset.theme === "auto" && !!system?.matches),
        );
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, {
        attributes: true,
        attributeFilter: ["class", "data-theme"],
    });
    system?.addEventListener?.("change", sync);
    return () => {
        observer.disconnect();
        system?.removeEventListener?.("change", sync);
    };
}

/**
 * Put a look on an element (the document root).
 *
 * Every property any look could have set is removed first, so switching from
 * one to another cannot leave a stale token behind, and switching back to the
 * default returns to the stylesheet's own values rather than a blend.
 */
export function applyAccent(el: HTMLElement, id: Accent, dark: boolean): void {
    for (const name of ALL_TOKEN_NAMES) el.style.removeProperty(name);
    for (const [name, value] of Object.entries(tokensFor(id, dark))) {
        el.style.setProperty(name, value);
    }
}
