/** `onbeforeclose` of BottomSheet, Modal, SlideUp and Drawer: the app may refuse a close the user asked for. */

import { tick } from "svelte";

import { isTopOverlay } from "./focus-utils.js";

/** Hands an error to the page's own error handling, as if nothing had caught it. */
export function reportUncaught(error: unknown): void {
    if (typeof reportError === "function") reportError(error);
    else console.error(error);
}

export interface CloseRequest<Detail> {
    /** The app's `onbeforeclose`. Without one the overlay closes. */
    handler: ((detail: Detail) => unknown) | undefined;
    detail: Detail;
    /** The panel of the overlay. */
    panel: HTMLElement | undefined;
    /** Whether the overlay is open now: the app may close it itself while it is being asked. */
    isOpen: () => boolean;
    close: () => void;
}

/**
 * Asks the app before an overlay closes itself. One per overlay.
 *
 * Without a handler, or with an answer that is not a promise, the overlay
 * closes in the same task as before. Only `false` refuses; a handler that
 * throws or rejects is reported and refuses, as in SortableList's `onreorder`.
 * While an answer is awaited, other requests are dropped.
 *
 * Call `forget` when the overlay has closed: an answer that arrives later
 * belongs to that opening, not to the next one.
 */
export function createCloseGate() {
    let asking: object | null = null;

    function request<Detail>({ handler, detail, panel, isOpen, close }: CloseRequest<Detail>): void {
        if (asking) return;
        if (!handler) {
            close();
            return;
        }
        // A press on the backdrop has dropped focus on `<body>`. Back inside
        // before the app is asked: a dialog it opens then returns focus here.
        const active = document.activeElement;
        if (panel && (!active || active === document.body) && isTopOverlay(panel)) {
            panel.focus({ preventScroll: true });
        }

        const question = (asking = {});
        const conclude = (answer: unknown) => {
            if (asking !== question) return;
            asking = null;
            if (answer !== false && isOpen()) close();
        };
        const failed = (error: unknown) => {
            reportUncaught(error);
            return false;
        };

        let answer: unknown;
        try {
            answer = handler(detail);
        } catch (error) {
            answer = failed(error);
        }
        // Any thenable counts, not only a real Promise.
        if (typeof (answer as PromiseLike<unknown> | null | undefined)?.then !== "function") {
            conclude(answer);
            return;
        }
        void Promise.resolve(answer)
            .catch(failed)
            .then(async (settled) => {
                // The dialog that gave the answer leaves first, and focus goes on from here.
                await tick();
                conclude(settled);
            });
    }

    return {
        request,
        forget() {
            asking = null;
        },
    };
}
