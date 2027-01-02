<script lang="ts">
    import type { Snippet } from "svelte";
    import type { SizeVariant } from "../types/variants.js";
    import { defaultControlSize, isControlSize, provideControlSize } from "../util/control-size.js";

    /**
     * Sets the size of the controls inside it that do not name one: put it
     * around the app, once, in place of `size` on every control.
     *
     * ```svelte
     * <ZabiSizeProvider size="lg">
     *     {@render children()}
     * </ZabiSizeProvider>
     * ```
     *
     * The controls that follow are those on one height scale (32, 40 and
     * 48px), which stand in line in forms and toolbars: Button, IconButton,
     * CopyButton, ThemeToggle, Input, Textarea, Select, Combobox,
     * MultiSelect, NumberField, DateField, TimeField, MonthField,
     * DateRangeField, PickerField, SegmentedControl, Slider, ColorPicker
     * and the button of an ImageUpload. Every other component keeps its own default, also
     * those with a `size` of their own kind (Chip, CodeField, Rating,
     * Avatar, Card, Modal, Text).
     *
     * A control's own `size` wins, and a provider inside another wins for
     * what is in it. A dialog or a sheet follows the provider it is written
     * under. It renders nothing of its own: no element is added to the page.
     */
    interface Props {
        /** The size of the controls inside that have no `size`: `sm`, `md` or `lg`. Without it, that of the provider outside, or `md`. */
        size?: SizeVariant;
        children?: Snippet;
    }

    let { size, children }: Props = $props();

    const outer = defaultControlSize();
    const current = $derived(isControlSize(size) ? size : outer());

    provideControlSize({
        get current() {
            return current;
        },
    });
</script>

{@render children?.()}
