<script lang="ts">
    import { getContext, onMount, tick, untrack, type Snippet } from "svelte";
    import type { HTMLAnchorAttributes, HTMLButtonAttributes, HTMLInputAttributes } from "svelte/elements";
    import Check from "@lucide/svelte/icons/check";
    import { cn } from "../util/cn.js";
    import { groupBinding } from "../util/hydration.js";
    import { CHIP_GROUP_CONTEXT_KEY, CHIP_STRINGS, type ChipGroupContext, type ChipStrings } from "../util/chip.js";
    import { TOUCH_HIT_AREA } from "../util/touch-target.js";
    import { isDevBuild } from "../util/app-shell.js";
    import { leaveRadioGroup } from "../util/radio-reach.js";
    import { cutTitle } from "../util/cut-title.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { generateId } from "../util/ssr-safe.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";

    /**
     * One type for the four forms, as Button has one for the button and the
     * link: a union of the elements' attributes is too large to carry through
     * a wrapper. Other attributes land on the element that is the control: the
     * `<a>`, the `<button>` or the `<input>`; `class` is always the chip's.
     */
    type Props = Omit<HTMLButtonAttributes, "class" | "type" | "value" | "onchange" | "children"> & {
        /** Makes the chip a link to this address, which works without scripts. */
        href?: string;
        target?: HTMLAnchorAttributes["target"];
        rel?: HTMLAnchorAttributes["rel"];
        download?: HTMLAnchorAttributes["download"];
        hreflang?: HTMLAnchorAttributes["hreflang"];
        /** With `href`: what `aria-current` says while `selected`. */
        current?: "page" | "true" | "step" | "location" | "date" | "time";
        /**
         * `checkbox` or `radio`: a real input under the chip, which submits in
         * a form without scripts. Without it (and without `href`) the chip is a
         * toggle button. Inside a ChipGroup with a `type`, the group's.
         * `submit` or `button`: a button that does not toggle. A press posts
         * the form (`submit`, with `name` and `value`) or only calls `onclick`;
         * `selected` is drawn as on a toggle and said with `aria-pressed`, and
         * the app decides it, as a server's answer does.
         */
        type?: "checkbox" | "radio" | "submit" | "button";
        /** Name the input is submitted under. Inside a ChipGroup with a `name`, the group's. */
        name?: string;
        /** What the input submits, and what a ChipGroup's `value` holds when it is chosen. */
        value?: string;
        /** The chip is chosen. Bindable; the one prop for `checked`, `aria-pressed` and `aria-current`. */
        selected?: boolean;
        required?: boolean;
        form?: string;
        /**
         * 28, 32, 40 or 44px tall. Below `xl`, on a coarse pointer the touch
         * target reaches 44px; the box does not grow. `xl` is 44px itself, so
         * the visible chip is the target and no layer reaches the next chip.
         */
        size?: "sm" | "md" | "lg" | "xl";
        /** An icon or an avatar before the label. */
        leading?: Snippet;
        /** A check icon before the label while selected. On for a checkbox and a toggle button, off for a link and a radio. */
        checkmark?: boolean;
        /**
         * A label too long for the chip goes on to as many lines as it needs
         * and the chip grows with it; `size` is then the height of one line.
         * Without it the label stays on one line and is cut with an ellipsis.
         * No effect in a group inside a ChipGroup with `layout="row"`: that row
         * scrolls sideways, so the whole label is there on one line.
         * Default false.
         */
        wrapLabel?: boolean;
        /**
         * A button chip (`type="submit"`, `"button"` or a toggle) while its
         * action is on its way, as Button's: `aria-busy` and `aria-disabled`,
         * a spinner over the label, the press swallowed. The label is hidden
         * from sight only: the chip keeps its name and its width, and stays a
         * Tab stop, so focus is not lost. To keep the label in view and the
         * chip in use, take `progress`. Ignored by a link
         * and by `checkbox` / `radio`, which are not actions.
         */
        loading?: boolean;
        /**
         * Something loads for this chip, such as what its filter shows: a line
         * along the bottom edge, and the words in the chip's description. The
         * label stays in view and a press still works. A
         * number from 0 to 1 is how much is done (0.4 is 40%), `true` is for
         * when that is not known. For every form of the chip, which can be used all the
         * while; for a press that is on its way, use `loading`.
         */
        progress?: number | boolean;
        /** Overrides for the built-in strings, said while `progress` is set. */
        strings?: Partial<ChipStrings>;
        /** Called with the new `selected` when a person changes it. */
        onchange?: (selected: boolean) => void;
        class?: string;
        children?: Snippet;
    };

    let {
        href,
        target,
        rel,
        download,
        hreflang,
        current = "true",
        type: typeProp,
        name: nameProp,
        value,
        selected = $bindable<Exclude<Props["selected"], undefined>>(),
        disabled = false,
        required,
        form,
        size = "md",
        leading,
        checkmark,
        wrapLabel = false,
        loading = false,
        progress = false,
        strings,
        onchange,
        onclick,
        class: className = "",
        children,
        ...restProps
    }: Props = $props();

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (selected === undefined) selected = false;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const group = getContext<ChipGroupContext | undefined>(CHIP_GROUP_CONTEXT_KEY);
    /** Inside a group that has a `type`, the group decides what is chosen. */
    const grouped = $derived(group?.type !== undefined && typeProp === undefined && href === undefined);
    const type = $derived(grouped ? group?.type : typeProp);
    const name = $derived(nameProp ?? (grouped ? group?.name : undefined));
    const isLink = $derived(href !== undefined && href !== null);
    const isInput = $derived(!isLink && (type === "checkbox" || type === "radio"));
    /** A button that does not toggle: the app says what is selected. */
    const isFixedButton = $derived(!isLink && (typeProp === "submit" || typeProp === "button"));
    const isDisabled = $derived(!!disabled || (grouped && !!group?.disabled));
    const chosen = $derived(grouped ? !!group?.isSelected(value ?? "") : !!selected);
    const showCheckmark = $derived(checkmark ?? (!isLink && type !== "radio"));

    function setChosen(next: boolean, report: boolean) {
        if (grouped) group?.change(value ?? "", next, report);
        else selected = next;
    }

    let input: HTMLInputElement | undefined = $state();
    /** The link or the button, where the chip is one. */
    let control: HTMLElement | undefined = $state();

    // A row brings the chip that was just chosen into view, whatever chose it.
    let appeared = true;
    $effect(() => {
        const chip = input ?? control;
        const now = chosen;
        if (!chip) return;
        untrack(() => {
            const key = `${name ?? ""} ${href ?? value ?? chip.textContent?.trim() ?? ""}`;
            group?.choice({ chip, key, chosen: now, appeared });
        });
        appeared = false;
    });
    $effect(() => {
        const chip = input ?? control;
        return () => {
            if (chip) group?.gone(chip);
        };
    });

    /**
     * The input is bound, so a choice made before the page hydrated is kept:
     * Svelte's binding finds the input changed and hands its state over here
     * instead of overwriting it (see util/hydration.ts). A choice adopted that
     * way came without a `change` event that anything heard, so it is reported
     * once, with a real `change` on the input, when the component has settled:
     * the callbacks and a form around it hear it as they hear a press.
     */
    let settling = true;
    let adopted = false;

    function take(next: boolean) {
        if (next === chosen) return;
        setChosen(next, false);
        if (settling) adopted = true;
    }

    // Chosen and disabled: in Safari the other radios would be out of reach of the keyboard.
    $effect(() => {
        void name;
        if (type === "radio" && chosen && isDisabled && input) return leaveRadioGroup(input);
    });

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("chip");
    const text = $derived(mergeStrings(CHIP_STRINGS, provided(), strings));
    const isProgressing = $derived(progress !== false && progress !== null);
    /** 0 to 1, or undefined while nobody knows. */
    const share = $derived(typeof progress === "number" && Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 1) : undefined);
    /** Rounded down, so only what is done says 100. The small term is for 0.29 * 100, which is 28.999999999999996. */
    const percent = $derived(share === undefined || share === 1 ? 100 : Math.min(Math.floor(share * 100 + 1e-9), 99));
    $effect(() => {
        if (!isDevBuild() || typeof progress !== "number" || !(progress > 1)) return;
        console.warn(`[zabi-components] Chip: \`progress\` is from 0 to 1, and it is ${progress}. For 40% give 0.4.`);
    });
    /**
     * `aria-describedby` hides a description given as `aria-description` or
     * `title`, so while the line is there that one is said first.
     */
    const ownDescription = $derived(
        isProgressing && !restProps["aria-describedby"]
            ? (restProps as { "aria-description"?: string | null })["aria-description"] || restProps.title || undefined
            : undefined,
    );
    const progressId = $derived(isProgressing ? generateId("chip-progress") : undefined);
    /**
     * The words are the control's description, not part of its name: the name
     * stays what is on the chip while the number changes.
     */
    const describedBy = $derived(
        progressId ? [restProps["aria-describedby"], ownDescription && `${progressId}-own`, progressId].filter(Boolean).join(" ") : restProps["aria-describedby"],
    );

    const NOT_CHOSEN = {};
    /** A radio on its own: its own value while it is checked. */
    const aloneBinding = groupBinding<unknown>(
        () => (selected ? value : NOT_CHOSEN),
        (picked) => take(picked === value),
        () => take(false),
    );
    /** A radio in a group: the group's value. */
    const groupedBinding = groupBinding<string>(
        () => group?.radioValue,
        (picked) => {
            if (group?.radioValue === picked) return;
            group?.change(picked, true, false);
            if (settling) adopted = true;
        },
        () => group?.restore(),
    );

    onMount(() => {
        // The bindings adopt in a microtask of their own, queued before this one.
        void tick().then(() => {
            settling = false;
            if (adopted) input?.dispatchEvent(new Event("change", { bubbles: true }));
        });
    });

    function handleInputChange(event: Event) {
        if (isDisabled) return;
        // A real change is its own report: nothing is left to tell.
        adopted = false;
        const checked = (event.currentTarget as HTMLInputElement).checked;
        setChosen(checked, true);
        onchange?.(checked);
    }

    /** Loading without `disabled`: unavailable, and still where focus is (see Button). */
    const isBusy = $derived(loading && !disabled);

    function handleButtonClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
        if (isBusy) {
            // The press ends here: it does not submit, toggle or reach `onclick`.
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        onclick?.(event);
        if (event.defaultPrevented || isDisabled) return;
        if (isFixedButton) return;
        selected = !selected;
        onchange?.(selected);
    }

    /** A disabled link has no `href`, but a pointer can still press it. */
    function handleLinkClick(event: MouseEvent) {
        if (isDisabled) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        (onclick as ((event: MouseEvent) => void) | null | undefined)?.(event);
    }

    /**
     * 28 / 32 / 40 / 44px, a fixed height: without `wrapLabel` one line is all
     * a chip ever holds. The padding is 10 / 12 / 16 / 20px.
     * `[max-inline-size:100%]`: never wider than the row or cell it is in, so a label
     * longer than that is cut with an ellipsis (its `title` then holds the
     * whole label) instead of making the page scroll sideways.
     */
    const SIZE = { sm: "h-7 px-[10px]", md: "h-8 px-3", lg: "h-10 px-4", xl: "h-11 px-5" } as const;
    /**
     * `wrapLabel`: the same height as a minimum, with the padding that leaves
     * exactly one line in it. The corners stop at half of one line's height: a
     * full pill around five lines would cut into the first and the last.
     */
    const SIZE_WRAP = {
        sm: "min-h-7 px-[10px] py-1 rounded-[min(var(--radius-pill),0.875rem)]",
        md: "min-h-8 px-3 py-[6px] rounded-[min(var(--radius-pill),1rem)]",
        lg: "min-h-10 px-4 py-2 rounded-[min(var(--radius-pill),1.25rem)]",
        xl: "min-h-11 px-5 py-2 rounded-[min(var(--radius-pill),1.375rem)]",
    } as const;
    /**
     * The line of `progress` starts where the bottom edge is straight, just
     * short of the corner's radius (half the height), and in rem, as the height
     * is. A chip of a letter or two keeps a third of its width for it.
     */
    const PROGRESS_INSET = {
        sm: "inset-x-[min(0.75rem,33%)]",
        md: "inset-x-[min(0.875rem,33%)]",
        lg: "inset-x-[min(1.125rem,33%)]",
        xl: "inset-x-[min(1.25rem,33%)]",
    } as const;
    const flow = $derived(wrapLabel ? "whitespace-normal text-start hyphens-auto [overflow-wrap:anywhere]" : "whitespace-nowrap rounded-pill");
    const box = $derived(wrapLabel ? (SIZE_WRAP[size] ?? SIZE_WRAP.md) : (SIZE[size] ?? SIZE.md));
    const FORCED = "forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[color:Highlight]";

    const base = $derived(
        `group/chip chip-edge relative inline-flex [max-inline-size:100%] shrink-0 cursor-pointer select-none items-center justify-center gap-[6px] ${flow} text-sm transition-colors duration-(--duration-base) motion-reduce:transition-none ${box} ${TOUCH_HIT_AREA} ${isDisabled ? "pointer-events-none cursor-not-allowed opacity-50" : ""}`,
    );

    /**
     * A link and a button read `selected`. The hand-written chip colours are
     * outside every layer, so they cannot be overridden by a variant of
     * another colour: the two states are two class lists, never both.
     */
    const elementClasses = $derived(
        cn(
            base,
            "focus-ring",
            chosen
                ? `bg-chip-selected hover:bg-chip-selected-hover active:bg-chip-selected-active text-chip-selected-text font-semibold ${FORCED}`
                : "bg-chip hover:bg-chip-hover active:bg-chip-active text-chip-text font-medium",
            isBusy && "cursor-progress",
            className,
        ),
    );

    /**
     * An input is chosen by the browser, and the look follows its `:checked`
     * (not `selected`), so a choice made before hydration shows at once.
     * Every colour is a `has-` or `not-has-` variant: with the plain
     * hand-written class on the label, the unlayered rule would win over the
     * selected variant.
     */
    const labelClasses = $derived(
        cn(
            base,
            "focus-ring font-medium not-has-[:checked]:bg-chip not-has-[:checked]:text-chip-text not-has-[:checked]:hover:bg-chip-hover not-has-[:checked]:active:bg-chip-active has-[:checked]:bg-chip-selected has-[:checked]:text-chip-selected-text has-[:checked]:font-semibold has-[:checked]:hover:bg-chip-selected-hover has-[:checked]:active:bg-chip-selected-active",
            "has-[:checked]:forced-colors:outline-2 has-[:checked]:forced-colors:-outline-offset-2 has-[:checked]:forced-colors:outline-[color:Highlight]",
            "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring",
            className,
        ),
    );

    /** The real input, stretched over the chip and transparent, so a press lands on it. */
    const INPUT_CLASSES = "absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-pill opacity-0 outline-none disabled:cursor-not-allowed";
