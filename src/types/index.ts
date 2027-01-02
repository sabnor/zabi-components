// Types index file for zabi-components
// Re-export all types for easy importing

export * from './events.js';
export * from './variants.js';
export * from './page.types.js';

// Component type definitions
// Enhanced component type with proper event handling for Svelte 5
import type { Component, Snippet } from 'svelte';
import type {
    HTMLAnchorAttributes,
    HTMLAttributes,
    HTMLButtonAttributes,
    HTMLFieldsetAttributes,
    HTMLInputAttributes,
    HTMLTextareaAttributes,
    SVGAttributes,
} from 'svelte/elements';
import type { AppNavigationStrings, BottomTabBarItem, BottomTabBarMore } from '../components/util/bottom-tab-bar.js';
import type {
    AppShellNavigationContext,
    AppShellNavigationMode,
} from '../components/util/app-shell.js';
import type { CalendarEvent, CalendarStrings } from '../components/util/calendar.js';
import type { RevealEffect, RevealTrigger } from '../components/util/reveal.js';
import type {
    Photo,
    PhotoGridSelectDetail,
    PhotoGridStrings,
    PhotoKey,
    PhotoViewerAction,
    PhotoViewerCloseReason,
    PhotoViewerStrings,
} from '../components/util/photo.js';
import type { ReturnFocusTarget } from '../components/util/focus-utils.js';
import type { FieldError, FieldRequired } from '../components/util/field.js';
import type { ModalCloseReason, ModalPresentation } from '../components/util/modal.js';
import type {
    BottomSheetCloseReason,
    BottomSheetSnap,
} from '../components/util/bottom-sheet.js';
import type {
    BadgeVariant,
    ButtonSize,
    ButtonVariant,
    CardVariant,
    OnFillTone,
    SurfaceTone,
    ExtendedSemanticVariant,
    SemanticVariant,
    SizeVariant,
} from './variants.js';
import type { AvatarGroupStrings, AvatarPerson, AvatarSize } from '../components/util/avatar.js';
import type { ChartAnnotation, ChartColor, ChartDatum, ChartFormat, ChartReference, ChartSeries } from '../components/util/chart.js';
import type { ProgressStrings } from '../components/util/progress.js';
import type { SkeletonStrings } from '../components/util/skeleton.js';
import type { CodeFieldMode, CodeFieldStrings } from '../components/util/code-field.js';
import type { NumberFieldStrings, NumberIssue } from '../components/util/number-field.js';
import type { MultiSelectOption, MultiSelectStrings } from '../components/util/multi-select.js';
import type { RatingStrings } from '../components/util/rating.js';
import type {
    StepperItem,
    StepperLayout,
    StepperOrientation,
    StepperStrings,
} from '../components/util/stepper.js';
import type { MonthFieldStrings } from '../components/util/month-field.js';
import type { ChipStrings } from '../components/util/chip.js';
import type { CheckboxGroupStrings } from '../components/util/checkbox-group.js';
import type { PaginationStrings } from '../components/util/pagination.js';
import type { BreadcrumbItem, BreadcrumbsStrings } from '../components/util/breadcrumbs.js';
import type { SegmentedControlOption } from '../components/util/segmented-control.js';

export type ZabiComponent<T extends Record<string, any> = Record<string, any>, E extends Record<string, any> = Record<string, any>> = Component<T, E>;

/*
 * The `*Props` interfaces below describe what each component accepts today;
 * `tests/exported-types.test.ts` compares them with the component's own
 * `Props`, so they cannot drift again.
 */

// Button component props and events
export interface ButtonProps extends Omit<HTMLButtonAttributes, 'class'> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    loading?: boolean;
    /** Looks as `disabled` does and ignores a press, but keeps focus and stays a Tab stop. */
    unavailable?: boolean;
    /** `'delayed'` keeps the ordinary look for the first second of `unavailable`. Default `'immediate'`. */
    unavailableLook?: 'immediate' | 'delayed';
    /** Replaces the built-in spinner while `loading`; drawn `aria-hidden`. */
    loadingIcon?: Snippet;
    type?: 'button' | 'submit' | 'reset';
    /**
     * Where the link goes. Makes this an `<a>` that looks the same. While
     * `disabled`, `loading` or `unavailable` it has no `href` and is
     * `aria-disabled`.
     */
    href?: string;
    /** With `href`: where the link opens. */
    target?: HTMLAnchorAttributes['target'];
    /** With `href`: the link's relationship, such as `noopener`. */
    rel?: HTMLAnchorAttributes['rel'];
    /** With `href`: download the address instead of opening it. */
    download?: HTMLAnchorAttributes['download'];
    hreflang?: HTMLAnchorAttributes['hreflang'];
    referrerpolicy?: HTMLAnchorAttributes['referrerpolicy'];
    ping?: HTMLAnchorAttributes['ping'];
    text?: string;
    /** Stretch to the width of the container. */
    fullWidth?: boolean;
    /**
     * For `text` and `ghost`: the label starts, and at the end of a row ends, where
     * the text of the column does. The hover fill reaches 8px past it at both sides.
     */
    flush?: boolean;
    class?: string;
    children?: Snippet;
    /**
     * A layer drawn behind the label and inside the button's shape, such as
     * a texture or an image (`aria-hidden`, no pointer events). Hidden while
     * the button is disabled, loading or unavailable. The app checks the label's contrast
     * over it.
     */
    background?: Snippet;
    /** Classes for the box that holds `background`, the button's direct child (a blend mode, a hover reveal). */
    backgroundClass?: string;
    /** Keep drawing `background` while `loading` (not while `disabled`). Default false. */
    backgroundWhileLoading?: boolean;
    /** `false` draws a solid fill flat, without the gradient and top highlight. Default true. */
    gradient?: boolean;
}

export interface ButtonEvents {
    click: { value: boolean; event: MouseEvent };
}

// Heading component props
export interface HeadingProps extends Omit<HTMLAttributes<HTMLHeadingElement>, 'class'> {
    level?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Visual size, when it should differ from the semantic level. */
    size?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Heading text. Ignored when `children` is provided. */
    text?: string;
    /** Text colour: `headline` by default; `inherit`, `on-brand` or `on-accent` on a filled block. */
    tone?: 'headline' | OnFillTone;
    /** `heading` (default) or `display`: the second face and larger steps. */
    variant?: 'heading' | 'display';
    /**
     * With `variant="display"`: the size grows smoothly with the viewport
     * between the phone step and the desktop step, instead of jumping at `sm`.
     */
    fluid?: boolean;
    /**
     * Steps the text down until it fits on one line, no lower than 0.75rem,
     * where it wraps. The size it has without `fit` is the largest. With
     * `{ keepLineHeight: true }` the line height does not shrink with it.
     * `min` is another smallest size (a CSS length), `lines` the most lines
     * the text may take before it gets smaller.
     */
    fit?: boolean | { min?: string; lines?: number; keepLineHeight?: boolean };
    class?: string;
    children?: Snippet;
}

// Icon component props
export interface IconProps {
    /** The icon component, e.g. an `@lucide/svelte` icon. */
    icon: Component<{ size?: number | string; class?: string; strokeWidth?: number | string }>;
    /**
     * On zabi's size scale: `xs` 12px, `sm` 16px, `md` 20px (default), `lg`
     * 24px; `inherit` is 1em, the size of the text around it.
     */
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'inherit';
    /**
     * Gives the icon a name (`role="img"`). Without it the icon is
     * decorative and hidden from assistive technology.
     */
    label?: string;
    strokeWidth?: number | string;
    class?: string;
}

// Block component props
export interface BlockProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    /** `neutral` (the card surface), `tint`, `brand` or `accent`. */
    tone?: SurfaceTone;
    /** A fill the app chooses, any CSS colour. Wins over `tone`; the app checks the contrast of the pair. */
    fill?: string;
    /** The label colour on `fill`. */
    onFill?: string;
    /** Inner space: `none`, `sm`, `md` (default) or `lg`. */
    padding?: 'none' | 'sm' | 'md' | 'lg';
    /** The element, `div` by default. */
    as?: 'div' | 'section' | 'header' | 'footer' | 'article' | 'aside';
    /** A Block does not break out of a padded parent: put it outside, or pass a negative inline margin (`-mx-4`). */
    class?: string;
    children?: Snippet;
}

// Card component props
export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class'> {
    variant?: CardVariant;
    /** `neutral` (default), `tint`, `brand` or `accent`; brand and accent re-point text, links and controls inside. */
    tone?: SurfaceTone;
    /** A fill the app chooses, any CSS colour. Wins over `tone`; the app checks the contrast of the pair. */
    fill?: string;
    /** The label colour on `fill`. */
    onFill?: string;
    /** The card is an `<a>`. A link card must not contain other interactive elements; a card with actions takes neither `href` nor `onclick`. */
    href?: string;
    target?: HTMLAnchorAttributes['target'];
    rel?: string;
    /** The card is a `<button>` (ignored with `href`): `submit` posts the form around it. Like a link card it must not contain other interactive elements. */
    type?: 'submit' | 'button' | 'reset';
    /** With `type`: the name the button submits under. */
    name?: string;
    /** With `type`: what the button submits. */
    value?: string;
    /** With `type`: the id of the form it belongs to. */
    form?: string;
    /** With `type`: the card cannot be pressed. */
    disabled?: boolean;
    /** With `type`: the action is on its way (`aria-busy`, `aria-disabled`); the press is swallowed and the card stays a Tab stop. */
    loading?: boolean;
    size?: SizeVariant;
    fullWidth?: boolean;
    class?: string;
    /** The whole card is a control. For content that is only read; a press on a control inside is that control's alone. */
    onclick?: (event: MouseEvent) => void | Promise<void>;
    /** Names the card when it is interactive and its content does not. */
    "aria-label"?: string | null;
    /** The card arrives with motion: `true` or `"rise"`, `"fade"`, `"scale"`. Off by default; nothing is left on the card once it has arrived. */
    reveal?: boolean | RevealEffect;
    /** With `reveal`: `"scroll"` (default, as it scrolls into view) or `"load"` (once, when first drawn). */
    revealOn?: RevealTrigger;
    /** With `reveal`: the card's place in a stagger, from 0. */
    revealIndex?: number;
    children?: Snippet;
}

