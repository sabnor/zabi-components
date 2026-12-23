/**
 * Moves focus to the first field inside `root` that shows an error, for a
 * form that is validated by the app: call it after a failed submit, once the
 * messages are in the page (after `tick()`).
 *
 * ```ts
 * errors = validate(values);
 * await tick();
 * focusFirstInvalid(form);
 * ```
 *
 * "First" is document order. A field marks its error in one of three ways,
 * and all three are found:
 *
 * - the control itself has `aria-invalid="true"` (Input, Textarea, Select,
 *   Combobox, MultiSelect, NumberField, CodeField, Checkbox, Toggle,
 *   FileUpload, the date, time and month fields): the control takes focus;
 * - the control has `data-invalid="true"`, where its role takes no
 *   `aria-invalid` (a PickerField that is a plain button or a link, a
 *   Radio): the control takes focus;
 * - an element around the controls is marked, which cannot take focus
 *   itself (RadioGroup, SegmentedControl, Rating and a radio ChipGroup by
 *   `aria-invalid` on the `radiogroup`, CheckboxGroup and a checkbox
 *   ChipGroup by `data-invalid`): the chosen radio in it takes focus, or
 *   else its first control that can.
 *
 * A field of the app's own is found the same way, by either attribute.
 *
 * Skipped: a disabled control, and one that is not shown (`hidden`,
 * `inert`, `aria-hidden="true"`, `display: none`, or inside such an
 * element), as the field of a closed panel is. The next marked field is
 * tried.
 *
 * The page is scrolled so that the field is in the middle of its scrolling
 * box, where a sticky header or the keyboard of a phone does not cover it:
 * smoothly, or at once where the person has asked for less motion (at once
 * also on a page whose own CSS says `scroll-behavior: smooth`).
 *
 * The field shows its focus ring, also when the submit was pressed with a
 * mouse or a finger. A browser shows the ring of a text field whenever it
 * has focus, and of any other control (a Select, a checkbox, a segment) only
 * when the person is using the keyboard: after a press on Submit that field
 * had focus and nothing to show for it. So focus is given with
 * `focusVisible: true`, which Chromium and Firefox take. Where the browser
 * still does not match `:focus-visible`, the control gets
 * `data-zabi-focus-visible` until focus leaves it, and one rule of the
 * library's CSS draws a ring for it: on the control, or on the `<label>`
 * around a control that is not itself drawn (a tick box, a star, a segment).
 *
 * Returns whether a field took focus. `false` on the server.
 */
export function focusFirstInvalid(root: HTMLElement): boolean {
    if (typeof document === "undefined" || !root) return false;
    const marked = [...(root.matches(INVALID) ? [root] : []), ...root.querySelectorAll<HTMLElement>(INVALID)];
    for (const element of marked) {
        const target = focusTarget(element);
        if (!target) continue;
        target.focus({ preventScroll: true, focusVisible: true });
        // A root that is not in the document, or a control the browser will not focus.
        if (document.activeElement !== target) continue;
        showRing(target);
        // Not in jsdom. "instant", not "auto": "auto" follows the page's own `scroll-behavior`.
        target.scrollIntoView?.({ block: "center", inline: "nearest", behavior: reducedMotion() ? "instant" : "smooth" });
        return true;
    }
    return false;
}

const INVALID = '[aria-invalid="true"], [data-invalid="true"]';

/** On the control `focusFirstInvalid` gave focus to, where the browser shows no ring for it. See src/app.css. */
const RING_MARK = "data-zabi-focus-visible";

/** Marks the focused control when the browser does not match `:focus-visible` on it, until it loses focus. */
function showRing(target: HTMLElement): void {
    let shown = false;
    try {
        shown = target.matches(":focus-visible");
    } catch {
        // An engine that does not know the selector shows no ring by it either.
    }
    if (shown || target.hasAttribute(RING_MARK)) return;
    target.setAttribute(RING_MARK, "");
    target.addEventListener("blur", () => target.removeAttribute(RING_MARK), { once: true });
}

/** What can take focus. `tabindex="-1"` counts: it is how a roving group holds its other items. */
const CONTROL = 'input:not([type="hidden"]), select, textarea, button, a[href], [tabindex], [contenteditable]:not([contenteditable="false"])';

const HIDDEN = '[hidden], [inert], [aria-hidden="true"]';

function reducedMotion(): boolean {
    return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function usable(element: HTMLElement): boolean {
    if (element.matches(":disabled") || element.getAttribute("aria-disabled") === "true") return false;
    if (element.closest(HIDDEN)) return false;
    // `display: none` and `content-visibility: hidden`, on it or around it. Not in jsdom, nor in older engines.
    if (typeof element.checkVisibility === "function" && !element.checkVisibility()) return false;
    return true;
}

/** The element that takes focus for a marked one: itself when it is a control, or else a control inside it. */
function focusTarget(marked: HTMLElement): HTMLElement | null {
    if (marked.matches(CONTROL)) return usable(marked) ? marked : null;
    if (marked.closest(HIDDEN)) return null;
    const inside = [...marked.querySelectorAll<HTMLElement>(CONTROL)].filter(usable);
    // The chosen radio is the group's Tab stop.
    const chosen = inside.find(
        (control) => (control instanceof HTMLInputElement && control.type === "radio" && control.checked) || (control.getAttribute("role") === "radio" && control.getAttribute("aria-checked") === "true"),
    );
    return chosen ?? inside[0] ?? null;
}
