/**
 * Accent themes for the marketing site.
 *
 * Shared by the RebrandDemo specimen (which scopes them to one card) and the
 * BrandSwitcher in the top nav (which applies them to the document). One map,
 * so the demo cannot claim a set of overrides the switcher does not actually
 * apply.
 *
 * The default theme has no overrides — switching to it means
 * removing the custom properties rather than writing different ones.
 *
 * There are two kinds. Pine and Citron re-point roles at another built-in
 * ramp, per theme, and can be scoped to one element. Amber is a whole brand
 * from `createTheme`: it replaces the physical ramps (`--zabi-brand-*`,
 * `--zabi-base-*`) and the heading face, the way an app's generated file
 * does, with one set of values for light and dark. The roles are resolved on
 * the root element, so a brand of that kind only works on the document.
 */

import generatedThemes, { defaultBrandRamp } from "virtual:zabi-brand-themes";

export type Accent = "default" | "pine" | "citron" | "amber";
export type TokenMap = Record<string, string>;

export interface AccentOption {
    id: Accent;
    label: string;
    swatch: string;
    /**
     * `roles`: re-points roles, can be scoped to an element.
     * `generated`: a `createTheme` result, applied to the document only.
     */
    kind: "default" | "roles" | "generated";
}

export const ACCENTS: AccentOption[] = [
    // A fixed value, not var(--zabi-brand-500): with a generated brand on the
    // document that variable is the other brand's colour.
    { id: "default", label: "Default", swatch: defaultBrandRamp["--zabi-brand-500"], kind: "default" },
    { id: "pine", label: "Pine", swatch: "var(--zabi-pine-500)", kind: "roles" },
    { id: "citron", label: "Citron", swatch: "var(--zabi-citron-500)", kind: "roles" },
    {
        id: "amber",
        label: "Amber",
        swatch: generatedThemes.amber.tokens["--zabi-brand-500"],
        kind: "generated",
    },
];

/** The accents that can be scoped to one element (RebrandDemo). */
export const SCOPABLE_ACCENTS = ACCENTS.filter((item) => item.kind !== "generated");

/** What `createTheme` returned for a generated brand: css, tokens, warnings, closest. */
export function generatedTheme(id: string) {
    return id in generatedThemes
        ? generatedThemes[id as keyof typeof generatedThemes]
        : undefined;
}

/** The stylesheet's own values, for scoping a card back to the default theme. */
export const DEFAULT_THEME: { light: TokenMap; dark: TokenMap } = {
    light: {
        // The ramp itself, so a card scoped to the default stays there while a
        // generated brand has replaced --zabi-brand-* on the document.
        ...defaultBrandRamp,
        "--color-action-primary": "var(--color-base-900)",
        "--color-action-primary-hover": "var(--color-base-800)",
        "--color-action-primary-active": "var(--color-base-700)",
        "--color-action-primary-text": "var(--color-base-50)",
        "--color-brand-solid": "var(--color-brand-600)",
        "--color-brand-solid-hover": "var(--color-brand-700)",
        "--color-brand-solid-active": "var(--color-brand-800)",
        "--color-on-brand": "var(--zabi-on-brand)",
        "--color-brand-solid-text": "var(--color-on-brand)",
        "--color-progress-fill": "var(--color-brand-solid)",
        "--color-action-primary-subtle": "var(--color-brand-100)",
        "--color-action-secondary": "rgba(9, 9, 11, 0.1)",
        "--color-action-secondary-hover": "rgba(9, 9, 11, 0.15)",
        "--color-brand-100": "var(--zabi-brand-100)",
        "--color-brand-500": "var(--zabi-brand-500)",
        "--color-brand-600": "var(--zabi-brand-600)",
        "--color-brand-700": "var(--zabi-brand-700)",
        "--color-focus": "var(--color-brand-600)",
        "--color-focus-ring": "var(--color-focus)",
        "--color-link": "var(--color-brand-700)",
    },
    // Only what `.dark` actually restates; the rest resolves through
    // `--color-brand-*`, which is why the light entries above hold in dark too.
    dark: {
        "--color-action-primary": "var(--color-base-950)",
        "--color-action-primary-hover": "var(--color-base-850)",
        "--color-action-primary-active": "var(--color-base-750)",
        "--color-action-primary-text": "var(--color-base-50)",
        // The brand fill keeps its hue in dark: the physical steps, not the mirrored ones.
        "--color-brand-solid": "var(--zabi-brand-600)",
        "--color-brand-solid-hover": "var(--zabi-brand-700)",
        "--color-brand-solid-active": "var(--zabi-brand-800)",
        "--color-on-brand": "var(--zabi-on-brand-dark)",
        "--color-brand-solid-text": "var(--color-on-brand)",
        "--color-progress-fill": "var(--color-brand-solid)",
        "--color-action-primary-subtle": "var(--color-brand-100)",
        "--color-action-secondary": "rgba(250, 250, 250, 0.09)",
        "--color-action-secondary-hover": "rgba(250, 250, 250, 0.15)",
        "--color-brand-100": "var(--zabi-brand-900)",
        "--color-brand-600": "var(--zabi-brand-400)",
        "--color-brand-700": "var(--zabi-brand-300)",
        "--color-focus": "var(--color-brand-600)",
    },
};

