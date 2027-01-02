export { default as Toggle } from './atoms/Toggle.svelte';
export { default as Badge } from './atoms/Badge.svelte';
export { default as Stat } from './atoms/Stat.svelte';
export { default as SpeechBubble } from './atoms/SpeechBubble.svelte';
export { default as Sparkline } from './atoms/Sparkline.svelte';
export { default as QrCode } from './atoms/QrCode.svelte';
export { default as Chip } from './atoms/Chip.svelte';
export { default as Button } from './atoms/Button.svelte';
export { default as Icon } from './atoms/Icon.svelte';
export { default as IconButton } from './atoms/IconButton.svelte';
export { default as Block } from './atoms/Block.svelte';
export { default as Card } from './atoms/Card.svelte';
export { default as CardHeader } from './atoms/CardHeader.svelte';
export { default as CardContent } from './atoms/CardContent.svelte';
export { default as CardFooter } from './atoms/CardFooter.svelte';
export { default as Input } from './atoms/Input.svelte';
export { default as CodeField } from './atoms/CodeField.svelte';
export { DEFAULT_CODE_FIELD_STRINGS } from './util/code-field.js';
export type { CodeFieldMode, CodeFieldSize, CodeFieldStrings } from './util/code-field.js';
export { default as Textarea } from './atoms/Textarea.svelte';
export type { FieldError, FieldRequired, TextareaCount } from './util/field.js';
export { focusFirstInvalid } from './util/focus-first-invalid.js';
export { default as PickerField } from './atoms/PickerField.svelte';
export { default as Select } from './atoms/Select.svelte';
export { default as Combobox } from './molecules/Combobox.svelte';
export { DEFAULT_COMBOBOX_STRINGS } from './util/combobox.js';
export type { ComboboxItem, ComboboxStrings } from './util/combobox.js';
export { default as CommandPalette } from './molecules/CommandPalette.svelte';
export { DEFAULT_COMMAND_PALETTE_STRINGS } from './util/command-palette.js';
export type {
    CommandPaletteCloseReason,
    CommandPaletteIcon,
    CommandPaletteItem,
    CommandPaletteSelectDetail,
    CommandPaletteStrings,
} from './util/command-palette.js';
export { default as ConnectionStatus } from './molecules/ConnectionStatus.svelte';
export { DEFAULT_CONNECTION_STATUS_STRINGS } from './util/connection-status.js';
export type { ConnectionStatusStrings } from './util/connection-status.js';
export { default as Slider } from './atoms/Slider.svelte';
export { default as ColorPicker } from './atoms/ColorPicker.svelte';
export { default as List } from './atoms/List.svelte';
export { default as ListItem } from './atoms/ListItem.svelte';
export { default as Heading } from './atoms/Heading.svelte';
export { default as ThemeToggle } from './atoms/ThemeToggle.svelte';
export {
    DEFAULT_THEME_STORAGE_KEY,
    THEME_MODES,
    getStoredThemeMode,
    getThemeMode,
    watchThemeMode,
    isThemeDark,
    isThemeMode,
    setThemeMode,
    storeThemeMode,
    themeInitScript,
} from './util/theme-mode.js';
export type { SetThemeModeOptions, ThemeMode, ThemeToggleLabels } from './util/theme-mode.js';
/**
 * Reveal and entrance motion. The motion is CSS in the theme, driven by
 * `data-zabi-reveal` / `data-zabi-entrance` in the markup; `reveal` (an attachment) and
 * `watchReveals` (a whole page) add the fallback for browsers without
 * scroll-driven animations.
 */
