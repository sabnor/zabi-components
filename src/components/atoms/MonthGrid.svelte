<script lang="ts">
    import ChevronLeft from "@lucide/svelte/icons/chevron-left";
    import ChevronRight from "@lucide/svelte/icons/chevron-right";
    import { tick } from "svelte";
    import { formatMonth, isIsoMonth, parseIsoMonth, toIsoMonth } from "../util/date.js";
    import {
        clampMonth,
        monthBound,
        monthCellName,
        monthInRange,
        monthKeyTarget,
        monthNames,
        thisMonthIso,
        thisMonthIsoUtc,
        yearGrid,
        type MonthFieldStrings,
    } from "../util/month-field.js";
    import { isRtl } from "../util/radio-keys.js";
    import { generateId } from "../util/ssr-safe.js";
    import IconButton from "./IconButton.svelte";

    /**
     * One year as a grid of its twelve months, in the sheet of MonthField.
     * Internal: it is not exported from the package.
     *
     * The same pattern as Calendar, a step coarser: a title that is read out
     * when it changes, a button each way (a year here), and a grid with one
     * Tab stop. The arrows move by a month and by a row, and run on into the
     * next or the previous year; Home and End go to the ends of the row
     * (with Ctrl: January and December); Page Up and Page Down move a year,
     * ten with Shift. A month outside `min` and `max` can be read but not
     * chosen, and the keys stop at the first and the last month that can be.
     *
     * The names come from `Intl.DateTimeFormat` in `locale`: the month's whole
     * name is shown, and the same name with its year is what is read out, so
     * the name holds the words on the button (see `monthNames`).
     */
    interface Props {
        /** The year shown. Supports `bind:year`. Left out: the year of `selected`, else this year. */
        year?: number;
        /** The chosen month, as `YYYY-MM`, or null. */
        selected?: string | null;
        /** Language of the month names and the year, as a BCP 47 tag or a list of them. */
        locale?: string | string[];
        /** Earliest month that can be chosen, as `YYYY-MM`. Years before it cannot be reached. */
        min?: string;
        /** Latest month that can be chosen, as `YYYY-MM`. Years after it cannot be reached. */
        max?: string;
        /** The words the grid says. */
        strings: MonthFieldStrings;
        /** Called with the month when one is chosen, also the one that is chosen already. */
        onselect?: (month: string) => void;
    }

    let { year = $bindable(), selected = null, locale, min, max, strings, onselect }: Props = $props();

    const titleId = generateId("month-grid-title");

    let grid: HTMLTableElement | undefined = $state();

    /** Null on the server and in the first render, so the two agree whatever the time zones. */
    let now = $state<string | null>(null);
    /** The year to show when neither `year` nor `selected` says. UTC first, as the server computes it. */
    let fallbackYear = $state(parseIsoMonth(thisMonthIsoUtc())!.year);

    $effect(() => {
        now = thisMonthIso();
        fallbackYear = parseIsoMonth(now)!.year;
    });

    const selectedMonth = $derived(isIsoMonth(selected) ? selected : null);
    const viewYear = $derived(
        typeof year === "number" && Number.isInteger(year) && year >= 1 && year <= 9999
            ? year
            : (parseIsoMonth(selectedMonth)?.year ?? fallbackYear),
    );
    const rows = $derived(yearGrid(viewYear));
    /** The first tag of the locale: the language the names are written in. None: they are the runtime's own. */
    const nameLang = $derived((Array.isArray(locale) ? locale[0] : locale) || undefined);
    const title = $derived(formatMonth(toIsoMonth(viewYear, 1), locale, { year: "numeric" }));

    const lower = $derived(monthBound(min));
    const upper = $derived(monthBound(max));
    const isDisabled = (month: string) => !monthInRange(month, lower, upper);

    /** A year can be reached when at least one of its months is within `min` and `max`. */
    const canGoPrevious = $derived(viewYear > 1 && !(lower && toIsoMonth(viewYear - 1, 12) < lower));
    const canGoNext = $derived(viewYear < 9999 && !(upper && toIsoMonth(viewYear + 1, 1) > upper));

    /** The month the keyboard was last on. It keeps the one Tab stop where the user left it. */
    let focused = $state<string | null>(null);

    /**
     * The one month in the grid that takes Tab: where the keyboard was, else
     * the chosen month, else the month it is now, else the first that can be
     * chosen; always a month of the year shown.
     */
    const tabStop = $derived.by(() => {
        const inView = (month: string | null) => !!month && parseIsoMonth(month)?.year === viewYear;
        if (inView(focused)) return focused;
        if (inView(selectedMonth)) return selectedMonth;
        if (inView(now) && !isDisabled(now!)) return now;
        const months = rows.flat();
        return months.find((month) => !isDisabled(month)) ?? months[0];
    });

    function showYear(next: number) {
        if (next < 1 || next > 9999 || next === viewYear) return;
        year = next;
    }

    function select(month: string) {
        if (isDisabled(month)) return;
        onselect?.(month);
    }

    async function focusMonth(month: string) {
        focused = month;
        showYear(parseIsoMonth(month)!.year);
        await tick();
        // `focusVisible`: after a press with the mouse Firefox draws no ring for focus given
        // a moment after the key, and the arrows would move it unseen.
        grid?.querySelector<HTMLElement>(`[data-month="${month}"]`)?.focus({ focusVisible: true });
    }

    function handleKeydown(event: KeyboardEvent) {
        const origin = (event.target as Element | null)?.closest<HTMLElement>("[data-month]");
        const from = origin?.dataset.month;
        if (!from || event.altKey || event.metaKey) return;
        // Ctrl belongs to Home and End alone; with any other key it is the browser's.
        if (event.ctrlKey && event.key !== "Home" && event.key !== "End") return;
        const target = monthKeyTarget(event.key, from, {
            shift: event.shiftKey,
            ctrl: event.ctrlKey,
            rtl: isRtl(event.currentTarget as Element),
        });
        if (!target) return;
        // The key is the grid's either way: the page must not scroll under it.
        event.preventDefault();
        // Not past the first or last month that may be chosen.
        const allowed = clampMonth(target, lower, upper);
        if (allowed !== from) void focusMonth(allowed);
    }

    /** `aria-disabled`, not `disabled`: a button that turns disabled under the finger or the key would drop focus. */
    const stepClasses = (available: boolean) =>
        available ? "" : "cursor-not-allowed opacity-50 hover:bg-transparent active:bg-transparent active:scale-100";
