/** Types and pure helpers for `Stepper`. Kept out of the component so they can be tested without a DOM. */

/** One step: a label, and optionally a line under it. A plain string is a step with only a label. */
export interface StepperStep {
    label: string;
    /** A short line under the label in the full layout, and under the current step's name in the compact one. */
    description?: string;
    /**
     * Makes the step a link to this address while it is completed or current:
     * for a flow whose steps are pages. An upcoming step is plain text
     * whatever it has. The link only goes there: it does not change `current`
     * or call `onstepchange`, since the page it leads to says where it is. On
     * the current step the link has `aria-current="step"`.
     */
    href?: string;
}

/** A step as the `steps` prop takes it. */
export type StepperItem = string | StepperStep;

/** Where a step is in the flow. */
export type StepperStepState = "completed" | "current" | "upcoming";

export type StepperLayout = "auto" | "full" | "compact";

export type StepperOrientation = "horizontal" | "vertical";

/**
 * Every built-in string. Pass a partial object to `strings` to translate.
 * `step` is counted from 1 in all of them.
 */
export interface StepperStrings {
    /** The visible start of the compact line: "Step 2 of 3". */
    position: (step: number, total: number) => string;
    /**
     * What a screen reader reads for a step, and the name of its button when
     * the step is one: "Step 1 of 3: Details, completed".
     */
    stepLabel: (step: number, total: number, label: string, state: StepperStepState) => string;
    /** Read out, politely, when the current step changes: "Step 2 of 3: Ratings". */
    announcement: (step: number, total: number, label: string) => string;
}

const STATE_WORDS: Record<StepperStepState, string> = {
    completed: "completed",
    current: "current",
    upcoming: "upcoming",
};

export const STEPPER_STRINGS: StepperStrings = {
    position: (step, total) => `Step ${step} of ${total}`,
    stepLabel: (step, total, label, state) =>
        `Step ${step} of ${total}: ${label}, ${STATE_WORDS[state]}`,
    announcement: (step, total, label) => `Step ${step} of ${total}: ${label}`,
};

/** Strings and objects alike, as objects. */
export function normalizeSteps(steps: readonly StepperItem[] | null | undefined): StepperStep[] {
    return (steps ?? []).map((step) => (typeof step === "string" ? { label: step } : step));
}

/**
 * The index of the step that is shown as current: `current` as a whole number
 * held within the steps. Below the first step it is the first, past the last
 * it is the last, and something that is not a number is the first. `-1` when
 * there are no steps.
 */
export function clampStep(current: number | null | undefined, total: number): number {
    if (total <= 0) return -1;
    if (current === null || current === undefined || Number.isNaN(current)) return 0;
    if (current === Infinity) return total - 1;
    if (current === -Infinity) return 0;
    return Math.max(0, Math.min(total - 1, Math.trunc(current)));
}

/** The state of the step at `index` when the step at `current` is the current one. */
export function stepState(index: number, current: number): StepperStepState {
    if (index < current) return "completed";
    return index === current ? "current" : "upcoming";
}

/** The text and the marker of each `size`, in rem. */
const FULL_METRICS = {
    sm: { text: 0.75, marker: 1.5 },
    md: { text: 0.875, marker: 2 },
    lg: { text: 1, marker: 2.5 },
} as const;

/**
 * What one character is wide, in em: a little more than the system fonts
 * draw Swedish and English labels in (0.45 to 0.57em, the current step's
 * semibold included). Too wide only makes `auto` compact a little sooner;
 * too narrow breaks a word.
 */
const CHARACTER_EM = 0.6;

/**
 * The least width, in rem, at which the full layout draws these steps
 * without breaking a word inside. Worked out from the text, not measured,
 * so it is the same on the server and in the browser and `layout="auto"`
 * never changes layout as the page hydrates. Never under 30rem, where
 * `auto` has always turned full.
 *
 * Each step asks for its marker, its label on one line and its connector;
 * when they do not fit, each gives up the same share of what it asked for.
 * A step whose longest word is most of its label reaches that word first,
 * so the width is the one at which the most cramped step still holds it.
 */
export function stepperFullWidth(steps: readonly StepperStep[], size: "sm" | "md" | "lg" = "md"): number {
    const { text, marker } = FULL_METRICS[size] ?? FULL_METRICS.md;
    /** 8px between a marker and its label; a connector's least length and its margins, 16px and 16px. */
    const GAP = 0.5;
    const CONNECTOR = 2;
    /** A description is 0.75rem at every size. */
    const DESCRIPTION = 0.75;
    const length = (line: string) => [...line].length;
    const longestWord = (line: string) => Math.max(0, ...line.split(/\s+/).map(length));
    let asked = 0;
    const parts = steps.map((step, index) => {
        const fixed = marker + GAP + (index < steps.length - 1 ? CONNECTOR : 0);
        const description = step.description ?? "";
        const line = Math.max(length(step.label) * text, length(description) * DESCRIPTION) * CHARACTER_EM;
        const word = Math.max(longestWord(step.label) * text, longestWord(description) * DESCRIPTION) * CHARACTER_EM;
        asked += fixed + line;
        return { fixed, line, word };
    });
    let width = 30;
    let least = 0;
    for (const { fixed, line, word } of parts) {
        least += fixed + word;
        width = Math.max(width, (asked * (fixed + word)) / (fixed + line));
    }
    // To a quarter rem: a new character does not move the switch by a hair.
    return Math.ceil(Math.max(width, least) * 4) / 4;
}
