<script lang="ts">
    import { tick, untrack, type Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import Button from "../atoms/Button.svelte";
    import { cn } from "../util/cn.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { TABLE_SELECTION_STRINGS, type TableSelectionStrings } from "../util/table-selection.js";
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
     * was pressed in this bar, and takes it away at the next key press (not a
     * key held down) or press of a pointer, or when something is selected
     * again. When the selection ends some other way (a delete, a filter) the
     * bar says nothing: it cannot know what happened, so the app announces the
     * result itself ("3 invoices deleted"), for example with a toast.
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
     * has the name "No rows selected" and the role group while it holds focus
     * (a region with no name would be an empty landmark), and Tab goes on from
     * its place. Focus the person has already moved elsewhere is never taken.
     *
     * The target is chosen once the app's update has been applied, so clear the
     * selection and remove the rows in the same update, including for a delete
     * that waits for a server: a box that was refused or has not been answered
     * yet goes back and can change again while a slow app answers. If the rows
     * are removed in a later update, focus that was moved to a row is lost
     * with it. After a delete, a heading or the table's caption with
     * `tabindex="-1"`, given through `returnFocus`, is a calmer place to land
     * than the select-all box, whose press would select every row.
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
         * The `id` of the `<table>` this bar is for (`Table` passes `id` on to it). Sure where the
         * bar's own neighbours are not: with two tables, or the bar between them. Not found: no table.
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

    let wasShown = false;
    $effect.pre(() => {
        const now = shown;
        untrack(() => {
            const leaving = wasShown && !now;
            wasShown = now;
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
                const asked = returnFocus?.();
                const target = canTakeFocus(from) ? from : canTakeFocus(asked) ? asked : (tableControl() ?? host);
                if (target === host) {
                    // The last place: named before it is focused, so it is not read out as nothing.
                    holding = true;
                    await tick();
                }
                target?.focus();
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
    <p role="status" class={shown ? "min-w-0 flex-1 text-sm font-medium text-body" : "sr-only"}>
        {message}
    </p>
    {#if shown}
        <div class="flex flex-wrap items-center gap-2">
            {@render actions?.()}
            <Button variant="ghost" size="sm" onclick={clear}>{texts.clear}</Button>
        </div>
    {/if}
</div>
