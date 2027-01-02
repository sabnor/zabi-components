import type { Component } from "svelte";
import ButtonDemo from "./ButtonDemo.svelte";
import InputDemo from "./InputDemo.svelte";
import CodeFieldDemo from "./CodeFieldDemo.svelte";
import NumberFieldDemo from "./NumberFieldDemo.svelte";
import ModalDemo from "./ModalDemo.svelte";
import RadioDemo from "./RadioDemo.svelte";
import CheckboxGroupDemo from "./CheckboxGroupDemo.svelte";
import SliderDemo from "./SliderDemo.svelte";
import RatingDemo from "./RatingDemo.svelte";
import SegmentedControlDemo from "./SegmentedControlDemo.svelte";
import ComboboxDemo from "./ComboboxDemo.svelte";
import CommandPaletteDemo from "./CommandPaletteDemo.svelte";
import MultiSelectDemo from "./MultiSelectDemo.svelte";
import SidebarNavigationDemo from "./SidebarNavigationDemo.svelte";
import SkeletonDemo from "./SkeletonDemo.svelte";
import SpinnerDemo from "./SpinnerDemo.svelte";
import ListDemo from "./ListDemo.svelte";
import MediaGridDemo from "./MediaGridDemo.svelte";
import SortableListDemo from "./SortableListDemo.svelte";
import CollapsibleDemo from "./CollapsibleDemo.svelte";
import CollapsibleGroupDemo from "./CollapsibleGroupDemo.svelte";
import SwipeableListItemDemo from "./SwipeableListItemDemo.svelte";
import PullToRefreshDemo from "./PullToRefreshDemo.svelte";
import ConfirmDialogDemo from "./ConfirmDialogDemo.svelte";
import ConnectionStatusDemo from "./ConnectionStatusDemo.svelte";
import DrawerDemo from "./DrawerDemo.svelte";
import UnsavedChangesBarDemo from "./UnsavedChangesBarDemo.svelte";
import AppBarDemo from "./AppBarDemo.svelte";
import BottomTabBarDemo from "./BottomTabBarDemo.svelte";
import AppShellDemo from "./AppShellDemo.svelte";
import BottomSheetDemo from "./BottomSheetDemo.svelte";
import FloatingActionButtonDemo from "./FloatingActionButtonDemo.svelte";
import SlideUpDemo from "./SlideUpDemo.svelte";
import StickyActionBarDemo from "./StickyActionBarDemo.svelte";
import CalendarDemo from "./CalendarDemo.svelte";
import DateFieldDemo from "./DateFieldDemo.svelte";
import DateRangeFieldDemo from "./DateRangeFieldDemo.svelte";
import TimeFieldDemo from "./TimeFieldDemo.svelte";
import MonthFieldDemo from "./MonthFieldDemo.svelte";
import PhotoGridDemo from "./PhotoGridDemo.svelte";
import PhotoViewerDemo from "./PhotoViewerDemo.svelte";
import StepperDemo from "./StepperDemo.svelte";
import PaginationDemo from "./PaginationDemo.svelte";
import BreadcrumbsDemo from "./BreadcrumbsDemo.svelte";
import ZabiPlatformProviderDemo from "./ZabiPlatformProviderDemo.svelte";
import ZabiSizeProviderDemo from "./ZabiSizeProviderDemo.svelte";
import ZabiStringsProviderDemo from "./ZabiStringsProviderDemo.svelte";
import AvatarDemo from "./AvatarDemo.svelte";
import AvatarGroupDemo from "./AvatarGroupDemo.svelte";
import SpeechBubbleDemo from "./SpeechBubbleDemo.svelte";
import SparklineDemo from "./SparklineDemo.svelte";
import QrCodeDemo from "./QrCodeDemo.svelte";
import LineChartDemo from "./LineChartDemo.svelte";
import BarChartDemo from "./BarChartDemo.svelte";
import PieChartDemo from "./PieChartDemo.svelte";
import FileUploadDemo from "./FileUploadDemo.svelte";
import FormDemo from "./FormDemo.svelte";
import TableSortHeaderDemo from "./TableSortHeaderDemo.svelte";
import TableSelectionDemo from "./TableSelectionDemo.svelte";
import AppNavigationDemo from "./AppNavigationDemo.svelte";
import AppShellHeaderPartDemo from "./AppShellHeaderPartDemo.svelte";
import BlockDemo from "./BlockDemo.svelte";
import ChipDemo from "./ChipDemo.svelte";
import ChipGroupDemo from "./ChipGroupDemo.svelte";
import DropdownItemDemo from "./DropdownItemDemo.svelte";
import IconDemo from "./IconDemo.svelte";
import PickerFieldDemo from "./PickerFieldDemo.svelte";
import SidebarShellDemo from "./SidebarShellDemo.svelte";
import SkeletonGroupDemo from "./SkeletonGroupDemo.svelte";
import StatDemo from "./StatDemo.svelte";
import HeadingDemo from "./HeadingDemo.svelte";
import IconButtonDemo from "./IconButtonDemo.svelte";
import BadgeDemo from "./BadgeDemo.svelte";
import NavigationMenuDemo from "./NavigationMenuDemo.svelte";
import FeatureCardDemo from "./FeatureCardDemo.svelte";
import CheckboxDemo from "./CheckboxDemo.svelte";
import ColorPickerDemo from "./ColorPickerDemo.svelte";
import CodeBlockDemo from "./CodeBlockDemo.svelte";
import TopNavbarDemo from "./TopNavbarDemo.svelte";
import TextDemo from "./TextDemo.svelte";
import TabsDemo from "./TabsDemo.svelte";
import ThemeToggleDemo from "./ThemeToggleDemo.svelte";
import EmptyStateDemo from "./EmptyStateDemo.svelte";
import ImageUploadDemo from "./ImageUploadDemo.svelte";
import OptimizedImageDemo from "./OptimizedImageDemo.svelte";
import ProgressDemo from "./ProgressDemo.svelte";
import type { DemoRendererProps } from "./types";

