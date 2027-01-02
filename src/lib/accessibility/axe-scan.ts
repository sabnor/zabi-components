/**
 * What the axe scan covers and what it leaves out.
 *
 * Read by the scan (playwright/axe.spec.ts), which writes its findings to
 * axe-results.json beside this file, and by the accessibility page of the
 * docs site, which draws its table from that file. Nothing here imports
 * from the site, so Playwright can load it as it is.
 */

/** The axe rule sets that are run: WCAG 2.0, 2.1 and 2.2, levels A and AA. */
export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] as const;

export const AXE_SCHEMES = ["light", "dark"] as const;
export type AxeScheme = (typeof AXE_SCHEMES)[number];

/** The window the pages are scanned in, unless a state names its own. */
export const AXE_VIEWPORT = { width: 1280, height: 720 } as const;

/** Where the scan writes and the page reads, from the repository root. */
export const AXE_RESULTS_PATH = "src/lib/accessibility/axe-results.json";

/**
 * A state of a component page beyond the page as it loads: an overlay opened
 * from the first example that has one. `press`, `focus` and `fill` name the
 * control inside `main`; `expect` is what must be showing before the scan,
 * and is added to the part of the page that is scanned (overlays are drawn
 * outside `main`).
 */
export interface AxeOpenState {
    component: string;
    /** Shown in the results: what was opened. */
    label: string;
    /** The role and accessible name of the control that opens it. */
    control: { role: "button" | "combobox" | "textbox"; name?: string | RegExp };
    /** `press` clicks it, `focus` moves focus to it, `type` focuses it and types the text. */
    action: "press" | "focus" | { type: string };
    /** A selector for what opens. The first visible match is waited for and scanned. */
    expect: string;
    /** The whole document is searched for `control`, not only `main` (the site's own header). */
    anywhere?: boolean;
    viewport?: { width: number; height: number };
}

export const AXE_OPEN_STATES: AxeOpenState[] = [
    { component: "Modal", label: "dialog open", control: { role: "button", name: "Open modal" }, action: "press", expect: '[role="dialog"]' },
    { component: "SlideUp", label: "sheet open", control: { role: "button", name: "Open Slide Up" }, action: "press", expect: '[role="dialog"]' },
    { component: "Drawer", label: "drawer open", control: { role: "button", name: "Choose project" }, action: "press", expect: '[role="dialog"]' },
    { component: "BottomSheet", label: "sheet open", control: { role: "button", name: "Choose a team" }, action: "press", expect: '[role="dialog"]' },
    { component: "CommandPalette", label: "palette open", control: { role: "button", name: "Open command palette" }, action: "press", expect: '[role="dialog"]' },
    { component: "ConfirmDialog", label: "dialog open", control: { role: "button", name: "Delete project" }, action: "press", expect: '[role="alertdialog"], [role="dialog"]' },
    { component: "Dropdown", label: "menu open", control: { role: "button", name: "Select an option" }, action: "press", expect: '[role="menu"]' },
    { component: "Select", label: "list open", control: { role: "combobox" }, action: "press", expect: '[role="listbox"]' },
    { component: "Combobox", label: "list open", control: { role: "combobox" }, action: { type: "s" }, expect: '[role="listbox"]' },
    { component: "MultiSelect", label: "list open", control: { role: "combobox" }, action: "press", expect: '[role="listbox"]' },
    { component: "Tooltip", label: "tooltip shown", control: { role: "button", name: "Hover me" }, action: "focus", expect: '[role="tooltip"]' },
    { component: "DateField", label: "calendar open", control: { role: "combobox" }, action: "press", expect: '[role="dialog"]' },
    { component: "TimeField", label: "time picker open", control: { role: "combobox" }, action: "press", expect: '[role="dialog"]' },
    { component: "MonthField", label: "month picker open", control: { role: "combobox" }, action: "press", expect: '[role="dialog"]' },
    { component: "DateRangeField", label: "calendar open", control: { role: "combobox" }, action: "press", expect: '[role="dialog"]' },
    { component: "ColorPicker", label: "picker open", control: { role: "button", name: /Choose a color/ }, action: "press", expect: '[role="dialog"]' },
    { component: "PhotoViewer", label: "viewer open", control: { role: "button", name: "The quiz team at their table" }, action: "press", expect: '[role="dialog"]' },
    { component: "Toaster", label: "toast shown", control: { role: "button", name: "Push sample toast" }, action: "press", expect: '[data-toast], [role="status"], [role="alert"]' },
    { component: "NavigationMenu", label: "menu open", control: { role: "button", name: "Components" }, action: "press", expect: "[data-navigation-menu-content], [data-state='open']" },
    { component: "SidebarNavigation", label: "account panel open", control: { role: "button", name: /^Open account panel for Zabi/ }, action: "press", expect: '[role="dialog"]' },
    {
        component: "TopNavbar",
        label: "phone menu open",
        control: { role: "button", name: "Open menu" },
        action: "press",
        expect: '[role="dialog"]',
        anywhere: true,
        viewport: { width: 390, height: 844 },
    },
];