// Input component props and events
export interface InputProps
    extends Omit<
        HTMLInputAttributes,
        | 'class'
        | 'size'
        | 'value'
        | 'type'
        | 'id'
        | 'name'
        | 'placeholder'
        | 'required'
        | 'disabled'
        | 'oninput'
        | 'onblur'
        | 'aria-label'
        | 'aria-describedby'
    > {
    /** Omit to auto-generate. */
    id?: string;
    type?: string;
    value?: string;
    name?: string;
    label?: string;
    /**
     * The label is not drawn and stays as the field's name. Inside a
     * FormField, whose label names the field, nothing is added.
     */
    hideLabel?: boolean;
    placeholder?: string;
    required?: FieldRequired;
    disabled?: boolean;
    loading?: boolean;
    size?: SizeVariant;
    variant?: SemanticVariant;
    /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
    message?: string;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field. It marks the field invalid and is announced; it wins over `variant` and `message`. */
    error?: FieldError;
    /** Ids of other elements that describe the field. The hint and the message are added after them. */
    'aria-describedby'?: string | null;
    /** Drawn inside the field, before the text. */
    leading?: Snippet;
    /** Drawn inside the field, after the text. */
    trailing?: Snippet;
    /** With `type="password"`: a button that shows the password as text, and hides it again. On by default; `false` leaves it out. */
    revealable?: boolean;
    /** Accessible name of that button, the same in both states. */
    revealLabel?: string;
    oninput?: (event: Event) => void;
    onblur?: (event: Event) => void;
    'aria-label'?: string;
    class?: string;
}

export interface InputEvents {
    input: { value: string; event: Event };
    change: { value: string; event: Event };
    focus: { event: FocusEvent };
    blur: { event: FocusEvent };
}

// Checkbox component props and events
export interface CheckboxProps
    extends Omit<
        HTMLInputAttributes,
        'class' | 'id' | 'name' | 'value' | 'disabled' | 'checked' | 'type' | 'onchange'
    > {
    id?: string;
    name?: string;
    value?: string;
    checked?: boolean;
    defaultChecked?: boolean;
    disabled?: boolean;
    loading?: boolean;
    label?: string;
    /** Drawn in place of the label text: a name in `<bdi translate=no>`, or words with a link. It names the control; `label` is not needed with it. */
    labelContent?: Snippet;
    /**
     * Drawn inside the one label, between the box and the label text. A
     * leading image should have an empty alt: the label names the row.
     */
    leading?: Snippet;
    /** A line under the label, inside it, tied to the box with `aria-describedby`; not part of the name. */
    description?: string;
    /** What a screen reader says for the description, in its place in `aria-describedby`; not drawn. */
    descriptionSpoken?: string;
    /** Where the box sits in the row: `end` puts it last, at the far edge. */
    controlPosition?: 'start' | 'end';
    variant?: SemanticVariant;
    /** Status text under the control. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
    message?: string;
    /** Help text under the control, read out with it. */
    hint?: string;
    /** An error under the control: an alert, tied to the input; a checkbox also gets `aria-invalid`. It wins over `variant` and `message`. */
    error?: FieldError;
    onchange?: (event: Event) => void;
    /** Same as `onchange`; both are called. */
    onChange?: (event: Event) => void;
    class?: string;
}

export interface CheckboxEvents {
    change: { checked: boolean; event: Event };
}

// Select component props and events
export interface SelectProps
    extends Omit<
        HTMLButtonAttributes,
        | 'class'
        | 'value'
        | 'name'
        | 'disabled'
        | 'type'
        | 'onchange'
        | 'onclick'
        | 'aria-describedby'
        | 'children'
    > {
    /** Id of the trigger. Omit to auto-generate. */
    id?: string;
    options?: Array<{ value: string | number; label: string; disabled?: boolean; lang?: string }>;
    value?: string | number | undefined;
    searchable?: boolean;
    searchPlaceholder?: string;
    maxMenuHeight?: string;
    menuWidth?: string;
    /** `auto` (the default): a BottomSheet on a phone, under the field elsewhere. */
    presentation?: "auto" | "popover" | "sheet" | "native";
    /** In a sheet, a short list (up to six options) without a search field gets a sheet as tall as the list. Default `true`; `false` keeps the half-height sheet. */
    sheetFit?: boolean;
    /** The list opens in the browser's top layer, above transformed, animated or clipping ancestors. Default `true`; `false` keeps it in the page's flow. */
    topLayer?: boolean;
    /** The component's own texts; see `SelectStrings`. The single-text props win over it. */
    strings?: Partial<import("../components/util/select.js").SelectStrings>;
    noResultsText?: string;
    isLoading?: boolean;
    loadingText?: string;
    emptyStateTitle?: string;
    emptyStateDescription?: string;
    emptyStateActionLabel?: string;
    onemptystateaction?: () => void;
    placeholder?: string;
    label?: string;
    /** When set, a hidden input submits the selected value with native forms. */
    name?: string;
    required?: FieldRequired;
    disabled?: boolean;
    size?: SizeVariant;
    variant?: 'default' | 'success' | 'warning' | 'error';
    /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
    message?: string;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field. It marks the field invalid and is announced; it wins over `variant` and `message`. */
    error?: FieldError;
    /** Ids of other elements that describe the field. The hint and the message are added after them. */
    'aria-describedby'?: string | null;
    onchange?: (event: Event) => void;
    class?: string;
}

// RadioGroup component props
export interface RadioGroupOption {
    value: string;
    label: string;
    disabled?: boolean;
    description?: string;
    /** What a screen reader says for the description, in its place; it is not drawn. */
    descriptionSpoken?: string;
}

/** What `RadioGroupProps.optionVisual` is told about its option. */
export interface RadioGroupOptionState {
    checked: boolean;
    disabled: boolean;
}

export interface RadioGroupProps extends Omit<HTMLFieldsetAttributes, 'class' | 'name' | 'disabled'> {
    class?: string;
    options: RadioGroupOption[];
    /** Selected value; `bind:value`. Use `undefined` for no selection. */
    value?: string | undefined;
    defaultValue?: string | undefined;
    name?: string;
    disabled?: boolean;
    legend?: string;
    label?: string;
    chosenRing?: boolean;
    /** `"list"` (default) is a column of rows; `"tile"` a wrapping grid of tiles. */
    appearance?: 'list' | 'tile';
    /** A picture of the option, hidden from assistive technology; the label stays the name. */
    optionVisual?: Snippet<[RadioGroupOption, RadioGroupOptionState]>;
    /** Tiles: a fixed number of equal columns instead of as many as fit. */
    columns?: number;
    /** Tiles: the narrowest a tile gets (any CSS length, default `7rem`). */
    tileMinWidth?: string;
    /** Tiles: `"column"` (default) picture above the label; `"row"` picture beside the text. */
    tileLayout?: 'column' | 'row';
    /** Help text under the options, read out with the group (`aria-describedby`). */
    hint?: string;
    /** An error under the options: an alert, tied to the group with `aria-describedby`; the fieldset is a `radiogroup` with `aria-invalid` while it has one. */
    error?: FieldError;
    /** One of the options has to be chosen: `aria-required` on the group, and `required` radios when there is a `name`. */
    required?: FieldRequired;
}

// CheckboxGroup component props
export interface CheckboxGroupOption {
    value: string;
    label: string;
    disabled?: boolean;
    description?: string;
    /** What a screen reader says for the description, in its place; it is not drawn. */
    descriptionSpoken?: string;
}

/** What `CheckboxGroupProps.onchange` is called with. */
export interface CheckboxGroupChangeDetail {
    value: string[];
}

export interface CheckboxGroupProps extends Omit<HTMLFieldsetAttributes, 'class' | 'name' | 'disabled' | 'onchange'> {
    class?: string;
    options: CheckboxGroupOption[];
    /** The values of the ticked options, in the order they were ticked; `bind:value`. `undefined` becomes an empty array. */
    value?: string[] | undefined;
    /** What is ticked while `value` is `undefined`. */
    defaultValue?: string[] | undefined;
    /** Name every box is submitted under: one field per ticked option. */
    name?: string;
    disabled?: boolean;
    legend?: string;
    label?: string;
    /** The group name when no legend is shown. */
    'aria-label'?: string;
    /** Help text under the options, read out with the group (`aria-describedby`). */
    hint?: string;
    /** An error under the options: an alert, tied to the group with `aria-describedby`; every box has `aria-invalid` and the fieldset `data-invalid`. */
    error?: FieldError;
    /** At least one option has to be ticked; the same as `min={1}`. */
    required?: FieldRequired;
    /** The least number of ticked options. While fewer are ticked, each box that can still be ticked is required: `required` with a `name`, `aria-required` without. */
    min?: number;
    /** The most ticked options. At that number the boxes that are not ticked are disabled, and `strings.maxHint` says why. */
    max?: number;
    /** The words the group says: `maxHint`, a function of the limit. */
    strings?: Partial<CheckboxGroupStrings>;
    /** Called with the new `value` when a person changes it. */
    onchange?: (detail: CheckboxGroupChangeDetail) => void;
}

// PickerField component props
export interface PickerFieldProps
    extends Omit<
        HTMLButtonAttributes,
        | 'class'
        | 'value'
        | 'name'
        | 'disabled'
        | 'type'
        | 'onclick'
        | 'aria-describedby'
        | 'aria-haspopup'
        | 'aria-expanded'
        | 'aria-controls'
        | 'children'
    > {
    /** Id of the control. Omit to auto-generate. */
    id?: string;
    /** The label above the field. As a combobox the control is named by it alone; as a plain button its name is the label and the value. */
    label?: string;
    /** The text of what is chosen. It is display text; `formValue` is what a form sends. */
    value?: string;
    /** Shown in the placeholder colour while there is no `value`. */
    placeholder?: string;
    /** How many lines the value may take: `"all"` wraps it (default), `2` or `1` cut it with "…". */
    lines?: 1 | 2 | 'all';
    /** `"field"` (default) is the boxed field; `"row"` has no edge or fill at rest and fills on hover, as a navigation row. */
    appearance?: 'field' | 'row';
    /** An icon or an avatar before the text. */
    leading?: Snippet;
    /** Replaces the chevron at the end: a calendar or a clock, say. It is decoration, so it should be `aria-hidden`. */
    trailing?: Snippet;
    /** Replaces the value text, for rich content. The control is still named by `value`, so give that too. */
    children?: Snippet;
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    /** Draws the label's asterisk and sets `aria-required` on the combobox. Where the control is a plain button, "(required)" (the shared word) is read in its name instead. Needs a `label`. */
    required?: FieldRequired;
    /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
    message?: string;
    variant?: 'default' | 'success' | 'warning' | 'error';
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field, announced. The combobox has `aria-invalid="true"` and `data-invalid="true"`; a plain button or a link has `data-invalid` only. It wins over `variant` and `message`. */
    error?: FieldError;
    /** What the control opens: `aria-haspopup`. Default `"dialog"`. With `"dialog"` or `"listbox"` and a name, the button is a select-only combobox; with `"menu"` or `"true"` it stays a button. Not put on a link. */
    haspopup?: 'dialog' | 'listbox' | 'menu' | 'true';
    /** Whether what it opens is open now: `aria-expanded`, and the chevron turns. Left out, a combobox says `false` and a plain button says nothing. Not put on a link. */
    expanded?: boolean;
    /** Id of what it opens: `aria-controls`. Give it while `expanded` is true: an open combobox has to say what it opened. */
    controls?: string;
    /** Makes the control a link to this address, which works without scripts: a page that does the picking. With scripts, `onclick` may call `preventDefault()` and open a sheet instead. */
    href?: string;
    /** With `href`: where the link opens. */
    target?: HTMLAnchorAttributes['target'];
    /** With `href`: the link's relationship, such as `noopener`. */
    rel?: HTMLAnchorAttributes['rel'];
    /** The name a hidden input submits `formValue` under. Without it there is no hidden input. */
    name?: string;
    /** What the form submits for the choice, such as an id. */
    formValue?: string;
    /** The inner `<button>` (or `<a>`). Bindable: the app focuses it when its sheet closes, so a keyboard user is back where they were. */
    element?: HTMLButtonElement | HTMLAnchorElement | null;
    /** Ids of other elements that describe the field. The hint and the message are added after them. */
    'aria-describedby'?: string | null;
    onclick?: (event: MouseEvent) => void;
    class?: string;
}

