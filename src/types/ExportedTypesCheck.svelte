<script lang="ts">
    /**
     * Type-level guard, checked by `npm run check` and never packaged (the
     * library build takes only `.ts` from this folder): each exported `*Props`
     * interface must be assignable to the component it describes. A prop whose
     * type has drifted from the component fails svelte-check here.
     */
    import Badge from "../components/atoms/Badge.svelte";
    import Stat from "../components/atoms/Stat.svelte";
    import SpeechBubble from "../components/atoms/SpeechBubble.svelte";
    import Chip from "../components/atoms/Chip.svelte";
    import ChipGroup from "../components/molecules/ChipGroup.svelte";
    import CheckboxGroup from "../components/molecules/CheckboxGroup.svelte";
    import Button from "../components/atoms/Button.svelte";
    import Card from "../components/atoms/Card.svelte";
    import Checkbox from "../components/atoms/Checkbox.svelte";
    import Heading from "../components/atoms/Heading.svelte";
    import Input from "../components/atoms/Input.svelte";
    import CodeBlock from "../components/atoms/CodeBlock.svelte";
    import CodeField from "../components/atoms/CodeField.svelte";
    import NumberField from "../components/atoms/NumberField.svelte";
    import Progress from "../components/atoms/Progress.svelte";
    import Rating from "../components/atoms/Rating.svelte";
    import PickerField from "../components/atoms/PickerField.svelte";
    import Select from "../components/atoms/Select.svelte";
    import Skeleton from "../components/atoms/Skeleton.svelte";
    import SkeletonGroup from "../components/atoms/SkeletonGroup.svelte";
    import Textarea from "../components/atoms/Textarea.svelte";
    import Toggle from "../components/atoms/Toggle.svelte";
    import Tooltip from "../components/atoms/Tooltip.svelte";
    import Alert from "../components/molecules/Alert.svelte";
    import Modal from "../components/molecules/Modal.svelte";
    import SegmentedControl from "../components/molecules/SegmentedControl.svelte";
    import AppBar from "../components/molecules/AppBar.svelte";
    import BottomTabBar from "../components/molecules/BottomTabBar.svelte";
    import AppShell from "../components/organisms/AppShell.svelte";
    import AppShellHeaderPart from "../components/organisms/AppShellHeaderPart.svelte";
    import AppNavigation from "../components/organisms/AppNavigation.svelte";
    import FloatingActionButton from "../components/atoms/FloatingActionButton.svelte";
    import BottomSheet from "../components/molecules/BottomSheet.svelte";
    import StickyActionBar from "../components/molecules/StickyActionBar.svelte";
    import DateField from "../components/atoms/DateField.svelte";
    import DateRangeField from "../components/molecules/DateRangeField.svelte";
    import MultiSelect from "../components/molecules/MultiSelect.svelte";
    import TimeField from "../components/atoms/TimeField.svelte";
    import MonthField from "../components/atoms/MonthField.svelte";
    import Calendar from "../components/molecules/Calendar.svelte";
    import PhotoGrid from "../components/molecules/PhotoGrid.svelte";
    import PhotoViewer from "../components/molecules/PhotoViewer.svelte";
    import Stepper from "../components/molecules/Stepper.svelte";
    import Pagination from "../components/molecules/Pagination.svelte";
    import Breadcrumbs from "../components/molecules/Breadcrumbs.svelte";
    import Avatar from "../components/atoms/Avatar.svelte";
    import AvatarGroup from "../components/molecules/AvatarGroup.svelte";
    import LineChart from "../components/molecules/LineChart.svelte";
    import BarChart from "../components/molecules/BarChart.svelte";
    import PieChart from "../components/molecules/PieChart.svelte";
    import Sparkline from "../components/atoms/Sparkline.svelte";
    import QrCode from "../components/atoms/QrCode.svelte";
    import type {
        AlertProps,
        BadgeProps,
        StatProps,
        SpeechBubbleProps,
        ChipProps,
        ChipGroupProps,
        CheckboxGroupProps,
        ButtonProps,
        CardProps,
        CheckboxProps,
        HeadingProps,
        InputProps,
        CodeBlockProps,
        CodeFieldProps,
        NumberFieldProps,
        ModalProps,
        ProgressProps,
        RatingProps,
        SegmentedControlProps,
        PickerFieldProps,
        SelectProps,
        SkeletonGroupProps,
        SkeletonProps,
        TextareaProps,
        ToggleProps,
        TooltipProps,
        AppBarProps,
        BottomTabBarProps,
        AppShellProps,
        AppShellHeaderPartProps,
        AppNavigationProps,
        FloatingActionButtonProps,
        BottomSheetProps,
        StickyActionBarProps,
        DateFieldProps,
        DateRangeFieldProps,
        MultiSelectProps,
        TimeFieldProps,
        MonthFieldProps,
        CalendarProps,
        PhotoGridProps,
        PhotoViewerProps,
        StepperProps,
        PaginationProps,
        BreadcrumbsProps,
        AvatarProps,
        AvatarGroupProps,
        LineChartProps,
        BarChartProps,
        PieChartProps,
        SparklineProps,
        QrCodeProps,
    } from "./index";

    interface Props {
        alert?: AlertProps;
        badge?: BadgeProps;
        stat?: StatProps;
        speechBubble?: SpeechBubbleProps;
        chip?: ChipProps;
        chipGroup?: ChipGroupProps;
        checkboxGroup?: CheckboxGroupProps;
        button?: ButtonProps;
        card?: CardProps;
        checkbox?: CheckboxProps;
        heading?: HeadingProps;
        input?: InputProps;
        codeBlock?: CodeBlockProps;
        codeField?: CodeFieldProps;
        numberField?: NumberFieldProps;
        modal?: ModalProps;
        progress?: ProgressProps;
        rating?: RatingProps;
        segmentedControl?: SegmentedControlProps;
        pickerField?: PickerFieldProps;
        select?: SelectProps;
        skeleton?: SkeletonProps;
        skeletonGroup?: SkeletonGroupProps;
        textarea?: TextareaProps;
        toggle?: ToggleProps;
        tooltip?: TooltipProps;
        appBar?: AppBarProps;
        bottomTabBar?: BottomTabBarProps;
        appShell?: AppShellProps;
        appShellHeaderPart?: AppShellHeaderPartProps;
        appNavigation?: AppNavigationProps;
        floatingActionButton?: FloatingActionButtonProps;
        bottomSheet?: BottomSheetProps;
        stickyActionBar?: StickyActionBarProps;
        dateField?: DateFieldProps;
        dateRangeField?: DateRangeFieldProps;
        multiSelect?: MultiSelectProps;
        timeField?: TimeFieldProps;
        monthField?: MonthFieldProps;
        calendar?: CalendarProps;
        photoGrid?: PhotoGridProps;
        photoViewer?: PhotoViewerProps;
        stepper?: StepperProps;
        pagination?: PaginationProps;
        breadcrumbs?: BreadcrumbsProps;
        avatar?: AvatarProps;
        avatarGroup?: AvatarGroupProps;
        lineChart?: LineChartProps;
        barChart?: BarChartProps;
        pieChart?: PieChartProps;
        sparkline?: SparklineProps;
        qrCode?: QrCodeProps;
    }

    let {
        alert = {},
        badge = {},
        stat,
        speechBubble = {},
        chip = {},
        chipGroup = {},
        checkboxGroup = { options: [] },
        button = {},
        card = {},
        checkbox = {},
        heading = {},
        input = {},
        codeBlock,
        codeField = {},
        numberField = {},
        modal = {},
        progress = {},
        rating = {},
        segmentedControl = { options: [] },
        pickerField = {},
        select = {},
        skeleton = {},
        skeletonGroup = {},
        textarea = {},
        toggle = {},
        tooltip = {},
        appBar = {},
        bottomTabBar = { items: [] },
        appShell = {},
        appShellHeaderPart = {},
        appNavigation = { items: [] },
        floatingActionButton = { label: "" },
        bottomSheet = { title: "" },
        stickyActionBar = {},
        dateField = {},
        dateRangeField = { label: "Period" },
        multiSelect = { options: [] },
        timeField = {},
        monthField = {},
        calendar = {},
        photoGrid = { photos: [] },
        photoViewer = { photos: [] },
        stepper = { steps: [] },
        pagination = { pageCount: 1 },
        breadcrumbs = { items: [] },
        avatar = { name: "" },
        avatarGroup = { people: [] },
        lineChart,
        barChart,
        pieChart,
        sparkline,
        qrCode,
    }: Props = $props();
