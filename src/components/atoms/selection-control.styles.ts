/**
 * Layout strings for selection controls. Interaction states live in `app.css`
 * (`.selection-control-label-row-interaction`, etc.) — keep class names in sync.
 */

/** With `app.css`: hover, disabled, `:focus-visible` ring on the row. */
export const SELECTION_CONTROL_LABEL_ROW_INTERACTION =
    "selection-control-label-row-interaction";

/** With `app.css`: `:checked` ring for radio list rows. */
export const SELECTION_CONTROL_OPTION_ROW = "selection-control-option-row";

/**
 * Control + label row; `p-2 -m-2` aligns hit area with text; `group` is not valid inside `@apply`.
 *
 * On a coarse pointer the row is 44px tall and takes that room in the layout
 * (`my-0`): with the negative margin kept, two rows 8px apart overlapped by
 * 8px, and a tap in the overlap went to the lower one.
 */
export const SELECTION_CONTROL_LABEL_ROW_BASE =
    `p-2 -m-2 pointer-coarse:my-0 pointer-coarse:min-h-11 group ${SELECTION_CONTROL_LABEL_ROW_INTERACTION}`.trim();

export const SELECTION_CONTROL_LABEL_ROW = `flex items-center gap-2 ${SELECTION_CONTROL_LABEL_ROW_BASE}`;

/** Radio option row: stacked label/description; `p-2` only (no `-m-2`) so vertical gaps stay even. */
export const RADIO_GROUP_OPTION_LABEL_ROW =
    `flex items-start gap-2 p-2 pointer-coarse:min-h-11 group ${SELECTION_CONTROL_LABEL_ROW_INTERACTION} ${SELECTION_CONTROL_OPTION_ROW}`.trim();

/**
 * Control shell: border/fill/hover/checked/disabled. `group/control` drives inner mark states.
 * The checked fill is the solid brand, the step the primary button also has in a
 * theme from `zabi-theme`; it used to be a step paler (2.8:1 on the page).
 *
 * Settable roles, declared nowhere (read through a fallback, like the Toggle
 * thumb): `--color-control-checked` (fill), `-hover`, `-border`, `-text` (tick and
 * dot), and `--zabi-control-checked-border-width` (2px). The square's corner is
 * `--radius-sm` (4px), so `--radius-*: 0` squares it.
 *
 * The unchecked edge is the only thing that says a control is here, so it is
 * the control boundary (3:1 on every surface, both themes); it was a fixed
 * ramp step, 2.5:1 in light and 1.9 to 2.3:1 in dark.
 *
 * In forced colours every fill is gone, so a ticked box would read as an
 * unticked one. `selection-control-shell` and `selection-control-dot` are the
 * hooks for the rules in `app.css` that draw the ticked state as a system
 * colour pair (`Highlight` / `HighlightText`) and the disabled one in `GrayText`.
 *
 * The pressed dip and the hover fills are for a control that can be used.
 * The row around a disabled input still matches `:active` and `:hover`, so
 * without that a disabled box dipped under a finger and lit up under the
 * mouse. The unchecked ones are limited to `not-has-[:disabled]`; the checked
 * hover is undone by a rule with one more `has-` in it, which outweighs it.
 *
 * `isolate` keeps the `z-10` of the marks (tick, dot, dash, loading ring) inside
 * the shell: without it they were drawn over a later sticky bar.
 */
