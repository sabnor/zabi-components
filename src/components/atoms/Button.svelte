<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { tick, untrack, type Snippet } from "svelte";
    import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
    import type { ButtonSize, ButtonVariant } from "../types/variants.js";
    import { defaultControlSize } from "../util/control-size.js";
    import { cn } from "../util/cn.js";
    import { INNER_RING } from "../util/inner-ring.js";
    import { UNAVAILABLE_LOOK_DELAY, withoutPressed } from "../util/unavailable-look.js";

    /**
     * One type for the button and the link, not a union of the two elements'
     * attributes: that union is too large for TypeScript to carry through a
     * wrapper such as a Storybook `Meta`. Event handlers are typed for the
     * button; on a link they are called with the same event.
     */
    type Props = Omit<HTMLButtonAttributes, "class"> & {
        /**
         * Where the link goes. Makes this an `<a>` that looks the same;
         * without it, it is a `<button>`. A link cannot be disabled: while
         * `disabled`, `loading` or `unavailable` it has no `href`, is
         * `aria-disabled` and does nothing when pressed. While `loading` or
         * `unavailable` it stays a Tab stop.
         */
        href?: string;
        /** With `href`: where the link opens. */
        target?: HTMLAnchorAttributes["target"];
        /** With `href`: the link's relationship, such as `noopener`. */
        rel?: HTMLAnchorAttributes["rel"];
        /** With `href`: download the address instead of opening it. */
        download?: HTMLAnchorAttributes["download"];
        hreflang?: HTMLAnchorAttributes["hreflang"];
        referrerpolicy?: HTMLAnchorAttributes["referrerpolicy"];
        ping?: HTMLAnchorAttributes["ping"];
        variant?: ButtonVariant;
        /**
         * `sm`, `md` and `lg` are 32, 40 and 48px tall; `sm` and `md` are 44px
         * on a touch screen. For 44px with a mouse too, keep `md` and add
         * `class="min-h-11"`: the text stays 14px. For every control at once, put
         * `data-touch-targets="always"` on `<html>` (THEMING.md, "44px controls
         * with a mouse too").
         * `xl` is 56px, for a primary action on a phone. `tv` is 96px with a 32px label,
         * for a screen read from a sofa at 1080p; override `--button-height-tv`,
         * `--button-text-tv` and `--button-padding-x-tv` to scale it. Both are Button sizes only.
         * Without it, that of the nearest `ZabiSizeProvider`, or `md`.
         */
        size?: ButtonSize;
        /**
         * Shows a spinner and makes the button unavailable without taking
         * focus from it: `aria-disabled` and `aria-busy`, still a Tab stop,
         * and a press does nothing. It is not `disabled`: match it in CSS
         * with `[aria-busy="true"]`. Do not pass `disabled` for the same
         * wait: `disabled` wins, and the button loses the focus it had.
         */
        loading?: boolean;
        /**
         * Cannot be used for a moment, without the spinner. It looks as
         * `disabled` does and a press does nothing (no `onclick`, no submit
         * or reset, no link followed), but it keeps focus and stays a Tab
         * stop, as `aria-disabled`. Use it where the button may have focus
         * when it turns (another player's turn, a limit that is reached),
         * and where a tooltip or a description on it says why. Use
         * `disabled` for a button nobody has to find, and `loading` while
         * its own action runs: both win over this. The press is stopped by
         * script, so a submit button still submits before the page has
         * hydrated.
         */
        unavailable?: boolean;
        /**
         * When `unavailable` shows. `"immediate"` (default): at once.
         * `"delayed"`: after a second, for a button that is held for a
         * moment after every press and would flash grey each time. It is
         * `aria-disabled` and ignores a press from the start all the same. A
         * button that is `unavailable` when it is first drawn, or comes from
         * `loading` or `disabled`, shows it at once.
         */
        unavailableLook?: "immediate" | "delayed";
        text?: string;
        /** Stretch to the width of the container. */
        fullWidth?: boolean;
        /**
         * For the `text` and `ghost` variants: the label, or the icon before
         * it, starts where the text of the column does, and ends there when
         * the button is at the end of a row. The hover fill reaches 8px past
         * the label at both sides, into the margin of the page, so give the
         * column that much room: a box that clips cuts the fill, not the
         * label, and a box that scrolls gets 8px to scroll at its end. The
         * focus ring is drawn inside the fill. Beside another flush button
         * leave a gap of 16px, so the two fills do not overlap. With
         * `fullWidth`, or on several lines, the label is at the start and
         * not in the middle. The other variants have an edge or a fill of
         * their own, or no padding (`link`), and ignore it.
         */
        flush?: boolean;
        class?: string;
        children?: Snippet;
        /**
         * Replaces the built-in spinner while `loading`. Drawn in the spinner's
         * place, `aria-hidden`; `aria-busy`, the label and the Tab stop are
         * unchanged. Give it `animate-spin motion-reduce:animate-pulse` if it should move.
         */
        loadingIcon?: Snippet;
        /**
         * A decoration layer behind the label and above the fill: a texture,
         * an SVG or an image. It is drawn in an `aria-hidden` box that fills
         * the button and follows its corners, and the button gets
         * `relative isolate overflow-hidden`. Not drawn while `disabled`,
         * `unavailable` or `loading` (see `backgroundWhileLoading`), so that look stays; not drawn on an inline link.
         */
        background?: Snippet;
        /**
         * Classes for the layer box that holds `background` (it is the
         * button's direct child): a blend mode to blend with the fill, or a
         * hover reveal written against the button as the parent.
         */
        backgroundClass?: string;
        /** Keep drawing `background` while `loading` (not while `disabled`). Default false. */
        backgroundWhileLoading?: boolean;
        /**
         * The soft gradient and top highlight on a solid fill (primary,
         * accent, danger). `false` draws the flat fill. For a whole app, set
         * `--gradient-control: none`, `--gradient-control-accent: none` (the
         * accent button has a gradient of its own) and
         * `--shadow-control-highlight: 0 0 #0000` (not `none`: it is one item in a list of shadows that also holds
         * the focus ring, and `none` there voids the list).
         */
        gradient?: boolean;
    };

    let {
        variant = "primary",
        size: sizeGiven,
        disabled = false,
        loading = false,
        unavailable = false,
        unavailableLook = "immediate",
        type,
        href,
        text = "",
        fullWidth = false,
        flush = false,
        class: className = "",
        onclick,
        children,
        loadingIcon,
        background,
        backgroundClass = "",
        backgroundWhileLoading = false,
        gradient = true,
        ...restProps
    }: Props = $props();

    const defaultSize = defaultControlSize();
    const size = $derived(sizeGiven ?? defaultSize());

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("Button", restProps));

    const isDisabled = $derived(!!disabled || loading || unavailable);
    /**
     * Loading or `unavailable`, without `disabled`: it cannot be pressed, and is still where focus is.
     *
     * `disabled` on a button, or no `href` on a link, makes the element
     * unfocusable, and the browser then drops focus on `<body>`: whoever
     * pressed Save with the keyboard was at the top of the page when the
     * save came back. So such a control says it the ARIA way
     * (`aria-disabled`, and `aria-busy` while loading), stays a Tab stop, and swallows the
     * press. `disabled` is the platform's: out of the Tab order.
     */
    const isHeld = $derived((loading || unavailable) && !disabled);
    const isLink = $derived(href !== undefined && href !== null);

    /**
     * A held link has no `href`, so it is a Tab stop only by `tabindex`.
     * The browser takes focus from an element the moment it stops being
     * focusable, so the two attributes must never both be missing: the
     * `tabindex` goes on before the `href` comes off (their order in the
     * markup), and when that ends it stays until the `href` is back, one
     * update longer.
     */
    let keepsTabStop = $state(false);
    $effect.pre(() => {
        if (isHeld) {
            keepsTabStop = true;
        } else if (untrack(() => keepsTabStop)) {
            void tick().then(() => (keepsTabStop = false));
        }
    });

    /** A text link in a sentence: `variant="link"` on a real link. */
    const isInlineLink = $derived(isLink && variant === "link");

    /**
     * `unavailableLook="delayed"`: whether the disabled look is due. True to
     * begin with for a button that is drawn unavailable, and while it is
     * `loading` or `disabled`, so what is grey already does not turn back.
     */
    let lookIsDue = $state(untrack(() => isDisabled));
    $effect.pre(() => {
        if (unavailableLook !== "delayed") return;
        if (!unavailable || loading || disabled) {
            lookIsDue = isDisabled;
            return;
        }
        if (untrack(() => lookIsDue)) return;
        const timer = setTimeout(() => (lookIsDue = true), UNAVAILABLE_LOOK_DELAY);
        return () => clearTimeout(timer);
    });
    /** Unavailable, and still drawn as if it were not. */
    const keepsLook = $derived(unavailable && unavailableLook === "delayed" && !lookIsDue && !loading && !disabled);
    const looksDisabled = $derived(isDisabled && !keepsLook);

    /** A disabled link has no `href`, but a pointer can still press it. */
    function handleLinkClick(event: MouseEvent) {
        if (isDisabled) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        (onclick as ((event: MouseEvent) => void) | null | undefined)?.(event);
    }

    /** A held button is not `disabled`, so the press reaches it: it ends here, and submits nothing. */
    function handleButtonClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
        if (isHeld) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        onclick?.(event);
    }

    /**
     * One height scale, shared with Input, Select and IconButton, so controls
     * of the same size line up in a row: 32 / 40 / 48px (and 56px, `xl`, which
     * only Button has). It is a minimum
     * height, not a fixed one, so a label that does not fit on one line wraps
     * and the button grows; it used to paint outside the button (a long label
     * at 200% text on a phone). One line of text and the vertical padding are
     * never taller than the minimum, the outline variant's border included,
     * so a label that fits is exactly on the scale:
     * scripts/check-control-geometry.js holds the padding to that.
     *
     * Weight and tracking do NOT change with size: a large button used to drop
     * to font-normal, so the biggest button had the lightest label.
     */
    const sizeClass = $derived.by(() => {
        // sm and md are 44px tall on a coarse pointer, like Input, Select and
        // IconButton, so a row still lines up and the box is the touch target.
        // No minimum width: text and padding make a button wide enough, and one
        // would stop the actions of an ImageUpload shrinking in a narrow space.
        if (size === "sm") {
            return { box: "min-h-8 px-3 py-1 pointer-coarse:min-h-11", text: "text-sm", gap: "gap-2", spinner: "size-3.5" };
        }
        // xl is 56px, like the FloatingActionButton; only Button has it.
        // tv is 96px at 1080p, for a TV screen read from a distance. The three
        // properties are the consumer's to override; the fallbacks are the 1080p values.
        if (size === "tv") {
            return {
                box: "min-h-[var(--button-height-tv,6rem)] px-[var(--button-padding-x-tv,3rem)] py-4",
                text: "text-[length:var(--button-text-tv,2rem)]",
                gap: "gap-4",
                spinner: "size-8",
            };
        }
        if (size === "xl") {
            return { box: "min-h-14 px-6 py-3", text: "text-base", gap: "gap-2", spinner: "size-5" };
        }
        if (size === "lg") {
            return { box: "min-h-12 px-5 py-2", text: "text-base", gap: "gap-2", spinner: "size-4" };
        }
        return { box: "min-h-10 px-4 py-2 pointer-coarse:min-h-11", text: "text-sm", gap: "gap-2", spinner: "size-4" };
    });

    /**
     * Disabled is deliberately NOT `opacity-50` over the variant colour — that
     * made a disabled primary lighter and more colourful than an enabled
     * secondary. Every variant falls back to the same neutral disabled pair.
     */
    const DISABLED_LINK =
        "bg-(--color-action-disabled) text-action-disabled-text border border-transparent cursor-not-allowed";

    /**
     * A held button wears the same pair. It is not `:disabled`, so the
     * variant's classes are left out instead of overridden: none of its hover
     * or pressed fills can show. What the variant gives the box is kept (the
     * outline's border, the link's missing side padding), so the button does
     * not change size when it is held. It keeps the focus ring: it
     * can be focused.
     */
    const HELD_BUTTON = "bg-(--color-action-disabled) text-action-disabled-text cursor-not-allowed";

    /**
     * Forced colours (a Windows contrast theme) remove every fill, so a button
     * told apart by its fill alone is told apart by nothing. The variants that
     * are drawn by a fill get a 1px edge in a system colour there only;
     * `ghost`, `link` and `text` stay bare, and `outline` has its own border.
     * A disabled or held button is the flat disabled fill, so it gets an
     * edge in the disabled text colour. The `disabled:` copy beats
     * `disabled:border-transparent`, which is the more specific rule.
     */
    const FORCED_EDGE = "forced-colors:border forced-colors:border-[color:ButtonBorder]";
    const FORCED_EDGE_DISABLED_ONLY = "disabled:forced-colors:border disabled:forced-colors:border-[color:GrayText]";
    const FORCED_EDGE_DISABLED =
        "forced-colors:border forced-colors:border-[color:GrayText] disabled:forced-colors:border-[color:GrayText]";
    /** The label too: the browser greys that of a `disabled` button by itself, and of nothing else. */
    const FORCED_LABEL_DISABLED = "forced-colors:text-[color:GrayText]!";

    /**
     * The transparent variants (ghost, text, link) keep their see-through
     * background when disabled and only dim the label: a grey slab behind a
     * text button reads as a filled control.
     */
    const DISABLED_QUIET_LINK = "bg-transparent text-action-disabled-text border border-transparent cursor-not-allowed";
    const HELD_QUIET_BUTTON = "bg-transparent text-action-disabled-text cursor-not-allowed";
    const disabledQuietClass =
        "disabled:text-action-disabled-text disabled:border-transparent disabled:no-underline disabled:bg-none disabled:inset-shadow-none disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100";

    const disabledClass =
        "disabled:bg-action-disabled disabled:text-action-disabled-text disabled:border-transparent disabled:no-underline disabled:bg-none disabled:inset-shadow-none disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100";

    const variantClass = $derived.by(() => {
        // The veil of the solid fills (a top highlight and a darker bottom). A
        // disabled button is the flat neutral pair, so it is left off rather
        // than cleared; `disabledClass` also clears it for a button that is
        // disabled from outside (a `fieldset`).
        const veil = disabled || !gradient ? "" : "bg-control-gradient ";
        const veilAccent = disabled || !gradient ? "" : "bg-control-gradient-accent ";
        switch (variant) {
            case "secondary":
                return "bg-action-secondary text-(color:--color-action-secondary-text,var(--color-headline)) hover:bg-action-secondary-hover active:bg-action-secondary-active active:scale-[0.98] motion-reduce:active:scale-100";
            case "tonal":
                return "bg-action-tonal text-action-tonal active:scale-[0.98] motion-reduce:active:scale-100";
            case "danger":
                return `${veil}bg-action-danger text-action-danger-text hover:bg-action-danger-hover active:bg-action-danger-active active:scale-[0.98] motion-reduce:active:scale-100 focus-ring--danger`;
            case "ghost":
                return "bg-transparent text-headline enabled:hover:bg-surface-hover enabled:active:bg-surface-active active:scale-[0.98] motion-reduce:active:scale-100 focus-ring--muted";
            case "outline":
                return "bg-transparent border border-action-outline text-headline hover:bg-surface-hover hover:border-action-outline-hover active:bg-surface-active active:scale-[0.98] motion-reduce:active:scale-100";
            case "outline-danger":
                return "bg-transparent border border-error text-error hover:bg-action-danger-subtle active:bg-action-danger-subtle-active active:scale-[0.98] motion-reduce:active:scale-100 focus-ring--danger";
            case "link":
                // A link variant has to look like a link at rest, not only on
                // hover — otherwise it is indistinguishable from `ghost`.
                return "bg-transparent text-link hover:text-link-hover underline underline-offset-4 decoration-1 hover:decoration-2 px-0 focus-ring--muted";
            case "text":
                // A standalone action, not a link in a sentence: no underline,
                // a stronger label, and the box of the other variants. The
                // link role gives the primary colour, and the block's own
                // on-colour inside `.on-brand` / `.on-accent`.
                return "bg-transparent text-link px-2 enabled:hover:bg-surface-hover enabled:active:bg-surface-active active:scale-[0.98] motion-reduce:active:scale-100 focus-ring--muted";
            case "accent":
                return `${veilAccent}bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active active:scale-[0.98] motion-reduce:active:scale-100`;
            case "primary":
            default:
                return `${veil}bg-action-primary text-action-primary hover:bg-action-primary-hover active:bg-action-primary-active active:scale-[0.98] motion-reduce:active:scale-100`;
        }
    });

    /** The decoration layer is drawn: asked for, and the button is neither disabled, unavailable nor loading (unless `backgroundWhileLoading`). */
    const showsBackground = $derived(
        !!background && !isInlineLink && !disabled && (loading ? backgroundWhileLoading : !unavailable || keepsLook),
    );

    const isFlush = $derived(flush && (variant === "text" || variant === "ghost"));
    /**
     * 8px of padding at every size, taken back by the margin, and added to the
     * widths that are counted from the column. No border in any state: a link
     * that is disabled has a see-through one, and forced colours draw one on a
     * button that is disabled or held, and each would move the label 1px in.
     * There the label's own grey says it, as on the bare variants at rest.
     */
    const FLUSH = `px-2 -mx-2 border-0 forced-colors:border-0 disabled:forced-colors:border-0 justify-start text-start [max-inline-size:calc(100%+1rem)] ${INNER_RING}`;

    const buttonClasses = $derived.by(() => {
        const s = sizeClass;
        const layout = fullWidth ? "flex w-full" : "inline-flex";
        if (isInlineLink) {
            // Flows with the sentence it is in: no box, no minimum height, and
            // it breaks across lines as a link does.
            const state = looksDisabled
                ? `text-action-disabled-text no-underline cursor-not-allowed ${FORCED_LABEL_DISABLED}`
                : "text-link hover:text-link-hover underline underline-offset-4 decoration-1 hover:decoration-2 cursor-pointer";
            const classes = cn(
                `focus-ring focus-ring--muted inline rounded-button font-button transition-colors duration-(--duration-base) ${s.text} ${state} ${fullWidth ? "block w-full" : ""} ${className}`,
            );
            return keepsLook ? withoutPressed(classes) : classes;
        }
        // The label wraps when it has to, balanced over its lines; the icon
        // and the spinner stay centred beside it. The button is never wider
        // than what it is in: a word that alone does not fit is hyphenated by
        // the page's language (Z-129).
        const base = `${layout} [max-inline-size:100%] hyphens-auto focus-ring items-center justify-center rounded-button text-center ${variant === "text" ? "font-button-strong" : "font-button"} text-balance transition-colors duration-(--duration-base) cursor-pointer select-none`;
        // `disabled:` does not match an `<a>`: a disabled link wears the
        // disabled pair itself, in place of its variant.
        const heldBox = variant === "outline" || variant === "outline-danger" ? "border border-transparent" : variant === "link" ? "px-0" : variant === "text" ? "px-2" : "";
        const drawnByFill = variant !== "ghost" && variant !== "link" && variant !== "text" && variant !== "outline" && variant !== "outline-danger";
        const quiet = variant === "ghost" || variant === "text" || variant === "link";
        // Over a background layer it is drawn there: see `content`.
        const edge = variant === "tonal" && !showsBackground ? "action-tonal-edge" : "";
        const state =
            isLink && looksDisabled
                ? `${quiet ? DISABLED_QUIET_LINK : DISABLED_LINK} ${FORCED_EDGE_DISABLED} ${FORCED_LABEL_DISABLED}`
                : isHeld && !keepsLook
                  ? `${quiet ? HELD_QUIET_BUTTON : HELD_BUTTON} ${heldBox} ${FORCED_EDGE_DISABLED} ${FORCED_LABEL_DISABLED}`
                  : `${variantClass} ${edge} ${quiet ? disabledQuietClass : disabledClass} ${drawnByFill ? FORCED_EDGE : ""} ${FORCED_EDGE_DISABLED_ONLY}`;
        const layer = showsBackground ? "relative isolate overflow-hidden" : "";
        const classes = cn(`${base} ${s.box} ${s.text} ${s.gap} ${layer} ${state} ${isFlush ? `${FLUSH} ${fullWidth ? "w-[calc(100%+1rem)]" : ""}` : ""} ${className}`);
        return keepsLook ? withoutPressed(classes) : classes;
    });
