<script lang="ts">
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import { untrack, type Snippet } from "svelte";
    import Info from "@lucide/svelte/icons/info";
    import OctagonAlert from "@lucide/svelte/icons/octagon-alert";
    import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
    import Button from "../atoms/Button.svelte";
    import Modal from "./Modal.svelte";
    import { cn } from "../util/cn.js";
    import { playHaptic, zabiPlatform } from "../util/platform.js";
    import { ignoreSecondPress } from "../util/double-press.js";
    import { generateId } from "../util/ssr-safe.js";
    import type { ReturnFocusTarget } from "../util/focus-utils.js";
    import type {
        ConfirmDialogCancelReason,
        ConfirmDialogResult,
        ConfirmDialogVariant,
    } from "../util/confirm-dialog.js";
    import type { ButtonVariant } from "../types/variants.js";

    interface Props {
        /** Whether the dialog is shown; supports `bind:open`. */
        open?: boolean;
        /** The question, as the dialog's heading and accessible name. */
        title: string;
        /**
         * Drawn in place of the title text, for markup of your own: a
         * name in `<bdi translate=no>`, say. Give `title` too,
         * with the same words.
         */
        titleContent?: Snippet;
        /** What will happen. It is the dialog's accessible description. */
        message?: string;
        /** Drawn in place of the message text, as `titleContent` is for the title. */
        messageContent?: Snippet;
        /** `danger` makes the confirm button the danger button, unless `confirmVariant` is set. Each variant has its own icon. */
        variant?: ConfirmDialogVariant;
        confirmLabel?: string;
        cancelLabel?: string;
        /** The `Button` variant of the cancel button: `tonal` or `ghost` for an app that has no outline button. */
        cancelVariant?: ButtonVariant;
        /**
         * The `Button` variant of the confirm button, for a question where
         * staying is the prominent choice: "Leave without saving?" with
         * `confirmVariant="ghost"` and `cancelVariant="primary"`. Without it,
         * `danger` when `variant` is `danger`, else `primary`.
         */
        confirmVariant?: ButtonVariant;
        /**
         * The confirm button shows its loading state, cancel is disabled and
         * the dialog cannot be dismissed. Set by the dialog itself while a
         * promise from `onconfirm` is pending.
         */
        loading?: boolean;
        /**
         * Announced to assistive technology, once, when the loading state
         * starts. Not shown: the spinner on the confirm button is the visual.
         */
        loadingLabel?: string;
        /**
         * Called when the confirm button is activated. The dialog then closes,
         * unless this returns (or resolves to) `false`, throws or rejects.
         */
        onconfirm?: () => ConfirmDialogResult;
        /** Called when the user backs out: cancel, Escape or the backdrop. */
        oncancel?: (detail: { reason: ConfirmDialogCancelReason }) => void;
        /**
         * Called when the promise from `onconfirm` rejects; the dialog stays
         * open. Without it the error goes to the global error handler.
         */
        onerror?: (error: unknown) => void;
        /**
         * Render in `document.body`, so a transformed or clipped ancestor
         * cannot trap the dialog; pass `false` to render in place. The theme
         * class belongs on `<html>` or `<body>`; set lower, it does not reach
         * a portalled dialog.
         */
        portal?: boolean;
        /**
         * Where focus goes when the dialog closes, instead of back to what
         * opened it: for a confirmation that removes the row its opener was
         * in. An element, a CSS selector, or a function returning either,
         * called as it closes, once the page has been updated. `false`
         * leaves focus alone, for you to place. A target that is missing,
         * hidden, disabled or inert falls back to the opener, then to the
         * nearest ancestor of it that can hold focus.
         */
        returnFocus?: ReturnFocusTarget;
        /** On the dialog panel (testing, analytics). */
        "data-testid"?: string;
        /** Extra classes for the dialog panel. */
        class?: string;
        /** Richer content below the message. */
        children?: Snippet;
    }

    let {
        open = $bindable<Exclude<Props["open"], undefined>>(),
        title,
        message = "",
        messageContent,
        titleContent,
        variant = "info",
        confirmLabel: confirmLabelGiven,
        cancelLabel: cancelLabelGiven,
        cancelVariant = "outline",
        confirmVariant,
        loading = false,
        loadingLabel: loadingLabelGiven,
        onconfirm,
        oncancel,
        onerror,
        portal = true,
        returnFocus,
        "data-testid": dataTestId = undefined,
        class: className = "",
        children,
    }: Props = $props();

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (open === undefined) open = false;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /** Words many components share: a `ZabiStringsProvider` above this one may give them; else English. */
    const common = zabiCommonStrings();
    const confirmLabel = $derived(confirmLabelGiven ?? common().confirm);
    const cancelLabel = $derived(cancelLabelGiven ?? common().cancel);
    const loadingLabel = $derived(loadingLabelGiven ?? common().working);

    const messageId = generateId("confirm-dialog-message");

    /** True while a promise returned by `onconfirm` is pending. */
    let pending = $state(false);
    const busy = $derived(loading || pending);

    let bodyElement: HTMLDivElement | undefined = $state();

    const Icon = $derived(
        variant === "danger"
            ? OctagonAlert
            : variant === "warning"
              ? TriangleAlert
              : Info,
    );
    const iconClass = $derived(
        variant === "danger"
            ? "text-error-text"
            : variant === "warning"
              ? "text-warning-text"
              : "text-info-text",
    );

    /**
     * The buttons go under each other when they do not fit side by side: a
     * long label, or enlarged text on a phone, used to be squeezed into a
     * narrow column of three lines. Cancel stays first, as in the Tab order.
     */
    const STACKS = "*:*:[&:is(footer)]:flex-wrap";

    /**
     * Side by side as loading began, they stay so: the spinner makes the
     * confirm button wider, and a button that moves under a finger is worse
     * than a label on two lines. Read before the page is updated.
     */
    let staysInRow = $state(false);
    $effect.pre(() => {
        if (!busy || !open) {
            staysInRow = false;
            return;
        }
        const panel = untrack(() => bodyElement)?.closest('[role="alertdialog"]');
        const cancelButton = panel?.querySelector<HTMLElement>("[data-confirm-dialog-cancel]");
        const confirmButton = panel?.querySelector<HTMLElement>("[data-confirm-dialog-confirm]");
        staysInRow =
            !!cancelButton && !!confirmButton && confirmButton.offsetTop < cancelButton.offsetTop + cancelButton.offsetHeight;
    });

    function cancel(reason: ConfirmDialogCancelReason) {
        if (busy) return;
        open = false;
        oncancel?.({ reason });
    }

    /**
     * On a phone a button of the dialog, or the backdrop while the sheet
     * slides up, can land where the opener was: the second tap of a double
     * tap would answer the question. It does nothing.
     */
    $effect(() => {
        // The layer with the backdrop, around the panel.
        const layer = bodyElement?.closest('[role="alertdialog"]')?.parentElement;
        if (open && layer) return ignoreSecondPress(layer);
    });

    const platform = zabiPlatform();

    async function confirm() {
        if (busy) return;
        if (variant === "danger") playHaptic(platform, "destructive-confirm");
        // A synchronous throw is the caller's bug: it propagates, and the
        // dialog stays open.
        let result = onconfirm?.();
        if (result instanceof Promise) {
            pending = true;
            try {
                result = await result;
            } catch (error) {
                // Stay open so the caller can show what went wrong. Never
                // swallowed: with no `onerror` it is reported like any other
                // uncaught error.
                if (onerror) onerror(error);
                else if (typeof reportError === "function") reportError(error);
                else console.error(error);
                return;
            } finally {
                pending = false;
            }
        }
        if (result !== false) open = false;
    }

    /**
     * While busy, the confirm button is loading and stays focusable, so focus
     * that is on it is left there. Cancel is disabled, and a disabled button
     * drops focus on `<body>`: focus that was on it is held on the dialog
     * panel instead, and handed to the confirm button if the dialog is still
     * open afterwards (a rejected confirm).
     */
    let wasBusy = false;
    $effect(() => {
        const now = busy;
        const panel = bodyElement?.closest<HTMLElement>('[role="alertdialog"]');
        untrack(() => {
            if (!panel) {
                wasBusy = false;
                return;
            }
            const active = document.activeElement;
            if (now && !wasBusy) {
                const dropped = !active || active === document.body;
                const disabled = panel.contains(active) && (active as HTMLButtonElement).disabled;
                if (dropped || disabled) panel.focus();
            } else if (!now && wasBusy) {
                if (active === panel || active === document.body) {
                    panel
                        .querySelector<HTMLElement>("[data-confirm-dialog-confirm]")
                        ?.focus();
                }
            }
            wasBusy = now;
        });
    });