</script>

<div class="zabi-month-grid w-full" data-year={viewYear}>
    <div class="flex items-center justify-between gap-[8px] pb-2">
        <IconButton
            size="md"
            variant="ghost"
            label={strings.previousYear}
            aria-disabled={canGoPrevious ? undefined : "true"}
            class={stepClasses(canGoPrevious)}
            onclick={() => canGoPrevious && showYear(viewYear - 1)}
        >
            <ChevronLeft size={20} class="rtl:rotate-180" aria-hidden="true" />
        </IconButton>
        <!-- A live region: a change of year is read out, also when it comes
        from the keys in the grid. -->
        <div
            id={titleId}
            class="min-w-0 text-center text-base font-semibold text-headline tabular-nums"
            aria-live="polite"
            aria-atomic="true"
        >
            {title}
        </div>
        <IconButton
            size="md"
            variant="ghost"
            label={strings.nextYear}
            aria-disabled={canGoNext ? undefined : "true"}
            class={stepClasses(canGoNext)}
            onclick={() => canGoNext && showYear(viewYear + 1)}
        >
            <ChevronRight size={20} class="rtl:rotate-180" aria-hidden="true" />
        </IconButton>
    </div>

    <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
    <table
        bind:this={grid}
        role="grid"
        aria-labelledby={titleId}
        class="grid-table w-full table-fixed border-collapse"
        onkeydown={handleKeydown}
    >
        <tbody>
            {#each rows as row, index (index)}
                <tr>
                    {#each row as month (month)}
                        {@const names = monthNames(month, locale)}
                        {@const isNow = month === now}
                        {@const isSelected = month === selectedMonth}
                        {@const disabled = isDisabled(month)}
                        <td role="gridcell" class="cell p-0" aria-selected={isSelected ? "true" : undefined}>
                            <button
                                type="button"
                                class="month"
                                data-month={month}
                                data-now={isNow ? "" : undefined}
                                data-selected={isSelected ? "" : undefined}
                                tabindex={month === tabStop ? 0 : -1}
                                aria-label={monthCellName(names.long, { current: isNow, selected: isSelected, disabled }, strings)}
                                aria-current={isNow ? "date" : undefined}
                                aria-disabled={disabled ? "true" : undefined}
                                onclick={() => select(month)}
                                onfocus={() => (focused = month)}
                            >
                                <!-- The name is in the language of the locale, which need not be the page's:
                                     hyphenation and a screen reader's voice go by `lang`. -->
                                <span class="face"><span lang={nameLang}>{names.name}</span></span>
                            </button>
                        </td>
                    {/each}
                </tr>
            {/each}
        </tbody>
    </table>
</div>

<style>
    /*
     * As a day of Calendar: the states hang off the button (`data-selected`,
     * `data-now`, `aria-disabled`) and are drawn on the face inside it. The
     * button fills its cell, so the cells take touches edge to edge; the face
     * is drawn 2px inside it, so two marked months side by side do not run
     * into each other, and the focus ring follows the face.
     */
    /* A table with a height of its own, however small, and cells that are all of it, is what lets
       the button in a cell be as tall as the row: when one name of a row is on two lines, all three
       months are that tall. With the small height on the cell instead, Firefox takes the button for
       1px tall, and a row does not grow with its names. */
    .grid-table {
        height: 1px;
    }
    .cell {
        height: 100%;
    }

    .month {
        position: relative;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        /* 44px for the finger, in px: it must not shrink. The rem part lets
           a name on two lines fit when the text is enlarged. */
        min-height: max(44px, calc(1.25rem + 24px));
        padding: 0;
        border-radius: 0;
        outline: none;
        background: transparent;
        color: var(--color-body);
        font-size: 0.875rem;
        line-height: 1.25rem;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
    }

    /* Above its neighbours while focused: the ring reaches over their edges. */
    .month:focus-visible {
        z-index: 1;
    }

    /* The library's focus ring (see `.focus-ring` in app.css), on the face. */
    .month:focus-visible .face {
        box-shadow:
            0 0 0 2px var(--color-focus-ring-offset),
            0 0 0 4px var(--color-focus-ring);
    }

    /* In the flow, unlike a day's: a long name on two lines makes the row taller. */
    .face {
        display: flex;
        flex: 1 1 auto;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-height: calc(max(44px, 1.25rem + 24px) - 4px);
        margin: 2px;
        padding: 4px;
        border-radius: var(--radius-control);
        text-align: center;
        /* A whole name that is wider than its third of the grid (large text on a narrow phone)
           breaks where the language hyphenates, and anywhere only if it must. */
        hyphens: auto;
        overflow-wrap: anywhere;
        transition: background-color 150ms;
    }

    /* A language that writes its months without a capital still starts the name with one here, as a title. */
    .face > span::first-letter {
        text-transform: uppercase;
    }

    @media (hover: hover) {
        .month:not([aria-disabled="true"]):hover .face {
            background-color: var(--color-surface-hover);
        }
        .month[data-selected]:not([aria-disabled="true"]):hover .face {
            background-color: var(--color-action-primary-hover);
        }
    }

    .month:not([aria-disabled="true"]):active .face {
        background-color: var(--color-surface-active);
    }

    .month[data-selected] .face,
    .month[data-selected]:active .face {
        background-color: var(--color-action-primary);
        color: var(--color-action-primary-text);
        font-weight: 600;
    }

    /* The month it is now: a ring and a heavier name, so it does not rest on
       colour. On the chosen month the ring moves inside the fill. */
    .month[data-now] .face {
        outline: 2px solid var(--color-action-primary);
        outline-offset: -2px;
        font-weight: 700;
    }
    .month[data-now][data-selected] .face {
        outline-color: currentColor;
        outline-offset: -4px;
    }

    /* Struck through as well as grey: colour must not be the only sign. */
    .month[aria-disabled="true"] {
        color: var(--color-action-disabled-text);
        cursor: not-allowed;
    }
    .month[aria-disabled="true"] .face > span {
        text-decoration: line-through;
    }

    @media (prefers-reduced-motion: reduce) {
        .face {
            transition: none;
        }
    }

    /* Fills are dropped where colours are forced: the chosen month is drawn in system colours instead. */
    @media (forced-colors: active) {
        .month[data-selected] .face,
        .month[data-selected]:active .face {
            forced-color-adjust: none;
            background-color: Highlight;
            color: HighlightText;
        }
        .month[aria-disabled="true"] {
            color: GrayText;
        }
        .month[data-now] .face {
            outline-color: CanvasText;
        }
        .month[data-now][data-selected] .face {
            outline-color: HighlightText;
        }
        /* The face's outline is the mark of the month it is now, so focus is
           drawn on the button here, inside its edge. */
        .month:focus-visible {
            outline: 2px solid Highlight;
            outline-offset: -2px;
        }
        .month:focus-visible .face {
            box-shadow: none;
        }
    }

    @media (forced-colors: active) and (hover: hover) {
        .month[data-selected]:not([aria-disabled="true"]):hover .face {
            background-color: Highlight;
        }
    }
</style>