</script>

{#snippet content()}
    {#if showsBackground && background}
        <!-- Under the label, over the fill: the button is an isolated stacking
        context, so -z-10 paints above its own background and below its content. -->
        <span aria-hidden="true" class={cn("pointer-events-none absolute inset-0 -z-10 rounded-[inherit] overflow-hidden", backgroundClass)}>
            {@render background()}
        </span>
        {#if variant === "tonal"}
            <!-- The edge of a tonal button, over the layer that would cover the button's own. -->
            <span aria-hidden="true" class="action-tonal-edge pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"></span>
        {/if}
    {/if}
    {#if loading && loadingIcon}
        <span aria-hidden="true" class="inline-flex shrink-0 items-center justify-center">
            {@render loadingIcon()}
        </span>
    {:else if loading}
        <span
            class="inline-block {sizeClass.spinner} shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80 motion-reduce:animate-pulse"
            aria-hidden="true"
        ></span>
    {/if}
    {#if text}
        {text}
    {:else if children}
        {@render children()}
    {/if}
{/snippet}

{#if isLink}
    <!-- A link that cannot be followed keeps its role and says it is
    unavailable; without an `href` it is not a Tab stop, as a disabled button
    is not. A held one is given the Tab stop back, so focus stays on it:
    `tabindex` is written before `href` is taken away, in that order (see
    `keepsTabStop`). -->
    <a
        tabindex={isHeld || keepsTabStop ? 0 : undefined}
        href={isDisabled ? undefined : href}
        class={buttonClasses}
        role={isDisabled ? "link" : undefined}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-busy={loading ? "true" : undefined}
        {...(domProps as unknown as HTMLAnchorAttributes)}
        onclick={handleLinkClick}
    >
        {@render content()}
    </a>
{:else}
    <button
        type={type ?? "button"}
        class={buttonClasses}
        disabled={!!disabled}
        aria-disabled={isHeld ? "true" : undefined}
        aria-busy={loading ? "true" : undefined}
        {...domProps}
        onclick={handleButtonClick}
    >
        {@render content()}
    </button>
{/if}
