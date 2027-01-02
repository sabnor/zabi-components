/**
 * Words and claims the home page, its title and description, the package's
 * npm listing and the files written for coding agents (tests/agent-skill.test.ts)
 * do not use, each with why. The pattern is matched against text
 * a reader can see or hear: tags are taken out first.
 */
export const BANNED: { pattern: RegExp; why: string }[] = [
    { pattern: /\bstable\b/i, why: "three majors in a few months say otherwise" },
    { pattern: /\bfull(y)? RTL\b|\bRTL support\b/i, why: "no component is checked right to left" },
    { pattern: /\bcomplian(t|ce)\b|\bconforman(t|ce)\b|\bcertified\b|\baudit(s|ed)?\b|\bEAA\b/i, why: "a library cannot promise it and nobody has reviewed this one" },
    { pattern: /\btests? run in public\b/i, why: "there is no public CI" },
    { pattern: /\btested (on|with) (real |physical )?(phones?|devices?|screen readers?)\b/i, why: "no person has done either" },
    { pattern: /\bAI[- ]ready\b/i, why: "it says nothing a reader can check" },
    { pattern: /\baccessible (Svelte|components?|UI|library|by default)\b|\bfully accessible\b/i, why: "an adjective with nothing behind it: name the behaviour" },
    { pattern: /\bSvelte 5 (\+|and|&amp;|&) Tailwind( CSS)? (v)?4\b/i, why: "the baseline of the whole field, not a headline" },
    { pattern: /\b[\d,.]+\+? (unit |browser |e2e )?tests\b/i, why: "a count nobody outside can see run" },
    { pattern: /\bshadcn|\bbits ui\b|\bskeleton ui\b|\bflowbite\b|\bdaisyui\b|\bark ui\b|\bmelt ui\b/i, why: "no other library is named" },
    { pattern: /!(\s|$)/, why: "no exclamation marks" },
];

/** A count of components other than the rounded one: "97 components", "All 56 molecules". */
export const RAW_COUNT = /\b(?!95\b)\d{2,3}\+? (Svelte 5 |Svelte )?(components|atoms|molecules|organisms)\b/i;

export function violations(text: string): string[] {
    const found = BANNED.filter(({ pattern }) => pattern.test(text)).map(
        ({ pattern, why }) => `${pattern.exec(text)?.[0]}: ${why}`,
    );
    const count = RAW_COUNT.exec(text)?.[0];
    return count ? [...found, `${count}: a raw component count`] : found;
}