/**
 * A finding of axe that is left out of a result, and why. An
 * exclusion names one rule and the elements it is waived for; the rule still
 * runs on everything else on the page. The scan fails on an exclusion that
 * no longer matches anything, so this list cannot outlive its reasons.
 */
export interface AxeExclusion {
    /** A component of the catalog, or the path of a site page. */
    where: string;
    rule: string;
    /** The elements the finding is waived for (`Element.matches`). */
    selector: string;
    reason: string;
}

const TAB_BADGE_REASON =
    "A tab with a count is named in words, label first: \"Inbox, 3 unread\". The badge is drawn on the icon, " +
    "which comes before the label, so axe reads the visible text as \"3 Inbox\" and does not find it in the name; " +
    "a capped badge (\"99+\") is not the count either. Speech input finds the tab by its label, which the name starts with.";

const AVATAR_INITIALS_REASON =
    "The account button shows an avatar with the person's initials beside the name and the address. The name of " +
    "the button holds the name and the address (\"Open account panel for Zabi, hello@zabi.dev\"); the initials are " +
    "decoration, hidden from assistive technology, and axe counts them as label text all the same.";

export const AXE_EXCLUSIONS: AxeExclusion[] = [
    {
        where: "SidebarFooter",
        rule: "label-content-name-mismatch",
        selector: 'button[data-sidebar-flyout-anchor="profile"]',
        reason: AVATAR_INITIALS_REASON,
    },
    {
        where: "SidebarNavigation",
        rule: "label-content-name-mismatch",
        selector: 'button[data-sidebar-flyout-anchor="profile"]',
        reason: AVATAR_INITIALS_REASON,
    },
    {
        where: "BottomTabBar",
        rule: "label-content-name-mismatch",
        selector: "a[aria-label]:has(.tabbar-badge)",
        reason: TAB_BADGE_REASON,
    },
    {
        where: "AppShell",
        rule: "label-content-name-mismatch",
        selector: "a[aria-label]:has(.tabbar-badge)",
        reason: TAB_BADGE_REASON,
    },
    {
        where: "Slider",
        rule: "color-contrast",
        selector: "output[data-slider-value].text-action-disabled-text",
        reason:
            "The value beside a disabled slider, in the disabled text colour (3.4:1 in dark). WCAG 1.4.3 does not " +
            "apply to an inactive control; axe cannot tell that this <output> belongs to one.",
    },
    {
        where: "/components",
        rule: "label-content-name-mismatch",
        selector: "a[aria-labelledby][aria-describedby]",
        reason:
            "Each card of the overview is a link named by the component and described by the sentence under it " +
            "(aria-describedby), so a list of links reads as names. axe counts the sentence as part of the visible " +
            "label and wants it in the name too.",
    },
];

/** Site pages that are not component pages, scanned whole. */
export const AXE_SITE_PAGES = ["/", "/docs", "/theming", "/components", "/accessibility"] as const;

export interface AxeViolation {
    /** The axe rule id, such as `color-contrast`. */
    rule: string;
    impact: "minor" | "moderate" | "serious" | "critical";
    help: string;
    helpUrl: string;
    /** How many elements failed the rule. */
    nodes: number;
}

export interface AxeScan {
    /** `page` is the page as it loads; anything else is the label of an open state. */
    state: string;
    scheme: AxeScheme;
    violations: AxeViolation[];
    /** Findings left out by an exclusion, counted per rule. */
    excluded: { rule: string; nodes: number }[];
}

export interface AxeResults {
    /** The day of the last scan that changed this file. */
    scanned: string;
    axe: string;
    browser: string;
    tags: string[];
    viewport: { width: number; height: number };
    components: Record<string, { category: string; scans: AxeScan[] }>;
    pages: Record<string, { scans: AxeScan[] }>;
    exclusions: AxeExclusion[];
}

/** The key a scan is filed and compared under. */
export function scanKey(scan: Pick<AxeScan, "state" | "scheme">): string {
    return `${scan.state} / ${scan.scheme}`;
}