export interface SelectEvents {
    change: { value: string; event: Event };
}

// Textarea component props and events
export interface TextareaProps
    extends Omit<
        HTMLTextareaAttributes,
        | 'class'
        | 'value'
        | 'id'
        | 'name'
        | 'placeholder'
        | 'required'
        | 'disabled'
        | 'rows'
        | 'oninput'
        | 'aria-describedby'
    > {
    id?: string;
    value?: string;
    name?: string;
    label?: string;
    /**
     * The label is not drawn and stays as the field's name. Inside a
     * FormField, whose label names the field, nothing is added.
     */
    hideLabel?: boolean;
    placeholder?: string;
    required?: FieldRequired;
    rows?: number;
    /** The resize grip: `auto` (default) is vertical with a mouse and none on a touch screen. */
    resize?: 'auto' | 'none' | 'vertical';
    /** The padding and the text size, as on Input. Without it, that of the nearest `ZabiSizeProvider`, or `md`. The height comes from `rows` or `autogrow`. */
    size?: SizeVariant;
    /** The field grows with its content, from `rows` up to `maxRows`. */
    autogrow?: boolean;
    /** The tallest an `autogrow` field gets, in rows. */
    maxRows?: number;
    disabled?: boolean;
    loading?: boolean;
    variant?: SemanticVariant;
    /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
    message?: string;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field. It marks the field invalid and is announced; it wins over `variant` and `message`. */
    error?: FieldError;
    /** A character count under the field. It needs `maxlength`, and is part of the field's description. */
    count?: boolean;
    /** The count is shown from this many characters on. `0` (default): always. */
    countFrom?: number;
    /** The words of the count. Default: "12 / 2000". */
    countText?: (count: { length: number; max: number; remaining: number }) => string;
    /** Ids of other elements that describe the field. The hint and the message are added after them. */
    'aria-describedby'?: string | null;
    oninput?: (event: Event) => void;
    class?: string;
}

export interface TextareaEvents {
    input: { value: string; event: Event };
    change: { value: string; event: Event };
}

// Modal component props and events
export interface ModalProps
    extends Omit<
        HTMLAttributes<HTMLDivElement>,
        'class' | 'title' | 'role' | 'onclick' | 'onkeydown' | 'onclose' | 'children'
    > {
    /** Open state. Bindable. */
    open?: boolean;
    title?: string;
    /** Drawn in place of the title text: a name in `<bdi translate=no>`, say. */
    titleContent?: Snippet;
    /** Extra classes on the title heading; merged after the defaults, as a dialog and as a sheet. */
    titleClass?: string;
    description?: string;
    size?: 'sm' | 'md' | 'lg';
    role?: 'dialog' | 'alertdialog';
    showClose?: boolean;
    closeLabel?: string;
    /** CSS selector, inside the panel, of the control that takes focus on open. */
    initialFocus?: string;
    /** Where focus goes on close: an element, a selector, a function returning either, or `false` to leave it alone. */
    returnFocus?: ReturnFocusTarget;
    /** Render the overlay in `document.body` (default `true`); `false` renders in place. */
    portal?: boolean;
    /** When false, Escape, a backdrop click and the close button do not close the modal. */
    dismissible?: boolean;
    /** In a sheet: `false` turns off only the swipe down. */
    swipeToClose?: boolean;
    /** Fills the screen: `true` at every width, `'mobile'` below 768px only. */
    fullScreen?: boolean | 'mobile';
    /** `dialog` (default), `sheet` (in a BottomSheet), or `auto`: a sheet on a phone, the dialog elsewhere. */
    presentation?: ModalPresentation;
    /** Asked before it closes itself. `false`, or a promise of `false`, keeps it open. */
    onbeforeclose?: (detail: { reason: ModalCloseReason }) => unknown;
    /** Fired when the modal closes itself, with what the user did; `swipe` only from the sheet presentation. */
    onclose?: (detail: { reason: ModalCloseReason }) => void;
    /** Hears every keydown in the modal, after the modal has handled Escape. */
    onkeydown?: (event: KeyboardEvent) => void;
    'data-testid'?: string;
    class?: string;
    children?: Snippet;
    footer?: Snippet;
}

export interface ModalEvents {}

// Alert component props. Other attributes (`data-*`, `id`, `aria-*`) land on the host.
export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'class' | 'onclick' | 'children'> {
    variant?: ExtendedSemanticVariant | 'brand';
    title?: string;
    message?: string;
    closable?: boolean;
    /** Accessible name of the dismiss button a `closable` alert has. */
    closeLabel?: string;
    /** Visible state. Bindable. */
    open?: boolean;
    /** Shrink to content instead of filling the container. */
    inline?: boolean;
    /** `false` leaves `role` and `aria-atomic` off, for a page that speaks the words from a region of its own; `'always'` keeps the region in the page while the alert is closed. Default `true`. */
    live?: boolean | 'always';
    /** Draws the tinted edge (default `true`). `false` keeps the 1px and makes it transparent; `--zabi-alert-border-width: 0px` on any ancestor removes it for every alert under it. */
    bordered?: boolean;
    onclick?: (event: Event) => void;
    class?: string;
    children?: Snippet;
}

// Stat component props
export interface StatProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class'> {
    /** The figure, shown as given. */
    value: string | number;
    label?: string;
    /** Drawn after the value, smaller, on the same baseline. */
    unit?: string;
    size?: 'sm' | 'md' | 'lg';
    align?: 'start' | 'center' | 'end';
    labelPosition?: 'below' | 'above';
    class?: string;
    /** Replaces `value` for a figure that needs markup. */
    children?: Snippet;
}

// SpeechBubble component props
export interface SpeechBubbleProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    /** The caption that names the quotation; a `figcaption`. A snippet for the app's own text style. */
    label?: string | Snippet;
    /** Keeps the caption for assistive technology and takes it off the screen. */
    labelHidden?: boolean;
    /** The side the tail is on; follows the text direction. */
    side?: 'end' | 'start';
    /** `ink` (default) or `paper`; `--zabi-bubble-fill` and `--zabi-bubble-text` win over both. */
    tone?: 'ink' | 'paper';
    /** A drawing on the top corner of the tail's side, hidden from assistive technology. */
    decoration?: Snippet;
    class?: string;
    /** The quoted text. */
    children?: Snippet;
}

// Badge component props
export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'class'> {
    variant?: BadgeVariant;
    size?: SizeVariant;
    emphasis?: 'subtle' | 'solid';
    /** Draws the family's edge on a subtle badge. Default `false`. */
    bordered?: boolean;
    /** Label text. Ignored when `children` is provided. */
    text?: string;
    showIcon?: boolean;
    class?: string;
    children?: Snippet;
}

// Chip component props
export interface ChipProps
    extends Omit<HTMLButtonAttributes, 'class' | 'type' | 'value' | 'onchange' | 'children'> {
    /** Makes the chip a link to this address, which works without scripts. */
    href?: string;
    target?: HTMLAnchorAttributes['target'];
    rel?: HTMLAnchorAttributes['rel'];
    download?: HTMLAnchorAttributes['download'];
    hreflang?: HTMLAnchorAttributes['hreflang'];
    /** With `href`: what `aria-current` says while `selected`. Default `"true"`. */
    current?: 'page' | 'true' | 'step' | 'location' | 'date' | 'time';
    /** `checkbox` or `radio`: a real input under the chip. `submit` or `button`: a button that does not toggle (`selected` is drawn and said with `aria-pressed`, the app decides it). Without it (and without `href`) the chip is a toggle button. */
    type?: 'checkbox' | 'radio' | 'submit' | 'button';
    name?: string;
    value?: string;
    /** The chip is chosen. Bindable. */
    selected?: boolean;
    required?: boolean;
    form?: string;
    /** 28, 32, 40 or 44px tall. Default `md`. */
    size?: 'sm' | 'md' | 'lg' | 'xl';
    /** An icon or an avatar before the label. */
    leading?: Snippet;
    /** A check icon before the label while selected. On for a checkbox and a toggle button, off for a link and a radio. */
    checkmark?: boolean;
    /** A label too long for the chip goes on to as many lines as it needs and the chip grows; `size` is then the height of one line. Without it the label is cut with an ellipsis. No effect in a group inside a ChipGroup with `layout="row"`, which scrolls sideways. Default false. */
    wrapLabel?: boolean;
    /** A button chip (`submit`, `button` or the toggle) while its action is on its way: `aria-busy` and `aria-disabled`, a spinner, the press swallowed, width and focus kept. Ignored by a link and by `checkbox` / `radio`. */
    loading?: boolean;
    /** Something loads for this chip: a line along the bottom edge, and the words in the chip's description. 0 to 1 is how much is done (0.4 is 40%), `true` is for when that is not known. The chip can be used all the while. */
    progress?: number | boolean;
    /** Overrides for the built-in strings, said while `progress` is set. */
    strings?: Partial<ChipStrings>;
    /** Called with the new `selected` when a person changes it. */
    onchange?: (selected: boolean) => void;
    class?: string;
    children?: Snippet;
}

