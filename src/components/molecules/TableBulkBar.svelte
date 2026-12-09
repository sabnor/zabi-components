<script lang="ts">
    import { tick, untrack, type Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import Button from "../atoms/Button.svelte";
    import { cn } from "../util/cn.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { FOCUS_FOLLOW_MS, TABLE_SELECTION_STRINGS, type TableSelectionStrings } from "../util/table-selection.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";

    /**
     * The bar for what to do with the selected rows of a `Table`: the count, a
     * button that clears the selection, and the buttons you give it. It acts
     * on nothing itself. The app keeps the selection and the rows, runs the
     * actions on `summarizeSelection(...).ids`, and decides when the
     * selection is over.
     *
     * Put it next to the table: before it, or after it when the rows are long
     * and the person who picked row 20 should not have to tab back up. It
     * does not know which, and works the same in both. It is shown while
     * `count` is above 0. Its place is kept while it is not (one line,
     * `min-h-14`), so a table below it does not move when the first row is
     * ticked; after the table nothing that matters moves at all. On a narrow
     * screen the buttons wrap and the bar grows by those lines. Override with
     * `class`.
     *
     * It is not sticky. A bar that sticks to the top of what scrolls lies over
     * the control a person has just tabbed up to, and the component cannot
     * know which element scrolls to leave room. An app that wants it sticky
     * passes `class="sticky top-2"` and must give that scroller a matching
     * `scroll-padding-top`; with a nested scroller or larger text that is the
     * app's to get right.
     *
     * The count is a polite live region that is in the page before it has
     * words. It says how many are selected and nothing about which: the
     * checkbox already says that. It says "Selection cleared" only when Clear
     * was pressed in this bar. When the selection ends some other way (a
     * delete, a filter) the bar says nothing: it cannot know what happened, so
     * the app announces the result itself ("3 invoices deleted"), for example
     * with a toast.
     *
     * When "Selection cleared" goes, precisely: it is replaced by the count if
     * something is selected again, and otherwise removed at the first
     * `keydown` or `pointerdown` anywhere in the document after the one that
     * pressed Clear. That is any key, a modifier alone included (Shift,
     * Control, a screen reader's own key), except one held down and repeating
     * (`event.repeat`). The Enter that pressed Clear is not counted (its click
     * comes after its keydown, so it has already passed); a Space that pressed
     * it is not either (its click comes on keyup). There is no timer. Removing
     * the text does not take back what a screen reader has already been
     * given; the one thing not ruled out is a screen reader that reads the
     * region's final state a moment after the change and meets a key press
     * first. That has not been seen, so nothing is done about it.
     *
     * When the bar goes while focus is in it, focus goes to the box it came
     * from, if that is still there and can be focused. Failing that, to
     * `returnFocus()` if given. Failing that, to the first control of the
     * table the bar is for, when that is certain: the table named by
     * `tableId`, or, with no `tableId`, the only table inside the bar's parent
     * when the bar stands right beside it (before it or after it). With two
     * tables there, or one nested in another, or the table not beside the
     * bar, no table is chosen: from a bar between two tables
     * nothing says which is its own, and a wrong guess would put focus, and
     * the next Space, in the wrong table. Last, to the bar itself, which then
     * has the name "Nothing selected" and the role group while it holds focus
     * (a region with no name would be an empty landmark), and Tab goes on from
     * its place. The name is the bar's only for that move: it goes again if
     * focus does not land on the bar, or has gone elsewhere by the time the
     * name is in place. Focus the person has already moved elsewhere is never
     * taken.
     *
     * Rows removed after an await. Clear the selection and remove the rows in
     * the same update when you can: the target is chosen once that update has
     * been applied. When the app clears the selection first and removes the
     * rows later (a delete that waits for the server), focus goes back to the
     * box it came from, and that box is then removed. So that focus is not
     * left on the page, the bar keeps watching that one element for
     * `FOCUS_FOLLOW_MS` (5 seconds). If it is removed in that time and focus
     * has fallen to `<body>`, focus is placed once more, by the same rules as
     * above without the box that is gone: `returnFocus()`, the table's first
     * control, the bar. The watch ends, and focus is never taken, as soon as
     * focus goes to another element, or is let go of while the element is
     * still there (a click on empty page), when the bar is shown again, and
     * when the bar is removed. Rows removed later than the limit are the
     * app's to handle with `returnFocus` or its own `focus()`. A heading or
     * the table's caption with `tabindex="-1"`, given through `returnFocus`,
     * is a calmer place to land than the select-all box, whose press would
     * select every row.
     *
     * When `tableId` is needed. With one selectable table on the page and the
     * bar right before or after it, never: the bar finds the table. Give it
     * when more than one table on the page has a bar or a select-all (a
     * neighbouring table counts, even an unrelated one that does not use
     * selection at all, if it is in the bar's parent), when the bar is placed
     * away from its table (another section, a sticky toolbar, a portal), or
     * when the table is nested. The `id` goes on the table with `Table`'s
     * `id` and must be unique on the page: the bar uses `getElementById`, so
     * a repeated id means the first one wins. A `tableId` that matches nothing
     * means no table, not a guess.
     *
     * ```svelte
     * <TableBulkBar count={a.count} tableId="invoices">…</TableBulkBar>
     * <Table id="invoices" caption="Invoices">…</Table>
     * <Table id="customers" caption="Customers">…</Table>
     * ```
     */
    type Props = Omit<HTMLAttributes<HTMLDivElement>, "class" | "role" | "children"> & {
        /** How many rows are selected. 0 hides the bar. Use `summarizeSelection(...).count`. */
        count: number;
        /** Clear was pressed: empty your selection. */
        onclear?: () => void;
        /** The action buttons, placed before Clear. Give each a name that says what it does to the selected rows. */
        actions?: Snippet;
        /** Where focus goes when the bar goes and the box it came from is not there; see above. */
        returnFocus?: () => HTMLElement | null | undefined;
        /**
         * The `id` of the `<table>` this bar is for (`Table` passes `id` on to it). Needed with more than
         * one table in the bar's parent (even an unrelated one), or a bar away from its table; ids must be
         * unique on the page. Not found: no table.
         */
        tableId?: string;
        /** Replaces the default texts, word by word. `selected` takes the count, for its plural. */
        strings?: Partial<TableSelectionStrings>;
        /** Extra classes for the bar. */
        class?: string;
    };

    let {
        count,
        onclear,
        actions,
        returnFocus,
        tableId,
        strings,
        class: className = "",
        onfocusin: consumerFocusIn,
        onfocusout: consumerFocusOut,
        ...restProps
    }: Props = $props();

    /** Each text: the instance's `strings`, else the app-wide word from a `ZabiStringsProvider`, else English. */
    const provided = zabiStringsFor("tableSelection");
    const texts = $derived(mergeStrings(TABLE_SELECTION_STRINGS, provided(), strings));

    const shown = $derived(count > 0);

    /**
     * Whether the selection just ended because Clear was pressed here. Set by
     * the press and used by the change of `count` that answers it (in the same
     * update, or the next one), then forgotten: any other way for the count to
     * reach 0 says nothing. An app that clears later than that is not heard
     * as having cleared.
     */
    let pressed = false;
    let cleared = $state(false);
    // svelte-ignore state_referenced_locally
    let lastCount = count;
    $effect.pre(() => {
        const now = count;
        untrack(() => {
            cleared = pressed && lastCount > 0 && now === 0;
            pressed = false;
            lastCount = now;
        });
    });
    const message = $derived(shown ? texts.selected(count) : cleared ? texts.cleared : "");

    let host: HTMLDivElement | undefined = $state();
    /** Where focus was as it came into the bar from outside; null when it came from nowhere known. */
    let cameFrom: HTMLElement | null = null;

    function handleFocusIn(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
        const from = event.relatedTarget;
        // Moving between the bar's own buttons is not a new visit; any other
        // arrival replaces what an earlier visit left, including "unknown".
        if (!(from instanceof Node && host?.contains(from))) {
            cameFrom = from instanceof HTMLElement ? from : null;
        }
        consumerFocusIn?.(event);
    }

    /** In the page, enabled, not inert or hidden, and not in the bar that is going. */
    function canTakeFocus(element: HTMLElement | null | undefined): element is HTMLElement {
        if (!element || !element.isConnected || host?.contains(element)) return false;
        // Focus that came from nowhere is on <body>: not a place to go back to.
        if (element === document.body || element === document.documentElement) return false;
        if ((element as HTMLInputElement).disabled) return false;
        if (element.closest("[inert], [hidden]")) return false;
        // Where the browser can say, display: none and the like.
        if (typeof element.checkVisibility === "function" && !element.checkVisibility()) return false;
        return true;
    }

    /**
     * The table the bar is for, only when that is certain: the one `tableId` names (and no
     * other if it is not there), else the only table in the bar's parent, when the bar stands
     * right beside it. Two tables in the parent, a nested one, or a table that is not beside
     * the bar ([table A][bar][heading][table B]) leave nothing certain, so no table.
     */
    function ownTable(): Element | undefined {
        if (tableId) return document.getElementById(tableId) ?? undefined;
        const tables = host?.parentElement?.querySelectorAll("table");
        if (!host || !tables || tables.length !== 1) return undefined;
        for (const sibling of [host.previousElementSibling, host.nextElementSibling]) {
            if (sibling?.contains(tables[0])) return tables[0];
        }
        return undefined;
    }

    /** The first control of the bar's own table. */
    function tableControl(): HTMLElement | undefined {
        const controls = ownTable()?.querySelectorAll<HTMLElement>("input, button, a[href]");
        for (const control of controls ?? []) if (canTakeFocus(control)) return control;
        return undefined;
    }

    /** True while the bar itself holds the focus it fell back to: it is named and given a role then, and not otherwise. */
    let holding = $state(false);
    $effect.pre(() => {
        if (shown) holding = false;
    });

    function handleFocusOut(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
        const to = event.relatedTarget;
        if (!(to instanceof Node && host?.contains(to))) holding = false;
        consumerFocusOut?.(event);
    }

    /** "Selection cleared" is old news at the next key press (not a key held down) or press of a pointer. */
    $effect(() => {
        if (!cleared) return;
        const done = (event: Event) => {
            if (event instanceof KeyboardEvent && event.repeat) return;
            cleared = false;
        };
        document.addEventListener("keydown", done, true);
        document.addEventListener("pointerdown", done, true);
        return () => {
            document.removeEventListener("keydown", done, true);
            document.removeEventListener("pointerdown", done, true);
        };
    });

    /** Where focus goes when the box it came from will not do: the app's choice, the table's first control, else the bar. */
    function fallbackTarget(): HTMLElement | undefined {
        const asked = returnFocus?.();
        return (canTakeFocus(asked) ? asked : tableControl()) ?? host;
    }

    /** Whether focus is lost to the page: on nothing, or on <body>. */
    const lost = () => !document.activeElement || document.activeElement === document.body;

    /**
     * Focus goes to `target`. The bar is named for the move only, and the name goes again if
     * the move does not happen: after the wait that lets the name be read, focus is looked at
     * once more, and left alone if it has gone somewhere else meanwhile.
     */
    async function place(target: HTMLElement | undefined): Promise<HTMLElement | undefined> {
        if (!target) return undefined;
        if (target === host) {
            holding = true;
            await tick();
            if (!lost() && document.activeElement !== host) {
                holding = false;
                return undefined;
            }
        }
        target.focus();
        if (document.activeElement !== target) {
            if (target === host) holding = false;
            return undefined;
        }
        return target;
    }

    let stopFollowing: (() => void) | undefined;
    /** Set when the bar is taken away: a move that was still on its way must not start a watch. */
    let destroyed = false;

    /** The attributes that can take an element out of reach without removing it. */
    const REACH_ATTRIBUTES = ["disabled", "hidden", "inert", "aria-hidden", "style", "class"];

    /**
     * For `FOCUS_FOLLOW_MS` after focus was put back, watches the page for the element it was
     * put on going (the app deleted the rows after an await, or disabled or hid them in place).
     * If focus has then fallen to the page, or is still on an element that can no longer take it,
     * it goes to the next place, once. Never when focus has been moved by the person or the app,
     * or while the element can still take focus. A window that loses focus (another tab) does not
     * end the watch; it is looked at again when the window gets focus back.
     */
    function follow(placed: HTMLElement) {
        if (destroyed) return;
        stopFollowing?.();
        const check = () => {
            if (canTakeFocus(placed)) return;
            const stuck = document.activeElement === placed;
            stop();
            if (lost() || stuck) void place(fallbackTarget());
        };
        const observer = new MutationObserver(check);
        const onFocusIn = (event: FocusEvent) => {
            if (event.target !== placed) stop();
        };
        // Focus let go of while the element can still take it (a click on empty page) is the person's.
        // Not while the window itself has lost focus: that is not a choice about this element.
        const onFocusOut = (event: FocusEvent) => {
            if (event.target !== placed || !document.hasFocus()) return;
            queueMicrotask(() => canTakeFocus(placed) && stop());
        };
        const onWindowFocus = () => queueMicrotask(check);
        const timer = setTimeout(() => stop(), FOCUS_FOLLOW_MS);
        function stop() {
            observer.disconnect();
            document.removeEventListener("focusin", onFocusIn, true);
            document.removeEventListener("focusout", onFocusOut, true);
            window.removeEventListener("focus", onWindowFocus);
            clearTimeout(timer);
            if (stopFollowing === stop) stopFollowing = undefined;
        }
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: REACH_ATTRIBUTES,
        });
        document.addEventListener("focusin", onFocusIn, true);
        document.addEventListener("focusout", onFocusOut, true);
        window.addEventListener("focus", onWindowFocus);
        stopFollowing = stop;
    }
    $effect(() => () => {
        destroyed = true;
        stopFollowing?.();
    });

    let wasShown = false;
    $effect.pre(() => {
        const now = shown;
        untrack(() => {
            const leaving = wasShown && !now;
            wasShown = now;
            if (now) stopFollowing?.();
            // Read before the buttons go: afterwards focus is on <body>.
            if (!leaving || !host?.contains(document.activeElement)) return;
            const from = cameFrom;
            cameFrom = null;
            void tick().then(async () => {
                const active = document.activeElement;
                // Never from an element that has taken focus meanwhile.
                if (active && active !== document.body && !host?.contains(active)) return;
                // Chosen once the rows have settled: an action that deleted
                // them took the box focus came from along with them.
                const placed = await place(canTakeFocus(from) ? from : fallbackTarget());
                if (placed && placed !== host) follow(placed);
            });
        });
    });

    function clear() {
        pressed = true;
        onclear?.();
        // The app's answer is in the next update. A Clear it ignored must not
        // be credited with a later, unrelated end of the selection.
        void tick().then(() => (pressed = false));
    }
</script>

<!--
  The host is always rendered, and so is the status in it: a live region is only
  announced when its text changes inside an element that was already there. The
  status is on the count alone, so the buttons are not read out with it, and
  nothing here takes focus on appearing. The consumer's attributes come first:
  the ones that make the bar what it is (tabindex, role, name, focus tracking)
  are not theirs to replace.
-->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
    {...restProps}
    bind:this={host}
    tabindex="-1"
    role={shown ? "region" : holding ? "group" : undefined}
    aria-label={shown ? texts.actions : holding ? texts.nothingSelected : undefined}
    class={cn(
        "focus-ring min-h-14",
        shown &&
            "material-layer-regular relative z-sticky flex flex-wrap items-center gap-x-4 gap-y-2 rounded-container px-4 py-2",
        className,
    )}
    onfocusin={handleFocusIn}
    onfocusout={handleFocusOut}
>
    <p role="status" class={shown ? "min-w-0 flex-auto text-sm font-medium text-body" : "sr-only"}>
        {message}
    </p>
    {#if shown}
        <div class="flex flex-wrap items-center gap-2">
            {@render actions?.()}
            <Button variant="ghost" size="sm" onclick={clear}>{texts.clear}</Button>
        </div>
    {/if}
</div>
