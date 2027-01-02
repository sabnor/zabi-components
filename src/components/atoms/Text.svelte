<!--
  Other attributes land on the element, `{@attach ...}` included (Svelte
  5.29+ passes an attachment on a component through the rest props). An
  action (`use:`) cannot go on a component: wrap it with `fromAction` from
  'svelte/attachments' and pass it with `{@attach}`.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { HTMLAttributes } from 'svelte/elements';

    import { cn } from "../util/cn.js";
    import type { OnFillTone } from "../types/variants.js";
    import { fitAttachment, fitClasses, fitInlineClasses } from "../util/fit-text.js";
    type Tone = 'body' | 'description' | 'caption' | 'headline' | 'label' | 'error' | OnFillTone;
    type Size = 'xs' | 'sm' | 'md' | 'lg';
    type Weight = 'normal' | 'medium' | 'semibold' | 'bold';

    /** Other attributes (`id`, `data-*`, `aria-*`, ...) land on the element. */
    type Props = Omit<HTMLAttributes<HTMLElement>, 'class'> & {
        as?: 'p' | 'span' | 'div';
        tone?: Tone;
        size?: Size;
        /**
         * Overrides the weight the tone implies — `label` sets `medium`,
         * every other tone sets `normal`.
         */
        weight?: Weight;
        /**
         * Steps the text down until it fits on one line, for a name that
         * should not wrap or be cut. `size` is the largest, and it follows
         * the width it has, new text and late fonts. It goes no lower than
         * 0.75rem (so `xs` never changes): text that is still too wide there
         * wraps, or is cut if you pass `truncate` or `line-clamp-*` in
         * `class`. A `span` becomes an inline block. The server renders the
         * full size.
         *
         * `fit={{ min: "1rem" }}` sets another smallest size, any CSS length
         * above 0. In rem it grows with the text size of the browser; text
         * under 0.75rem is hard to read for many. One that is larger than the
         * text leaves the text as it is.
         *
         * `fit={{ lines: 2 }}` lets the text take up to that many lines: it
         * gets the largest size at which it does, and at which no word has to
         * be broken. Text that takes more lines at the smallest size wraps
         * on, as on one line. It takes about ten measurements instead of two,
         * so prefer plain `fit` in a list of hundreds.
         *
         * Put an icon beside it in a flex parent rather than making this the
         * flex box: with `flex` or `grid` in `class`, or a `::before` of your
         * own, a box that is as wide as its text may stay small when its
         * parent grows, until the window or the text changes. A box that
         * keeps changing by itself is followed a few times and then left.
         * Do not put one `fit` inside another.
         *
         * The line height shrinks with the text, a fixed one too: center the
         * text in its parent where the room is taller, or pass
         * `fit={{ keepLineHeight: true }}`. The line height then stays what
         * it is at the full size while the text is on one line, so a name
         * keeps its row's height and its place in it. With `lines` it stays
         * so while the text takes at most that many. Text that wraps past
         * that at the smallest size gets the smaller line height. It needs a set line
         * height, as every size here has: `leading-[normal]` in `class` still
         * shrinks with the text.
         *
         * In a table cell with automatic layout, and beside a float, the text
         * can take one line more than asked for, with plain `fit` too: the
         * room there depends on the text itself. `table-layout: fixed` gives
         * the cell a width of its own.
         *
         * The browser says when a font has loaded, not when a script adds or
         * removes one that already has. Call `document.fonts.add(face)`
         * before `face.load()`, or follow the change with
         * `document.fonts.dispatchEvent(new Event("loadingdone"))`.
         *
         * A custom property set on something inside the text is not measured,
         * so an animation can set one in every frame; do not size the text by
         * one there.
         */
        fit?: boolean | { min?: string; lines?: number; keepLineHeight?: boolean };
        class?: string;
        children?: Snippet;
    };

    let {
        as: Tag = 'p',
        tone = 'body',
        size = 'md',
        weight,
        fit = false,
        class: className = '',
        children,
        ...restProps
    }: Props = $props();

    const toneClass: Record<Tone, string> = {
        body: 'text-body',
        description: 'text-description',
        caption: 'text-caption',
        headline: 'text-headline',
        label: 'text-label',
        error: 'text-error',
        inherit: 'text-inherit',
        'on-brand': 'text-on-brand',
        'on-accent': 'text-on-accent',
    };

    /**
     * The bottom of the same ramp `Heading` sits on, so the two components
     * share one scale rather than each carrying its own. `md` matches the
     * metrics of an `h6` (text-base/leading-6) and `lg` those of an `h5`
     * (text-lg/leading-7) — a Text set at that size lands on the same line
     * box as the heading above it. Leading is stated rather than inherited
     * from Tailwind's defaults so the shared steps stay locked together if
     * the type scale is retuned.
     */
    const sizeClass: Record<Size, string> = {
        xs: 'text-xs leading-4',
        sm: 'text-sm leading-5',
        md: 'text-base leading-6',
        lg: 'text-lg leading-7',
    };

    const weightClass: Record<Weight, string> = {
        normal: 'font-normal',
        medium: 'font-medium',
        semibold: 'font-semibold',
        bold: 'font-bold',
    };

    /** Labels read as labels by default; callers can still override. */
    const defaultWeight: Weight = $derived(tone === 'label' ? 'medium' : 'normal');
    const resolvedWeight = $derived(weight ?? defaultWeight);
    const classes = $derived(
        cn(toneClass[tone], sizeClass[size], weightClass[resolvedWeight], fit && fitClasses(fit), fit && Tag === 'span' && fitInlineClasses, className),
    );
</script>

<!-- One branch per tag, not a dynamic element: hydration takes a dynamic
element out and puts it back, which blurs a link or a field inside it that the
user had already tabbed to. -->
{#if Tag === 'span'}
    <span class={classes} {...restProps} {@attach fitAttachment(fit)}>{@render children?.()}</span>
{:else if Tag === 'div'}
    <div class={classes} {...restProps} {@attach fitAttachment(fit)}>{@render children?.()}</div>
{:else}
    <p class={classes} {...restProps} {@attach fitAttachment(fit)}>{@render children?.()}</p>
{/if}