</script>

{#snippet inner(checkClass: string)}
    {#if showCheckmark}
        <Check class="size-3.5 shrink-0 {checkClass}" aria-hidden="true" />
    {/if}
    {#if leading}
        <span class="inline-flex shrink-0 items-center">{@render leading()}</span>
    {/if}
    {#if children}
        <!-- Without `wrapLabel` cut with an ellipsis when the chip has no more room; the
        whole label is then this span's `title`, which is not part of the chip's name. -->
        <span class={wrapLabel ? "min-w-0" : "min-w-0 truncate"} {@attach wrapLabel ? undefined : cutTitle}>{@render children()}</span>
    {/if}
{/snippet}

{#snippet progressLine()}
    {#if isProgressing}
        <!-- In the label's own colour, which reads on every fill of the chip.
        Forced colours outline a selected chip on its edge, so there the line is above it. -->
        <span
            class="pointer-events-none absolute bottom-0 h-[3px] overflow-hidden rounded-full bg-current/25 forced-colors:bottom-[3px] forced-colors:bg-[GrayText] {PROGRESS_INSET[size] ?? PROGRESS_INSET.md}"
            data-chip-progress={share === undefined ? "unknown" : "share"}
            aria-hidden="true"
        >
            {#if share === undefined}
                <span class="chip-progress-unknown absolute inset-y-0 w-full rounded-full bg-current motion-reduce:animate-pulse forced-colors:bg-[Highlight]"></span>
            {:else}
                <span
                    class="absolute inset-y-0 start-0 rounded-full bg-current transition-[width] duration-(--duration-base) motion-reduce:transition-none forced-colors:bg-[Highlight]"
                    style="width: {share * 100}%"
                ></span>
            {/if}
        </span>
        <!-- `hidden` keeps it out of the name; a description reads it all the same. -->
        <span id={progressId} hidden>{share === undefined ? text.loading : text.loadingShare(percent)}</span>
        {#if ownDescription}
            <span id="{progressId}-own" hidden>{ownDescription}</span>
        {/if}
    {/if}
{/snippet}

{#if isLink}
    <!-- A link that cannot be followed keeps its role and says it is unavailable, as Button's does. -->
    <a
        bind:this={control}
        href={isDisabled ? undefined : href}
        {target}
        {rel}
        {download}
        {hreflang}
        class={elementClasses}
        role={isDisabled ? "link" : undefined}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-current={chosen ? current : undefined}
        {...restProps as unknown as HTMLAnchorAttributes}
        aria-describedby={describedBy}
        onclick={handleLinkClick}
    >
        {@render inner(chosen ? "" : "hidden")}
        {@render progressLine()}
    </a>
{:else if isInput}
    <label class={labelClasses} data-chip-form={type}>
        <!-- One branch per type: a binding needs a type it can read. -->
        {#if type === "checkbox"}
            <input
                bind:this={input}
                type="checkbox"
                {name}
                {value}
                {required}
                {form}
                bind:checked={() => chosen, take}
                disabled={isDisabled}
                class={INPUT_CLASSES}
                onchange={handleInputChange}
                {...restProps as unknown as HTMLInputAttributes}
                aria-describedby={describedBy}
            />
        {:else if grouped}
            <input
                bind:this={input}
                type="radio"
                {name}
                {value}
                required={required ?? (group?.required || undefined)}
                {form}
                bind:group={groupedBinding.value}
                disabled={isDisabled}
                class={INPUT_CLASSES}
                onchange={handleInputChange}
                {...restProps as unknown as HTMLInputAttributes}
                aria-describedby={describedBy}
            />
        {:else}
            <input
                bind:this={input}
                type="radio"
                {name}
                {value}
                {required}
                {form}
                bind:group={aloneBinding.value}
                disabled={isDisabled}
                class={INPUT_CLASSES}
                onchange={handleInputChange}
                {...restProps as unknown as HTMLInputAttributes}
                aria-describedby={describedBy}
            />
        {/if}
        {@render inner("hidden group-has-checked/chip:block")}
        {@render progressLine()}
    </label>
{:else}
    <button
        bind:this={control}
        type={typeProp === "submit" ? "submit" : "button"}
        {name}
        {value}
        {form}
        class={elementClasses}
        {disabled}
        aria-pressed={chosen}
        aria-busy={isBusy ? "true" : undefined}
        aria-disabled={isBusy ? "true" : undefined}
        {...restProps}
        aria-describedby={describedBy}
        onclick={handleButtonClick}
    >
        {#if isBusy}
            <!-- The label stays in the chip, only unseen, so the width and the name do not change. -->
            <span class="inline-flex min-w-0 items-center justify-center gap-[6px] opacity-0">
                {@render inner(chosen ? "" : "hidden")}
            </span>
            <span
                class="pointer-events-none absolute inline-block size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-pulse"
                aria-hidden="true"
            ></span>
        {:else}
            {@render inner(chosen ? "" : "hidden")}
        {/if}
        {@render progressLine()}
    </button>
{/if}