</script>

<Alert {...alert} />
<Badge {...badge} />
{#if stat}<Stat {...stat} />{/if}
<SpeechBubble {...speechBubble} />
<Chip {...chip} />
<ChipGroup {...chipGroup} />
<CheckboxGroup {...checkboxGroup} />
<Button {...button} />
<Card {...card} />
<Checkbox {...checkbox} />
<Heading {...heading} />
<Input {...input} />
{#if codeBlock}<CodeBlock {...codeBlock} />{/if}
<CodeField {...codeField} />
<NumberField {...numberField} />
<Modal {...modal} />
<Progress {...progress} />
<Rating {...rating} />
<SegmentedControl {...segmentedControl} />
<PickerField {...pickerField} />
<Select {...select} />
<Skeleton {...skeleton} />
<SkeletonGroup {...skeletonGroup} />
<Textarea {...textarea} />
<Toggle {...toggle} />
<Tooltip {...tooltip} />
<AppBar {...appBar} />
<BottomTabBar {...bottomTabBar} />
<AppShell {...appShell} />
<AppShellHeaderPart {...appShellHeaderPart} />
<AppNavigation {...appNavigation} />
<FloatingActionButton {...floatingActionButton} />
<BottomSheet {...bottomSheet} />
<StickyActionBar {...stickyActionBar} />
<DateField {...dateField} />
<DateRangeField {...dateRangeField} />
<MultiSelect {...multiSelect} />
<TimeField {...timeField} />
<MonthField {...monthField} />
<Calendar {...calendar} />
<PhotoGrid {...photoGrid} />
<PhotoViewer {...photoViewer} />
<Stepper {...stepper} />
<Pagination {...pagination} />
<Breadcrumbs {...breadcrumbs} />
<Avatar {...avatar} />
<AvatarGroup {...avatarGroup} />
{#if lineChart}<LineChart {...lineChart} />{/if}
{#if barChart}<BarChart {...barChart} />{/if}
{#if pieChart}<PieChart {...pieChart} />{/if}
{#if sparkline}<Sparkline {...sparkline} />{/if}
{#if qrCode}<QrCode {...qrCode} />{/if}
