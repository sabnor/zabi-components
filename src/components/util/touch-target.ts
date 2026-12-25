/**
 * Touch targets: 44 by 44px on a coarse pointer, nothing changed on a fine one
 * unless the app asks for it: under `data-touch-targets="always"` the
 * `pointer-coarse` variant applies with a mouse too (`src/app.css`), so both
 * ways below work there as they do on a touch screen.
 *
 * There are two ways to get there, and which one a control takes depends on
 * what stands beside it.
 *
 * 1. The control itself grows: `pointer-coarse:min-h-11` (and `min-w-11` for a
 *    square one), written where the size is. Button, IconButton, Input and
 *    Select do this at `sm` and `md`, so a row of them still lines up; so does
 *    any control that has a neighbour close by (the handle and the move
 *    buttons of a SortableList row). `scripts/check-control-geometry.js` holds
 *    the shared controls to it.
 *
 * 2. The control keeps its size and an invisible layer around it takes the
 *    touch: `TOUCH_HIT_AREA` below. Only for a control that stands alone, with
 *    nothing pressable within about 10px: a close button in the corner of an
 *    Alert or in the header of a Modal, the switch of a Toggle. The layer
 *    reaches past the visible box, so beside another control it would cover
 *    that control's edge and a tap there would fire the wrong one. An `xs`
 *    IconButton had such a layer and lost it for that reason. A Toggle is
 *    stacked in settings lists, so its row is 44px tall on a coarse pointer:
 *    the layer of one switch then never reaches the switch above or below.
 */

/**
 * An invisible hit area of at least 44 by 44px, centred on the element, on a
 * coarse pointer only. The element must be positioned (`relative`, `absolute`
 * or `fixed`; `pointer-coarse:relative` where it was not positioned before, so
 * a fine pointer sees no change) and must not clip its overflow.
 */
export const TOUCH_HIT_AREA =
    "pointer-coarse:before:absolute pointer-coarse:before:top-1/2 pointer-coarse:before:left-1/2 pointer-coarse:before:size-full pointer-coarse:before:min-h-11 pointer-coarse:before:min-w-11 pointer-coarse:before:-translate-x-1/2 pointer-coarse:before:-translate-y-1/2 pointer-coarse:before:content-['']";

const TOUCH_TARGETS_ATTRIBUTE = "data-touch-targets";

/**
 * For a node about to be moved out of its place in the page (to `<body>`):
 * when `data-touch-targets` is on a part of the page around it and not on
 * where it goes, writes the attribute on the node, so its controls keep the
 * size of the part it was opened from. Returns what takes it off again. Call
 * it before the move.
 */
export function carryTouchTargets(node: HTMLElement, destination: HTMLElement): () => void {
    const value = node.closest(`[${TOUCH_TARGETS_ATTRIBUTE}]`)?.getAttribute(TOUCH_TARGETS_ATTRIBUTE);
    if (value == null || node.hasAttribute(TOUCH_TARGETS_ATTRIBUTE)) return () => {};
    if (destination.closest(`[${TOUCH_TARGETS_ATTRIBUTE}]`)) return () => {};
    node.setAttribute(TOUCH_TARGETS_ATTRIBUTE, value);
    return () => node.removeAttribute(TOUCH_TARGETS_ATTRIBUTE);
}
