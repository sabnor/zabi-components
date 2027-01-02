<script lang="ts">
    import { tick, untrack, type Snippet } from "svelte";
    import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
    import type { ButtonVariant, SizeVariant } from "../types/variants.js";
    import { defaultControlSize } from "../util/control-size.js";
    import { cn } from "../util/cn.js";
    import { UNAVAILABLE_LOOK_DELAY, withoutPressed } from "../util/unavailable-look.js";
    import { isDevBuild } from "../util/app-shell.js";
    import { badgeText, defaultBadgeLabel } from "../util/bottom-tab-bar.js";
    import Badge from "./Badge.svelte";

    /** The shared scale plus `xs`, which only the icon button has. */
    type IconButtonSize = SizeVariant | "xs";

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
         * `aria-disabled` and does nothing when pressed. A link is not
         * a toggle: `pressed` is ignored.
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
         * `xs` is a 24px box for dense, pointer-first layouts (card headers,
         * table rows). That is the WCAG 2.2 minimum target size and no more:
         * where the primary input is touch, use `sm` or larger.
         * `sm` and `md` are 44px on a touch screen; `class="size-11"` makes
         * the box 44px with a mouse too, beside a Button with `min-h-11`.
         * Without it, that of the nearest `ZabiSizeProvider`, or `md`.
         */
        size?: IconButtonSize;
        /**
         * Colour intent for the `ghost` and `outline` variants: `danger` is
         * the quiet destructive button (inline delete). Other variants ignore it.
         */
        tone?: "default" | "danger";
        /**
         * Makes this a toggle button. When defined (true or false) it renders
         * `aria-pressed` and a click flips it; bind it, or pass it one-way and
         * update your own state in `onclick`. Call `event.preventDefault()` in
         * `onclick` to keep the current state: do that whenever the parent
         * updates later (after a request, say) or may refuse the change, or the
         * button shows a state the parent does not have. Leave undefined for a
         * plain button.
         */
        pressed?: boolean;
        /**
         * Shows a spinner in place of the icon and makes the button
         * unavailable without taking focus from it: `aria-disabled` and
         * `aria-busy`, still a Tab stop, and a press does nothing. Do not
         * pass `disabled` for the same wait: `disabled` wins, and the button
         * loses the focus it had.
         */
        loading?: boolean;
        /**
         * Cannot be used for a moment, without the spinner. It looks as
         * `disabled` does and a press does nothing (no `onclick`, no toggle,
         * no submit or reset, no link followed), but it keeps focus and
         * stays a Tab stop, as `aria-disabled`. Use it where the button may
         * have focus when it turns (another player's turn, a limit that is
         * reached), and where a tooltip or a description on it says why. Use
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
        /** Required for icon-only usage (no visible text). */
        label?: string;
        /**
         * A count drawn on the button, in the attention colour, inside the
         * button's own box (so a bar or an `overflow` ancestor cannot cut it).
         * Nothing is drawn for 0, a negative number or when it is left out;
         * while `loading` it is hidden. At `xs` and `sm` there is no room for
         * a number: a dot is drawn instead. Needs `label`: the accessible name
         * becomes the label, a comma and `countLabel(count)`.
         */
        count?: number;
        /** What the count adds to the accessible name, after the label. Default: "3 new". */
        countLabel?: (count: number) => string;
        /** Above this the badge reads `99+`. The accessible name keeps the real count. */
        countMax?: number;
        class?: string;
        children?: Snippet;
    };

    let {
        variant = "primary",
        size: sizeGiven,
        tone = "default",
        pressed = $bindable(),
        disabled = false,
        loading = false,
        unavailable = false,
        unavailableLook = "immediate",
        type,
        href,
        label = "",
        count,
        countLabel = defaultBadgeLabel,
        countMax = 99,
        class: className = "",
        onclick,
        children,
        ...restProps
    }: Props = $props();

    const defaultSize = defaultControlSize();
    const size = $derived(sizeGiven ?? defaultSize());

    const isDisabled = $derived(!!disabled || loading || unavailable);

    /** A count is drawn only for a positive number, and not while loading. */
    const hasCount = $derived(typeof count === "number" && count > 0);
    const showCount = $derived(hasCount && !loading);
    /** `xs` and `sm` have no room for a number beside the icon: a dot. */
    const countAsDot = $derived(size === "xs" || size === "sm");
    const accessibleName = $derived(
        showCount && label ? `${label}, ${countLabel(count as number)}` : label || undefined,
    );

    $effect(() => {
        if (!isDevBuild() || !hasCount || label) return;
        console.warn(
            "[zabi-components] IconButton: `count` needs a `label`; without it the count has no accessible name.",
        );
    });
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
    const isToggle = $derived(pressed !== undefined && !isLink);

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

    function handleClick(
        event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement },
    ) {
        // A held button is not `disabled`, so the press reaches it: it
        // ends here, toggles nothing and submits nothing.
        if (isHeld) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        // Read before the handler runs: a parent that flips its own state in
        // `onclick` has already moved `pressed` by the time it returns.
        const next = !pressed;
        onclick?.(event);
        if (isToggle && !event.defaultPrevented) pressed = next;
    }

    /**
     * Square, on the same height scale as Button / Input / Select, so an icon
     * button sits flush in a toolbar beside a text button of the same size.
     * Previously these were 8–16px shorter than their own Button.
     *
     * On a coarse pointer `sm` and `md` are 44 by 44px, as Button, Input and
     * Select are 44px tall there, so the toolbar still lines up and the box
     * itself is the touch target. `lg` is 48px already.
     *
     * `xs` sits below that scale on purpose: no text control is 24px. Its
     * target is the box itself on every pointer type. An invisible larger hit
     * area was tried and removed: on touch it covered the visible edge of the
     * neighbouring button, so a tap there fired the wrong one.
     */
    const sizeClass = $derived.by(() => {
        if (size === "xs") return { box: "size-6", spinner: "size-3" };
        if (size === "sm") return { box: "size-8 pointer-coarse:min-h-11 pointer-coarse:min-w-11", spinner: "size-3.5" };
        if (size === "lg") return { box: "size-12", spinner: "size-5" };
        return { box: "size-10 pointer-coarse:min-h-11 pointer-coarse:min-w-11", spinner: "size-4" };
    });

    const disabledClass =
        "disabled:bg-action-disabled disabled:text-action-disabled-text disabled:border-transparent disabled:bg-none disabled:inset-shadow-none disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100";

    /** Forced colours: the browser greys a `disabled` button by itself, and nothing else. */
    const FORCED_DISABLED = "forced-colors:text-[color:GrayText]! forced-colors:border-[color:GrayText]";

    const isDangerTone = $derived(
        tone === "danger" && (variant === "ghost" || variant === "outline"),
    );

    const variantClass = $derived.by(() => {
        // The veil of the solid fills, as on Button. Not when disabled, and
        // not on a toggled-on button (`pressedClass`): that holds the pressed
        // fill flat, with its outline as the shape.
        const veil = disabled || (isToggle && pressed) ? "" : "bg-control-gradient ";
        const veilAccent = disabled || (isToggle && pressed) ? "" : "bg-control-gradient-accent ";
        if (isDangerTone) {
            const fill =
                "text-error hover:bg-action-danger-subtle active:bg-action-danger-subtle-hover active:scale-[0.98] motion-reduce:active:scale-100 focus-ring--danger";
            return variant === "outline"
                ? `bg-transparent border border-error-border hover:border-error ${fill}`
                : `bg-transparent ${fill}`;
        }
        switch (variant) {
            case "secondary":
                return "bg-action-secondary text-(color:--color-action-secondary-text,var(--color-headline)) hover:bg-action-secondary-hover active:bg-action-secondary-active active:scale-[0.98] motion-reduce:active:scale-100";
            case "tonal":
                return "bg-action-tonal text-action-tonal action-tonal-edge active:scale-[0.98] motion-reduce:active:scale-100";
            case "danger":
                return `${veil}bg-action-danger text-action-danger-text hover:bg-action-danger-hover active:bg-action-danger-active active:scale-[0.98] motion-reduce:active:scale-100 focus-ring--danger`;
            case "ghost":
                return "bg-transparent text-headline hover:bg-surface-hover active:bg-surface-active active:scale-[0.98] motion-reduce:active:scale-100 focus-ring--muted";
            case "outline":
                return "bg-transparent border border-action-outline text-headline hover:bg-surface-hover hover:border-action-outline-hover active:bg-surface-active active:scale-[0.98] motion-reduce:active:scale-100";
            case "link":
            case "text":
                return "bg-transparent text-link hover:text-link-hover focus-ring--muted";
            case "accent":
                return `${veilAccent}bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active active:scale-[0.98] motion-reduce:active:scale-100`;
            case "primary":
            default:
                return `${veil}bg-action-primary text-action-primary hover:bg-action-primary-hover active:bg-action-primary-active active:scale-[0.98] motion-reduce:active:scale-100`;
        }
    });

    /**
     * Held down, a toggled-on ghost or danger-tone button goes one step past its
     * hover fill (the `-subtle-active` roles): with a mouse the hover fill is
     * already showing, so the same fill would not show the press. The solid
     * variants have no further step and keep their fill.
     *
     * Pressed holds a fill that hover cannot reach and adds an inset outline in
     * the text colour, so the state is a shape as well as a colour. It is an
     * outline, not a ring: `.focus-ring` owns `box-shadow`, and an outline also
     * survives forced-colors mode.
     */
    const PRESSED_OUTLINE = "outline-2 -outline-offset-2 outline-current";
    const pressedClass = $derived.by(() => {
        if (!pressed) return "";
        const outline = PRESSED_OUTLINE;
        if (isDangerTone) {
            return `bg-action-danger-subtle hover:bg-action-danger-subtle-hover active:bg-action-danger-subtle-active ${outline}`;
        }
        switch (variant) {
            case "secondary":
                return `bg-action-secondary-active hover:bg-action-secondary-active ${outline}`;
            case "danger":
                return `bg-action-danger-active hover:bg-action-danger-active ${outline}`;
            case "ghost":
            case "outline":
            case "link":
            case "text":
                return `bg-action-primary-subtle text-link hover:bg-action-primary-subtle-hover active:bg-action-primary-subtle-active ${outline}`;
            case "tonal":
                // The tonal fill keeps its own hover and pressed steps; the
                // outline is what shows it is on.
                return outline;
            case "accent":
                return `bg-accent-active hover:bg-accent-active ${outline}`;
            case "primary":
            default:
                return `bg-action-primary-active hover:bg-action-primary-active ${outline}`;
        }
    });

    const buttonClasses = $derived.by(() => {
        const base =
            "inline-flex focus-ring items-center justify-center rounded-control shrink-0 transition-colors duration-(--duration-base) cursor-pointer select-none";
        // `disabled:` does not match an `<a>`: a disabled link wears the
        // disabled pair itself, in place of its variant. So does a held
        // button, which is not `:disabled` (it keeps focus): with the
        // variant's classes left out, none of its hover or pressed fills can
        // show. The box is a fixed square, so the border changes no size.
        // The transparent border is seen in forced colours only. There a
        // `disabled` button has one when it is an outline, and so does this.
        const edge = !isLink && !loading && variant !== "outline" ? "" : "border border-transparent";
        // On is still on while it cannot be pressed, as on a disabled toggle.
        const stillOn = isToggle && pressed && !loading ? PRESSED_OUTLINE : "";
        const state =
            looksDisabled && (isLink || isHeld)
                ? `bg-(--color-action-disabled) text-action-disabled-text ${edge} cursor-not-allowed ${FORCED_DISABLED} ${stillOn}`
                : `${variantClass} ${isLink ? "" : pressedClass} ${disabledClass}`;
        // Relative only for the badge: it is placed against the button's own box.
        const classes = cn(`${base} ${showCount ? "relative " : ""}${sizeClass.box} ${state} ${className}`);
        return keepsLook ? withoutPressed(classes) : classes;
    });