// ChipGroup component props
export interface ChipGroupProps
    extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'onchange' | 'children'> {
    class?: string;
    /** `wrap` (default), `row`: one line that scrolls sideways, or `grid`: equal cells. */
    layout?: 'wrap' | 'row' | 'grid';
    /** With `layout="grid"`: the number of equal columns. Without it, as many 7rem cells as fit. */
    columns?: number;
    /** The group's accessible name. Not shown unless `showLabel`. */
    label?: string;
    showLabel?: boolean;
    /** `radio` or `checkbox`: the chips are inputs sharing this group's `name` and `value`. */
    type?: 'radio' | 'checkbox';
    /**
     * For `type="radio"`: a press on the chosen chip leaves none chosen. The chips
     * are then checkboxes, of which one at most is ticked. `required` is ignored.
     */
    clearable?: boolean;
    name?: string;
    /** Bindable: a string (or `undefined`) for `radio`, an array of strings for `checkbox`. */
    value?: string | string[] | undefined;
    disabled?: boolean;
    /** With `layout="row"`: `fade` (default) or `none`. */
    edge?: 'fade' | 'none';
    /** With `layout="row"`: bring the chosen chip into view on load and when another is chosen. Default `true`. */
    scrollSelectedIntoView?: boolean;
    /** Help text under the chips, read out with the group. Not for a group inside a group. */
    hint?: string;
    /** An error under the chips: an alert, tied to the group with `aria-describedby`; a `radio` group is also `aria-invalid`, a `checkbox` or `clearable` one is not. */
    error?: FieldError;
    /** For `type="radio"`: one chip has to be chosen. A `checkbox` or `clearable` group ignores it. */
    required?: FieldRequired;
    onchange?: (value: string | string[] | undefined) => void;
    children?: Snippet;
}

// Progress component props. Other attributes (id, style, data-testid) land on
// the wrapper, not on the bar: in a test, find the bar by its role, progressbar.
export interface ProgressProps
    extends Omit<
        HTMLAttributes<HTMLDivElement>,
        | 'class'
        | 'children'
        | 'role'
        | 'aria-label'
        | 'aria-labelledby'
        | 'aria-valuenow'
        | 'aria-valuemin'
        | 'aria-valuemax'
        | 'aria-valuetext'
    > {
    value?: number;
    max?: number;
    /** Bar height: 4, 8, 12 and 16px. */
    size?: 'sm' | 'md' | 'lg' | 'xl';
    /** Draws `max` separate segments (a whole number from 2 to 24), `value` of them filled; any other `max` draws the continuous bar. */
    segmented?: boolean;
    /** Overrides for the built-in strings. */
    strings?: Partial<ProgressStrings>;
    label?: string;
    /** Names the progressbar when there is no visible `label`. */
    'aria-label'?: string;
    /** Points the progressbar at another element's id for its name. */
    'aria-labelledby'?: string;
    class?: string;
}

// Skeleton component props
export interface SkeletonProps
    extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'role' | 'aria-busy' | 'aria-hidden'> {
    variant?: 'text' | 'circle' | 'block';
    width?: string | number;
    height?: string | number;
    class?: string;
    'aria-label'?: string;
    /** Overrides for the built-in strings. */
    strings?: Partial<SkeletonStrings>;
    /** No role, no label, hidden from assistive tech. */
    decorative?: boolean;
    /** "on-color" is for a brand, accent or fill block. */
    tone?: 'neutral' | 'on-color';
    /** Text variant only: this many lines (1 to 20), the last one shorter. */
    lines?: number;
}

// SkeletonGroup component props: one status for the pieces inside it
export interface SkeletonGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'role' | 'aria-busy'> {
    'aria-label'?: string;
    strings?: Partial<SkeletonStrings>;
    class?: string;
    children?: Snippet;
}

// Toggle component props and events
export interface ToggleProps
    extends Omit<
        HTMLButtonAttributes,
        'class' | 'id' | 'name' | 'value' | 'disabled' | 'type' | 'role' | 'onclick' | 'onchange' | 'children'
    > {
    /** Omit to auto-generate. */
    id?: string;
    /** When set, a hidden input submits `value` with native forms while checked. */
    name?: string;
    value?: string;
    checked?: boolean;
    disabled?: boolean;
    loading?: boolean;
    label?: string;
    /**
     * Drawn inside the one label, between the switch and the label text. A
     * leading image should have an empty alt: the label names the row.
     */
    leading?: Snippet;
    /** A line under the label, inside it, tied to the switch with `aria-describedby`; not part of the name. */
    description?: string;
    /** What a screen reader says for the description, in its place in `aria-describedby`; not drawn. */
    descriptionSpoken?: string;
    /** Ids of other elements that describe the switch. The description is added after them. */
    'aria-describedby'?: string | null;
    /** The switch's accessible name when there is no visible `label`. */
    'aria-label'?: string;
    /** The id of an element of the page that names the switch. */
    'aria-labelledby'?: string;
    /** Help text under the switch, read out with it (`aria-describedby`). */
    hint?: string;
    /** An error under the switch: an alert, `aria-invalid` on the switch, and tied to it with `aria-describedby`. */
    error?: FieldError;
    onclick?: (event: MouseEvent) => void;
    onchange?: (event: { checked: boolean }) => void;
    class?: string;
}

export interface ToggleEvents {
    change: { checked: boolean; event: Event };
}

// Tooltip component props
export interface TooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class'> {
    content?: string;
    placement?: 'top' | 'bottom' | 'left' | 'right';
    delay?: number;
    disabled?: boolean;
    /** Lay the trigger out as a full-width block. */
    block?: boolean;
    /** Position the bubble against the viewport, so a scrolling ancestor cannot clip it. */
    fixed?: boolean;
    /** Milliseconds a tooltip opened by a tap stays; `0` keeps it until it is dismissed. */
    touchDuration?: number;
    /** `material` (default): thick glass with body text and no arrow. `inverted`: the 8.1 dark bubble with an arrow. */
    tone?: 'material' | 'inverted';
    /** The bubble opens in the browser's top layer, above transformed, animated or clipping ancestors. Default `true`; `false` keeps it in the page's flow. */
    topLayer?: boolean;
    class?: string;
    children?: Snippet;
}

// BottomTabBar component props
export interface BottomTabBarProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    /** Three to five destinations. */
    items: BottomTabBarItem[];
    /** The href of the active tab, or the path of the current page. Defaults to the current page. */
    active?: string;
    /** The tab just pressed, while its page is on its way: it takes the mark, `aria-current` stays on `active`. */
    pending?: string;
    /** Accessible name of the navigation landmark. */
    label?: string;
    /** What a badge adds to the tab's accessible name, after the label and a comma. */
    badgeLabel?: (count: number, item: BottomTabBarItem) => string;
    /** Counts above this show as `99+`. */
    badgeMax?: number;
    /** Defaults to `fixed`, or to `static` inside an `AppShell`. */
    position?: 'fixed' | 'static';
    /** When the bar shows the glass and the hairline: `auto` follows the scroll position, `always`, `never`. Default `auto`. */
    scrollEdge?: 'auto' | 'always' | 'never';
    /** Draws the bar as a rounded glass capsule inset from the screen edges. Default false. */
    floating?: boolean;
    /** A last tab that is a button, not a link: what opens the rest of the destinations. */
    more?: BottomTabBarMore;
    class?: string;
}

// AppBar component props
export interface AppBarProps extends Omit<HTMLAttributes<HTMLElement>, 'class' | 'title'> {
    /** The name of the screen, as a heading. */
    title?: string;
    /** Drawn in place of the title text: a name in `<bdi translate=no>`, say. Drawn in both titles with `largeTitle`. */
    titleContent?: Snippet;
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Shows the back control as a link to this address. */
    backHref?: string;
    /** Called when the back control is activated; on its own it makes the control a button. */
    onback?: (event: MouseEvent) => void;
    /** Accessible name of the back control. */
    backLabel?: string;
    /** Words drawn beside the back arrow, for where it leads. Only with `backHref` or `onback`. */
    backText?: string;
    /**
     * Hides the bar while the page scrolls down and brings it back when it scrolls up.
     * Keyboard focus inside the bar holds it and brings it back; focus left by a tap does not.
     */
    collapseOnScroll?: boolean;
    /** How many lines the title may take before it is cut. Default 1. */
    titleLines?: 1 | 2;
    /** Before the title, after the back control. The bar's row is on a fixed pixel scale (`--spacing: 4px`), so the bar's own controls do not grow with the text size. Size what you place here on the same scale (Tailwind numeric classes such as `size-9`, or `calc(var(--spacing) * 9)`), not in rem, or it grows at 200% text while the bar's controls do not. */
    leading?: Snippet;
    /** After the title. At most two icon buttons. The bar's row is on a fixed pixel scale (`--spacing: 4px`), so the bar's own controls do not grow with the text size. Size what you place here on the same scale (Tailwind numeric classes such as `size-9`, or `calc(var(--spacing) * 9)`), not in rem, or it grows at 200% text while the bar's controls do not. */
    actions?: Snippet;
    /** When the bar shows the glass and the hairline: `auto` follows the scroll position, `always`, `never`. Default `auto`. */
    scrollEdge?: 'auto' | 'always' | 'never';
    /** Draws the title large on a second row that scrolls away; the bar then shows it small. */
    largeTitle?: boolean;
    /** The bar's fill: the page colour, none at rest, the brand colour with on-brand content, or none with the colours of the block it sits in (`inherit`). Default `default`. */
    tone?: 'default' | 'transparent' | 'brand' | 'inherit';
    /** `sticky` (default), or `static` for a bar in the flow of the page. */
    position?: 'sticky' | 'static';
    class?: string;
}

// AppShell component props
export interface AppShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'> {
    /** The top bar, an `AppBar`. */
    header?: Snippet;
    /** The scrolling content, rendered in the element `contentElement` names. */
    children?: Snippet;
    /** The element around the content. Use `div` for a shell inside another `<main>`. */
    contentElement?: 'main' | 'div';
    /** The bottom bar, a `BottomTabBar`. */
    footer?: Snippet;
    /** Paints the shell with the page colour and the brand wash, and lets it show through the header. */
    canvas?: boolean;
    /** One navigation, drawn as tabs, a rail or a sidebar; `AppNavigation` is the ready-made content. */
    navigation?: Snippet<[AppShellNavigationContext]>;
    /** Where the `navigation` goes. `auto` (default): tabs below 48rem, a rail from 48rem, a sidebar from 64rem. */
    navigationPlacement?: AppShellNavigationMode;
    /** Without a `header`, no top safe-area padding on the content: it starts at the top of the screen and handles the safe area itself. */
    flushTop?: boolean;
    class?: string;
    /** Added after the two custom properties the shell sets. */
    style?: string;
}

// AppShellHeaderPart component props
export interface AppShellHeaderPartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class'> {
    /** The part's content: an `AppBar`, a search field, filter chips, tabs. */
    children?: Snippet;
    /** Stays at the top under the parts that stick above it (default), or scrolls away with the content. */
    sticky?: boolean;
    class?: string;
}

