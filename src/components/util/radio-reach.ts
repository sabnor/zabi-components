import { isWebKit } from "./webkit.js";

/**
 * While no radio that can have focus is checked, Chromium remembers the one of
 * the group that had it last, and lets Tab go to that one alone: if it is
 * disabled by now, or not the Tab stop, Tab skips the group. A radio that
 * leaves the group and comes back, by its name, is forgotten.
 */
function forgetFocus(radio: HTMLInputElement): void {
    const { name } = radio;
    if (!name) return;
    radio.name = "";
    radio.name = name;
}

/**
 * Keeps a group of radios in the Tab order when the checked one, or the one
 * that had focus last, is disabled. `radios` are those of the group, each with
 * the `tabIndex` it is to have.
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
    const inputs = [...radios].filter((radio) => radio !== undefined);
    for (const radio of inputs) if (radio.disabled || radio.tabIndex !== 0) forgetFocus(radio);
    if (!isWebKit()) return;
    const stuck = inputs.some((radio) => !radio.disabled) ? inputs.find((radio) => radio.checked && radio.disabled) : undefined;
    for (const radio of inputs) {
        const wanted = radio === stuck ? "" : name;
        if (radio.name !== wanted) radio.name = wanted;
        radio.required = required && !stuck;
    }
}

/**
 * The same for one radio that knows nothing of the others: call it from an
 * effect while the radio is disabled. The returned function puts the group
 * back together, and is the effect's cleanup.
 */
export function leaveRadioGroup(input: HTMLInputElement): () => void {
    const { name } = input;
    forgetFocus(input);
    if (!isWebKit() || !name || !input.checked) return () => {};
    const required: HTMLInputElement[] = [];
    const release = () => {
        for (const radio of document.querySelectorAll<HTMLInputElement>('input[type="radio"]:required')) {
            if (radio === input || radio.name !== name || radio.form !== input.form) continue;
            radio.required = false;
            required.push(radio);
        }
    };
    release();
    // An option may come, or become required, while this one is out of the group.
    const added = new MutationObserver(release);
    added.observe(document, { subtree: true, childList: true, attributeFilter: ["required"] });
    input.name = "";

    const back = () => {
        document.removeEventListener("change", onchange, true);
        added.disconnect();
        for (const radio of required.splice(0)) radio.required = true;
        if (input.name === "") input.name = name;
    };
    // Another was chosen: the browser unchecks this one only while it is in the group.
    const onchange = ({ target }: Event) => {
        if (!(target instanceof HTMLInputElement) || !target.checked) return;
        if (target.type !== "radio" || target.name !== name || target.form !== input.form) return;
        input.checked = false;
        back();
    };
    document.addEventListener("change", onchange, true);
    return back;
}