export { REVEAL_EFFECTS, reveal, watchReveals } from './util/reveal.js';
export type { RevealEffect, RevealTrigger } from './util/reveal.js';
export { default as Divider } from './atoms/Divider.svelte';
export { default as Container } from './atoms/Container.svelte';
export { default as Text } from './atoms/Text.svelte';
export { default as Table } from './atoms/Table.svelte';
export { default as TableSortHeader } from './atoms/TableSortHeader.svelte';
export type { TableSortDirection } from './util/table-sort.js';
export { default as TableSelectAll } from './atoms/TableSelectAll.svelte';
export { default as TableRowSelect } from './atoms/TableRowSelect.svelte';
export { TABLE_SELECTION_STRINGS, summarizeSelection } from './util/table-selection.js';
export type { SelectableRow, SelectionSummary, TableSelectionStrings } from './util/table-selection.js';
export { default as Toast } from './atoms/Toast.svelte';
export { default as Tooltip } from './atoms/Tooltip.svelte';
export { default as Progress } from './atoms/Progress.svelte';
export { default as Skeleton } from './atoms/Skeleton.svelte';
export { default as SkeletonGroup } from './atoms/SkeletonGroup.svelte';
export { DEFAULT_SKELETON_STRINGS } from './util/skeleton.js';
export type { SkeletonStrings } from './util/skeleton.js';
export { default as Checkbox } from './atoms/Checkbox.svelte';
export { default as Radio } from './atoms/Radio.svelte';
export { default as CodeBlock } from './atoms/CodeBlock.svelte';
export { default as CopyButton } from './atoms/CopyButton.svelte';
export { default as FeatureCard } from './atoms/FeatureCard.svelte';
export { default as OptimizedImage } from './atoms/OptimizedImage.svelte';
export { default as ActionPanel } from './atoms/ActionPanel.svelte';
export { default as Spinner } from './atoms/Spinner.svelte';
export { default as Rating } from './atoms/Rating.svelte';
export type { ProgressStrings } from './util/progress.js';
export type { ChipStrings } from './util/chip.js';
export type { RatingStrings } from './util/rating.js';
export { default as FloatingActionButton } from './atoms/FloatingActionButton.svelte';
export { default as DateField } from './atoms/DateField.svelte';
export { default as NumberField } from './atoms/NumberField.svelte';
export { DEFAULT_NUMBER_FIELD_STRINGS } from './util/number-field.js';
export type { NumberFieldStrings, NumberIssue } from './util/number-field.js';
export { default as TimeField } from './atoms/TimeField.svelte';
export { default as MonthField } from './atoms/MonthField.svelte';
export { MONTH_FIELD_STRINGS } from './util/month-field.js';
export type { MonthFieldStrings } from './util/month-field.js';

