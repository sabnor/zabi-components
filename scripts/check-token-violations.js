import fs from "fs";
import path from "path";

const componentsDir = path.resolve("src/components");

/**
 * App code that consumes the library. Only the ramp-interaction rule runs here.
 *
 * The rest of this file guards what ships in the package; the showcase site is
 * an app, and app layout legitimately uses finer typographic spacing than the
 * library's 4px grid. But the invisible-hover bug is not a library-only
 * mistake — `hover:bg-base-100` had made it into two marketing specimens,
 * where in dark mode it painted the hover DARKER than the card it sat on while
 * every other hover in the system goes lighter.
 */
const appPaths = ["src/lib/marketing", "src/routes", "src/app.css"].map((p) =>
    path.resolve(p),
);

/**
 * Site files that already break the ramp-interaction rule.
 *
 * The scan used to cover only the marketing folder and the home page, so the
 * rest of `src/routes` was never checked, and neither was `src/app.css`, whose
 * `@apply` lines can carry the same mistake. Widening it found eight classes in
 * two site files, which were listed here until they were fixed. The list is
 * empty and should stay empty: fix the class instead of adding a file.
 */
const knownAppViolations = new Set([].map((p) => path.resolve(p)));
const allowedHexPatterns = [
    // Documentation examples or user-input placeholders are allowed.
    /enter a valid hex color/i,
    /placeholder\s*=\s*["']#[0-9a-fA-F]{3,8}["']/i,
    // Comment lines (JSDoc / `//`) may cite example values.
    /^\s*(?:\/\/|\/\*|\*)/,
];

/**
 * Colours that are not the theme's to change, by file. A QR code is black on
 * white because scanners need dark modules on a light ground: a token would
 * turn it round in a dark theme.
 */
const fixedColours = new Map([
    [path.resolve("src/components/atoms/QrCode.svelte"), new Set(["#fff", "#000"])],
]);

const targetExtensions = new Set([".svelte", ".ts", ".js", ".css"]);
const hexRegex = /#[0-9a-fA-F]{3,8}\b/g;
/**
 * Interaction states must not paint a FIXED step of our own ramp.
 *
 * `hover:bg-base-100` looks harmless, but --color-base-100 resolves to exactly
 * --color-surface-base in dark mode, so the hover fill was byte-identical to
 * the page behind it and ghost buttons had no hover feedback at all. An alpha
 * tint (--color-surface-hover / --color-surface-active) is always one step
 * away from whatever surface it lands on.
 *
 * Allowed: semantic interaction tokens (surface-hover, surface-active,
 * action-*-hover, card-hover, nav-menu-hover, input-hover).
 */
const rawRampInteractionRegex =
    /(?<![\w-])(?:hover|active|focus|focus-visible|group-hover|disabled):(?:bg|border|text)-base-\d{2,3}(?:\/\d+)?\b/g;

/**
 * Elevation is a two-step system: `shadow-sm` for raised (cards, tables,
 * inputs, sidebars, knobs and thumbs) and `shadow-lg` for floating (modals,
 * sheets, dropdowns, toasts, popovers). `shadow-none` is the explicit absence
 * of one, not a third step.
 *
 * `shadow-md` and `shadow-xl` had crept back in as in-between values, and a
 * bare `shadow` resolves to a Tailwind default we never define in app.css —
 * so the Toggle knob was painting a shadow no token controlled.
 */
const shadowScaleRegex =
    /(?<![\w-])(?:[a-z-]+:)*shadow(?:-(?!sm\b|lg\b|none\b)[a-z0-9[\]/.-]+)?(?![\w-])/g;

/**
 * Glass is a material (`material-thin|regular|thick`), which sets the fill,
 * the blur and the edge together and has fallbacks for reduced transparency,
 * more contrast, forced colors and `data-materials="opaque"`. A raw
 * `backdrop-blur-*` or `backdrop-filter` in a component has none of that, and
 * its fill has no alpha floor: text over it is judged by nothing. Stories and
 * prototypes are not scanned. Comment lines are skipped.
 */
const rawBackdropRegex =
    /(?<![\w-])(?:[a-z-]+:)*backdrop-blur(?:-[a-z0-9[\]/.-]+)?(?![\w-])|(?<![\w-])(?:-webkit-)?backdrop-filter(?![\w-])/g;

/**
 * Layout spacing rides the 4px grid. Half-steps in gap/space/padding read as
 * a second, competing rhythm — `gap-1.5` next to `gap-2` is a 2px wobble
 * nobody chose.
 *
 * Margins are deliberately NOT checked: `mt-0.5` on an icon beside a first
 * line of text is an optical alignment nudge, not rhythm, and Alert,
 * ListItem, ToasterToast and the radio control all rely on it.
 */
const halfStepSpacingRegex =
    /(?<![\w-])(?:[a-z-]+:)*(?:gap|gap-x|gap-y|space-x|space-y|p|px|py|pt|pb|pl|pr|ps|pe)-\d*\.\d+(?![\w-])/g;

/**
 * Reduced motion works by setting the duration tokens to zero (app.css,
 * `prefers-reduced-motion`). A literal `duration-200` or `duration-[200ms]`
 * is not a token, so the transition keeps running for someone who asked for
 * none. Use `duration-(--duration-base | --duration-moderate | --duration-slow)`.
 *
 * A literal is allowed when the same line stops the transition itself, with
 * `motion-reduce:transition-none` or `motion-reduce:duration-0` (the toast
 * countdown bar, whose length is the time). Another `motion-reduce:` class,
 * such as `motion-reduce:animate-none`, does not stop a transition.
 *
 * Only utility classes are read. A duration in a `<style>` block or an inline
 * `style` is out of this rule's reach and needs its own reduced-motion rule.
 */
const rawDurationRegex = /(?<![\w-])(?:[a-z-]+:)*duration-(?:\d+|\[[^\]]+\])(?![\w-])/g;
const stopsTransitionRegex = /motion-reduce:(?:transition-none|duration-0)(?![\w-])/;

