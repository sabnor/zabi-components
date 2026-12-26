<script lang="ts">
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import type { HTMLAttributes } from "svelte/elements";
    import Table from "../atoms/Table.svelte";
    import { cn } from "../util/cn.js";
    import {
        CHART_GLASS,
        chartColor,
        chartFormatter,
        barPath,
        barPathAcross,
        chartScale,
        chartTextScale,
        labelEvery,
        measureWidth,
        readDirection,
        wrapLabel,
        widestText,
        type ChartColor,
        type ChartDatum,
        type ChartFormat,
        type ChartReference,
        isValue,
        measuredEnd,
    } from "../util/chart.js";

    /**
     * A bar chart of one set of values, drawn as plain SVG: upright bars from
     * a zero line, a label under each and its value over it. A bar is drawn
     * the way `Progress` draws its fill, and with a `yMax` each bar stands in
     * a track up to it, as a `Progress` does: so many of so many.
     *
     * It is a `figure`: the `label` is its caption, the drawing is hidden
     * from assistive technology, and the same numbers are in a real table
     * (off screen unless `showTable`). The bars are one colour, since the
     * labels tell them apart; a datum may carry its own.
     *
     * With `orientation="horizontal"` the bars lie in rows, each under its
     * own label, so a long label has the width of the chart; the height is
     * then the rows it takes unless one is given. A `baseline` is the value
     * the bars start at instead of zero: they go either way from it, in
     * either orientation, and its name and value are written at its line. A
     * datum with `compare` has a second value, drawn as a mark across its
     * bar, with a key that says what the mark is. The baseline is a sentence
     * next to the table, and the second value a column of it.
     *
     * A datum with `estimated` says how much of its value is an estimate. It
     * is a part of `value`, not on top of it: the bar, the number over it and
     * the axis are those of the whole value, and the last part of the bar, of
     * the estimated length, is striped inside an outline where the measured
     * part is solid. The stripes are named in the key, the number is in the
     * tooltip and in a column of the table. With a `baseline`, a bar that only
     * its estimate brought past the baseline is striped whole, and so is one
     * that would be longer without it.
     *
     * Lying bars follow the reading direction: in a right-to-left page a
     * higher value is further left, and the labels start at the right.
     */
    type Props = Omit<HTMLAttributes<HTMLElement>, "class"> & {
        /** The bars, in order: a `label`, a `value`, a `color` of its own if it needs one, a `compare` (a second value, drawn as a mark across the bar), and an `estimated` (how much of `value` is an estimate, drawn striped at the end of the bar). */
        data: ChartDatum[];
        /** Which way the bars go: `vertical` (default) stands them up, `horizontal` lays them in rows, each under its label. */
        orientation?: "vertical" | "horizontal";
        /** The value the bars start at instead of zero, and what it is called: a `value` and a `label`. A bar goes one way from it for more and the other for less. */
        baseline?: ChartReference;
        /** What the second value of a bar is ("Budget"): the heading of its table column and the word in the key. */
        compareTitle?: string;
        /** What the estimated part of a bar is called ("Forecast"): the heading of its table column and the words in the key. */
        estimatedTitle?: string;
        /** The colour of the bars: a theme colour by name or any CSS colour. Without it, the first series colour. */
        color?: ChartColor;
        /** The top of the value axis (its far end when the bars lie), and the ceiling each bar is measured against: with it every bar stands in a track that reaches it. Without it, the highest value rounded up to a tick, and no tracks. With a `baseline` above it, the axis ends at the baseline instead. */
        yMax?: number;
        /** How a value is written: `number` (default), `percent` (72 is "72 %"), or a function. */
        yFormat?: ChartFormat;
        /** Height of the drawing in px (240 without it). The width is the container's. With `orientation="horizontal"` and no height, the drawing is as tall as its rows. */
        height?: number;
        /** The caption, and what the chart is called. */
        label: string;
        /** Keeps the caption for assistive technology and takes it off the screen. */
        labelHidden?: boolean;
        /** Writes each value over its bar. */
        showValues?: boolean;
        /** Shows the data table under the chart; otherwise it is there for assistive technology only. */
        showTable?: boolean;
        /** The heading of the table's first column. */
        categoryTitle?: string;
        /** The heading of the table's value column. */
        valueTitle?: string;
        /** The language of the built-in number formats. Without it, the runtime's. */
        locale?: string;
        /** Stands the chart on a panel of the thick material (frosted glass), for a chart that floats over a wash, a tint or a picture. On a plain card it shows nothing: leave it off there. */
        glass?: boolean;
        class?: string;
    };

    let {
        data,
        orientation = "vertical",
        baseline,
        compareTitle: compareTitleGiven,
        estimatedTitle: estimatedTitleGiven,
        color,
        yMax,
        yFormat = "number",
        height: heightGiven,
        label,
        labelHidden = false,
        showValues = true,
        showTable = false,
        categoryTitle: categoryTitleGiven,
        valueTitle: valueTitleGiven,
        locale,
        glass = false,
        class: className = "",
        ...restProps
    }: Props = $props();

    const common = zabiCommonStrings();
    const categoryTitle = $derived(categoryTitleGiven ?? common().chartCategory);
    const valueTitle = $derived(valueTitleGiven ?? common().chartValue);
    const compareTitle = $derived(compareTitleGiven ?? common().chartCompare);
    const estimatedTitle = $derived(estimatedTitleGiven ?? common().chartEstimated);
    const height = $derived(heightGiven ?? 240);
    const horizontal = $derived(orientation === "horizontal");

    /** Before it is measured (on the server) the drawing is laid out this wide and scaled to fit. */
    const FALLBACK_WIDTH = 600;
    /** The widest a bar gets: a bar is a `Progress` stood on end, a rod and not a block. */
    const WIDEST = 24;

    const uid = $props.id();
    const clipId = `${uid}-bars`;
    const veilId = `${uid}-veil`;
    const shineId = `${uid}-shine`;
    const streakId = `${uid}-streak`;
    const softId = `${uid}-soft`;
    const stripesId = `${uid}-stripes`;
    const stripedId = `${uid}-striped`;
    const estimateClipId = `${uid}-estimates`;

    let measured = $state(0);
    let tickWidth = $state(0);
    /** The reading direction, once it can be read; on the server, what a `dir` on the chart itself says. */
    let directionRead = $state<boolean | null>(null);
    const rtl = $derived(directionRead ?? restProps.dir === "rtl");

    const width = $derived(measured > 0 ? measured : FALLBACK_WIDTH);
    /** Chart text is set in rem; the room for it grows with the reader's text size. */
    const rem = $derived(measured > 0 ? chartTextScale() : 1);
    const plotHeight = $derived(Math.max(height, 80));
    const top = $derived(showValues ? Math.round(24 * rem) : 8);
    const bottom = $derived(Math.round(28 * rem));
    const format = $derived(chartFormatter(yFormat, locale));
    /** The value the bars start at, when the app set one. */
    const origin = $derived(baseline && isValue(baseline.value) ? baseline.value : undefined);
    /** Whether any bar has a second value: then there is a key, and a column for it in the table. */
    const compared = $derived(data.some((datum) => isValue(datum.compare)));
    /** Whether any bar has an estimated part: then there is a column for it in the table. */
    const estimates = $derived(data.some((datum) => measuredEnd(datum.value, datum.estimated, 0) !== undefined));
    /**
     * The end of the axis the app asked for. One below the baseline is raised
     * to it: the axis always holds the line the bars start at, or they would
     * all start at the far end and run backwards with nothing to say why.
     */
    const ceiling = $derived(isValue(yMax) && origin !== undefined ? Math.max(yMax, origin) : yMax);
    /** The axis holds the baseline and the second values as it holds the bars; zero only when the bars start there. */
    const scale = $derived(
        chartScale(
            compared || origin !== undefined
                ? [...data.map((datum) => datum.value), ...data.map((datum) => datum.compare), origin]
                : data.map((datum) => datum.value),
            { max: ceiling, zero: origin === undefined },
        ),
    );
    const tickLabels = $derived(scale.ticks.map((tick) => format(tick)));
    /** The value axis takes the width of its widest label as drawn; until that is known, an estimate. */
    const left = $derived((tickWidth || Math.max(...tickLabels.map((text) => text.length), 1) * 7 * rem) + 12);
    const innerWidth = $derived(Math.max(width - left, 10));
    const innerHeight = $derived(Math.max(plotHeight - top - bottom, 10));
    const band = $derived(innerWidth / Math.max(data.length, 1));
    const barWidth = $derived(Math.max(1, Math.min(band * 0.5, WIDEST)));
    /** A ceiling the app gave, and nothing below zero: each bar has a track up to it. */
    const tracks = $derived(isValue(yMax) && scale.min >= 0 && scale.max > 0 && origin === undefined);
    const every = $derived(labelEvery(data.map((datum) => datum.label), innerWidth, 7 * rem));
    /** A value over every bar only while each has room for it. */
    const valuesFit = $derived(showValues && band >= Math.max(...tickLabels.map((text) => text.length), 1) * 7 * rem);
    /** Where the bars stand: zero or the baseline, or the end of the axis nearest to it. */
    const zero = $derived(Math.min(Math.max(origin ?? 0, scale.min), scale.max));
    /** The baseline is named in the drawing where its line is at its own value, which it always is: the axis holds it. */
    const named = $derived(
        baseline && origin !== undefined && origin === zero ? { label: baseline.label, text: format(origin) } : undefined,
    );
    const onAxis = (value: number | undefined): value is number => isValue(value) && value >= scale.min && value <= scale.max;

    const y = (value: number) => top + innerHeight - ((value - scale.min) / (scale.max - scale.min)) * innerHeight;

    const bars = $derived(
        data.map((datum, index) => {
            const value = isValue(datum.value) ? Math.min(Math.max(datum.value, scale.min), scale.max) : 0;
            const from = y(zero);
            const to = y(value);
            const measured = measuredEnd(datum.value, datum.estimated, origin ?? 0);
            // Where the solid part ends: at the end of the bar when nothing of it is an estimate.
            const split = measured === undefined ? to : y(Math.min(Math.max(measured, scale.min), scale.max));
            const x = left + band * (index + 0.5) - barWidth / 2;
            const estimated = isValue(datum.value) && isValue(datum.estimated) ? format(datum.estimated) : "";
            return {
                label: datum.label,
                text: isValue(datum.value) ? format(datum.value) : "",
                color: datum.color ? chartColor(datum.color, index) : chartColor(color, 0),
                centre: left + band * (index + 0.5),
                top: Math.min(from, to),
                height: Math.abs(from - to),
                solidTop: Math.min(from, split),
                solidHeight: Math.abs(from - split),
                path: barPath(x, barWidth, from, split, split === to ? barWidth / 2 : 0),
                estimate: barPath(x, barWidth, split, to, barWidth / 2),
                estimated,
                title: `${datum.label}: ${isValue(datum.value) ? format(datum.value) : ""}${measured === undefined ? "" : `, ${estimatedTitle}: ${estimated}`}`,
                track: barPath(x, barWidth, from, y(scale.max), barWidth / 2),
                below: value < zero,
                compare: isValue(datum.compare) ? format(datum.compare) : "",
                /** The mark is drawn only where the second value is on the axis; the table has it either way. */
                mark: onAxis(datum.compare) ? y(datum.compare) : null,
            };
        }),
    );
    /** Whether any stripes are drawn: an estimate that lies wholly past a `yMax` is in the tooltip and the table only. */
    const striped = $derived(bars.some((bar) => bar.estimate !== ""));
    /** Under a bar that hangs from a baseline, unless that is where the labels are: then over the line it hangs from. */
    const valueY = (bar: { below: boolean; top: number; height: number; mark: number | null }) => {
        const under = bar.top + bar.height + 16 * rem;
        const at = !bar.below ? (tracks ? top : bar.top) - 8 : origin !== undefined && under > top + innerHeight ? y(zero) - 8 : under;
        // The mark of the second value is a line across the bar's column: a number it would be drawn
        // through goes over the mark (under it, for a number under its bar).
        if (bar.mark === null || bar.mark < at - 13 * rem || bar.mark > at + 3) return at;
        return at === under ? Math.max(under, bar.mark + 4 + 12 * rem) : bar.mark - 8;
    };

    /*
     * The bars lying: rows from the top, each a line of text (the label at the start, the value
     * at the end) over its bar, and the value axis along the bottom. Distances along the rows are
     * counted from the start of the reading direction.
     */
    const ROD = 12;
    /** The stroke of the mark of a second value, as the style sheet below has it. */
    const MARK_STROKE = 3;
    const lineHeight = $derived(Math.round(20 * rem));
    const rowCount = $derived(Math.max(data.length, 1));
    const acrossTop = $derived(named ? lineHeight + 4 : 4);
    const charWidth = $derived(7 * rem);
    /**
     * A label has the first line of its row but for the value at its end. One
     * longer than that goes on to a second line, which has the whole row, and
     * only what two lines cannot hold is cut with an ellipsis (the table has
     * it whole). A chart with a height of its own that has no room for the
     * second lines keeps every label on one.
     */
    const labelRoom = (bar: { text: string }) =>
        (width - (showValues && bar.text ? bar.text.length * charWidth + 12 : 0)) / charWidth;
    const wrapped = $derived(bars.map((bar) => wrapLabel(bar.label, labelRoom(bar), width / charWidth)));
    const extraLines = (lines: string[][]) => lines.reduce((sum, row) => sum + row.length - 1, 0);
    const wraps = $derived(
        heightGiven === undefined ||
            (Math.max(heightGiven, 80) - acrossTop - bottom - extraLines(wrapped) * lineHeight) / rowCount - lineHeight - 8 >= 4,
    );
    const labelLines = $derived(wraps ? wrapped : bars.map((bar) => wrapLabel(bar.label, labelRoom(bar), 0, 1)));
    const extra = $derived(extraLines(labelLines));
    const acrossHeight = $derived(
        heightGiven === undefined
            ? acrossTop + rowCount * (lineHeight + ROD + 12) + extra * lineHeight + bottom
            : Math.max(heightGiven, 80),
    );
    /** What a row with a one-line label takes; a second line adds a line to its own row. */
    const rowBand = $derived(Math.max(acrossHeight - acrossTop - bottom - extra * lineHeight, 10) / rowCount);
    /** With a height of its own a bar takes what its row has left, between a hairline and the widest a bar gets. */
    const rod = $derived(heightGiven === undefined ? ROD : Math.min(Math.max(rowBand - lineHeight - 8, 4), WIDEST));
    const tickEvery = $derived(labelEvery(tickLabels, width, charWidth));

    const across = (value: number) => {
        const share = (value - scale.min) / (scale.max - scale.min);
        return (rtl ? 1 - share : share) * width;
    };
    /** A text centred on `at`, or against the edge it would cross, running inwards from it. */
    const inside = (at: number, textWidth: number) => {
        if (at - textWidth / 2 < 0) return { x: 0, anchor: rtl ? "end" : "start" };
        if (at + textWidth / 2 > width) return { x: width, anchor: rtl ? "start" : "end" };
        return { x: at, anchor: "middle" };
    };
    const rows = $derived(
        bars.map((bar, index) => {
            const datum = data[index];
            const value = isValue(datum.value) ? Math.min(Math.max(datum.value, scale.min), scale.max) : 0;
            const lines = labelLines[index] ?? [bar.label];
            // Under the rows before it, each a line taller for a second line of its label.
            const rowTop = acrossTop + rowBand * index + extraLines(labelLines.slice(0, index)) * lineHeight;
            const barTop = rowTop + lines.length * lineHeight;
            const from = across(zero);
            const to = across(value);
            const measured = measuredEnd(datum.value, datum.estimated, origin ?? 0);
            const split = measured === undefined ? to : across(Math.min(Math.max(measured, scale.min), scale.max));
            return {
                label: bar.label,
                title: bar.title,
                lines,
                text: bar.text,
                color: bar.color,
                textY: rowTop + 14 * rem,
                top: barTop,
                length: Math.abs(split - from),
                path: barPathAcross(barTop, rod, from, split, split === to ? rod / 2 : 0),
                estimate: barPathAcross(barTop, rod, split, to, rod / 2),
                track: barPathAcross(barTop, rod, from, across(scale.max), rod / 2),
                compare: bar.compare,
                // At either end of the axis the mark is half outside the drawing: held half its stroke inside.
                mark: onAxis(datum.compare)
                    ? Math.min(Math.max(across(datum.compare), MARK_STROKE / 2), width - MARK_STROKE / 2)
                    : null,
            };
        }),
    );
    const acrossTicks = $derived(
        scale.ticks.map((tick, index) => ({
            tick,
            at: across(tick),
            text: tickLabels[index],
            shown: index % tickEvery === 0,
            ...inside(across(tick), tickLabels[index].length * charWidth),
        })),
    );
    const acrossName = $derived(
        named ? { ...named, ...inside(across(zero), (named.label.length + named.text.length + 1) * charWidth) } : undefined,
    );