const registry: Record<string, Component<DemoRendererProps>> = {
    Heading: HeadingDemo,
    IconButton: IconButtonDemo,
    Badge: BadgeDemo,
    NavigationMenu: NavigationMenuDemo,
    FeatureCard: FeatureCardDemo,
    Checkbox: CheckboxDemo,
    ColorPicker: ColorPickerDemo,
    CodeBlock: CodeBlockDemo,
    TopNavbar: TopNavbarDemo,
    Text: TextDemo,
    Tabs: TabsDemo,
    ThemeToggle: ThemeToggleDemo,
    EmptyState: EmptyStateDemo,
    ImageUpload: ImageUploadDemo,
    OptimizedImage: OptimizedImageDemo,
    Progress: ProgressDemo,
    Button: ButtonDemo,
    Input: InputDemo,
    CodeField: CodeFieldDemo,
    NumberField: NumberFieldDemo,
    Radio: RadioDemo,
    CheckboxGroup: CheckboxGroupDemo,
    Slider: SliderDemo,
    Rating: RatingDemo,
    SegmentedControl: SegmentedControlDemo,
    Combobox: ComboboxDemo,
    MultiSelect: MultiSelectDemo,
    Skeleton: SkeletonDemo,
    Spinner: SpinnerDemo,
    Modal: ModalDemo,
    SidebarNavigation: SidebarNavigationDemo,
    List: ListDemo,
    MediaGrid: MediaGridDemo,
    SortableList: SortableListDemo,
    Collapsible: CollapsibleDemo,
    CollapsibleGroup: CollapsibleGroupDemo,
    SwipeableListItem: SwipeableListItemDemo,
    PullToRefresh: PullToRefreshDemo,
    CommandPalette: CommandPaletteDemo,
    ConfirmDialog: ConfirmDialogDemo,
    ConnectionStatus: ConnectionStatusDemo,
    Drawer: DrawerDemo,
    UnsavedChangesBar: UnsavedChangesBarDemo,
    AppBar: AppBarDemo,
    BottomTabBar: BottomTabBarDemo,
    Form: FormDemo,
    AppShell: AppShellDemo,
    BottomSheet: BottomSheetDemo,
    FloatingActionButton: FloatingActionButtonDemo,
    SlideUp: SlideUpDemo,
    StickyActionBar: StickyActionBarDemo,
    Calendar: CalendarDemo,
    DateField: DateFieldDemo,
    DateRangeField: DateRangeFieldDemo,
    TimeField: TimeFieldDemo,
    MonthField: MonthFieldDemo,
    PhotoGrid: PhotoGridDemo,
    PhotoViewer: PhotoViewerDemo,
    Stepper: StepperDemo,
    Pagination: PaginationDemo,
    Breadcrumbs: BreadcrumbsDemo,
    ZabiPlatformProvider: ZabiPlatformProviderDemo,
    ZabiSizeProvider: ZabiSizeProviderDemo,
    ZabiStringsProvider: ZabiStringsProviderDemo,
    Avatar: AvatarDemo,
    AvatarGroup: AvatarGroupDemo,
    SpeechBubble: SpeechBubbleDemo,
    Sparkline: SparklineDemo,
    QrCode: QrCodeDemo,
    LineChart: LineChartDemo,
    BarChart: BarChartDemo,
    PieChart: PieChartDemo,
    FileUpload: FileUploadDemo,
    TableSortHeader: TableSortHeaderDemo,
    AppNavigation: AppNavigationDemo,
    AppShellHeaderPart: AppShellHeaderPartDemo,
    Block: BlockDemo,
    Chip: ChipDemo,
    ChipGroup: ChipGroupDemo,
    DropdownItem: DropdownItemDemo,
    Icon: IconDemo,
    PickerField: PickerFieldDemo,
    SidebarShell: SidebarShellDemo,
    SkeletonGroup: SkeletonGroupDemo,
    Stat: StatDemo,
    // One demo for the three parts: sorting, selection and stacked rows together.
    TableSelectAll: TableSelectionDemo,
    TableRowSelect: TableSelectionDemo,
    TableBulkBar: TableSelectionDemo,
};

export function getComponentDemo(
    componentName: string,
): Component<DemoRendererProps> | undefined {
    return registry[componentName];
}