/** Raw Tailwind default-palette utilities (e.g. `bg-red-500`) bypass semantic tokens. */
const paletteClassRegex =
    /(?<![\w-])(?:[a-z]+:)*(?:bg|text|border(?:-[trblxy])?|ring|ring-offset|outline|fill|stroke|from|via|to|divide|shadow|accent|caret|decoration|placeholder)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/g;

function readFilesRecursively(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...readFilesRecursively(fullPath));
        } else if (targetExtensions.has(path.extname(entry.name))) {
            files.push(fullPath);
        }
    }

    return files;
}

function isAllowedLine(line) {
    return allowedHexPatterns.some((pattern) => pattern.test(line));
}

/**
 * Prose mentions the word "shadow" (shadow DOM, shadow roots), so the bare
 * `shadow` utility can only be judged on lines that are not comments.
 */
const commentLineRegex = /^\s*(?:\/\/|\/\*|\*)/;

function isCommentLine(line) {
    return commentLineRegex.test(line);
}

function getLineNumber(content, matchIndex) {
    return content.slice(0, matchIndex).split("\n").length;
}

function scanForViolations() {
    if (!fs.existsSync(componentsDir)) {
        console.error(`❌ Components directory not found: ${componentsDir}`);
        process.exit(1);
    }

    const files = readFilesRecursively(componentsDir);
    const appFiles = appPaths.flatMap((target) => {
        if (!fs.existsSync(target)) return [];
        return fs.statSync(target).isDirectory()
            ? readFilesRecursively(target)
            : [target];
    });
    const violations = [];

    for (const file of files) {
        const content = fs.readFileSync(file, "utf8");
        let match;
        while ((match = hexRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            if (!isAllowedLine(line) && !fixedColours.get(file)?.has(match[0])) {
                violations.push({
                    file,
                    lineNumber,
                    value: match[0],
                    line: line.trim(),
                });
            }
        }
        while ((match = paletteClassRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            violations.push({
                file,
                lineNumber,
                value: match[0],
                line: line.trim(),
            });
        }
        while ((match = shadowScaleRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            if (isCommentLine(line)) continue;
            violations.push({
                file,
                lineNumber,
                value: match[0],
                line: line.trim(),
                hint: "elevation is two steps: shadow-sm (raised) or shadow-lg (floating); shadow-none for none",
            });
        }
        while ((match = rawDurationRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            if (isCommentLine(line) || stopsTransitionRegex.test(line)) continue;
            violations.push({
                file,
                lineNumber,
                value: match[0],
                line: line.trim(),
                hint: "use a duration token, e.g. duration-(--duration-base): reduced motion zeroes the tokens, not literals",
            });
        }
        while ((match = rawBackdropRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            if (isCommentLine(line)) continue;
            violations.push({
                file,
                lineNumber,
                value: match[0],
                line: line.trim(),
                hint: "use material-thin | material-regular | material-thick: they carry the fill alpha floor and the opaque fallbacks",
            });
        }
        while ((match = halfStepSpacingRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            violations.push({
                file,
                lineNumber,
                value: match[0],
                line: line.trim(),
                hint: "layout spacing rides the 4px grid — round to a whole step (margins are exempt: they carry optical nudges)",
            });
        }
        while ((match = rawRampInteractionRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            violations.push({
                file,
                lineNumber,
                value: match[0],
                line: line.trim(),
                hint: "use surface-hover / surface-active (or an action-*-hover token) — a fixed ramp step can equal the surface it sits on",
            });
        }
    }

    const knownDebt = [];
    for (const file of appFiles) {
        const content = fs.readFileSync(file, "utf8");
        let match;
        rawRampInteractionRegex.lastIndex = 0;
        while ((match = rawRampInteractionRegex.exec(content)) !== null) {
            const lineNumber = getLineNumber(content, match.index);
            const line = content.split("\n")[lineNumber - 1] || "";
            // A comment may name the class it warns about.
            if (isCommentLine(line)) continue;
            (knownAppViolations.has(file) ? knownDebt : violations).push({
                file,
                lineNumber,
                value: match[0],
                line: line.trim(),
                hint: "use surface-hover / surface-active — a fixed ramp step can equal the surface it sits on (base-100 IS surface-base in both themes)",
            });
        }
    }

    const staleAllowances = [...knownAppViolations].filter(
        (file) => !knownDebt.some((entry) => entry.file === file),
    );
    for (const file of staleAllowances) {
        violations.push({
            file,
            lineNumber: 0,
            value: "(allow-list)",
            line: "this file no longer breaks the rule",
            hint: "remove it from knownAppViolations in scripts/check-token-violations.js",
        });
    }
    if (knownDebt.length > 0) {
        console.warn(
            `⚠️  ${knownDebt.length} known ramp-interaction violations in allow-listed site files (not failing the check):`,
        );
        for (const entry of knownDebt) {
            console.warn(
                `- ${path.relative(process.cwd(), entry.file)}:${entry.lineNumber} ${entry.value}`,
            );
        }
    }

    if (violations.length === 0) {
        console.log(
            "✅ No token violations found (hardcoded hex, raw Tailwind palette classes, fixed ramp steps in interaction states, off-scale shadows, raw backdrop blur, half-step spacing).",
        );
        return;
    }

    console.error(
        "❌ Design-token violations detected:",
    );
    for (const violation of violations) {
        console.error(
            `- ${path.relative(process.cwd(), violation.file)}:${violation.lineNumber} ${violation.value} -> ${violation.line}` +
                (violation.hint ? `\n    ↳ ${violation.hint}` : ""),
        );
    }
    process.exit(1);
}

scanForViolations();
