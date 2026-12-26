/**
 * What Input, Textarea and Select share about the text under a field, and
 * DateField and TimeField through Input. Kept in one place so the four cannot
 * drift: which message shows, in which variant, and what the control is
 * described by.
 */

import type { SemanticVariant } from "../types/variants.js";
import { isDevBuild } from "./app-shell.js";

/**
 * What a field's `error` prop takes: one message, or the list a validation
 * library gives for a field (Superforms' `$errors.email`, Valibot's
 * `flatten().nested.email`, Zod's `fieldErrors.email`).
 *
 * A field shows one message: the first of a list. A person corrects one
 * thing at a time, and the rules after the first often follow from it (an
 * empty email is also not a valid one). An empty list, an empty string and
 * `undefined` are no error.
 */
export type FieldError = string | readonly string[];

/**
 * The one message a field shows for its `error`: the string, or the first
 * text of a list that is not empty. `""` when there is none.
 *
 * Untyped code passes other things: the object a validation library gives
 * for a nested field (`{ _errors: [...] }`), `true`, a number. None of them
 * is a message, so each is no error, and a dev build says what the prop
 * takes. In a list, only the texts count: an object or `undefined` among
 * them is passed over.
 */
export function firstFieldError(error: FieldError | null | undefined): string {
    if (typeof error === "string") return error;
    const given: unknown = error;
    if (Array.isArray(given)) {
        for (const message of given) if (typeof message === "string" && message) return message;
        return "";
    }
    // `false`, `0` and `null` are how untyped code says "no error".
    if (given && isDevBuild()) {
        const kind = given === true ? "true" : typeof given === "object" ? "an object" : `a ${typeof given}`;
        console.warn(
            `[zabi-components] "error" takes a text or a list of texts, and was given ${kind}: no error is shown. For a nested field of a validation library, pass its list of messages (\`errors.field?._errors\`).`,
        );
    }
    return "";
}

/**
 * What a field's `required` prop takes. `true` is the native attribute: the
 * browser holds a form that is not `novalidate` and says so in its own
 * words. `"mark"` only says that the field is required, with the asterisk
 * and `aria-required="true"`, and leaves the checking to the app.
 */
export type FieldRequired = boolean | "mark";

export interface FieldRequiredState {
    /** The field says it is required: the asterisk and `aria-required`. */
    marked: boolean;
    /** The field is checked by the browser, and by the field's own messages: `required={true}` only. */
    enforced: boolean;
}

export function fieldRequiredState(required: FieldRequired | null | undefined): FieldRequiredState {
    return { marked: !!required, enforced: required === true };
}

export interface FieldMessageInput {
    variant?: SemanticVariant;
    message?: string;
    hint?: string;
    error?: FieldError;
}

export interface FieldMessageState {
    /** The variant the control is drawn in: `error` whenever there is an error. */
    variant: SemanticVariant;
    /** The text of the status message: the error, or else `message`. */
    message: string;
    /** Whether the status message is rendered. A `message` without a variant is not. */
    showMessage: boolean;
    /** Whether the hint is rendered. */
    showHint: boolean;
}

/**
 * `error` wins over `variant` and `message`: it sets the error variant and is
 * the message. Without it, `message` shows in a `success`, `warning` or
 * `error` variant, as it always has, and not in `default`: text for a field
 * that is neither is a `hint`.
 */
export function fieldMessageState({
    variant = "default",
    message = "",
    hint = "",
    error: errorGiven = "",
}: FieldMessageInput): FieldMessageState {
    const error = firstFieldError(errorGiven);
    const resolvedVariant: SemanticVariant = error ? "error" : variant;
    const resolvedMessage = error || message;
    return {
        variant: resolvedVariant,
        message: resolvedMessage,
        showMessage: !!resolvedMessage && resolvedVariant !== "default",
        showHint: !!hint,
    };
}

export const fieldHintId = (fieldId: string) => `${fieldId}-hint`;
export const fieldMessageId = (fieldId: string) => `${fieldId}-message`;

/**
 * The ids a control is described by: the caller's own (a FormField around the
 * field, say), then the hint, then the status message. Only ids of elements
 * that are rendered; `undefined` when there are none, so no empty attribute.
 */
export function fieldDescribedBy(
    fieldId: string,
    state: Pick<FieldMessageState, "showMessage" | "showHint">,
    own?: string | null,
): string | undefined {
    return (
        [
            own,
            state.showHint ? fieldHintId(fieldId) : "",
            state.showMessage ? fieldMessageId(fieldId) : "",
        ]
            .filter(Boolean)
            .join(" ") || undefined
    );
}

/** What Textarea's `countText` is given: the characters typed, the limit, and how many are left. */
export interface TextareaCount {
    length: number;
    max: number;
    remaining: number;
}