export { default as Alert } from './molecules/Alert.svelte';
export { default as ComponentDemo } from './molecules/ComponentDemo.svelte';
export { default as ContactForm } from './molecules/ContactForm.svelte';
export { default as Dropdown } from './molecules/Dropdown.svelte';
export { default as DropdownItem } from './molecules/DropdownItem.svelte';
export type {
    DropdownCloseReason,
    DropdownItemIcon,
    DropdownItemTone,
    DropdownOption,
    DropdownPresentation,
} from './util/dropdown.js';
export { default as Form } from './molecules/Form.svelte';
export { default as FormField } from './molecules/FormField.svelte';
export { default as Header } from './molecules/Header.svelte';
export { default as EmptyState } from './molecules/EmptyState.svelte';
export { default as Toaster } from './molecules/Toaster.svelte';
export { default as ImageUpload } from './molecules/ImageUpload.svelte';
export { default as FileUpload } from './molecules/FileUpload.svelte';
export { FILE_UPLOAD_STRINGS, fileMatchesAccept, readableFileSize } from './util/file-upload.js';
export type { FileUploadRejectReason, FileUploadStrings } from './util/file-upload.js';
export { default as MediaGrid } from './molecules/MediaGrid.svelte';
export type {
    MediaGridItemType,
    MediaGridKey,
    MediaGridSelectDetail,
    MediaGridStrings,
} from './util/media-grid.js';
export { default as Modal } from './molecules/Modal.svelte';
export type { ModalCloseReason, ModalPresentation } from './util/modal.js';
export type { SlideUpCloseReason } from './util/slide-up.js';
export type { ReturnFocusTarget } from './util/focus-utils.js';
export { default as SlideUp } from './molecules/SlideUp.svelte';
export { default as Tabs } from './molecules/Tabs.svelte';
export { default as RadioGroup } from './molecules/RadioGroup.svelte';
export type { RadioGroupOption, RadioGroupOptionState } from './util/radio-group.js';
export { default as CheckboxGroup } from './molecules/CheckboxGroup.svelte';
export { CHECKBOX_GROUP_STRINGS } from './util/checkbox-group.js';
export type { CheckboxGroupOption, CheckboxGroupChangeDetail, CheckboxGroupStrings } from './util/checkbox-group.js';
export { default as ChipGroup } from './molecules/ChipGroup.svelte';
export { default as SegmentedControl } from './molecules/SegmentedControl.svelte';
export type {
    SegmentedControlIcon,
    SegmentedControlOption,
    SegmentedControlOptionAttrs,
} from './util/segmented-control.js';
export { default as NavigationMenu } from './molecules/NavigationMenu.svelte';
export { default as NavigationMenuList } from './molecules/NavigationMenuList.svelte';
export { default as NavigationMenuItem } from './molecules/NavigationMenuItem.svelte';
export { default as NavigationMenuTrigger } from './molecules/NavigationMenuTrigger.svelte';
export { default as NavigationMenuContent } from './molecules/NavigationMenuContent.svelte';
export { default as NavigationMenuLink } from './molecules/NavigationMenuLink.svelte';
export { default as Page } from './molecules/Page.svelte';
export { default as Section } from './molecules/Section.svelte';
export { default as SidebarBrandHeader } from './molecules/SidebarBrandHeader.svelte';
export { default as SidebarFooter } from './molecules/SidebarFooter.svelte';
export { default as SidebarNavSection } from './molecules/SidebarNavSection.svelte';
export { default as SortableList } from './molecules/SortableList.svelte';
export type {
    SortableListAnnouncement,
    SortableListReorderDetail,
    SortableListRow,
    SortableListStrings,
} from './util/sortable-list.js';
export { default as Collapsible } from './molecules/Collapsible.svelte';
export { default as SwipeableListItem } from './molecules/SwipeableListItem.svelte';
export { DEFAULT_SWIPEABLE_LIST_ITEM_STRINGS } from './util/swipeable-list-item.js';
export type { SwipeableListItemAction, SwipeableListItemStrings } from './util/swipeable-list-item.js';
export { default as PullToRefresh } from './molecules/PullToRefresh.svelte';
export { DEFAULT_PULL_TO_REFRESH_STRINGS } from './util/pull-to-refresh.js';
export type { PullToRefreshStrings } from './util/pull-to-refresh.js';
export { default as CollapsibleGroup } from './molecules/CollapsibleGroup.svelte';
export type {
    CollapsibleHeadingLevel,
    CollapsibleTriggerProps,
    CollapsibleTriggerState,
} from './util/collapsible.js';
export { default as ConfirmDialog } from './molecules/ConfirmDialog.svelte';
export type {
    ConfirmDialogCancelReason,
    ConfirmDialogResult,
    ConfirmDialogVariant,
} from './util/confirm-dialog.js';
export { default as Drawer } from './molecules/Drawer.svelte';
export type {
    DrawerCloseReason,
    DrawerSide,
    DrawerSize,
} from './util/drawer.js';
export { default as UnsavedChangesBar } from './molecules/UnsavedChangesBar.svelte';
export { default as TableBulkBar } from './molecules/TableBulkBar.svelte';
export { default as AppBar } from './molecules/AppBar.svelte';
export { default as BottomTabBar } from './molecules/BottomTabBar.svelte';
export type {
    BottomTabBarIcon,
    BottomTabBarItem,
    BottomTabBarMore,
    AppNavigationStrings,
} from './util/bottom-tab-bar.js';
export { default as BottomSheet } from './molecules/BottomSheet.svelte';
export type {
    BottomSheetCloseReason,
    BottomSheetSnap,
} from './util/bottom-sheet.js';
export { announce } from './util/announce.js';
export { createBackToClose } from './util/back-to-close.js';
export type { BackToClose, BackToCloseOptions } from './util/back-to-close.js';
export { default as StickyActionBar } from './molecules/StickyActionBar.svelte';
export { default as Calendar } from './molecules/Calendar.svelte';
export type {
    CalendarEvent,
    CalendarStrings,
    CalendarTone,
} from './util/calendar.js';
export { default as MultiSelect } from './molecules/MultiSelect.svelte';
export { DEFAULT_MULTI_SELECT_STRINGS } from './util/multi-select.js';
export type { MultiSelectOption, MultiSelectStrings } from './util/multi-select.js';
export { default as DateRangeField } from './molecules/DateRangeField.svelte';
export type { DateRange, DateRangeFieldStrings } from './util/date-range.js';
export { default as PhotoGrid } from './molecules/PhotoGrid.svelte';
export { default as PhotoViewer } from './molecules/PhotoViewer.svelte';
export type {
    Photo,
    PhotoGridSelectDetail,
    PhotoGridStrings,
    PhotoKey,
    PhotoStatus,
    PhotoViewerAction,
    PhotoViewerCloseReason,
    PhotoViewerStrings,
} from './util/photo.js';
export { default as Avatar } from './atoms/Avatar.svelte';
export { default as AvatarGroup } from './molecules/AvatarGroup.svelte';
export { DEFAULT_AVATAR_GROUP_STRINGS } from './util/avatar.js';
export type { AvatarGroupStrings, AvatarPerson, AvatarSize } from './util/avatar.js';
export { default as LineChart } from './molecules/LineChart.svelte';
export { default as BarChart } from './molecules/BarChart.svelte';
export { default as PieChart } from './molecules/PieChart.svelte';
export type {
    ChartAnnotation,
    ChartColor,
    ChartColorName,
    ChartDatum,
    ChartFormat,
    ChartReference,
    ChartSeries,
} from './util/chart.js';
export { default as Stepper } from './molecules/Stepper.svelte';
export type {
    StepperItem,
    StepperLayout,
    StepperOrientation,
    StepperStep,
    StepperStepState,
    StepperStrings,
} from './util/stepper.js';
export { default as Pagination } from './molecules/Pagination.svelte';
export type { PaginationItem, PaginationStrings } from './util/pagination.js';
export { default as Breadcrumbs } from './molecules/Breadcrumbs.svelte';
export { BREADCRUMBS_STRINGS } from './util/breadcrumbs.js';
export type { BreadcrumbItem, BreadcrumbsStrings } from './util/breadcrumbs.js';