/**
 * The accent's ramp in the brand's place, so a role no map below names (a
 * tonal label, a tinted card) follows the accent as well.
 */
const RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const asBrandRamp = (name: "pine" | "citron"): TokenMap =>
    Object.fromEntries(RAMP_STEPS.map((step) => [`--zabi-brand-${step}`, `var(--zabi-${name}-${step})`]));

/**
 * A role the stylesheet derives from another (`--color-progress-fill:
 * var(--color-brand-solid)`) is resolved where it is declared, on the
 * root, so an element scoped to an accent inherits the root's result and does
 * not follow. Each map therefore restates such a role with the same `var()`;
 * that is why `--color-progress-fill` is listed although its value never
 * differs.
 *
 * Dark entries layer on top of light ones, exactly like a `.dark .brand` rule.
 *
 * The light entries are the default recipe on another ramp, with the
 * buttons in the brand colour too (as zabi-theme writes them): fill at step 600 with
 * a white label, hover 700, active 800, focus ring 600, link 700, tint 200.
 * Every ramp sits on one lightness curve, so the same steps give the same
 * contrast (tests/brand-accents.test.ts checks it). They were tuned by eye in
 * dark mode before, which left light Pine with a focus ring at 1.93:1.
 */
export const ACCENT_OVERRIDES: Record<
    Exclude<Accent, "default">,
    { light: TokenMap; dark: TokenMap }
