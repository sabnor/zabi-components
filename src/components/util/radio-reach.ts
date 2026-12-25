import { isWebKit } from "./webkit.js";

/**
 * Keeps a group of radios in the Tab order when the checked one is disabled.
 *
 * WebKit lets Tab into a group at its checked radio alone. If that one is
 * disabled it cannot have focus either, and Tab skips the whole group: nobody
 * can choose again by keyboard. While it lasts, that radio is taken out of the
 * group by its name. A disabled radio is not submitted, so a form sends the same.
 * `required` goes with it, since a disabled choice still answers the question.
 *
 * Call it from an effect, when the inputs already show the new state: a radio
 * that gets its name back while it is still checked would uncheck the others.
 */
export function keepRadiosReachable(radios: Iterable<HTMLInputElement | undefined>, name: string, required: boolean): void {
    if (!isWebKit()) return;
    const inputs = [...radios].filter((radio) => radio !== undefined);
    const stuck = inputs.some((radio) => !radio.disabled) ? inputs.find((radio) => radio.checked && radio.disabled) : undefined;
    for (const radio of inputs) {
        const wanted = radio === stuck ? "" : name;
        if (radio.name !== wanted) radio.name = wanted;
        radio.required = required && !stuck;
    }
}
