<script lang="ts">
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import ChevronLeft from "@lucide/svelte/icons/chevron-left";
    import ChevronRight from "@lucide/svelte/icons/chevron-right";
    import { onDestroy, untrack } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import { cn } from "../util/cn.js";
    import { inSkeletonGroup } from "../util/skeleton.js";
    import {
        PAGINATION_STRINGS,
        clampPage,
        normalizePageCount,
        paginationRow,
        type PaginationStrings,
    } from "../util/pagination.js";
    import Button from "../atoms/Button.svelte";

    /** Other attributes (`data-*`, `id`, `aria-labelledby`, ...) land on the `<nav>`. */
    type Props = Omit<HTMLAttributes<HTMLElement>, "class"> & {
        /** Extra classes for the `<nav>`. */
        class?: string;
        /**
         * The current page, counted from 1; supports `bind:page`. A value
         * outside the pages is shown as the nearest page (below the first:
         * the first; past the last: the last) and the bound value is left as
         * it was given.
         *
         * With `href` a press never changes it: the address, or the data the
         * app loads for it, decides which page is current, so pass the page
         * from there (`page={data.page}`). A `bind:page` that is not
         * connected to the address does not change on a click.
         */
        page?: number;
        /**
         * How many pages there are. Nothing is rendered for fewer than 2: a
         * list that fits on one page has nowhere to go. A fraction is
         * dropped (4.9 is 4 pages, 1.9 is 1 page and so nothing), and a total
         * that is not a finite number is 0 pages. If the row goes away while
         * focus is in it, the app has to put focus somewhere.
         *
         * The page numbers are drawn as plain digits, not formatted for a
         * locale: a formatted number can differ between the server and the
         * browser, which breaks hydration, and the app knows its own
         * language. A spoken name such as "Page 1,000" comes from
         * `strings.pageLabel`.
         */
        pageCount: number;
        /**
         * Called with the page a press asked for. Not called for a press on
         * the current page.
         *
         * As buttons (no `href`) it is called after `page` has changed.
         *
         * With `href` it is called for a plain click on a link, and `page` is
         * NOT changed: the person asked for that page, and the navigation may
         * still be cancelled, fail or end somewhere else. Do not take the
         * call for the page having changed; use it to start loading or to
         * record the request, or leave it out. A click with a modifier key,
         * or the middle button, only follows the link and does not call it.
         */
        onpagechange?: (page: number) => void;
        /**
         * Gives the address of a page, which makes every page, Previous and
         * Next a real link: Cmd-click and "open in new tab" work, and so does
         * the row without JavaScript. Left out, they are buttons.
         *
         * With it the address is the one source of truth, so `bind:page` does
         * not change `page` on a press (see `page`). A plain click
         * follows the link and calls `onpagechange`, but `page` stays as the
         * app passed it until the app passes another, so a cancelled
         * (`beforeNavigate`), refused or failed navigation leaves the row on
         * the page that is really shown. Keep filters and sorting in the
         * address too, and build it from the current one:
         * `href={(n) => { const q = new URLSearchParams(url.searchParams); q.set("page", String(n)); return "?" + q; }}`.
         *
         * Focus stays where it is (on the link that was pressed, which becomes
         * the current page) after a navigation, so it is not thrown to the
         * top of the page on every press. Two things do that. The `<nav>`
         * carries `data-sveltekit-keepfocus` while `href` is given, which
         * SvelteKit 2 reads. And when a router has moved focus to `<body>`
         * after a press (SvelteKit 3 does, it no longer reads that
         * attribute), the component puts it back on the control that was
         * pressed, or on the current page when that control is no longer
         * available, without scrolling. Where the page scrolls to stays the
         * router's decision. To let the router reset focus instead, pass
         * `data-sveltekit-keepfocus="off"` (other attributes land on the
         * `<nav>`, and win): SvelteKit 2 then resets it, and the component
         * leaves it where it was put, on any router.
         *
         * Only the navigation the press started is mended. The press is over
         * once the page it asked for is shown, when the person presses a
         * pointer or a key (other than a bare modifier such as Shift), or
         * after 10 seconds without a new page (a cancelled or failed
         * navigation). Focus a router resets after that is left where the
         * router put it: after the browser's Back button, for instance, or
         * after a navigation that took longer than 10 seconds.
         *
         * Loading. The page changes only when the new data has arrived, so
         * show that something is loading yourself, and say it, but only
         * once it has lasted about 300 ms (a quick navigation should not
         * announce a flash of "Loading…"): while `navigating.to`
         * (`$app/state`) has been set that long, put `aria-busy="true"` and a
         * skeleton or spinner on the list the pages are of, and render a
         * `<p role="status">Loading page 3…</p>` (an element that is always in
         * the page, whose text you change). Pagination announces "Page 3 of
         * 10" once the page has changed, so the two read in turn: loading,
         * then done. Nothing is announced for a navigation that fails or is
         * cancelled, because `page` never changes.
         *
         * A page title that changes with the page ("Invoices, page 3") is
         * announced by SvelteKit's route announcer, and so is our status:
         * the person may hear it twice. Silence ours with
         * `strings={{ status: () => "" }}` (a title that names the page is
         * good practice, WCAG 2.4.2), or else leave the page number out of
         * the title.
         */
        href?: (page: number) => string;
        /** Pages shown either side of the current one, from 0 to 5. */
        siblings?: number;
        /** Accessible name of the navigation landmark. Default: the `label` string, "Pagination". */
        label?: string;
        /** Overrides for the built-in strings. */
        strings?: Partial<PaginationStrings>;
    };

    let {
        class: className = "",
        page = $bindable<Exclude<Props["page"], undefined>>(),
        pageCount,
        onpagechange,
        href,
        siblings = 1,
        label,
        strings,
        ...restProps
    }: Props = $props();

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (page === undefined) page = 1;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("pagination");
    const text = $derived(mergeStrings(PAGINATION_STRINGS, provided(), strings));
    const total = $derived(normalizePageCount(pageCount));
    /** The page shown as current: `page` held within the pages. */
    const shown = $derived(clampPage(page, total));
    const items = $derived(paginationRow({ current: shown, total, siblings }));
    const hasPrevious = $derived(shown > 1);
    const hasNext = $derived(shown < total);

    /** The `<nav>`. Not state: the effects below read it, and must not run again because it was set. */
    // svelte-ignore non_reactive_update
    let root: HTMLElement | undefined;
    /** Links or buttons: a change of kind replaces every control, so it is a change for the focus effects; the function itself is not (an inline one is new on every update of the parent). */
    const linked = $derived(!!href);

    /**
     * A press on a page, Previous or Next. A link (`href`) pressed with a
     * modifier key, or the middle button, is the browser's to open elsewhere
     * and changes nothing here. A button has no such meaning for a modifier:
     * a Shift-click on a button is a press.
     *
     * As buttons the press is the change: `page` is set, then `onpagechange`
     * is called. With `href` the address decides: `page` is left to the app,
     * and `onpagechange` says what was asked for.
     */
    function go(target: number, event: MouseEvent) {
        if (
            href &&
            (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        ) {
            return;
        }
        const next = clampPage(target, total);
        if (next === shown) return;
        if (!href) page = next;
        else if (event.currentTarget instanceof HTMLElement) watchFocus(event.currentTarget);
        onpagechange?.(next);
    }

    /**
     * Focus, for a press and for a change from outside alike (including a
     * navigation that ends later). Previous and Next are `disabled` when there
     * is nowhere to go, and a disabled control cannot keep focus: pressing
     * Next on the second last page, or the app setting the page to the last
     * one, would leave focus on `<body>` (or, in some browsers, on a disabled
     * button that is not a Tab stop).
     *
     * So before each update the control of this row that has focus is
     * remembered, and after it, if that control is unavailable or gone and
     * focus has not gone anywhere else, focus goes to the current page, which
     * is in the row whenever the row is drawn. Focus that is elsewhere on the
     * page, or on another control of the row, is left alone, and nothing
     * happens on mount. If the whole row goes away (fewer than 2 pages) while
     * it has focus, there is no page to move to: the app has to move focus.
     */
    let focused: HTMLElement | null = null;
    /** Left out of the row on a narrow touch screen (`SHOWN`), so it cannot hold focus. */
    const isHidden = (control: HTMLElement) => control.checkVisibility?.() === false;
    /** This component put focus on the current page in the latest update. */
    let movedFocus = false;

    $effect.pre(() => {
        // The values that change what is drawn: this runs before it is.
        void [shown, total, siblings, linked];
        const active = document.activeElement;
        focused = root && active instanceof HTMLElement && root.contains(active) ? active : null;
    });

    // svelte-ignore non_reactive_update
    let list: HTMLElement | undefined;
    /**
     * Whether the row fits on one line is measured: it depends on the box the
     * row is in, not on the screen. The attribute is set and read in one go,
     * before the browser paints. A container query would need `container-type`
     * on the `<nav>`, which has no width of its own in a flex row then.
     */
    function fitRow() {
        if (!list) return;
        list.removeAttribute("data-cramped");
        const first = list.firstElementChild as HTMLElement | null;
        const last = list.lastElementChild as HTMLElement | null;
        if (first && last && last.offsetTop >= first.offsetTop + first.offsetHeight && first.offsetHeight > 0) {
            list.setAttribute("data-cramped", "");
        }
    }

    // Before the effect that looks after focus: that one asks which controls are hidden.
    $effect(() => {
        void [shown, total, siblings, linked, text];
        fitRow();
    });

    $effect(() => {
        if (total < 2 || !root || typeof ResizeObserver === "undefined") return;
        let frame = 0;
        const refit = () => {
            const active = document.activeElement;
            fitRow();
            // A page that has focus and no longer shows would take focus with it.
            if (active instanceof HTMLElement && root?.contains(active) && isHidden(active)) {
                root.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true });
            }
        };
        // In the next frame: the row's height changes with it, and a box may not change size while sizes are reported.
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(refit);
        });
        observer.observe(root);
        // The row can be narrower than its room (in a flex row): more room is then only seen on the parent,
        // or on the first one that has a box, or only on the window where that one fits its content too.
        let parent = root.parentElement;
        while (parent && getComputedStyle(parent).display === "contents") parent = parent.parentElement;
        if (parent) observer.observe(parent);
        window.addEventListener("resize", refit);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", refit);
            observer.disconnect();
        };
    });

    $effect(() => {
        void [shown, total, siblings, linked];
        movedFocus = false;
        const before = focused;
        focused = null;
        if (!before || !root) return;
        const active = document.activeElement;
        const unavailable =
            !before.isConnected ||
            (before as HTMLButtonElement).disabled ||
            before.getAttribute("aria-disabled") === "true" ||
            isHidden(before);
        const stillThere = !active || active === document.body || active === before;
        if (!unavailable || !stillThere) return;
        const current = root.querySelector<HTMLElement>('[aria-current="page"]');
        if (current) {
            current.focus();
            movedFocus = true;
        }
    });

    /**
     * Focus after a link was followed (`href`). The app's router draws the
     * next page, and a router that resets focus takes it off the link first
     * and leaves it on `<body>`. SvelteKit 2 does not, because of
     * `data-sveltekit-keepfocus` on the `<nav>`. SvelteKit 3 no longer reads
     * that attribute, and the one it reads instead also keeps the scroll
     * position, which is not wanted here. So the component puts focus back
     * itself, whatever the router is.
     *
     * While a press is watched: when focus leaves the row and lands on
     * `<body>`, it goes back to the control that was pressed, or to the
     * current page when that control is gone or unavailable (Next, on the
     * last page). Without scrolling: where the page scrolls to is the
     * router's to decide. Focus that went to anything else is left there, and
     * so is focus on `<body>` when the app opted out
     * (`data-sveltekit-keepfocus="off"`).
     *
     * A plain press on a link is watched until the first of:
     * - the person presses a pointer anywhere, or a key that moves focus or
     *   does something (not a bare modifier): what happens next is theirs;
     * - focus was put back, or went elsewhere;
     * - the navigation has landed: the shown page changed, and the router has
     *   had the rest of that task and the next one to reset focus (SvelteKit
     *   draws the page first and resets focus after it, in the same task; a
     *   router that resets first was mended already). A reset later than
     *   that with no input in between, such as the one after the browser's
     *   Back button, belongs to another navigation: the pressed link is not
     *   the current page then;
     * - `PRESS_LIMIT` has passed and the page never changed: the navigation
     *   was cancelled or failed, and a blur long afterwards is not its doing.
     */
    let pressed: HTMLElement | null = null;
    /** The page shown when the press was made: another one means the navigation has landed. */
    let pressedOn = 0;
    let pressTimer: ReturnType<typeof setTimeout> | undefined;
    /** How long a press waits for its page. A navigation slower than this leaves focus where the router put it. */
    const PRESS_LIMIT = 10_000;

    /** Keys that leave focus and the page as they are: held for a shortcut, or doing nothing here. */
    function isInput(event: KeyboardEvent) {
        const key = event.key;
        // A character, with or without a modifier held.
        if (key.length === 1) return true;
        return (
            key === "Tab" ||
            key === "Enter" ||
            key === "Escape" ||
            key === "Home" ||
            key === "End" ||
            key === "PageUp" ||
            key === "PageDown" ||
            key === "Spacebar" ||
            key.startsWith("Arrow")
        );
    }

    function unwatchOnKey(event: KeyboardEvent) {
        if (isInput(event)) unwatchFocus();
    }

    function unwatchFocus() {
        if (!pressed) return;
        pressed = null;
        clearTimeout(pressTimer);
        pressTimer = undefined;
        document.removeEventListener("pointerdown", unwatchFocus, true);
        document.removeEventListener("keydown", unwatchOnKey, true);
    }

    function watchFocus(control: HTMLElement) {
        unwatchFocus();
        pressed = control;
        pressedOn = shown;
        pressTimer = setTimeout(unwatchFocus, PRESS_LIMIT);
        // What the person does next is theirs: a press elsewhere or Tab moves focus on purpose.
        document.addEventListener("pointerdown", unwatchFocus, true);
        document.addEventListener("keydown", unwatchOnKey, true);
    }

    $effect(() => {
        // After the new page is drawn. `pressed` is not state: only the page brings this here.
        const now = shown;
        if (!pressed || now === pressedOn) return;
        pressedOn = now;
        clearTimeout(pressTimer);
        // Two timers, not one: a reset the router left for the next task was queued after this
        // effect ran, so it comes after the first timer and before the second.
        const landedFor = pressed;
        pressTimer = setTimeout(() => {
            if (pressed === landedFor) pressTimer = setTimeout(unwatchFocus, 0);
        }, 0);
    });

    onDestroy(unwatchFocus);

    function focusLeft() {
        if (!pressed) return;
        // After the event: `document.activeElement` is then where focus went.
        queueMicrotask(() => {
            const control = pressed;
            if (!control) return;
            if (!root?.isConnected) return unwatchFocus();
            const active = document.activeElement;
            if (active && active !== document.body) {
                // Still in the row (moved to the current page, above): keep watching.
                if (!root.contains(active)) unwatchFocus();
                return;
            }
            unwatchFocus();
            const optedOut = root.getAttribute("data-sveltekit-keepfocus");
            if (optedOut === "off" || optedOut === "false") return;
            const available =
                root.contains(control) &&
                !(control as HTMLButtonElement).disabled &&
                control.getAttribute("aria-disabled") !== "true" &&
                !isHidden(control);
            const target = available ? control : root.querySelector<HTMLElement>('[aria-current="page"]');
            if (!target) return;
            target.focus({ preventScroll: true });
            if (target !== control) {
                // As above: focus reads the current page out, so the status does not.
                movedFocus = true;
                announced = "";
            }
        });
    }

    /** Inside a `SkeletonGroup` the group is the one status; a second one in it would be a live region in a live region. */
    const inGroup = inSkeletonGroup();

    /**
     * Read out once when the page changes, and never for the first render,
     * for the row first appearing (fewer than 2 pages before), or when focus
     * was just put on the current page: focus reads that out by itself. With
     * `href` that is when the app passes the new page, so a navigation that
     * is cancelled or fails says nothing.
     *
     * Every Pagination says the page it is on: two for the same table (above
     * and below) both announce it.
     */
    let announced = $state("");
    let previous: number | undefined;
    let previousTotal = 0;

    $effect(() => {
        const current = shown;
        const count = total;
        // Whatever an earlier run said is over: its timer was cancelled by this run, so it would
        // otherwise stay, and a page that is no longer the current one (or a total that is no
        // longer the total) would be left in the status for good. Every path below starts here.
        untrack(() => (announced = ""));
        const first = previous === undefined || previous < 1 || previousTotal < 2;
        const same = current === previous;
        previous = current;
        previousTotal = count;
        if (first || same || current < 1) return;
        if (movedFocus) return;
        announced = untrack(() => text.status(current, count));
        // Taken away again, so the list stays the one place the pages are read from.
        const timer = setTimeout(() => (announced = ""), 3000);
        return () => clearTimeout(timer);
    });

    /** Where an entry of the row shows: see `paginationRow`. */
    const SHOWN = {
        all: "flex",
        wide: "flex max-sm:pointer-coarse:hidden",
        narrow: "hidden max-sm:pointer-coarse:flex",
        cramped: "hidden max-sm:pointer-coarse:group-data-cramped/pages:flex",
    };
    /** A page the cramped row leaves out. */
    const SPARE = "max-sm:pointer-coarse:group-data-cramped/pages:hidden";
    /** The same on every control; the box is the Button's, 32px and 44px on a coarse pointer. */
    const PAGE_BOX = "min-w-8 px-2 tabular-nums pointer-coarse:min-w-11 max-sm:pointer-coarse:px-1";
    /**
     * The current page is told apart by its fill, which forced colours take
     * away (Button only gives a fill variant a 1px border there). Two marks
     * stay, neither of them a colour: an outline (the same as Chip and
     * BottomTabBar) and an underline. The underline is the second because
     * the focus ring is an outline too and replaces the first one while the
     * current page has focus, which is where it is put after a press.
     */
    const CURRENT_MARK =
        "forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[color:Highlight] forced-colors:underline forced-colors:decoration-2 forced-colors:underline-offset-4";

    /** The current page is a choice, not an action: the solid brand in place of the button's own fill. */
    const CURRENT_FILL =
        "bg-brand-solid text-brand-solid-text hover:bg-brand-solid-hover active:bg-brand-solid-active";