// AppNavigation component props
export interface AppNavigationProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class'> {
    /** The destinations, as for `BottomTabBar`. */
    items: BottomTabBarItem[];
    /** The href of the active destination, or the path of the current page. Defaults to the current page. */
    active?: string;
    /** Accessible name of the navigation landmark. */
    label?: string;
    /** What a count adds to the link's accessible name, after the label and a comma. */
    badgeLabel?: (count: number, item: BottomTabBarItem) => string;
    /** Counts above this show as `99+`. */
    badgeMax?: number;
    /** Draws the tab bar form as a floating capsule of glass. */
    floating?: boolean;
    /** The most tabs the tab bar shows, "More" included; the rest open from "More". Default 5. */
    maxTabs?: number;
    /** Bindable: the desktop sidebar is drawn as the rail. Default false. */
    collapsed?: boolean;
    /** Overrides for the built-in words. */
    strings?: Partial<AppNavigationStrings>;
    /** Above the list in the rail and the sidebar. */
    header?: Snippet<[{ placement: 'rail' | 'sidebar' }]>;
    /** Below the list in the rail and the sidebar. */
    footer?: Snippet<[{ placement: 'rail' | 'sidebar' }]>;
    class?: string;
}

// CodeBlock component props: a block of code with a copy button
export interface CodeBlockProps {
    /** Raw source; escaped unless `trustHtml`. */
    code: string;
    language?: string;
    class?: string;
    showCopyButton?: boolean;
    /** Accessible name of the copy button. */
    copyLabel?: string;
    /** Its name for the two seconds after the code was copied. */
    copiedLabel?: string;
    /** Its name for five seconds after the browser refused to copy. */
    failedLabel?: string;
    /** If true, `{@html code}`; only trusted, sanitized input. */
    trustHtml?: boolean;
    /** No title bar and less padding, for a one-line snippet. The copy button stays, in the corner. */
    compact?: boolean;
}

// CodeField component props: one input under drawn boxes, for a verification code
export interface CodeFieldProps
    extends Omit<
        HTMLInputAttributes,
        | 'class'
        | 'size'
        | 'value'
        | 'type'
        | 'id'
        | 'name'
        | 'required'
        | 'disabled'
        | 'readonly'
        | 'maxlength'
        | 'oninput'
        | 'onblur'
        | 'aria-label'
        | 'aria-describedby'
    > {
    id?: string;
    /** The code typed so far. Bindable. */
    value?: string;
    /** The name the code is posted under, with or without scripts. */
    name?: string;
    class?: string;
    /** Places in the code, a whole number from 1 to 12. Default 6. */
    length?: number;
    /** `numeric` (default): digits only. `alphanumeric` also takes letters. */
    mode?: CodeFieldMode;
    /** Box size: `sm` (44px tall), `md` (default) or `lg`. */
    size?: SizeVariant;
    /** Draws the boxes in groups with a wider gap: a number is each group's size (`4` makes 4 and 4 of 8), a list gives each group's size. Only the drawing changes; the row wraps between groups when it cannot fit. */
    groups?: number | number[];
    /** Names the field. Defaults to the provider's `codeField.label`, then "Verification code". */
    label?: string;
    /** Keeps the label for assistive technology and takes it off the screen. */
    labelHidden?: boolean;
    required?: FieldRequired;
    disabled?: boolean;
    readonly?: boolean;
    variant?: SemanticVariant;
    /** Status text under the field; shown with a `success`, `warning` or `error` variant. */
    message?: string;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field: marks it invalid and is announced; wins over `variant` and `message`. */
    error?: FieldError;
    /** Called with the code when the last place is filled. It does not submit anything. */
    oncomplete?: (value: string) => void;
    /** Overrides for the built-in strings: label, description. */
    strings?: Partial<CodeFieldStrings>;
    oninput?: (event: Event) => void;
    onblur?: (event: Event) => void;
    'aria-label'?: string;
    'aria-describedby'?: string | null;
}

// NumberField component props: an amount or a quantity, as text in the person's locale, held as a number
export interface NumberFieldProps
    extends Omit<
        HTMLInputAttributes,
        | 'class'
        | 'size'
        | 'value'
        | 'type'
        | 'id'
        | 'name'
        | 'placeholder'
        | 'required'
        | 'disabled'
        | 'readonly'
        | 'min'
        | 'max'
        | 'step'
        | 'maxlength'
        | 'minlength'
        | 'pattern'
        | 'oninput'
        | 'onblur'
        | 'onchange'
        | 'aria-label'
        | 'aria-describedby'
    > {
    /** Omit to auto-generate; pair with FormField `id` when used inside FormField. */
    id?: string;
    /** The number, or `null` while empty (or while the text is not a number). Supports `bind:value`. */
    value?: number | null;
    /** Name the number is submitted under, as a plain number such as "1234.5". */
    name?: string;
    class?: string;
    label?: string;
    /**
     * The label is not drawn and stays as the field's name. Inside a
     * FormField, whose label names the field, nothing is added.
     */
    hideLabel?: boolean;
    placeholder?: string;
    required?: FieldRequired;
    disabled?: boolean;
    /** Shows the number without letting it be changed; it is still submitted. */
    readonly?: boolean;
    size?: SizeVariant;
    variant?: SemanticVariant;
    /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
    message?: string;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field. It marks the field invalid and is announced; it wins over `variant` and `message` and over the field's own. */
    error?: FieldError;
    /** The least the number may be. Never applied to what is typed: a smaller one is an error. */
    min?: number;
    /** The most the number may be. */
    max?: number;
    /** Most decimals. Default: the currency's own (2 for SEK, 0 for JPY), else 2. A whole number from 0 to 20. */
    decimals?: number;
    /** The page's language, as a BCP 47 tag or a list of them. Default "en", on the server and in the browser alike. */
    locale?: string | string[];
    /** A currency code (`SEK`, `USD`): shown after the number, and its symbol or code may be pasted with it. */
    currency?: string;
    /** A unit (`kg`, `pcs`) shown after the number. Ignored beside a `currency`. */
    unit?: string;
    /** The field's words: what it says about text that is not a number. A `ZabiStringsProvider` above may give them as `numberField`. */
    strings?: Partial<NumberFieldStrings>;
    /** Called with the new number (or `null`) when the person changes it, or the form is reset. Not for a change made from outside. */
    onchange?: (value: number | null) => void;
    /** Called with what is wrong with the text, or `null` once it is right. */
    onissuechange?: (issue: NumberIssue | null) => void;
    oninput?: (event: Event) => void;
    onblur?: (event: Event) => void;
    'aria-label'?: string;
    /** Ids of other elements that describe the field. The currency or unit, the hint and the message are added after them. */
    'aria-describedby'?: string | null;
}

// Rating component props
export interface RatingProps
    extends Omit<
        HTMLAttributes<HTMLDivElement>,
        'class' | 'onchange' | 'aria-label' | 'aria-labelledby'
    > {
    class?: string;
    /** Stars given, or `null` for no rating. Bindable. */
    value?: number | null;
    max?: number;
    /** Names the rating. Shown above the stars unless `hideLabel`. */
    label?: string;
    hideLabel?: boolean;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    /** `xl` is 40px stars; `display` is a display-size compact score (`xl` as a row of stars). */
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'display';
    /** Colour of a filled star: the solid brand colour, or the app's accent. */
    tone?: 'primary' | 'accent';
    /** Shows a score: one image with one name, and stars can be partly filled. */
    readonly?: boolean;
    /** Adds a clear button; pressing the selected star again never clears. */
    clearable?: boolean;
    disabled?: boolean;
    name?: string;
    /** A read-only score: one star and the number; implies `readonly`. */
    compact?: boolean;
    /** An empty star: a hollow `outline` (default) or a `soft` fill. */
    empty?: 'outline' | 'soft';
    /** On by default when `readonly`. */
    showValue?: boolean;
    formatValue?: (value: number) => string;
    strings?: Partial<RatingStrings>;
    /** Help text under the stars, read out with the group. Not shown when `readonly` or `compact`. */
    hint?: string;
    /** An error under the stars: an alert, `aria-invalid` on the group, and tied to it with `aria-describedby`. Not shown when `readonly` or `compact`. */
    error?: FieldError;
    /** A rating has to be given: `aria-required` on the group, and `required` radios when there is a `name`. */
    required?: FieldRequired;
    onchange?: (value: number | null) => void;
}

// SegmentedControl component props
export interface SegmentedControlProps
    extends Omit<
        HTMLAttributes<HTMLDivElement>,
        'class' | 'onchange' | 'aria-label' | 'aria-labelledby'
    > {
    class?: string;
    /** Two to six choices. */
    options: SegmentedControlOption[];
    /** Selected value. Bindable. */
    value?: string | undefined;
    /** Accessible name of the group. Not shown. */
    label?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    size?: SizeVariant;
    /**
     * Equal-width segments that fill the container (default). `false`: each
     * segment as wide as its label, for a flex row or toolbar, where `true`
     * takes the whole row. Either way one row, folding into rows only when
     * the container is narrower than 3.5rem a segment.
     */
    fullWidth?: boolean;
    /** `false` keeps each label on one line; the segments that do not fit go to a row below. Default `true`. */
    wrapLabels?: boolean;
    name?: string;
    /** Look of the selected segment: a card-coloured thumb (`neutral`, default) or the solid brand fill. */
    tone?: 'neutral' | 'primary' | 'text';
    disabled?: boolean;
    /** Help text under the control, read out with the group (`aria-describedby`). */
    hint?: string;
    /** An error under the control: an alert, `aria-invalid` on the group, and tied to it with `aria-describedby`. */
    error?: FieldError;
    /** One of the segments has to be chosen: `aria-required` on the group, and `required` radios when there is a `name`. */
    required?: FieldRequired;
    onchange?: (value: string) => void;
}

// FloatingActionButton component props
export interface FloatingActionButtonProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    /** What the button does. Its accessible name, and its text when `extended`. */
    label: string;
    /** An icon component, as `@lucide/svelte` icons are. A plus sign by default. */
    icon?: Component<{ size?: number; class?: string }>;
    /** Shows the label as text beside the icon. */
    extended?: boolean;
    /** Makes it a link to this address. Without it, it is a button. */
    href?: string;
    /** The bottom corner it sits in. `bottom-end` follows the writing direction. */
    position?: 'bottom-end' | 'bottom-start' | 'bottom-center';
    class?: string;
}