export {
    toastStore,
    pushToast,
    dismissToast,
    focusToasts,
    type ToastItem,
    type ToastAction,
    type ToastLevel,
} from './molecules/toast-store.js';
export { DEFAULT_TOASTER_STRINGS, TOAST_DURATIONS } from './util/toaster.js';
export type { ToasterStrings, ToasterMode, ToastPauseChange, ToastDuration } from './util/toaster.js';
export { DEFAULT_SELECT_STRINGS } from './util/select.js';
export type { SelectStrings, SelectPresentation } from './util/select.js';
export { DEFAULT_TOP_NAVBAR_STRINGS } from './util/top-navbar.js';
export type { TopNavbarStrings, TopNavbarPlace } from './util/top-navbar.js';
export { getTopNavbarPlace } from './util/top-navbar.js';
export {
    DEFAULT_SIDEBAR_ACCOUNT_PANEL_STRINGS,
    DEFAULT_SIDEBAR_BRAND_HEADER_STRINGS,
    DEFAULT_SIDEBAR_FOOTER_STRINGS,
    DEFAULT_SIDEBAR_NAVIGATION_STRINGS,
} from './util/sidebar.js';
export type {
    SidebarAccountPanelStrings,
    SidebarBrandHeaderStrings,
    SidebarFooterStrings,
    SidebarNavigationStrings,
} from './util/sidebar.js';
export {
    DEFAULT_COLOR_PICKER_STRINGS,
    DEFAULT_COMPONENT_DEMO_STRINGS,
    DEFAULT_CONTACT_FORM_STRINGS,
    DEFAULT_PROPS_TABLE_STRINGS,
} from './util/ready-made-strings.js';
export type {
    ColorPickerStrings,
    ComponentDemoStrings,
    ContactFormStrings,
    PropsTableStrings,
} from './util/ready-made-strings.js';