</script>

{#if total > 1}
    <nav
        bind:this={root}
        class={cn("pagination", className)}
        data-pagination
        data-sveltekit-keepfocus={href ? "" : undefined}
        aria-label={restProps["aria-labelledby"] ? undefined : (label ?? text.label)}
        {...restProps}
        onfocusout={(event) => {
            restProps.onfocusout?.(event);
            focusLeft();
        }}
    >
        <!-- `role`, because a list without bullets loses its role in Safari.
        The row wraps instead of overflowing. On a narrow touch screen it is
        first made shorter (`SHOWN`) and tighter: seven controls of 44px fit
        on one line from 352px. In less room than that, such as a padded card,
        it shows the first, the current and the last page (`data-cramped`). -->
        <ul bind:this={list} class="group/pages m-0 flex min-w-0 list-none flex-wrap items-center justify-center gap-1 p-0 max-sm:pointer-coarse:*:-mx-px" role="list">
            <li class="flex">
                <Button
                    variant="outline"
                    size="sm"
                    class="min-w-8 px-2 pointer-coarse:min-w-11 sm:px-3"
                    disabled={!hasPrevious}
                    href={href ? href(Math.max(1, shown - 1)) : undefined}
                    aria-label={text.previous}
                    data-pagination-previous
                    onclick={(event) => go(shown - 1, event)}
                >
                    <ChevronLeft class="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                    <span class="hidden sm:inline" aria-hidden="true">{text.previous}</span>
                </Button>
            </li>
            {#each items as item (item.type === "page" ? item.page : item.key)}
                {#if item.type === "page"}
                    <li class={item.spare ? `${SHOWN[item.on]} ${SPARE}` : SHOWN[item.on]}>
                        <Button
                            variant={item.current ? "primary" : "ghost"}
                            size="sm"
                            class={item.current ? `${PAGE_BOX} ${CURRENT_FILL} ${CURRENT_MARK}` : PAGE_BOX}
                            href={href ? href(item.page) : undefined}
                            aria-label={text.pageLabel(item.page, total)}
                            aria-current={item.current ? "page" : undefined}
                            data-page={item.page}
                            onclick={(event) => go(item.page, event)}
                        >
                            {item.page}
                        </Button>
                    </li>
                {:else}
                    <!-- Not focusable, and not read: it stands for pages the
                    list does not name. -->
                    <li class="{SHOWN[item.on]} min-w-8 items-center justify-center text-sm text-description pointer-coarse:min-w-11 max-sm:pointer-coarse:min-w-6" aria-hidden="true" data-pagination-gap>
                        &hellip;
                    </li>
                {/if}
            {/each}
            <li class="flex">
                <Button
                    variant="outline"
                    size="sm"
                    class="min-w-8 px-2 pointer-coarse:min-w-11 sm:px-3"
                    disabled={!hasNext}
                    href={href ? href(Math.min(total, shown + 1)) : undefined}
                    aria-label={text.next}
                    data-pagination-next
                    onclick={(event) => go(shown + 1, event)}
                >
                    <span class="hidden sm:inline" aria-hidden="true">{text.next}</span>
                    <ChevronRight class="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </Button>
            </li>
        </ul>
        {#if !inGroup}
            <span class="sr-only" role="status" data-pagination-status>{announced}</span>
        {/if}
    </nav>
{/if}