// StickyActionBar component props
export interface StickyActionBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'> {
    /** Accessible name. With it the bar is a group. */
    label?: string;
    /** When the bar shows the glass and the hairline: `auto` follows the scroll position, `always`, `never`. Default `auto`. */
    scrollEdge?: 'auto' | 'always' | 'never';
    /**
     * On a screen wider than tall and at most 30rem tall: `stick`, or `scroll` to stay at the end of the form. Default `stick`.
     * `{ maxHeight: '30rem' }` is `scroll` on every screen at most that tall, one held upright too.
     */
    shortScreen?: 'stick' | 'scroll' | { maxHeight: string };
    /** Stands on top of a `BottomTabBar` that is fixed over the page without an `AppShell`. */
    aboveTabBar?: boolean;
    class?: string;
    /** Added after the offset and margin the bar sets while the keyboard is up. */
    style?: string;
    /** The main action, and at most one or two beside it. */
    children?: Snippet;
}

// BottomSheet component props
export interface BottomSheetProps
    extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'title' | 'onclose' | 'onkeydown'> {
    /** Open state. Bindable. */
    open?: boolean;
    /** Heading of the sheet, and its accessible name. */
    title: string;
    /** Drawn in place of the title text; still the name of the sheet. */
    titleContent?: Snippet;
    /** A picture before the title, up to 40 × 40px, centred on its first line; `aria-hidden`. */
    titlePicture?: Snippet;
    /** Extra classes on the title heading (e.g. a mono face); merged after the defaults. */
    titleClass?: string;
    description?: string;
    /** The heights the sheet can rest at. */
    snapPoints?: BottomSheetSnap[];
    /** The snap point the sheet is at. Bindable. */
    snap?: BottomSheetSnap;
    /** As tall as the content, up to half the screen; one resting height, the grip only drags. */
    fit?: boolean;
    /** With `fit`: the tallest the sheet grows before its content scrolls. */
    fitMax?: 'half' | 'full' | number;
    headerHairline?: boolean;
    focusOnOpen?: 'first' | 'panel';
    /** Render the overlay in `document.body`; `false` renders in place. */
    portal?: boolean;
    /** When false, Escape, the backdrop, the close button and a swipe down do not close it. */
    dismissible?: boolean;
    /** `false` turns off only the swipe down. */
    swipeToClose?: boolean;
    /** Asked before it closes itself. `false`, or a promise of `false`, keeps it open. */
    onbeforeclose?: (detail: { reason: BottomSheetCloseReason }) => unknown;
    /** Fired when the sheet closes itself, with what the user did. */
    onclose?: (detail: { reason: BottomSheetCloseReason }) => void;
    /** Hears every keydown in the sheet, after the sheet has handled Escape. */
    onkeydown?: (event: KeyboardEvent) => void;
    /** `false` leaves the close button out. */
    showClose?: boolean;
    /** Accessible name of the close button. */
    closeLabel?: string;
    /** Accessible name of the grip while its button takes the sheet up a step. */
    expandLabel?: string;
    /** Accessible name of the grip while its button takes the sheet down a step. */
    collapseLabel?: string;
    /** CSS selector of the control that takes focus when the sheet opens. */
    initialFocus?: string;
    /** Where focus goes on close: an element, a selector, a function returning either, or `false` to leave it alone. */
    returnFocus?: ReturnFocusTarget;
    class?: string;
    children?: Snippet;
    /** Pinned to the bottom of the panel, below the scrolling content. */
    footer?: Snippet;
}

// DateField component props
export interface DateFieldProps
    extends Omit<
        HTMLInputAttributes,
        'class' | 'type' | 'value' | 'size' | 'min' | 'max' | 'step' | 'required' | 'disabled' | 'readonly' | 'id' | 'name'
    > {
    /** Omit to auto-generate; pair with FormField's `id` when used inside FormField. */
    id?: string;
    /** The date as `YYYY-MM-DD`, or `""` while empty. Supports `bind:value`. */
    value?: string;
    /** Name the value is submitted under in a form. */
    name?: string;
    label?: string;
    /**
     * The label is not drawn and stays as the field's name. Inside a
     * FormField, whose label names the field, nothing is added.
     */
    hideLabel?: boolean;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field. It marks the field invalid and is announced. */
    error?: FieldError;
    /** Earliest value that can be picked, in the format of `value`. */
    min?: string;
    /** Latest value that can be picked, in the format of `value`. */
    max?: string;
    /** Steps between dates that can be picked, in days. */
    step?: number | 'any';
    required?: FieldRequired;
    disabled?: boolean;
    /** Shows the value without letting it be changed; it is still submitted. */
    readonly?: boolean;
    /** Height, on the scale Input and Button use. At least 44px on a touch screen. */
    size?: SizeVariant;
    /** Extra classes for the `<input>`. */
    class?: string;
    /** Language of the field, as a BCP 47 tag or a list of them. With it the field shows the value in that language and opens the library's own picker; without it, the native input. */
    locale?: string | string[];
    /** With `locale`: how the value is shown, as options of `Intl.DateTimeFormat`. */
    format?: Intl.DateTimeFormatOptions;
    /** With `locale`: shown in the placeholder colour while the field is empty. */
    placeholder?: string;
    /** With `locale`: `library` (default) opens the library's picker in a sheet; `native` opens the platform's. */
    picker?: 'library' | 'native';
    /** With `locale`: the words the field says; replace any of them to translate. */
    strings?: Partial<{ clear: string; chooseDate: string }>;
    /** With `locale`, while the field is empty: the day whose month the calendar opens in, as `YYYY-MM-DD`, kept within `min` and `max`. Not chosen; `value` stays empty. Only a valid `YYYY-MM-DD` counts: anything else (a month alone, a year above 9999) is ignored. Left out: today's month. */
    openAt?: string;
    /** With `locale`: runs with the value a person chose in the library's picker or the platform's, just before `onchange`; `""` when Clear was pressed (nothing chosen). Not for a date typed into a native input. */
    onpick?: (value: string) => void;
}

// DateRangeField component props
export interface DateRangeFieldProps
    extends Omit<
        HTMLFieldsetAttributes,
        'class' | 'id' | 'name' | 'disabled' | 'form' | 'onchange' | 'onfocusout' | 'aria-describedby'
    > {
    /** Omit to auto-generate. The two fields' ids, and those of the hint and the error, are made from it. */
    id?: string;
    /** The name of the group, as its `<legend>`: "Report period". */
    label: string;
    /** True when the legend is not to be drawn (it is still the group's name). */
    hideLabel?: boolean;
    /** Help text under the fields, read out once, with the group. */
    hint?: string;
    /** An error for the range, from the app. It marks both fields invalid and is announced; it wins over the field's own words. */
    error?: FieldError;
    /** The first date as `YYYY-MM-DD`, or `""` while it is not chosen. Supports `bind:start`. */
    start?: string;
    /** The last date as `YYYY-MM-DD`, or `""` while it is not chosen. Supports `bind:end`. */
    end?: string;
    /** Name the first date is submitted under in a form. */
    startName?: string;
    /** Name the last date is submitted under in a form. */
    endName?: string;
    /** Earliest date either can be, as `YYYY-MM-DD`. */
    min?: string;
    /** Latest date either can be, as `YYYY-MM-DD`. */
    max?: string;
    /** Both dates are needed to send the form. There is no requiring just one. */
    required?: FieldRequired;
    disabled?: boolean;
    /** Shows the dates without letting them be changed; they are still submitted. */
    readonly?: boolean;
    /** Id of the form the two fields belong to, when they are not inside it. */
    form?: string;
    /** Height of the fields, on the scale Input and Button use. */
    size?: SizeVariant;
    /** Extra classes for the `<fieldset>`. */
    class?: string;
    /** Language of both fields; see DateField. */
    locale?: string | string[];
    /** With `locale`: how the dates are shown; see DateField. */
    format?: Intl.DateTimeFormatOptions;
    /** With `locale`: `library` (default) or `native`; see DateField. */
    picker?: 'library' | 'native';
    /** The words the group says; replace any of them to translate. */
    strings?: Partial<{ start: string; end: string; endBeforeStart: string; bothRequired: string; startRequired: string; endRequired: string }>;
    /** After a person changed either date: once for each change, after `start` and `end` are updated. Not for a change the app makes, a form reset or mount. */
    onrangechange?: (range: { start: string; end: string }) => void;
    /** Ids of other elements that describe the group; they go on the `<fieldset>`. */
    'aria-describedby'?: string | null;
}

// MultiSelect component props: several options chosen from a list, with a search field
export interface MultiSelectProps
    extends Omit<
        HTMLInputAttributes,
        | 'class'
        | 'size'
        | 'value'
        | 'type'
        | 'id'
        | 'name'
        | 'placeholder'
        | 'disabled'
        | 'required'
        | 'readonly'
        | 'form'
        | 'max'
        | 'oninput'
        | 'onchange'
        | 'children'
        | 'aria-describedby'
        | 'aria-label'
    > {
    /** The choices: `{ value, label, disabled? }`. */
    options: MultiSelectOption[];
    /** The values of the chosen options, in the order they were chosen. Supports `bind:value`. */
    value?: string[];
    /** Name each chosen value is submitted under in a form (one entry per value). */
    name?: string;
    /** Id of the form the field belongs to, when it is not inside it. */
    form?: string;
    /** Omit to auto-generate. */
    id?: string;
    /** Extra classes for the root element. */
    class?: string;
    label?: string;
    /** The label is still the field's name, but not drawn. */
    hideLabel?: boolean;
    /** Shown in the text field while nothing is chosen. */
    placeholder?: string;
    /** At least one choice is needed to send the form. */
    required?: FieldRequired;
    disabled?: boolean;
    /** Shows the choice without letting it be changed; it is still submitted. */
    readonly?: boolean;
    /** The most options that can be chosen. Choosing one more says so; taking one off is always possible. */
    max?: number;
    size?: 'sm' | 'md' | 'lg';
    variant?: SemanticVariant;
    message?: string;
    hint?: string;
    error?: FieldError;
    'aria-label'?: string;
    'aria-describedby'?: string | null;
    /** The words the field says; replace any of them to translate. A `ZabiStringsProvider` above may give them as `multiSelect`. */
    strings?: Partial<MultiSelectStrings>;
    /** The list opens in the browser's top layer, above transformed, animated or clipping ancestors. Default `true`; `false` keeps it in the page's flow. */
    topLayer?: boolean;
    /** After a person changed the choice, with the values now chosen. Not for a change the app makes to `value`, or a form reset. */
    onchange?: (value: string[]) => void;
}