</script>

<!--
  An alertdialog: it interrupts to ask for a response. No close button: Cancel
  is the way out, it is the first control, and so it takes the initial focus
  for every variant. The message is rendered here, beside the icon, so the
  description is wired here too; Modal puts these attributes on its panel.

  `outline-none`: the panel holds focus while loading. It is not a control,
  and the browser's focus outline around the whole dialog says nothing.

  No `aria-busy` on the panel: assistive technology may hold back changes
  inside a busy element, and the status message below is such a change. The
  confirm button carries `aria-busy` itself.

  `STACKS`: the footer is the Modal's, so its class is set from the panel.
-->
<Modal
    bind:open={open}
    {title}
    {titleContent}
    role="alertdialog"
    size="sm"
    showClose={false}
    {portal}
    {returnFocus}
    dismissible={!busy}
    onclose={({ reason }) => {
        // `swipe` is the sheet presentation of Modal, which this dialog never uses.
        if (reason !== "swipe") oncancel?.({ reason });
    }}
    data-testid={dataTestId}
    class={cn("outline-none", !staysInRow && STACKS, className)}
    aria-describedby={messageId}
    data-variant={variant}
>
    <div bind:this={bodyElement} class="flex items-start gap-3">
        <span class={cn("mt-0.5 shrink-0", iconClass)}>
            <Icon size={20} aria-hidden="true" />
        </span>
        <!-- The message alone is the description; richer content is read
        in place. With no message, the content is all there is to describe. -->
        <div
            id={message || messageContent ? undefined : messageId}
            class="min-w-0 flex-1 space-y-2 text-sm text-body"
        >
            {#if messageContent}
                <p id={messageId}>{@render messageContent()}</p>
            {:else if message}
                <p id={messageId}>{message}</p>
            {/if}
            {@render children?.()}
        </div>
        <!-- Always in the dialog, so the text appearing is the change that
        gets announced; it changes only when loading starts or ends. -->
        <span class="sr-only" role="status" aria-live="polite">
            {busy ? loadingLabel : ""}
        </span>
    </div>

    {#snippet footer()}
        <Button
            variant={cancelVariant}
            disabled={busy}
            onclick={() => cancel("cancel-button")}
            data-confirm-dialog-cancel=""
        >
            {cancelLabel}
        </Button>
        <Button
            variant={confirmVariant ?? (variant === "danger" ? "danger" : "primary")}
            loading={busy}
            onclick={confirm}
            data-confirm-dialog-confirm=""
        >
            {confirmLabel}
        </Button>
    {/snippet}
</Modal>
