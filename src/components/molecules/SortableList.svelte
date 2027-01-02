<script lang="ts" generics="T">
    import { asksForReducedMotion } from "../util/motion.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import { flushSync, tick, untrack, type Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import ChevronDown from "@lucide/svelte/icons/chevron-down";
    import ChevronUp from "@lucide/svelte/icons/chevron-up";
    import GripVertical from "@lucide/svelte/icons/grip-vertical";
    import type { SizeVariant } from "../types/variants.js";
    import { cn } from "../util/cn.js";
    import { repeatPressGuard } from "../util/double-press.js";
    import { generateId } from "../util/ssr-safe.js";
    import {
        SORTABLE_LIST_STRINGS,
        dropIndex,
        moveItem,
        sortableControlSize,
        undoMove,
        type SortableListAnnouncement,
        type SortableListReorderDetail,
        type SortableListRow,
        type SortableListStrings,
        type SortableSlot,
    } from "../util/sortable-list.js";

    /** Other attributes (`id`, `data-*`, ...) land on the host `<div>`; the two ARIA names go to the `<ul>`. */
    type Props = Omit<
        HTMLAttributes<HTMLDivElement>,
        "class" | "aria-label" | "aria-labelledby"
    > & {
        /** Extra classes for the host element. */
        class?: string;
        /** Extra classes for the `<ul>`, for example a different gap. */
        listClass?: string;
        /** The items, in order; supports `bind:items`. */
        items: T[];
        /** Stable identity of an item. Rows are keyed by it. */
        getKey: (item: T) => string | number;
        /** Name of an item, used in the button names and the announcements. */
        getLabel: (item: T) => string;
        /** Content of one row. The second argument carries the row state and its controls. */
        item: Snippet<[T, SortableListRow]>;
        /**
         * Called once per move (each arrow-key step is a move), after `items`
         * has the new order. Return `false` to refuse the move: the previous
         * order comes back and a screen reader is told that the move was not
         * saved. Return a promise to answer later: the row is busy and the
         * list takes no other move until it settles, and only then is the
         * move announced. A promise that resolves to `false` or rejects
         * refuses the move; any other value accepts it. An error goes to the
         * global error handler. Items added or removed in the meantime
         * stay so, and an order you have set yourself is left as it is. Only
         * `false` refuses: map a result object with an error in it to `false`.
         * If you have already set `items` to the order your server has, do
         * not return `false`: that order can be the one the move gave, and
         * would be taken back.
         */
        onreorder?: (detail: SortableListReorderDetail<T>) => unknown;
        /**
         * `auto` lays out handle, content and move buttons in a row. `manual`
         * renders only your snippet, which places `row.handle` (and
         * `row.moveButtons` if wanted) itself, for example in a card header.
         * Put them beside a header toggle, never inside another `<button>`
         * or link: a button inside a button is invalid and unreachable. A
         * click on either does not bubble, so a clickable (non-button) header
         * around them is not toggled by it.
         */
        controls?: "auto" | "manual";
        /**
         * Show the move up / move down buttons when `controls="auto"`. A screen
         * reader in browse mode does not pass arrow keys to the handle, so
         * hiding them removes that way of reordering.
         *
         * A move puts the neighbour's button where the pressed one was. A
         * press there within half a second of the last one is taken for the
         * second half of a double tap and does nothing: it would undo the
         * move. The moved row's own buttons, the other rows and the keyboard
         * work at once.
         */
        showMoveButtons?: boolean;
        /**
         * Size of the handle and the move buttons, on the scale of Button and
         * IconButton: `sm` is 32px, `md` 40px and `lg` 48px. On a touch
         * screen `sm` and `md` are 44px. Default `sm`. On the narrowest
         * screens with large text, `md` and `lg` leave no room for the row's
         * content.
         */
        controlSize?: SizeVariant;
        /**
         * Disables every handle and move button, for a reader who may not
         * reorder. A drag under way is cancelled. Focus on one of them is lost: use `unavailable` for a moment.
         */
        disabled?: boolean;
        /**
         * Holds the whole list for a moment, for example while the app saves:
         * no move starts, by drag, key, button or `row.moveTo`, and every row
         * is `held`. As on Button, the handles and move buttons are
         * `aria-disabled`: they keep focus and stay Tab stops, where `disabled`
         * would drop both. A drag that is under way is cancelled, and
         * announced as cancelled. While `onreorder`'s own promise runs the
         * list holds itself. `disabled` wins over this.
         */
        unavailable?: boolean;
        /**
         * Disables one item's own controls. Other items can still move past it,
         * so its index can change; it is not pinned in place.
         */
        isItemDisabled?: (item: T) => boolean;
        /** Overrides for the built-in strings. */
        strings?: Partial<SortableListStrings>;
        "aria-label"?: string;
        "aria-labelledby"?: string;
    };

    let {
        class: className = "",
        listClass = "",
        items = $bindable(),
        getKey,
        getLabel,
        item,
        onreorder,
        controls = "auto",
        showMoveButtons = true,
        controlSize = "sm",
        disabled = false,
        unavailable = false,
        isItemDisabled,
        strings,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        ...restProps
    }: Props = $props();

    /** Pointer travel before a press on the handle becomes a drag. */
    const DRAG_THRESHOLD = 4;
    /** Distance from the scroll container's edge at which a drag starts scrolling it. */
    const SCROLL_EDGE = 48;
    const SCROLL_STEP = 12;
    const SETTLE_MS = 160;
    const NBSP = String.fromCharCode(160);

    const descriptionId = generateId("sortable-list-help");
    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("sortableList");
    const text = $derived(mergeStrings(SORTABLE_LIST_STRINGS, provided(), strings));

    let listElement: HTMLUListElement | undefined = $state();
    let announcement = $state("");
    /** Key of the row whose move waits for an answer from `onreorder`. No other move starts until then. */
    let pendingKey = $state<string | number | null>(null);
    /** No move can start: the app says so, or one is waiting for its answer. */
    const held = $derived(unavailable || pendingKey !== null);
    let destroyed = false;
    /** The slides of the last move or cancelled drag. */
    let slides: Animation[] = [];
    /** The move button on which the Enter that is down was pressed. */
    let enterTarget: EventTarget | null = null;
    /**
     * The one press that a double press on a move button would add by mistake:
     * the same button of the row that has just taken the moved row's place. It
     * takes the move back, so nothing but an undo is held off, and the moved
     * row's own buttons and every key still undo at once. For as long as the
     * moved row still slides from under the finger, the press hits that row.
     */
    let swap: {
        /** The row that took the place, and the one that was moved. */
        key: string | number;
        moved: string | number;
        direction: -1 | 1;
        isRepeat: (event: MouseEvent) => boolean;
    } | null = null;

    /**
     * A pointer drag in progress. The DOM order does not change until the
     * drop: rows are only translated. That keeps pointer capture and focus on
     * the handle (moving a node releases both) and makes Escape trivial,
     * because `items` has not been touched yet.
     */
    let drag = $state<{
        key: string | number;
        from: number;
        to: number;
        /** How far the dragged row is translated, in px. */
        offset: number;
        /** How far a row steps aside: the dragged row's height plus the gap. */
        shift: number;
        /** False until the pointer has travelled past the threshold. */
        active: boolean;
    } | null>(null);

    /** Bookkeeping for the drag that nothing renders from. */
    let session: {
        pointerId: number;
        handle: HTMLElement;
        /** The dragged item's label, kept in case the item is gone by the time it is announced. */
        label: string;
        /** Key order at drag start. The measured slots only describe this order. */
        keys: (string | number)[];
        slots: SortableSlot[];
        /** Pointer position relative to the list's top edge at drag start. */
        grab: number;
        clientY: number;
        scroller: HTMLElement | null;
        frame: number | undefined;
    } | null = null;

    function isDisabled(entry: T): boolean {
        return disabled || !!isItemDisabled?.(entry);
    }

    function indexOf(entry: T): number {
        const key = getKey(entry);
        return items.findIndex((candidate) => getKey(candidate) === key);
    }

    function rowElements(): HTMLElement[] {
        return listElement ? (Array.from(listElement.children) as HTMLElement[]) : [];
    }

    function announce(message: string) {
        // A live region stays silent when its text does not change, so moving
        // an item there and back would announce only the first move.
        announcement = message === announcement ? message + NBSP : message;
    }

    /** Says where an item is now. Nothing is said about an item the parent has taken out. */
    function announceItem(
        say: (detail: SortableListAnnouncement) => string,
        key: string | number,
        label: string,
    ) {
        const index = items.findIndex((entry) => getKey(entry) === key);
        if (index === -1) return;
        announce(say({ label, position: index + 1, total: items.length }));
    }

    function rowTops(): Map<HTMLElement, number> {
        return new Map(
            rowElements().map((row) => [row, row.getBoundingClientRect().top]),
        );
    }

    /** Slides each row from where it was painted to where the new order puts it. */
    function settle(before: Map<HTMLElement, number>) {
        slides = [];
        if (asksForReducedMotion()) return;
        for (const [row, top] of before) {
            if (!row.isConnected || typeof row.animate !== "function") continue;
            const delta = top - row.getBoundingClientRect().top;
            if (Math.abs(delta) < 1) continue;
            slides.push(
                row.animate(
                    [
                        { transform: `translateY(${delta}px)` },
                        { transform: "translateY(0)" },
                    ],
                    { duration: SETTLE_MS, easing: "ease-out" },
                ),
            );
        }
    }

    /** Puts every row in its place now, so that it is measured there. */
    function finishSlides() {
        // An app's tests may stand in for `animate` with something that gives nothing back.
        for (const slide of slides) slide?.finish?.();
        slides = [];
    }

    function rowOf(target: Element | null | undefined): HTMLElement | undefined {
        return target ? rowElements().find((row) => row.contains(target)) : undefined;
    }

    /** The control inside a row that has focus, if any. */
    function focusedControl(): HTMLElement | undefined {
        const active = document.activeElement;
        return rowOf(active) ? (active as HTMLElement) : undefined;
    }

    /**
     * Where focus belongs after a move. Read before the DOM changes: the
     * control may be gone afterwards, and with it the way to its row.
     */
    function rememberFocus(target: HTMLElement | undefined) {
        const row = rowOf(target);
        if (!target || !row) return undefined;
        // An item of a menu in the row leaves as its menu closes; focus then
        // belongs to what opened the menu.
        const opener = Array.from(row.querySelectorAll<HTMLElement>("[aria-controls]")).find(
            (control) =>
                document
                    .getElementById(control.getAttribute("aria-controls") ?? "")
                    ?.contains(target),
        );
        return { target, row, opener };
    }

    /**
     * Reordering moves DOM nodes, and a moved node loses focus. Gives the
     * control that took focus in place of the one that had it, if one did.
     */
    function restoreFocus(remembered: ReturnType<typeof rememberFocus>): HTMLElement | undefined {
        if (!remembered) return;
        const { target, row, opener } = remembered;
        const active = document.activeElement;
        const lost = !active || active === document.body || active === target;
        // The app's own control: when it has moved focus itself (a menu that
        // closes gives it back to its button), that stands.
        if (!lost && !target.matches("[data-sortable-handle], [data-sortable-move]")) return;
        if (target.isConnected && !(target as HTMLButtonElement).disabled) {
            if (active !== target) target.focus();
            return;
        }
        // A move button that has reached an end is now disabled; its
        // neighbour keeps focus on the same row.
        const neighbour = target.hasAttribute("data-sortable-move")
            ? target.parentElement?.querySelector<HTMLElement>("button:not([disabled])")
            : undefined;
        if (neighbour) {
            neighbour.focus();
            return neighbour;
        }
        // A button of the app's own that called `moveTo` may be disabled or
        // gone in the new place. The handle takes over.
        if (opener?.isConnected) opener.focus();
        if (opener && document.activeElement === opener) return;
        const handle = row.querySelector<HTMLElement>("[data-sortable-handle]:not([disabled])");
        handle?.focus();
        return handle ?? undefined;
    }

    /**
     * A refused move is back where it was, and the control pressed can be used
     * again. Left on the stand-in, a second press would move the item the
     * other way. Focus that has gone anywhere else stays there.
     */
    function returnFromStandIn(
        remembered: ReturnType<typeof rememberFocus>,
        standIn: HTMLElement | undefined,
    ) {
        const target = remembered?.target;
        if (!standIn || document.activeElement !== standIn) return;
        if (target?.isConnected && !(target as HTMLButtonElement).disabled) target.focus();
    }

    /** Never swallowed: reported like any other uncaught error. */
    function report(error: unknown) {
        if (typeof reportError === "function") reportError(error);
        else console.error(error);
    }

    function sameKeys(keys: (string | number)[]): boolean {
        return (
            keys.length === items.length &&
            items.every((entry, index) => getKey(entry) === keys[index])
        );
    }

    /**
     * Undoes a refused move. The items are the current ones, so an edit, an
     * added or a removed item from while the answer was awaited is kept; an
     * order the parent has set itself stands.
     */
    function putBack(previous: (string | number)[], moved: (string | number)[], key: string | number) {
        const order = undoMove(items.map(getKey), previous, moved, key);
        if (!order) return;
        const byKey = new Map(items.map((entry) => [getKey(entry), entry]));
        items = order.map((entry) => byKey.get(entry) as T);
    }

    async function move(from: number, to: number, focusTarget: HTMLElement | undefined = undefined) {
        const target = Math.max(0, Math.min(items.length - 1, to));
        const entry = items[from];
        if (held || entry === undefined || target === from) return;

        const key = getKey(entry);
        const label = getLabel(entry);
        const previous = items.map(getKey);
        const before = rowTops();
        const remembered = rememberFocus(focusTarget);
        const next = moveItem(items, from, target);
        const moved = next.map(getKey);
        items = next;
        // The row is in its new place, with focus back on its control, before
        // the app hears of it: a dialog it opens to ask about the move then
        // knows where to give focus back to.
        flushSync();
        const standIn = restoreFocus(remembered);
        pendingKey = key;

        /** Ends the move with the answer to it. */
        const conclude = (answer: unknown) => {
            pendingKey = null;
            if (answer === false) {
                putBack(previous, moved, key);
                swap = null;
            }
            announceItem(answer === false ? text.refused : text.moved, key, label);
        };

        let answer: unknown;
        try {
            answer = onreorder?.({ item: entry, from, to: target, items: next });
        } catch (error) {
            report(error);
            answer = false;
        }
        // Any thenable: a query builder that is not a real Promise counts too.
        const waits =
            typeof (answer as PromiseLike<unknown> | null | undefined)?.then === "function";
        // The rejection is handled from the start, not after the tick below.
        const later = waits
            ? Promise.resolve(answer).catch((error: unknown) => {
                  report(error);
                  return false;
              })
            : undefined;
        if (!later) conclude(answer);

        await tick();
        settle(before);
        // Lost again only when the row was put back at once.
        if (!document.activeElement || document.activeElement === document.body) restoreFocus(remembered);
        if (!later) {
            if (answer === false) returnFromStandIn(remembered, standIn);
            return;
        }

        answer = await later;
        if (destroyed) {
            // The list has left the page (its dialog closed, say), but a
            // bound order lives on in the parent and must not keep a move
            // that was refused.
            if (answer !== false) return;
            try {
                putBack(previous, moved, key);
            } catch {
                // What `items` was bound to is gone as well.
            }
            return;
        }
        // Focus may be anywhere by now. Only a control in the list can lose
        // it to the move back; focus outside the list is left alone.
        const focused = rememberFocus(focusedControl());
        const placed = rowTops();
        conclude(answer);
        if (answer !== false) return;
        await tick();
        settle(placed);
        restoreFocus(focused);
        returnFromStandIn(remembered, standIn);
    }

    /** `row.moveTo`: a move asked for by the app's own control in the row. */
    function moveTo(entry: T, to: number) {
        if (drag || isDisabled(entry) || Number.isNaN(to)) return;
        void move(indexOf(entry), Math.trunc(to), focusedControl());
    }

    function handleKeydown(event: KeyboardEvent, entry: T) {
        if (drag || event.altKey || event.ctrlKey || event.metaKey) return;
        const index = indexOf(entry);
        let to: number;
        if (event.key === "ArrowUp") to = index - 1;
        else if (event.key === "ArrowDown") to = index + 1;
        else if (event.key === "Home") to = 0;
        else if (event.key === "End") to = items.length - 1;
        else return;

        // Also keeps the arrow keys from scrolling the page under the handle.
        event.preventDefault();
        if (held || isDisabled(entry) || index === -1 || items.length < 2) return;

        const last = items.length - 1;
        if (Math.max(0, Math.min(last, to)) === index) {
            // A key that does nothing and says nothing reads as a broken control.
            const detail = {
                label: getLabel(entry),
                position: index + 1,
                total: items.length,
            };
            announce(index === 0 ? text.atStart(detail) : text.atEnd(detail));
            return;
        }
        void move(index, to, event.currentTarget as HTMLElement);
    }

    /**
     * Neither control lets its click bubble. The handle has no click action,
     * and a move button's action is the move; in a clickable card header
     * (`controls="manual"`) a bubbling click, including the one Enter and
     * Space produce, would also toggle the card. `onreorder` is the way to
     * observe a move.
     */
    function handleHandleClick(event: MouseEvent) {
        event.stopPropagation();
    }

    function handleMoveClick(event: MouseEvent, entry: T, direction: -1 | 1) {
        event.stopPropagation();
        if (isDisabled(entry) || isSecondPress(event, entry, direction)) return;
        const index = indexOf(entry);
        const neighbour = items[index + direction];
        if (!held && neighbour !== undefined) {
            const isRepeat = repeatPressGuard(event);
            swap = isRepeat ? { key: getKey(neighbour), moved: getKey(entry), direction, isRepeat } : null;
        }
        void move(index, index + direction, event.currentTarget as HTMLElement);
    }

    function isSecondPress(event: MouseEvent, entry: T, direction: -1 | 1): boolean {
        if (!swap || swap.direction !== direction) return false;
        const key = getKey(entry);
        if (key === swap.key) return swap.isRepeat(event);
        if (key !== swap.moved || !slides.length || !swap.isRepeat(event)) return false;
        // The row's own button. In its place it is under the pointer only if
        // that has followed it, and then the press is meant.
        finishSlides();
        const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
        return event.clientY < box.top || event.clientY > box.bottom;
    }

    /**
     * Enter that is held down presses again and again. When a move button
     * reaches an end, focus goes to the row's other one, and the same press
     * would take the row all the way back.
     */
    function handleMoveKeydown(event: KeyboardEvent) {
        if (event.key !== "Enter") return;
        if (!event.repeat) enterTarget = event.currentTarget;
        else if (event.currentTarget !== enterTarget) event.preventDefault();
    }

    /** The second press would also take focus to the neighbour's button, and the next Enter would press it. */
    function handleMoveMousedown(event: MouseEvent, entry: T, direction: -1 | 1) {
        if (isSecondPress(event, entry, direction)) event.preventDefault();
    }

    function scrollParent(node: HTMLElement): HTMLElement | null {
        for (let el = node.parentElement; el; el = el.parentElement) {
            if (el === document.body || el === document.documentElement) break;
            const overflowY = getComputedStyle(el).overflowY;
            if (
                (overflowY === "auto" || overflowY === "scroll") &&
                el.scrollHeight > el.clientHeight
            ) {
                return el;
            }
        }
        return null;
    }

    function handlePointerDown(event: PointerEvent, entry: T) {
        if (drag || held || !listElement || isDisabled(entry)) return;
        // One item has nowhere to go; do not mark it as dragging.
        if (items.length < 2) return;
        if (event.pointerType === "mouse" && event.button !== 0) return;

        finishSlides();
        const index = indexOf(entry);
        const listTop = listElement.getBoundingClientRect().top;
        const slots = rowElements().map((row) => {
            const rect = row.getBoundingClientRect();
            return { top: rect.top - listTop, height: rect.height };
        });
        if (index === -1 || !slots[index]) return;
        const gap =
            slots.length > 1
                ? Math.max(0, slots[1].top - slots[0].top - slots[0].height)
                : 0;

        const handle = event.currentTarget as HTMLElement;
        try {
            // Keeps the grabbing cursor and stops hover styles firing on
            // whatever the pointer passes over.
            handle.setPointerCapture(event.pointerId);
        } catch {
            /* not supported (older WebViews, jsdom); the window listeners still work */
        }

        session = {
            pointerId: event.pointerId,
            handle,
            label: getLabel(entry),
            keys: items.map(getKey),
            slots,
            grab: event.clientY - listTop,
            clientY: event.clientY,
            scroller: scrollParent(listElement),
            frame: undefined,
        };
        drag = {
            key: getKey(entry),
            from: index,
            to: index,
            offset: 0,
            shift: slots[index].height + gap,
            active: false,
        };

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);
        window.addEventListener("pointercancel", handlePointerCancel);
        window.addEventListener("keydown", handleDragKeydown, true);
        window.addEventListener("scroll", updateDrag, true);
    }

    function stopSession() {
        if (!session) return;
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", handlePointerUp);
        window.removeEventListener("pointercancel", handlePointerCancel);
        window.removeEventListener("keydown", handleDragKeydown, true);
        window.removeEventListener("scroll", updateDrag, true);
        if (session.frame !== undefined) cancelAnimationFrame(session.frame);
        try {
            session.handle.releasePointerCapture(session.pointerId);
        } catch {
            /* already released */
        }
        session = null;
    }

    /** Recomputes the drag from the last pointer position; also runs on scroll. */
    function updateDrag() {
        if (!drag || !session || !listElement) return;
        if (!orderUnchanged()) {
            void cancelDrag();
            return;
        }

        const { slots } = session;
        const slot = slots[drag.from];
        const last = slots[slots.length - 1];
        const travelled =
            session.clientY -
            listElement.getBoundingClientRect().top -
            session.grab;
        if (!drag.active && Math.abs(travelled) < DRAG_THRESHOLD) return;

        // The row cannot be dragged out of the list.
        const offset = Math.max(
            slots[0].top - slot.top,
            Math.min(last.top + last.height - slot.top - slot.height, travelled),
        );
        drag.active = true;
        drag.offset = offset;
        drag.to = dropIndex(slots, drag.from, offset);

        if (session.frame === undefined) {
            session.frame = requestAnimationFrame(autoScroll);
        }
    }

    /** Scrolls the nearest scroll container while the pointer rests near its edge. */
    function autoScroll() {
        if (!session || !drag?.active) return;
        const { scroller, clientY } = session;
        const top = scroller ? scroller.getBoundingClientRect().top : 0;
        const bottom = scroller
            ? scroller.getBoundingClientRect().bottom
            : window.innerHeight;
        const step =
            clientY < top + SCROLL_EDGE
                ? -SCROLL_STEP
                : clientY > bottom - SCROLL_EDGE
                  ? SCROLL_STEP
                  : 0;
        if (step !== 0) {
            (scroller ?? window).scrollBy(0, step);
            updateDrag();
        }
        session.frame = requestAnimationFrame(autoScroll);
    }

    function handlePointerMove(event: PointerEvent) {
        if (!session || event.pointerId !== session.pointerId) return;
        session.clientY = event.clientY;
        updateDrag();
    }

    function handlePointerUp(event: PointerEvent) {
        if (!session || !drag || event.pointerId !== session.pointerId) return;
        if (!orderUnchanged()) {
            void cancelDrag();
            return;
        }
        const { from, to, active } = drag;
        const { handle } = session;
        const before = active ? rowTops() : null;
        stopSession();
        drag = null;
        if (!before) return;

        if (to !== from) {
            void move(from, to, handle);
        } else {
            void tick().then(() => settle(before));
        }
    }

    function handlePointerCancel(event: PointerEvent) {
        if (!session || event.pointerId !== session.pointerId) return;
        void cancelDrag();
    }

    function handleDragKeydown(event: KeyboardEvent) {
        if (event.key !== "Escape" || !drag) return;
        if (drag.active) {
            // The drag owns this Escape; a surrounding Modal must not close on it.
            event.preventDefault();
            event.stopPropagation();
        }
        void cancelDrag();
    }

    /** False once the parent has reordered, added or removed items since the drag started. */
    function orderUnchanged(): boolean {
        return !session || sameKeys(session.keys);
    }

    /**
     * Abandons the drag. `items` was never changed by it, so the order is
     * whatever the parent last set. The dragged item is looked up by key: the
     * parent may have moved or removed it while the pointer was down.
     */
    async function cancelDrag() {
        if (!drag || !session) return;
        const { key, active } = drag;
        const { label } = session;
        const before = active ? rowTops() : null;
        stopSession();
        drag = null;
        if (!before) return;

        announceItem(text.cancelled, key, label);
        await tick();
        settle(before);
    }

    // A parent that replaces `items` mid-drag (a poll, a refetch) invalidates
    // the measured slots and the indexes; releasing would move the wrong item.
    $effect(() => {
        const keys = items.map(getKey);
        untrack(() => {
            if (!session) return;
            const stale =
                keys.length !== session.keys.length ||
                keys.some((key, index) => key !== session?.keys[index]);
            if (stale) void cancelDrag();
        });
    });

    // Held, or the dragged row disabled, in the middle of a drag: the row goes
    // back now, instead of following the pointer to a drop that cannot count.
    $effect(() => {
        const key = drag?.key;
        if (key === undefined) return;
        const dragged = items.find((entry) => getKey(entry) === key);
        if (unavailable || (dragged !== undefined && isDisabled(dragged))) untrack(() => void cancelDrag());
    });

    function rowTransform(index: number): string | undefined {
        if (!drag?.active) return undefined;
        if (index === drag.from) return `translate3d(0, ${drag.offset}px, 0)`;
        if (index > drag.from && index <= drag.to) {
            return `translate3d(0, ${-drag.shift}px, 0)`;
        }
        if (index < drag.from && index >= drag.to) {
            return `translate3d(0, ${drag.shift}px, 0)`;
        }
        return undefined;
    }

    // Unmounting mid-drag must not leave listeners on `window`.
    $effect(() => () => {
        destroyed = true;
        stopSession();
    });

    const sizeClass = $derived(sortableControlSize(controlSize));
    const controlClasses = $derived(
        `focus-ring focus-ring--muted flex ${sizeClass.box} shrink-0 items-center justify-center rounded-control text-description transition-[color,background-color,opacity] duration-(--duration-base) motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-description disabled:active:bg-transparent`,
    );
    const readyClasses = "hover:bg-surface-hover hover:text-body active:bg-surface-active";
    // While the list is held the controls are `aria-disabled`, not `disabled`,
    // which would drop focus. The delay keeps a quick answer from flashing
    // every control in the list.
    const heldClasses = "cursor-progress opacity-50 delay-200";