export { default as TopNavbar } from './organisms/TopNavbar.svelte';
export { default as SidebarNavigation } from './organisms/SidebarNavigation.svelte';
export type { SidebarNavigationItem } from './util/sidebar.js';
export { default as SidebarShell } from './organisms/SidebarShell.svelte';
export { default as SidebarAccountPanel } from './organisms/SidebarAccountPanel.svelte';
export { default as SidebarPanel } from './organisms/SidebarPanel.svelte';
export { default as AppShell } from './organisms/AppShell.svelte';
export { default as AppShellHeaderPart } from './organisms/AppShellHeaderPart.svelte';
export { default as AppNavigation } from './organisms/AppNavigation.svelte';
export {
    APP_SHELL_RAIL_MIN_WIDTH,
    APP_SHELL_SIDEBAR_MIN_WIDTH,
} from './util/app-shell.js';
export type {
    AppShellNavigationContext,
    AppShellNavigationMode,
    AppShellNavigationPlacement,
} from './util/app-shell.js';

import { generateId } from './util/ssr-safe.js';

export { generateId };

/**
 * Dates and times for reading, in the page's language: what a DateField, a
 * TimeField or a MonthField holds (`2026-10-06`, `19:00`, `2026-10`) as
 * "6 okt. 2026", "19:00" and "oktober 2026".
 */
export { formatDate, formatMonth, formatTime } from './util/date.js';

export const createId = (prefix: string = 'id'): string => generateId(prefix);

export const cn = (...classes: (string | undefined | null | false)[]): string =>
    classes.filter(Boolean).join(' ');

export const getFormData = (form: HTMLFormElement): Record<string, unknown> => {
    const formData = new FormData(form);
    return Object.fromEntries(formData.entries());
};

export const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

export const validateRequired = (value: unknown): boolean => {
    return value !== null && value !== undefined && value !== '';
};

export const isBrowser = (): boolean => {
    return typeof window !== 'undefined';
};

export const safeWindow = (): Window | undefined => {
    return typeof window !== 'undefined' ? window : undefined;
};

export const safeDocument = (): Document | undefined => {
    return typeof window !== 'undefined' ? document : undefined;
};

export const safeLocalStorage = (): Storage | undefined => {
    return typeof window !== 'undefined' ? localStorage : undefined;
};

export { default as Sun } from '@lucide/svelte/icons/sun';
export { default as Moon } from '@lucide/svelte/icons/moon';
export { default as Monitor } from '@lucide/svelte/icons/monitor';
export { default as Grip } from '@lucide/svelte/icons/grip';
export { default as GripVertical } from '@lucide/svelte/icons/grip-vertical';
export { default as ChevronUp } from '@lucide/svelte/icons/chevron-up';
export { default as ChevronDown } from '@lucide/svelte/icons/chevron-down';
export { default as ChevronRight } from '@lucide/svelte/icons/chevron-right';
export { default as Zap } from '@lucide/svelte/icons/zap';
export { default as Briefcase } from '@lucide/svelte/icons/briefcase';
export { default as Clipboard } from '@lucide/svelte/icons/clipboard';
export { default as Settings } from '@lucide/svelte/icons/settings';
export { default as ZabiPlatformProvider } from './atoms/ZabiPlatformProvider.svelte';
export { default as ZabiSizeProvider } from './atoms/ZabiSizeProvider.svelte';
export { default as ZabiStringsProvider } from './atoms/ZabiStringsProvider.svelte';
export { DEFAULT_ZABI_COMMON_STRINGS, getZabiStrings } from './util/zabi-strings.js';
export type { ZabiStrings, ZabiCommonStrings, ZabiStringsContext, AlertTexts, CodeBlockTexts, CopyButtonTexts, ImageUploadTexts, ToastTexts, UnsavedChangesBarTexts } from './util/zabi-strings.js';
export type { ZabiPlatform, ZabiHapticMoment } from './util/platform.js';