</script>

<!-- The estimated part of each bar: stripes of the bar's colour inside an outline of it, so it is told from the
     solid part by its shape. The stripes are cut out by a mask, which holds in any colour, forced ones too. -->
{#snippet estimated(parts: { estimate: string; color: string; title: string }[], tall: number)}
    <defs>
        <pattern id={stripesId} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
            <rect width="2" height="5" />
        </pattern>
        <mask id={stripedId} class="stripes" maskUnits="userSpaceOnUse" x="0" y="0" {width} height={tall}>
            <rect {width} height={tall} fill="url(#{stripesId})" />
        </mask>
        <clipPath id={estimateClipId}>
            {#each parts as part, index (index)}<path d={part.estimate} />{/each}
        </clipPath>
    </defs>
    <g mask="url(#{stripedId})">
        {#each parts as part, index (index)}
            {#if part.estimate}
                <path class="estimate" style:--_c={part.color} d={part.estimate}>
                    <title>{part.title}</title>
                </path>
            {/if}
        {/each}
    </g>
    <!-- Drawn twice as wide and clipped to the bar: the outline is inside it, and the bar no longer for it. -->
    <g clip-path="url(#{estimateClipId})">
        {#each parts as part, index (index)}
            {#if part.estimate}<path class="estimate-edge" style:--_c={part.color} d={part.estimate} />{/if}
        {/each}
    </g>
{/snippet}

<figure class={cn("zabi-chart relative m-0 flex flex-col gap-3", glass && CHART_GLASS, className)} {...restProps}>
    <figcaption class={cn("text-label text-sm font-medium", labelHidden && "sr-only")}>{label}</figcaption>

    <div class="w-full" use:measureWidth={(value) => (measured = value)} use:readDirection={(value) => (directionRead = value)}>
        {#if horizontal}
            <svg class="plot across block w-full" viewBox="0 0 {width} {acrossHeight}" height={acrossHeight} aria-hidden="true" focusable="false">
                {#each acrossTicks as tick (tick.tick)}
                    {#if tick.tick !== zero}
                        <line class="grid" x1={tick.at} x2={tick.at} y1={acrossTop} y2={acrossHeight - bottom} />
                    {/if}
                    {#if tick.shown}
                        <text class="tick" x={tick.x} y={acrossHeight - bottom + 20 * rem} text-anchor={tick.anchor}>{tick.text}</text>
                    {/if}
                {/each}

                {#each rows as row, index (index)}
                    {#if tracks}<path class="track" d={row.track} />{/if}
                    <path class="bar" style:--_c={row.color} d={row.path}>
                        <title>{row.title}</title>
                    </path>
                    <!-- One line, or two: the second a line under the first, from the same start. -->
                    <text class="label" x={rtl ? width : 0} y={row.textY} text-anchor="start"
                        >{#each row.lines as line, at (at)}<tspan x={rtl ? width : 0} dy={at === 0 ? 0 : lineHeight}>{line}</tspan>{/each}</text
                    >
                    {#if showValues && row.text}
                        <text class="value" x={rtl ? 0 : width} y={row.textY} text-anchor="end">{row.text}</text>
                    {/if}
                {/each}

                <!-- The glass of the upright bars, on a rod that lies: the veil and the hairline of light along its upper side. -->
                <defs>
                    <clipPath id={clipId}>
                        {#each rows as row, index (index)}<path d={row.path} />{/each}
                    </clipPath>
                    <linearGradient id={veilId} x1="0" y1="0" x2="0" y2="1">
                        <stop class="veil-top" offset="0" />
                        <stop class="veil-bottom" offset="1" />
                    </linearGradient>
                    <linearGradient id={shineId} x1="0" y1="0" x2="0" y2="1">
                        <stop class="light" offset="0" />
                        <stop class="light off" offset="0.5" />
                    </linearGradient>
                </defs>
                <g class="glass" clip-path="url(#{clipId})">
                    {#each rows as row, index (index)}
                        {#if row.length > 0}
                            <path class="veil" d={row.path} fill="url(#{veilId})" />
                            <path class="rim" d={row.path} stroke="url(#{shineId})" />
                        {/if}
                    {/each}
                </g>

                {#if striped}{@render estimated(rows, acrossHeight)}{/if}

                <!-- The second value of a bar: a mark across it, longer than the bar is thick, so it shows on the bar and past its end. -->
                {#each rows as row, index (index)}
                    {#if row.mark !== null}
                        <path class="mark" d="M{row.mark} {row.top - 4}V{row.top + rod + 4}">
                            <title>{row.label}, {compareTitle}: {row.compare}</title>
                        </path>
                    {/if}
                {/each}

                <!-- The line the bars start at is drawn last, so every bar starts on it. -->
                <line class="grid axis" x1={across(zero)} x2={across(zero)} y1={acrossTop} y2={acrossHeight - bottom} />
                {#if acrossName}
                    <text class="baseline" x={acrossName.x} y={acrossTop - 8} text-anchor={acrossName.anchor}>
                        {acrossName.label} <tspan class="baseline-value">{acrossName.text}</tspan>
                    </text>
                {/if}
            </svg>
        {:else}
        <svg class="plot block w-full" viewBox="0 0 {width} {plotHeight}" height={plotHeight} aria-hidden="true" focusable="false">
            <g use:widestText={{ onwidth: (value) => (tickWidth = value), key: [tickLabels, measured] }}>
                {#each scale.ticks as tick, index (tick)}
                    {#if tick !== zero}
                        <line class="grid" x1={left} x2={left + innerWidth} y1={y(tick)} y2={y(tick)} />
                    {/if}
                    <text class="tick" x={left - 12} y={y(tick)} text-anchor="end" dominant-baseline="central">
                        {tickLabels[index]}
                    </text>
                {/each}
            </g>

            {#each bars as bar, index (index)}
                {#if tracks}<path class="track" d={bar.track} />{/if}
                <path class="bar" style:--_c={bar.color} d={bar.path}>
                    <title>{bar.title}</title>
                </path>
                {#if valuesFit && bar.text}
                    <text
                        class="value"
                        x={bar.centre}
                        y={valueY(bar)}
                        text-anchor="middle"
                    >
                        {bar.text}
                    </text>
                {/if}
                {#if index % every === 0}
                    <text class="label" x={bar.centre} y={plotHeight - bottom + 20 * rem} text-anchor="middle">{bar.label}</text>
                {/if}
            {/each}

            <!--
                The glass, as on a PieChart: the bars keep their colour, opaque, and over them
                lie the veil of a solid control, a hairline of light on the round end of each
                bar and a soft sheen down its near side. Decoration only; not drawn where the materials are opaque.
            -->
            <defs>
                <clipPath id={clipId}>
                    {#each bars as bar, index (index)}<path d={bar.path} />{/each}
                </clipPath>
                <linearGradient id={veilId} x1="0" y1="0" x2="0" y2="1">
                    <stop class="veil-top" offset="0" />
                    <stop class="veil-bottom" offset="1" />
                </linearGradient>
                <linearGradient id={shineId} x1="0" y1="0" x2="0" y2="1">
                    <stop class="light" offset="0" />
                    <stop class="light off" offset="0.5" />
                </linearGradient>
                <linearGradient id={streakId} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={top + innerHeight}>
                    <stop class="light" offset="0" />
                    <stop class="light off" offset="1" />
                </linearGradient>
                <filter id={softId} filterUnits="userSpaceOnUse" x="0" y="0" {width} height={plotHeight}>
                    <feGaussianBlur stdDeviation="1.2" />
                </filter>
            </defs>
            <g class="glass" clip-path="url(#{clipId})">
                {#each bars as bar, index (index)}
                    {#if bar.solidHeight > 0}
                        <path class="veil" d={bar.path} fill="url(#{veilId})" />
                        <path class="rim" d={bar.path} stroke="url(#{shineId})" />
                        {#if barWidth >= 12 && bar.solidHeight > barWidth}
                            <line
                                class="sheen"
                                filter="url(#{softId})"
                                x1={bar.centre - barWidth / 2 + 4.5}
                                x2={bar.centre - barWidth / 2 + 4.5}
                                y1={bar.solidTop + barWidth / 2}
                                y2={bar.solidTop + bar.solidHeight - barWidth / 2}
                                stroke="url(#{streakId})"
                            />
                        {/if}
                    {/if}
                {/each}
            </g>

            {#if striped}{@render estimated(bars, plotHeight)}{/if}

            <!-- The second value of a bar: a mark across it, wider than the bar, so it shows on the bar and over its end. -->
            {#each bars as bar, index (index)}
                {#if bar.mark !== null}
                    <path class="mark" d="M{bar.centre - barWidth / 2 - 4} {bar.mark}H{bar.centre + barWidth / 2 + 4}">
                        <title>{bar.label}, {compareTitle}: {bar.compare}</title>
                    </path>
                {/if}
            {/each}

            <!-- The zero line is drawn last, so every bar stands on it. -->
            <line class="grid axis" x1={left} x2={left + innerWidth} y1={y(zero)} y2={y(zero)} />
        </svg>
        {/if}
    </div>

    <!-- The key: what the stripes and the mark are, and under upright bars what the line they start at is (over lying bars that
         is written at the line, where a row is kept for it; between upright bars there is no place a text is clear
         of every bar). The table below says the same to assistive technology. Then the baseline, said: the drawing
         is hidden from assistive technology, and the baseline is not a row of the table. Then the library's own
         Table, so the numbers look like every other table in the app. (The blocks stand against each other and
         the Table with no space between, so a chart with neither has the same text nodes it always had.)
         Hidden from view, the table is clipped and has nothing to scroll: `overflow-hidden` takes the place of
         the box's own sideways scrolling. -->
    {#if compared || striped || (named && !horizontal)}
        <div class="key text-description text-sm" aria-hidden="true">
            {#if striped}
                <span class="entry">
                    <!-- In the colour of the text, not of a bar: bars may each have their own, and the stripes are what is named. -->
                    <svg class="swatch" viewBox="0 0 12 12" width="12" height="12">
                        <path class="estimate sample" d="M1 1H11V11H1Z" mask="url(#{stripedId})" />
                        <path class="estimate-edge sample" d="M0.75 0.75H11.25V11.25H0.75Z" />
                    </svg>
                    <span>{estimatedTitle}</span>
                </span>
            {/if}
            {#if compared}
                <span class="entry">
                    <svg class="swatch" viewBox="0 0 12 12" width="12" height="12">
                        <path class="mark" d={horizontal ? "M6 1V11" : "M1 6H11"} />
                    </svg>
                    <span>{compareTitle}</span>
                </span>
            {/if}
            {#if named && !horizontal}
                <span class="entry">
                    <svg class="swatch" viewBox="0 0 12 12" width="12" height="12">
                        <path class="grid axis" d="M0 6H12" />
                    </svg>
                    <span>{named.label} <span class="text-headline font-semibold tabular-nums">{named.text}</span></span>
                </span>
            {/if}
        </div>
    {/if}{#if baseline && origin !== undefined}
        <ul class={showTable ? "text-description m-0 list-none p-0 text-sm" : "sr-only"}>
            <li>{baseline.label}: {format(origin)}</li>
        </ul>
    {/if}<Table class={showTable ? "" : "sr-only overflow-hidden"}>
        <thead class="border-border bg-surface-elevated border-b">
            <tr>
                <th class="text-headline px-4 py-3 text-start font-medium" scope="col">{categoryTitle}</th>
                <th class="text-headline px-4 py-3 text-end font-medium" scope="col">{valueTitle}</th>
                {#if estimates}<th class="text-headline px-4 py-3 text-end font-medium" scope="col">{estimatedTitle}</th>{/if}
                {#if compared}<th class="text-headline px-4 py-3 text-end font-medium" scope="col">{compareTitle}</th>{/if}
            </tr>
        </thead>
        <tbody class="divide-border divide-y">
            {#each bars as bar, index (index)}
                <tr>
                    <th class="text-body px-4 py-3 text-start font-normal" scope="row">{bar.label}</th>
                    <td class="text-body px-4 py-3 text-end tabular-nums">{bar.text}</td>
                    {#if estimates}<td class="text-body px-4 py-3 text-end tabular-nums">{bar.estimated}</td>{/if}
                    {#if compared}<td class="text-body px-4 py-3 text-end tabular-nums">{bar.compare}</td>{/if}
                </tr>
            {/each}
        </tbody>
    </Table>
</figure>

<style>
    /*
     * The series colours an app may set, on the chart or on anything around
     * it; read with a fallback (in util/chart.ts) and never declared here:
     *   --zabi-chart-1 … --zabi-chart-6
     */
    .plot {
        overflow: visible;
    }

    /* Upright bars are set by pixel, with the scale at the left: in a right-to-left page "end" would be
       the other end of a text, and the numbers of the scale would be drawn over the bars. The key and
       the table under the drawing follow the page. */
    .plot:not(.across) {
        direction: ltr;
    }

    /* Lying bars follow the page, and each text is laid out in its own direction: in a right-to-left
       page a Latin label is still cut at its end, and "112 %" is not turned into "% 112". */
    .plot.across text {
        unicode-bidi: plaintext;
    }

    /* The library's hairline, as between the rows of a list; the line the bars
       stand on is the edge a Progress track has. */
    .grid {
        stroke: var(--color-border);
        stroke-width: 1;
        shape-rendering: crispEdges;
    }

    .grid.axis {
        stroke: var(--color-border-strong);
    }

    /* The track of a Progress, stood on end: same fill, same edge. */
    .track {
        fill: var(--color-progress-track);
        stroke: var(--color-progress-track-border);
        stroke-width: 1;
    }

    .tick,
    .label {
        fill: var(--color-caption);
        font-size: 0.75rem;
        font-variant-numeric: tabular-nums;
    }

    /* What a bar is called reads a step firmer than the scale beside it. */
    .label {
        fill: var(--color-description);
    }

    .value {
        fill: var(--color-headline);
        font-size: 0.75rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
    }

    .bar {
        fill: var(--_c);
    }

    /*
     * The bars are glass, drawn, in the same terms as the slices of a PieChart (which has the
     * list): the veil of a solid control, one pixel of light on the round end fading down the
     * sides, a soft sheen down the near side, and the contact shadow.
     */
    .bar {
        /* The contact shadow only: a wider one is a smudge under a rod this thin. */
        filter: drop-shadow(0 1px 2px rgb(var(--shadow-color) / var(--shadow-opacity-contact)));
    }

    .glass {
        pointer-events: none;
    }

    .veil-top {
        stop-color: var(--color-control-gradient-accent-start);
    }

    .veil-bottom {
        stop-color: var(--color-control-gradient-accent-end);
    }

    .light {
        stop-color: color-mix(in srgb, var(--zabi-base-50) 30%, transparent);
    }

    .light.off {
        stop-opacity: 0;
    }

    .rim {
        fill: none;
        stroke-width: 2px;
        vector-effect: non-scaling-stroke;
    }

    .sheen {
        stroke-width: 3;
        stroke-linecap: round;
        opacity: 0.45;
    }

    /* The estimated part of a bar: stripes, and an edge that keeps the end of the bar as sharp as a solid one. */
    .stripes {
        /* What the pattern covers is kept, whatever colour it is painted in. */
        mask-type: alpha;
    }

    .estimate {
        fill: var(--_c);
    }

    .estimate-edge {
        fill: none;
        stroke: var(--_c);
        stroke-width: 3;
        pointer-events: none;
    }

    .estimate.sample {
        fill: var(--color-headline);
    }

    .estimate-edge.sample {
        stroke: var(--color-headline);
        stroke-width: 1.5;
    }

    /* A second value: a short line across the bar, in the colour of the numbers. Its shape says what it is;
       the bar under it keeps its own colour. */
    .mark {
        fill: none;
        stroke: var(--color-headline);
        stroke-width: 3;
        stroke-linecap: round;
    }

    /* The name of the baseline, over its line where the bars lie. It follows the reading direction, as they do. */
    .baseline {
        fill: var(--color-description);
        font-size: 0.75rem;
        font-variant-numeric: tabular-nums;
    }

    .baseline-value {
        fill: var(--color-headline);
        font-weight: 600;
    }

    .key {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 1.25rem;
    }

    .entry {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
    }

    .swatch {
        flex: none;
        overflow: visible;
    }

    /* Flat where the library's materials are opaque: the same switches, the same reasons. */
    @media (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active) {
        .glass {
            display: none;
        }

        .bar {
            filter: none;
        }
    }

    :global([data-materials="opaque"]) .glass {
        display: none;
    }

    :global([data-materials="opaque"]) .bar {
        filter: none;
    }

    /* Forced colours: bars in the system's text colour; the labels tell them apart. */
    @media (forced-colors: active) {
        .bar,
        .tick,
        .label,
        .value,
        .baseline,
        .baseline-value {
            fill: CanvasText;
        }

        .mark {
            stroke: CanvasText;
        }

        .grid {
            stroke: GrayText;
        }

        /* The line the bars start at is not one of the grid: the text colour sets it apart. */
        .grid.axis {
            stroke: CanvasText;
        }

        .track {
            fill: Canvas;
            stroke: CanvasText;
        }

        .bar,
        .estimate {
            fill: Highlight;
        }

        .estimate-edge {
            stroke: Highlight;
        }

        .estimate.sample {
            fill: CanvasText;
        }

        .estimate-edge.sample {
            stroke: CanvasText;
        }
    }
</style>