</script>

{#snippet content()}
    {#if loading}
        <span
            class="inline-block {sizeClass.spinner} shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80 motion-reduce:animate-pulse"
            aria-hidden="true"
        ></span>
    {:else if children}
        {@render children()}
    {/if}
    {#if showCount}
        <!-- Inside the box, in its upper end corner, whatever the size: the box
        edge is the outer edge, so nothing outside it can cut it. Decorative; the
        name carries the count. -->
        {#if countAsDot}
            <span
                class="pointer-events-none absolute end-0.5 top-0.5 size-2 rounded-full bg-error"
                aria-hidden="true"
                data-icon-button-count="dot"
            ></span>
        {:else}
            <Badge
                size="sm"
                emphasis="solid"
                variant="error"
                aria-hidden="true"
                data-icon-button-count="badge"
                class="pointer-events-none absolute end-0.5 top-0.5 h-[18px] min-h-[18px] min-w-[18px] px-[5px] py-0 text-[11px] leading-[18px] whitespace-nowrap"
            >
                {badgeText(count as number, countMax)}
            </Badge>
        {/if}
    {/if}
{/snippet}

{#if isLink}
    <!-- A held link is given its Tab stop back, so focus stays on it:
    `tabindex` is written before `href` is taken away, in that order. -->
    <a
        tabindex={isHeld || keepsTabStop ? 0 : undefined}
        href={isDisabled ? undefined : href}
        class={buttonClasses}
        role={isDisabled ? "link" : undefined}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-busy={loading ? "true" : undefined}
        aria-label={accessibleName}
        {...(restProps as unknown as HTMLAnchorAttributes)}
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
        aria-pressed={pressed}
        onclick={handleClick}
        aria-label={accessibleName}
        {...restProps}
    >
        {@render content()}
    </button>
{/if}