// TimeField component props
export interface TimeFieldProps
    extends Omit<
        HTMLInputAttributes,
        'class' | 'type' | 'value' | 'size' | 'min' | 'max' | 'step' | 'required' | 'disabled' | 'readonly' | 'id' | 'name'
    > {
    /** Omit to auto-generate; pair with FormField's `id` when used inside FormField. */
    id?: string;
    /** The time as 24-hour `HH:mm`, or `""` while empty. Supports `bind:value`. */
    value?: string;
    /** Name the value is submitted under in a form. */
    name?: string;
    label?: string;
    /**
     * The label is not drawn and stays as the field's name. Inside a
     * FormField, whose label names the field, nothing is added.
     */
    hideLabel?: boolean;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field. It marks the field invalid and is announced. */
    error?: FieldError;
    /** Earliest value that can be picked, in the format of `value`. */
    min?: string;
    /** Latest value that can be picked, in the format of `value`. */
    max?: string;
    /** Steps between times that can be picked, in seconds. */
    step?: number | 'any';
    required?: FieldRequired;
    disabled?: boolean;
    /** Shows the value without letting it be changed; it is still submitted. */
    readonly?: boolean;
    /** Height, on the scale Input and Button use. At least 44px on a touch screen. */
    size?: SizeVariant;
    /** Extra classes for the `<input>`. */
    class?: string;
    /** Language of the field, as a BCP 47 tag or a list of them. With it the field shows the value in that language and opens the library's own picker; without it, the native input. */
    locale?: string | string[];
    /** With `locale`: how the value is shown, as options of `Intl.DateTimeFormat`. */
    format?: Intl.DateTimeFormatOptions;
    /** With `locale`: shown in the placeholder colour while the field is empty. */
    placeholder?: string;
    /** With `locale`: `library` (default) opens the library's picker in a sheet; `native` opens the platform's. */
    picker?: 'library' | 'native';
    /** With `locale`: the words the field says; replace any of them to translate. */
    strings?: Partial<{ clear: string; done: string; hours: string; minutes: string; chosenTime: string; chooseTime: string }>;
    /** With `locale`, while the field is empty: the time the columns stand at when the sheet opens, as `HH:mm`. Not chosen; `value` stays empty. Left out: now, on the step. */
    openAt?: string;
    /** With `locale`: runs with the value a person chose in the library's picker or the platform's, just before `onchange`; `""` when Clear was pressed (nothing chosen). Not for a time typed into a native input. */
    onpick?: (value: string) => void;
}

// MonthField component props
export interface MonthFieldProps
    extends Omit<
        HTMLInputAttributes,
        'class' | 'type' | 'value' | 'size' | 'min' | 'max' | 'step' | 'required' | 'disabled' | 'readonly' | 'id' | 'name'
    > {
    /** Omit to auto-generate; pair with FormField's `id` when used inside FormField. */
    id?: string;
    /** The month as `YYYY-MM`, or `""` while empty. Supports `bind:value`. */
    value?: string;
    /** Name the value is submitted under in a form. */
    name?: string;
    label?: string;
    /**
     * The label is not drawn and stays as the field's name. Inside a
     * FormField, whose label names the field, nothing is added.
     */
    hideLabel?: boolean;
    /** Help text under the field, read out with it. */
    hint?: string;
    /** An error under the field. It marks the field invalid and is announced. */
    error?: FieldError;
    /** Earliest month that can be picked, as `YYYY-MM`. */
    min?: string;
    /** Latest month that can be picked, as `YYYY-MM`. */
    max?: string;
    required?: FieldRequired;
    disabled?: boolean;
    /** Shows the value without letting it be changed; it is still submitted. */
    readonly?: boolean;
    /** Height, on the scale Input and Button use. At least 44px on a touch screen. */
    size?: SizeVariant;
    /** Extra classes for the `<input>`. */
    class?: string;
    /** Language of the month names, as a BCP 47 tag or a list of them. Left out: the language of the page, then of the browser. */
    locale?: string | string[];
    /** How the value is shown, as options of `Intl.DateTimeFormat`. Default: the long month and the year. */
    format?: Intl.DateTimeFormatOptions;
    /** Shown in the placeholder colour while the field is empty. */
    placeholder?: string;
    /** The words the field says; replace any of them to translate. */
    strings?: Partial<MonthFieldStrings>;
    /** While the field is empty: the month whose year the grid opens in, as `YYYY-MM`. Not chosen; `value` stays empty. Left out: this year. */
    openAt?: string;
    /** Runs with the value a person chose in the sheet, just before `onchange`; `""` when Clear was pressed (nothing chosen). */
    onpick?: (value: string) => void;
}

// Calendar component props
export interface CalendarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'onselect'> {
    /** The month shown, as `YYYY-MM`. Supports `bind:month`. */
    month?: string;
    /** The selected day, as `YYYY-MM-DD`, or null. Supports `bind:selected`. */
    selected?: string | null;
    /** What happens on which day. A day shows a dot per event, three at most. */
    events?: CalendarEvent[];
    /** First day of the week: 0 for Sunday to 6 for Saturday. */
    weekStartsOn?: number;
    /**
     * Language of the month and day names, as a BCP 47 tag. It does not translate the
     * words the component adds ("today", "selected", ...): pass those in `strings` too.
     */
    locale?: string;
    /** Earliest day that can be selected, as `YYYY-MM-DD`. */
    min?: string;
    /** Latest day that can be selected, as `YYYY-MM-DD`. */
    max?: string;
    /** Return true for a day that cannot be selected. */
    isDateDisabled?: (date: string) => boolean;
    /** The words the calendar says; replace any of them to translate. */
    strings?: Partial<CalendarStrings>;
    /** Called with the day when the user selects another one. */
    onselect?: (date: string) => void;
    /** Called with the month when the user moves to another one. */
    onmonthchange?: (month: string) => void;
    /** Extra classes for the host element. */
    class?: string;
}

// PhotoGrid component props
export interface PhotoGridProps
    extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'aria-label' | 'aria-labelledby' | 'onselect'> {
    photos: Photo[];
    /** How many columns. Left out, it follows the width of the grid: 3, 4 from 480px, 5 from 768px. */
    columns?: number;
    /** Shows no more than this many photos; the last tile then says how many more there are. */
    max?: number;
    /** Called with the photo's place in `photos` when one is opened. */
    onopen?: (index: number) => void;
    /** Makes a press select: `single` for one photo, `multiple` for any number. */
    selectable?: 'single' | 'multiple';
    /** Key of the selected photo, or `null`. Supports `bind:selected`. */
    selected?: PhotoKey | null;
    /** Keys of the selected photos. Supports `bind:selectedKeys`. */
    selectedKeys?: PhotoKey[];
    /** Called when a photo is selected or, in `multiple`, its selection is cleared. */
    onselect?: (detail: PhotoGridSelectDetail) => void;
    /** Key of one photo to mark, such as the cover: `strings.marked` on a plate on its tile, and at the end of its name. */
    marked?: PhotoKey | null;
    /** Puts an "Add photo" tile first and is called when it is pressed. */
    onadd?: () => void;
    /** Called once when a thumbnail cannot be loaded, so the page can answer with a new address. */
    onloaderror?: (photo: Photo, index: number) => void;
    /** Puts a "Try again" button on each photo whose `status` is `error` and is called when it is pressed. */
    onretry?: (photo: Photo, index: number) => void;
    /** Overrides for the built-in strings. */
    strings?: Partial<PhotoGridStrings>;
    /** Extra classes for the host element. */
    class?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
}

// PhotoViewer component props
export interface PhotoViewerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'onclose' | 'aria-label'> {
    photos: Photo[];
    /** Place in `photos` of the photo that is showing. Supports `bind:index`. */
    index?: number;
    /** Open state. Bindable. */
    open?: boolean;
    /** Things to do with the photo that is showing. */
    actions?: PhotoViewerAction[];
    /** Render the overlay in `document.body`; `false` renders in place. */
    portal?: boolean;
    /** Fired when the viewer closes itself, with what the user did. */
    onclose?: (detail: { reason: PhotoViewerCloseReason }) => void;
    /** Called once when a full image cannot be loaded, so the page can answer with a new address. */
    onloaderror?: (photo: Photo, index: number) => void;
    /** Called when "Try again" is pressed, before the image is asked for again; a returned promise is waited for. */
    onretry?: (photo: Photo, index: number) => void | Promise<void>;
    /** Where focus goes on close: an element, a selector, a function returning either, or `false` to leave it alone. */
    returnFocus?: ReturnFocusTarget;
    /** Accessible name of the dialog. */
    label?: string;
    /** Overrides for the built-in strings. */
    strings?: Partial<PhotoViewerStrings>;
    /** Extra classes for the dialog panel. */
    class?: string;
}

// Stepper component props
export interface StepperProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    class?: string;
    /**
     * The steps, in order: labels, or objects with a label, a description and
     * an `href`. A step with an `href` is a link while it is completed or current.
     */
    steps: StepperItem[];
    /**
     * Index of the current step, counted from 0. Bindable. A value outside
     * the steps is shown as the nearest step; the bound value is left as given.
     */
    current?: number;
    /** Size of the markers and the text. */
    size?: SizeVariant;
    /** `auto` is compact while the Stepper itself is narrower than 30rem, or than its labels need, if more. */
    layout?: StepperLayout;
    /** `vertical` puts the steps under each other, the description under each label. Always the full drawing. */
    orientation?: StepperOrientation;
    /** Makes the completed steps buttons that go back to that step. */
    interactive?: boolean;
    /** Accessible name of the navigation landmark. */
    label?: string;
    /** Overrides for the built-in strings. */
    strings?: Partial<StepperStrings>;
    /** Called with the index of the step a press went back to. Only with `interactive`. */
    onstepchange?: (index: number) => void;
}

// Pagination component props
export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    class?: string;
    /**
     * The current page, counted from 1. Bindable. A value outside the pages is shown as the nearest page; the bound value is left as given.
     * With `href` a press never changes it: the address, or the data loaded for it, decides, so pass the page from there.
     */
    page?: number;
    /** How many pages there are. Nothing is rendered for fewer than 2. A fraction is dropped. */
    pageCount: number;
    /**
     * Called with the page a press asked for. As buttons it is called after `page` has changed. With `href` it is called for a
     * plain click and `page` is not changed: the navigation may still be cancelled or fail.
     */
    onpagechange?: (page: number) => void;
    /** The address of a page: makes every page, Previous and Next a real link. The address is then the source of truth for `page`. */
    href?: (page: number) => string;
    /** Pages shown either side of the current one, from 0 to 5. */
    siblings?: number;
    /** Accessible name of the navigation landmark. */
    label?: string;
    /** Overrides for the built-in strings. */
    strings?: Partial<PaginationStrings>;
}

// Breadcrumbs component props
export interface BreadcrumbsProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    class?: string;
    /** The trail, from the top level to the current page, which is the last one. Nothing is rendered for an empty list. */
    items: BreadcrumbItem[];
    /** The most levels drawn at once, from 3. A longer trail collapses its middle behind a button. Left out, or 0: never collapsed. */
    maxItems?: number;
    /** Make the last level a link too (when it has an `href`), still marked `aria-current="page"`. */
    linkCurrent?: boolean;
    /** The inside of a level, in place of its label. */
    item?: Snippet<[BreadcrumbItem, { index: number; current: boolean }]>;
    /** Accessible name of the navigation landmark. */
    label?: string;
    /** Overrides for the built-in strings. */
    strings?: Partial<BreadcrumbsStrings>;
}