> = {
    pine: {
        light: {
            ...asBrandRamp("pine"),
            "--color-action-primary": "var(--zabi-pine-600)",
            "--color-action-primary-hover": "var(--zabi-pine-700)",
            "--color-action-primary-active": "var(--zabi-pine-800)",
            "--color-action-primary-text": "#ffffff",
            "--color-brand-solid": "var(--color-action-primary)",
            "--color-brand-solid-hover": "var(--color-action-primary-hover)",
            "--color-brand-solid-active": "var(--color-action-primary-active)",
            "--color-on-brand": "var(--color-action-primary-text)",
            "--color-brand-solid-text": "var(--color-on-brand)",
            "--color-progress-fill": "var(--color-brand-solid)",
            "--color-action-primary-subtle": "var(--zabi-pine-200)",
            "--color-action-secondary":
                "color-mix(in srgb, var(--zabi-pine-600) 14%, transparent)",
            "--color-action-secondary-hover":
                "color-mix(in srgb, var(--zabi-pine-600) 24%, transparent)",
            "--color-brand-100": "var(--zabi-pine-100)",
            "--color-brand-500": "var(--zabi-pine-500)",
            "--color-brand-600": "var(--zabi-pine-600)",
            "--color-brand-700": "var(--zabi-pine-700)",
            "--color-focus": "var(--zabi-pine-600)",
            "--color-focus-ring": "var(--zabi-pine-600)",
            "--color-link": "var(--zabi-pine-700)",
        },
        dark: {
            "--color-action-primary": "var(--zabi-pine-200)",
            "--color-action-primary-hover": "var(--zabi-pine-100)",
            "--color-action-primary-active": "var(--zabi-pine-300)",
            "--color-action-primary-text": "var(--zabi-pine-950)",
            "--color-brand-solid": "var(--color-action-primary)",
            "--color-brand-solid-hover": "var(--color-action-primary-hover)",
            "--color-brand-solid-active": "var(--color-action-primary-active)",
            "--color-on-brand": "var(--color-action-primary-text)",
            "--color-brand-solid-text": "var(--color-on-brand)",
            "--color-progress-fill": "var(--color-brand-solid)",
            "--color-action-primary-subtle": "var(--zabi-pine-900)",
            "--color-action-secondary":
                "color-mix(in srgb, var(--zabi-pine-300) 16%, transparent)",
            "--color-action-secondary-hover":
                "color-mix(in srgb, var(--zabi-pine-300) 26%, transparent)",
            "--color-brand-100": "var(--zabi-pine-900)",
            "--color-brand-600": "var(--zabi-pine-300)",
            "--color-brand-700": "var(--zabi-pine-300)",
            "--color-link": "var(--zabi-pine-200)",
            "--color-focus": "var(--zabi-pine-300)",
            "--color-focus-ring": "var(--zabi-pine-300)",
        },
    },
    citron: {
        light: {
            ...asBrandRamp("citron"),
            "--color-action-primary": "var(--zabi-citron-600)",
            "--color-action-primary-hover": "var(--zabi-citron-700)",
            "--color-action-primary-active": "var(--zabi-citron-800)",
            "--color-action-primary-text": "#ffffff",
            "--color-brand-solid": "var(--color-action-primary)",
            "--color-brand-solid-hover": "var(--color-action-primary-hover)",
            "--color-brand-solid-active": "var(--color-action-primary-active)",
            "--color-on-brand": "var(--color-action-primary-text)",
            "--color-brand-solid-text": "var(--color-on-brand)",
            "--color-progress-fill": "var(--color-brand-solid)",
            "--color-action-primary-subtle": "var(--zabi-citron-200)",
            "--color-action-secondary":
                "color-mix(in srgb, var(--zabi-citron-700) 14%, transparent)",
            "--color-action-secondary-hover":
                "color-mix(in srgb, var(--zabi-citron-700) 24%, transparent)",
            "--color-brand-100": "var(--zabi-citron-100)",
            "--color-brand-500": "var(--zabi-citron-500)",
            "--color-brand-600": "var(--zabi-citron-600)",
            "--color-brand-700": "var(--zabi-citron-700)",
            "--color-focus": "var(--zabi-citron-600)",
            "--color-focus-ring": "var(--zabi-citron-600)",
            "--color-link": "var(--zabi-citron-700)",
        },
        dark: {
            "--color-action-primary": "var(--zabi-citron-300)",
            "--color-action-primary-hover": "var(--zabi-citron-200)",
            "--color-action-primary-active": "var(--zabi-citron-400)",
            "--color-action-primary-text": "var(--zabi-citron-950)",
            "--color-brand-solid": "var(--color-action-primary)",
            "--color-brand-solid-hover": "var(--color-action-primary-hover)",
            "--color-brand-solid-active": "var(--color-action-primary-active)",
            "--color-on-brand": "var(--color-action-primary-text)",
            "--color-brand-solid-text": "var(--color-on-brand)",
            "--color-progress-fill": "var(--color-brand-solid)",
            "--color-action-primary-subtle": "var(--zabi-citron-900)",
            "--color-action-secondary":
                "color-mix(in srgb, var(--zabi-citron-300) 16%, transparent)",
            "--color-action-secondary-hover":
                "color-mix(in srgb, var(--zabi-citron-300) 26%, transparent)",
            "--color-brand-100": "var(--zabi-citron-900)",
            "--color-brand-600": "var(--zabi-citron-400)",
            "--color-brand-700": "var(--zabi-citron-300)",
            "--color-link": "var(--zabi-citron-300)",
            "--color-focus": "var(--zabi-citron-400)",
            "--color-focus-ring": "var(--zabi-citron-400)",
        },
    },
    // The generated file's own two rules.
    amber: {
        light: generatedThemes.amber.tokens,
        dark: generatedThemes.amber.darkTokens ?? {},
    },
};

/** Tokens worth printing in the RebrandDemo snippet; the full map is applied. */
export const SNIPPET_TOKENS = [
    "--color-action-primary",
    "--color-brand-solid",
    "--color-brand-600",
    "--color-focus-ring",
    "--color-link",
];

/** Every property any accent can set — needed to clear back to the default. */
const ALL_TOKEN_NAMES = [
    ...new Set(
        [DEFAULT_THEME, ...Object.values(ACCENT_OVERRIDES)].flatMap(({ light, dark }) => [
            ...Object.keys(light),
            ...Object.keys(dark),
        ]),
    ),
];

export function tokensFor(id: Accent, dark: boolean): TokenMap {
    const { light, dark: darkMap } =
        id === "default" ? DEFAULT_THEME : ACCENT_OVERRIDES[id];
    return dark ? { ...light, ...darkMap } : light;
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

/** Inline `style` string, for scoping an accent to one element. */
export function styleFor(id: Accent, dark: boolean): string {
    return Object.entries(tokensFor(id, dark))
        .map(([name, value]) => `${name}: ${value}`)
        .join("; ");
}

/**
 * Apply an accent to an element (the document root, for a site-wide switch).
 *
 * Every property any accent could have set is removed first, so switching
 * pine → citron cannot leave a stale pine token behind, and switching back to
 * the default returns to the stylesheet's own values rather than a third blend.
 */
export function applyAccent(el: HTMLElement, id: Accent, dark: boolean): void {
    for (const name of ALL_TOKEN_NAMES) el.style.removeProperty(name);
    // The default is the stylesheet's own theme, so clearing is the whole job here -
    // writing its values back would only restate what the cascade already says.
    if (id === "default") return;
    for (const [name, value] of Object.entries(tokensFor(id, dark))) {
        el.style.setProperty(name, value);
    }
}
