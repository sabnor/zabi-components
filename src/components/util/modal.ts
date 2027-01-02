/** Public types and pure helpers for `Modal`. */

import { opensAsSheet } from "./dropdown.js";

/**
 * What the user did to close the modal. `swipe` is the drag down of the
 * sheet presentation (`presentation="sheet"`, or `"auto"` on a phone); a
 * dialog never reports it.
 */
export type ModalCloseReason = "escape" | "backdrop" | "close-button" | "swipe";

/**
 * How a Modal is shown: `dialog` (a centred dialog from the `md` breakpoint
 * up), `sheet` (in a BottomSheet), or `auto`: a sheet on a phone, the dialog
 * everywhere else. The same rule Select and Dropdown use for their lists.
 */
export type ModalPresentation = "auto" | "dialog" | "sheet";

/**
 * Whether a Modal asked for as `presentation` opens in a sheet right now: for
 * `auto`, on a touch screen narrower than 640px (`SHEET_MEDIA_QUERY`). Read
 * in the browser as the modal opens; on the server `auto` is never a sheet.
 */
export function modalOpensAsSheet(presentation: ModalPresentation): boolean {
    return opensAsSheet(presentation === "dialog" ? "popover" : presentation);
}
