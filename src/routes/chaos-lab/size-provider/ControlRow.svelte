<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import CodeField from "../../../components/atoms/CodeField.svelte";
    import Chip from "../../../components/atoms/Chip.svelte";
    import ColorPicker from "../../../components/atoms/ColorPicker.svelte";
    import CopyButton from "../../../components/atoms/CopyButton.svelte";
    import DateField from "../../../components/atoms/DateField.svelte";
    import IconButton from "../../../components/atoms/IconButton.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import MonthField from "../../../components/atoms/MonthField.svelte";
    import NumberField from "../../../components/atoms/NumberField.svelte";
    import PickerField from "../../../components/atoms/PickerField.svelte";
    import Rating from "../../../components/atoms/Rating.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import Slider from "../../../components/atoms/Slider.svelte";
    import Textarea from "../../../components/atoms/Textarea.svelte";
    import ThemeToggle from "../../../components/atoms/ThemeToggle.svelte";
    import TimeField from "../../../components/atoms/TimeField.svelte";
    import Calendar from "../../../components/molecules/Calendar.svelte";
    import Combobox from "../../../components/molecules/Combobox.svelte";
    import DateRangeField from "../../../components/molecules/DateRangeField.svelte";
    import ImageUpload from "../../../components/molecules/ImageUpload.svelte";
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";
    import Pagination from "../../../components/molecules/Pagination.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import type { SizeVariant } from "../../../components/types/variants.js";

    /** Every control that follows a ZabiSizeProvider, and some that do not, each in an element named after it. */
    let { size }: { size?: SizeVariant } = $props();

    const options = [{ value: "a", label: "A" }, { value: "b", label: "B" }];
</script>

<div data-follows>
    <div data-control="Button"><Button {size}>Save</Button></div>
    <div data-control="IconButton"><IconButton {size} label="More">+</IconButton></div>
    <div data-control="CopyButton"><CopyButton {size} value="a" /></div>
    <div data-control="ThemeToggle"><ThemeToggle {size} /></div>
    <div data-control="Input"><Input {size} aria-label="Input" type="password" revealable /></div>
    <div data-control="Textarea"><Textarea {size} aria-label="Textarea" rows={1} /></div>
    <div data-control="Select"><Select {size} aria-label="Select" {options} /></div>
    <div data-control="Combobox"><Combobox {size} aria-label="Combobox" search={() => options} /></div>
    <div data-control="MultiSelect"><MultiSelect {size} aria-label="MultiSelect" {options} /></div>
    <div data-control="NumberField"><NumberField {size} aria-label="NumberField" locale="en" /></div>
    <div data-control="DateField"><DateField {size} aria-label="DateField" locale="en" /></div>
    <div data-control="TimeField"><TimeField {size} aria-label="TimeField" locale="en" /></div>
    <div data-control="MonthField"><MonthField {size} aria-label="MonthField" locale="en" /></div>
    <div data-control="DateRangeField"><DateRangeField {size} label="DateRangeField" locale="en" /></div>
    <div data-control="PickerField"><PickerField {size} label="PickerField" /></div>
    <div data-control="SegmentedControl"><SegmentedControl {size} label="SegmentedControl" {options} value="a" /></div>
    <div data-control="Slider"><Slider {size} aria-label="Slider" value={5} /></div>
    <div data-control="ImageUpload"><ImageUpload buttonSize={size} variant="button" label="ImageUpload" /></div>
    <div data-control="ColorPicker"><ColorPicker {size} label="Colour" value="#336699" /></div>
</div>
<div data-stays>
    <div data-control="Chip"><Chip>Chip</Chip></div>
    <div data-control="CodeField"><CodeField label="Code" /></div>
    <div data-control="Rating"><Rating label="Rating" value={3} /></div>
    <div data-control="Calendar"><Calendar selected="2026-03-10" month="2026-03" locale="en" /></div>
    <div data-control="Pagination"><Pagination page={2} pageCount={5} /></div>
</div>
