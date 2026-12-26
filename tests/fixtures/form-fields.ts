import type { Component } from "svelte";

import Checkbox from "../../src/components/atoms/Checkbox.svelte";
import CodeField from "../../src/components/atoms/CodeField.svelte";
import DateField from "../../src/components/atoms/DateField.svelte";
import Input from "../../src/components/atoms/Input.svelte";
import MonthField from "../../src/components/atoms/MonthField.svelte";
import NumberField from "../../src/components/atoms/NumberField.svelte";
import PickerField from "../../src/components/atoms/PickerField.svelte";
import Radio from "../../src/components/atoms/Radio.svelte";
import Rating from "../../src/components/atoms/Rating.svelte";
import Select from "../../src/components/atoms/Select.svelte";
import Textarea from "../../src/components/atoms/Textarea.svelte";
import TimeField from "../../src/components/atoms/TimeField.svelte";
import Toggle from "../../src/components/atoms/Toggle.svelte";
import CheckboxGroup from "../../src/components/molecules/CheckboxGroup.svelte";
import Combobox from "../../src/components/molecules/Combobox.svelte";
import DateRangeField from "../../src/components/molecules/DateRangeField.svelte";
import FileUpload from "../../src/components/molecules/FileUpload.svelte";
import MultiSelect from "../../src/components/molecules/MultiSelect.svelte";
import RadioGroup from "../../src/components/molecules/RadioGroup.svelte";
import SegmentedControl from "../../src/components/molecules/SegmentedControl.svelte";
import ChipGroupProbe from "./ChipGroupProbe.svelte";
import FormFieldProbe from "./FormFieldProbe.svelte";

/**
 * Every component of the package that is a form field, once, with the props
 * it needs to render. The tests of what all fields share read this table:
 * `error` as a list (tests/field-error-list.test.ts), `required="mark"`
 * (tests/field-required-mark.test.ts) and `focusFirstInvalid`
 * (tests/focus-first-invalid.test.ts).
 *
 * A new field is added here; tests/form-fields-table.test.ts fails when a
 * component takes `error` and is not in the table.
 */
export interface FormFieldCase {
    name: string;
    /** The source file's name when it is not `name` (a probe around the component, or a second row for one). */
    source?: string;
    component: Component<any>;
    props: Record<string, unknown>;
    /** Takes `error`. All do today; the flag is here so a field without it can be listed. */
    error: boolean;
    /** Takes `required` as a prop of its own (not only as an attribute passed on to the input). */
    required: boolean;
    /** With `required={true}` and these props, the markup holds a native `required` attribute. */
    nativeRequired: boolean;
    /** Says `aria-required="true"` for `required="mark"`. False where the role takes none. */
    ariaRequired: boolean;
    /** Draws the asterisk for `required`. */
    asterisk: boolean;
    /** With an error, `focusFirstInvalid` finds it. False where the markup has no mark to find. */
    focusable: boolean;
}

const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
];

const field = (name: string, component: Component<any>, props: Record<string, unknown>, flags: Partial<FormFieldCase> = {}): FormFieldCase => ({
    name,
    component,
    props,
    error: true,
    required: true,
    nativeRequired: true,
    ariaRequired: true,
    asterisk: true,
    focusable: true,
    ...flags,
});

export const formFields: FormFieldCase[] = [
    field("Input", Input, { label: "Name", name: "name" }),
    field("Textarea", Textarea, { label: "Notes", name: "notes" }),
    field("Select", Select, { label: "Team", name: "team", options }),
    field("Select presentation native", Select, { label: "Team", name: "team", options, presentation: "native" }, { source: "Select" }),
    field("CodeField", CodeField, { name: "code" }),
    field("NumberField", NumberField, { label: "Amount", name: "amount" }),
    field("DateField", DateField, { label: "Date", name: "date" }),
    field("TimeField", TimeField, { label: "Time", name: "time" }),
    field("MonthField", MonthField, { label: "Month", name: "month" }),
    field("DateRangeField", DateRangeField, { label: "Period", startName: "from", endName: "to" }),
    field("PickerField", PickerField, { label: "Place", value: "" }, { nativeRequired: false }),
    field("Combobox", Combobox, { label: "City", name: "city", search: () => [] }),
    field("MultiSelect", MultiSelect, { label: "Cities", name: "cities", options }),
    field("Checkbox", Checkbox, { label: "Terms", name: "terms" }, { required: false }),
    field("Radio", Radio, { label: "Yes", name: "answer", value: "yes" }, { required: false }),
    field("Toggle", Toggle, { label: "Notify", name: "notify" }, { required: false }),
    field("CheckboxGroup", CheckboxGroup, { legend: "Days", name: "days", options }),
    field("RadioGroup", RadioGroup, { legend: "Answer", name: "answer", options }),
    // Its `label` is the group's name and is not drawn, so there is nowhere for an asterisk.
    field("SegmentedControl", SegmentedControl, { label: "Size", name: "size", options }, { asterisk: false }),
    field("Rating", Rating, { label: "Score", name: "score" }),
    field("ChipGroup radio", ChipGroupProbe, { type: "radio", name: "plan" }, { source: "ChipGroup" }),
    field("ChipGroup checkbox", ChipGroupProbe, { type: "checkbox", name: "plan" }, { source: "ChipGroup", required: false, asterisk: false }),
    // A file input takes no `aria-required`: the word is in its name (tests/field-required-mark.test.ts).
    field("FileUpload", FileUpload, { label: "Outline", name: "outline" }, { ariaRequired: false }),
    field("FormField", FormFieldProbe, {}, { nativeRequired: true }),
];