</script>

<div
    class={cn("relative", className)}
    data-disabled={disabled ? "" : undefined}
    {...restProps}
>
    <!-- Tailwind's reset removes the markers, and Safari then drops the list
    role from a `<ul>`; the explicit role keeps "list, 5 items" announced. -->
    <!-- svelte-ignore a11y_no_redundant_roles -->
    <ul
        bind:this={listElement}
        role="list"
        class={cn(
            "m-0 flex list-none flex-col gap-2 p-0",
            drag?.active && "select-none",
            listClass,
        )}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
    >
        {#each items as entry, index (getKey(entry))}
            {@const label = getLabel(entry)}
            {@const rowDisabled = isDisabled(entry)}
            {@const busy = pendingKey === getKey(entry)}
            {@const dragging = !!drag?.active && drag.key === getKey(entry)}

            {#snippet handle()}
                <!-- `touch-none`: a touch that starts on the handle drags the
                row instead of scrolling the page. -->
                <button
                    type="button"
                    class={cn(
                        controlClasses,
                        "touch-none select-none",
                        held ? heldClasses : readyClasses,
                        !held && (dragging ? "cursor-grabbing" : "cursor-grab"),
                    )}
                    aria-label={text.handleLabel(label)}
                    aria-describedby={descriptionId}
                    disabled={rowDisabled}
                    aria-disabled={held ? "true" : undefined}
                    data-sheet-no-drag
                    data-sortable-handle
                    onpointerdown={(event) => handlePointerDown(event, entry)}
                    onclick={handleHandleClick}
                    onkeydown={(event) => handleKeydown(event, entry)}
                >
                    <GripVertical size={sizeClass.icon} aria-hidden="true" />
                </button>
            {/snippet}

            {#snippet moveButtons()}
                <!-- 8px between two 44px targets on a touch screen; side by side as they were with a mouse. -->
                <span class="flex shrink-0 items-center pointer-coarse:gap-2">
                    <button
                        type="button"
                        class={cn(controlClasses, held ? heldClasses : readyClasses, !held && "cursor-pointer")}
                        aria-label={text.moveUp(label)}
                        disabled={rowDisabled || index === 0}
                        aria-disabled={held ? "true" : undefined}
                        data-sortable-move="up"
                        onkeydown={handleMoveKeydown}
                        onmousedown={(event) => handleMoveMousedown(event, entry, -1)}
                        onclick={(event) => handleMoveClick(event, entry, -1)}
                    >
                        <ChevronUp size={sizeClass.icon} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        class={cn(controlClasses, held ? heldClasses : readyClasses, !held && "cursor-pointer")}
                        aria-label={text.moveDown(label)}
                        disabled={rowDisabled || index === items.length - 1}
                        aria-disabled={held ? "true" : undefined}
                        data-sortable-move="down"
                        onkeydown={handleMoveKeydown}
                        onmousedown={(event) => handleMoveMousedown(event, entry, 1)}
                        onclick={(event) => handleMoveClick(event, entry, 1)}
                    >
                        <ChevronDown size={sizeClass.icon} aria-hidden="true" />
                    </button>
                </span>
            {/snippet}

            <li
                class={cn(
                    controls === "auto" && "flex items-start gap-2",
                    drag?.active &&
                        !dragging &&
                        "transition-transform duration-(--duration-base) ease-out motion-reduce:transition-none",
                    dragging && "relative z-10 rounded-container shadow-lg",
                )}
                style:transform={rowTransform(index)}
                data-dragging={dragging ? "" : undefined}
                aria-busy={busy ? "true" : undefined}
            >
                {#if controls === "manual"}
                    {@render item(entry, {
                        index,
                        dragging,
                        disabled: rowDisabled,
                        busy,
                        held,
                        moveTo: (to) => moveTo(entry, to),
                        handle,
                        moveButtons,
                    })}
                {:else}
                    {@render handle()}
                    <!-- The row is top-aligned: where the controls are taller than 32px, a 32px first line is put back on their centre. -->
                    <div class="min-w-0 flex-1 {sizeClass.content}">
                        {@render item(entry, {
                            index,
                            dragging,
                            disabled: rowDisabled,
                            busy,
                            held,
                            moveTo: (to) => moveTo(entry, to),
                            handle,
                            moveButtons,
                        })}
                    </div>
                    {#if showMoveButtons}
                        {@render moveButtons()}
                    {/if}
                {/if}
            </li>
        {/each}
    </ul>

    <!-- `hidden` keeps it out of the reading order (it would be read as loose
    text after every list); `aria-describedby` still resolves hidden content. -->
    <span id={descriptionId} hidden>{text.handleDescription}</span>
    <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
    </div>
</div>