// Avatar component props
export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'class' | 'role' | 'aria-label'> {
    /** The person's name: the accessible name, and where the initials come from. */
    name: string;
    /** Address of the picture. Without it, or when it fails to load, the initials show. */
    src?: string;
    /** Diameter: 24, 32 and 48px at the default text size. */
    size?: AvatarSize;
    /** `fixed` (default) keeps the sizes in px; `text` sets them in rem, so the avatar grows with the text. */
    scale?: 'fixed' | 'text';
    /** Accessible name, when it should differ from `name`. `alt=""` makes the avatar decorative. */
    alt?: string;
    /** Language the initials are upper-cased in. The page's own by default. */
    locale?: string;
    /** The picture drawn inside the circle (an inline SVG), in place of `src` and the initials. */
    children?: Snippet;
    class?: string;
}

// AvatarGroup component props
export interface AvatarGroupProps extends Omit<HTMLAttributes<HTMLUListElement>, 'class' | 'aria-label'> {
    /** The people, in the order they are shown. */
    people: AvatarPerson[];
    /** How many are shown before the rest become "+N"; fewer when the row has no room for this many. */
    max?: number;
    /** Diameter of each avatar: 24, 32 and 48px at the default text size. */
    size?: AvatarSize;
    /** `fixed` (default) keeps the avatars, overlap and "+N" in px; `text` sets them in rem. */
    scale?: 'fixed' | 'text';
    /** Accessible name of the list. */
    label?: string;
    /** Overrides for the built-in strings. */
    strings?: Partial<AvatarGroupStrings>;
    /** The language the initials are worked out in; passed to each Avatar. */
    locale?: string;
    class?: string;
}

// LineChart component props
export interface LineChartProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    /** The lines: a `name` and one value per x label (`null` leaves a gap). `dashed` draws a line dashed. */
    series: ChartSeries[];
    /** Level lines across the plot, each a `value` and a `label`. Each is a sentence next to the table. */
    references?: ChartReference[];
    /** Texts on single points: an `index`, a `label`, and the `series` by name. Each is in the table too. */
    annotations?: ChartAnnotation[];
    /** The heading of the table column that holds the texts of `annotations`. */
    noteTitle?: string;
    /** The labels along the x axis, one per point. */
    xLabels?: string[];
    /** The bottom of the y axis. Without it, the lowest value rounded down to a tick. */
    yMin?: number;
    /** The top of the y axis. Without it, the highest value rounded up to a tick. */
    yMax?: number;
    /** `number` (default), `percent` (72 is "72 %"), or a function. */
    yFormat?: ChartFormat;
    /** Height of the drawing in px. */
    height?: number;
    /** The caption, and what the chart is called. */
    label: string;
    labelHidden?: boolean;
    /** The key under the plot. Without it, shown when there is more than one series. */
    legend?: boolean;
    /** A marker on every point, a different shape per series. */
    markers?: boolean;
    /** Shows the data table under the chart. */
    showTable?: boolean;
    /** The heading of the table's first column. */
    xTitle?: string;
    /** With one series, the heading of the table's value column and the label in the pane of values. */
    valueTitle?: string;
    /** Draws only the last this many points; the table holds every one. */
    visible?: number;
    locale?: string;
    class?: string;
    /** Stands the chart on a panel of the thick material (frosted glass). Off by default. */
    glass?: boolean;
}

// BarChart component props
export interface BarChartProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    /** The bars, in order. A `compare` on one is a second value, drawn as a mark across the bar; an `estimated` is how much of its `value` is an estimate, drawn striped at the end of the bar. */
    data: ChartDatum[];
    /** `vertical` (default) stands the bars up, `horizontal` lays them in rows, each under its label. */
    orientation?: 'vertical' | 'horizontal';
    /** The value the bars start at instead of zero, and what it is called. */
    baseline?: ChartReference;
    /** What the second value of a bar is: the heading of its table column and the word in the key. */
    compareTitle?: string;
    /** What the estimated part of a bar is called: the heading of its table column and the words in the key. */
    estimatedTitle?: string;
    /** The colour of the bars. Without it, the first series colour. */
    color?: ChartColor;
    /** The top of the value axis. */
    yMax?: number;
    /** `number` (default), `percent` (72 is "72 %"), or a function. */
    yFormat?: ChartFormat;
    /** Height of the drawing in px. */
    height?: number;
    /** The caption, and what the chart is called. */
    label: string;
    labelHidden?: boolean;
    /** Writes each value over its bar. */
    showValues?: boolean;
    /** Shows the data table under the chart. */
    showTable?: boolean;
    categoryTitle?: string;
    valueTitle?: string;
    locale?: string;
    class?: string;
    /** Stands the chart on a panel of the thick material (frosted glass). Off by default. */
    glass?: boolean;
}

// PieChart component props
export interface PieChartProps extends Omit<HTMLAttributes<HTMLElement>, 'class'> {
    /** The slices, in order, clockwise from twelve o'clock. */
    data: ChartDatum[];
    /** A ring, not a full disc. */
    donut?: boolean;
    /** `number` (default), `percent` (72 is "72 %"), or a function. */
    format?: ChartFormat;
    /** The widest the drawing gets, in px. */
    size?: number;
    /** The caption, and what the chart is called. */
    label: string;
    labelHidden?: boolean;
    /** The key beside the drawing: each slice's label, value and share. */
    legend?: boolean;
    /** Shows the data table under the chart. */
    showTable?: boolean;
    categoryTitle?: string;
    valueTitle?: string;
    shareTitle?: string;
    locale?: string;
    class?: string;
    /** What stands in the middle of the ring (`donut`): the total, or the one share that matters. */
    center?: Snippet;
    /** Stands the chart on a panel of the thick material (frosted glass). Off by default. */
    glass?: boolean;
}

// Sparkline component props
export interface SparklineProps extends Omit<SVGAttributes<SVGSVGElement>, 'class' | 'points' | 'min' | 'max' | 'color'> {
    /** The values, in order. `null` leaves a gap. */
    points: Array<number | null>;
    /** What the image is called. Without it the line is decoration. */
    label?: string;
    /** A theme colour by name or any CSS colour. */
    color?: ChartColor;
    min?: number;
    max?: number;
    class?: string;
}

// QrCode component props
export interface QrCodeProps
    extends Omit<SVGAttributes<SVGSVGElement>, 'class' | 'children' | 'role' | 'aria-label' | 'viewBox' | 'shape-rendering' | 'width' | 'height'> {
    /** What the code says when it is scanned. Nothing is drawn when it is empty or longer than a code holds. */
    value: string;
    /** What the image is called. */
    label: string;
    /** How much of the code can be covered and still scan. Default `M`. */
    errorCorrection?: 'L' | 'M' | 'Q' | 'H';
    /** Side of the square, margin included: 8, 12 and 16rem. */
    size?: 'sm' | 'md' | 'lg';
    class?: string;
}

// Component type definitions
export type Button = ZabiComponent<ButtonProps, ButtonEvents>;
export type Heading = ZabiComponent<HeadingProps>;
export type Block = ZabiComponent<BlockProps>;
export type Card = ZabiComponent<CardProps>;
export type Input = ZabiComponent<InputProps, InputEvents>;
export type Checkbox = ZabiComponent<CheckboxProps, CheckboxEvents>;
export type Select = ZabiComponent<SelectProps, SelectEvents>;
export type PickerField = ZabiComponent<PickerFieldProps>;
export type RadioGroup = ZabiComponent<RadioGroupProps>;
export type CheckboxGroup = ZabiComponent<CheckboxGroupProps>;
export type Textarea = ZabiComponent<TextareaProps, TextareaEvents>;
export type Modal = ZabiComponent<ModalProps, ModalEvents>;
export type Alert = ZabiComponent<AlertProps>;
export type Badge = ZabiComponent<BadgeProps>;
export type Stat = ZabiComponent<StatProps>;
export type SpeechBubble = ZabiComponent<SpeechBubbleProps>;
export type Chip = ZabiComponent<ChipProps>;
export type ChipGroup = ZabiComponent<ChipGroupProps>;
export type Progress = ZabiComponent<ProgressProps>;
export type Skeleton = ZabiComponent<SkeletonProps>;
export type SkeletonGroup = ZabiComponent<SkeletonGroupProps>;
export type Toggle = ZabiComponent<ToggleProps, ToggleEvents>;
export type Tooltip = ZabiComponent<TooltipProps>;
export type BottomTabBar = ZabiComponent<BottomTabBarProps>;
export type AppBar = ZabiComponent<AppBarProps>;
export type AppShell = ZabiComponent<AppShellProps>;
export type AppNavigation = ZabiComponent<AppNavigationProps>;
export type Rating = ZabiComponent<RatingProps>;
export type CodeBlock = ZabiComponent<CodeBlockProps>;
export type CodeField = ZabiComponent<CodeFieldProps>;
export type NumberField = ZabiComponent<NumberFieldProps>;
export type SegmentedControl = ZabiComponent<SegmentedControlProps>;
export type FloatingActionButton = ZabiComponent<FloatingActionButtonProps>;
export type StickyActionBar = ZabiComponent<StickyActionBarProps>;
export type BottomSheet = ZabiComponent<BottomSheetProps>;
export type DateField = ZabiComponent<DateFieldProps>;
export type DateRangeField = ZabiComponent<DateRangeFieldProps>;
export type MultiSelect = ZabiComponent<MultiSelectProps>;
export type TimeField = ZabiComponent<TimeFieldProps>;
export type MonthField = ZabiComponent<MonthFieldProps>;
export type Calendar = ZabiComponent<CalendarProps>;
export type PhotoGrid = ZabiComponent<PhotoGridProps>;
export type PhotoViewer = ZabiComponent<PhotoViewerProps>;
export type Avatar = ZabiComponent<AvatarProps>;
export type AvatarGroup = ZabiComponent<AvatarGroupProps>;
export type LineChart = ZabiComponent<LineChartProps>;
export type BarChart = ZabiComponent<BarChartProps>;
export type PieChart = ZabiComponent<PieChartProps>;
export type Sparkline = ZabiComponent<SparklineProps>;
export type QrCode = ZabiComponent<QrCodeProps>;
export type Stepper = ZabiComponent<StepperProps>;
export type Pagination = ZabiComponent<PaginationProps>;
export type Breadcrumbs = ZabiComponent<BreadcrumbsProps>;
