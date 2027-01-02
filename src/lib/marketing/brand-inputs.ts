import type { CreateThemeOptions } from "../../../create-theme/index";

/**
 * The looks a visitor can put on the site.
 *
 * Each is one set of inputs for `createTheme`, the same ones an app passes to
 * `zabi-theme`, and nothing else: no look has CSS of its own anywhere in the
 * site. The token values are built from them by vite-plugin-brand-themes.js
 * each time the site starts or builds, and the site prints these inputs beside
 * the demo, so what is shown is what it takes.
 *
 * They differ in everything a theme can set, not in colour alone: the face,
 * the weight of headings, the corners, the shape of buttons and the depth.
 */
export const LOOKS = {
    // Printed matter: a serif, square corners, hairlines and no shadows.
    ledger: {
        brand: "#1f6b4a",
        neutral: "#7a776a",
        neutralChroma: 0.03,
        overrides: {
            both: {
                "--font-family-sans": 'Newsreader, Georgia, "Times New Roman", serif',
                "--font-family-heading": "var(--font-family-sans)",
                "--zabi-display-weight": "500",
                "--radius-control": "0px",
                "--radius-container": "0px",
                "--radius-overlay": "0px",
                "--radius-pill": "0px",
                "--shadow-opacity": "0",
                "--shadow-opacity-contact": "0",
                "--gradient-control": "none",
                "--shadow-control-highlight": "0 0 #0000",
            },
        },
    },
    // Soft and loud: a round face, pill buttons, large corners, tinted shadows.
    candy: {
        brand: "#d6247f",
        neutral: "#8b6f87",
        neutralChroma: 0.04,
        overrides: {
            both: {
                "--font-family-sans": "Nunito, ui-rounded, system-ui, sans-serif",
                "--font-family-heading": "var(--font-family-sans)",
                "--zabi-display-weight": "900",
                "--radius-control": "1rem",
                "--radius-container": "1.75rem",
                "--radius-overlay": "2rem",
                "--zabi-button-radius": "9999px",
                "--zabi-button-font-weight": "800",
            },
            light: {
                "--shadow-color": "157 23 100",
                "--shadow-opacity": "0.24",
            },
        },
    },
    // A console: one width for every letter, tight corners, the exact orange.
    terminal: {
        brand: "#e8590c",
        pin: true,
        neutral: "#6b7280",
        neutralChroma: 0.02,
        overrides: {
            both: {
                "--font-family-sans": '"JetBrains Mono", ui-monospace, Menlo, monospace',
                "--font-family-heading": "var(--font-family-sans)",
                "--radius-control": "2px",
                "--radius-container": "2px",
                "--radius-overlay": "2px",
                "--radius-pill": "2px",
                "--gradient-control": "none",
                "--shadow-control-highlight": "0 0 #0000",
            },
        },
    },
} satisfies Record<string, CreateThemeOptions>;

/** The theming guide's two examples of where a colour lands in its ramp. Not looks. */
const EXAMPLES = {
    amber: { brand: "#C17B00", neutral: "#78716c" },
    cobalt: { brand: "#0026EA" },
} satisfies Record<string, CreateThemeOptions>;

export const GENERATED_BRANDS = { ...LOOKS, ...EXAMPLES };

export type Look = keyof typeof LOOKS;
export type GeneratedBrand = keyof typeof GENERATED_BRANDS;