export const SELECTION_CONTROL_SHELL_STATE =
    "selection-control-shell group/control relative isolate inline-flex shrink-0 items-center justify-center w-5 h-5 transition duration-(--duration-moderate) border-2 not-has-[:disabled]:group-active:scale-95 border-control-border bg-transparent not-has-[:disabled]:group-hover:border-brand-500 not-has-[:disabled]:group-hover:bg-brand-50 has-[:checked]:border-(color:--color-control-checked-border,var(--color-control-checked,var(--color-brand-solid))) has-[:checked]:border-[length:var(--zabi-control-checked-border-width,2px)] has-[:checked]:bg-(color:--color-control-checked,var(--color-brand-solid)) has-[:checked]:group-hover:bg-(color:--color-control-checked-hover,var(--color-control-checked,var(--color-brand-solid-hover))) has-[:checked]:group-hover:border-(color:--color-control-checked-border,var(--color-control-checked-hover,var(--color-control-checked,var(--color-brand-solid-hover)))) has-[:disabled]:has-[:checked]:group-hover:bg-(color:--color-control-checked,var(--color-brand-solid)) has-[:disabled]:has-[:checked]:group-hover:border-(color:--color-control-checked-border,var(--color-control-checked,var(--color-brand-solid))) has-[:disabled]:opacity-50 has-[:disabled]:cursor-not-allowed";

export type SelectionControlShape = "square" | "circle";

export function selectionControlShellClasses(shape: SelectionControlShape): string {
    const rounding = shape === "circle" ? "rounded-full" : "rounded-[min(var(--radius-control),0.25rem)]";
    return `${SELECTION_CONTROL_SHELL_STATE} ${rounding}`.trim();
}

/** Radio circle control; `mt-0.5` aligns with multi-line labels. */
export const RADIO_GROUP_CONTROL_SHELL = `${SELECTION_CONTROL_SHELL_STATE} mt-0.5 rounded-full`.trim();

/**
 * The real input, stretched over the 20px box and transparent, so a press on
 * the box lands on the input itself. It used to be `sr-only`: a 1px box under
 * the ring overlay, where a click aimed at the input (a test's
 * `getByRole("checkbox").check()`, a pointer-driven assistive tool) hit the
 * overlay instead. Everything drawn over it lets the press through.
 *
 * 2px out on each side: the shell's border is outside its padding box.
 *
 * On a coarse pointer it is 44 by 44px, centred on the box (12px further out
 * on each side), so the input itself is the touch target and not only the
 * row around it. The row is 44px tall there, so the inputs of two rows never
 * reach each other. The 44 is in px and the centring is by halves: in rem it
 * grew with the text (88px at 200%, 34px out on each side of a 20px box, and
 * past the screen's edge from a box at the end of a row, Z-128).
 *
 * With nothing after the box in its row (no label, or `controlPosition="end"`), centring would reach
 * 12px past the row's end and scroll the page sideways, so the target ends at
 * the box's end edge and grows toward the start. It stays 44px. A box with a
 * label stays centred: growing toward the start there could cover a neighbour.
 */
export const SELECTION_CONTROL_INPUT =
    "absolute -top-0.5 -left-0.5 m-0 size-5 cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed pointer-coarse:top-1/2 pointer-coarse:left-1/2 pointer-coarse:size-[44px] pointer-coarse:-translate-x-1/2 pointer-coarse:-translate-y-1/2 pointer-coarse:[:is(:last-child,.order-last)>&]:inset-x-auto pointer-coarse:[:is(:last-child,.order-last)>&]:-end-0.5 pointer-coarse:[:is(:last-child,.order-last)>&]:translate-x-0";

/** Full-bleed ring behind the mark (same geometry as SelectionControl inner ring). Lets a press through to the input. */
export function selectionControlRingOverlayClasses(
    shape: SelectionControlShape,
): string {
    const rounding = shape === "circle" ? "rounded-full" : "rounded-[min(var(--radius-control),0.25rem)]";
    return `pointer-events-none absolute inset-0 ${rounding}`.trim();
}

/** Radio row: circle overlay + `pointer-events-none` so clicks hit the input. */
export const RADIO_GROUP_RING_OVERLAY = selectionControlRingOverlayClasses("circle");

/** Checked radio dot (shared with `Radio.svelte`). */
export const RADIO_CHECKED_DOT_CLASSES =
    "selection-control-dot absolute size-2 rounded-full bg-(color:--color-control-checked-text,var(--color-brand-solid-text)) pointer-events-none z-10 opacity-0 group-has-checked/control:opacity-100";
