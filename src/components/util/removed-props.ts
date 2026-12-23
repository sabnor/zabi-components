import { isDevBuild } from "./app-shell.js";

/**
 * The prop names that 10.0 removed, by component. Most have a name that
 * replaces them, a string here. A prop that went with no replacement on the
 * same component carries `{ instead }`: the sentence that says what to do.
 * One row per row of the tables in CHANGELOG.md § 10.0.0 "Breaking";
 * `tests/removed-props.test.ts` reads those tables and fails when the two
 * differ.
 *
 * TypeScript reports a removed name in typed code. From untyped code it
 * arrives as an unknown prop and would fail without a word: `isOpen` leaves
 * an overlay closed, `className` becomes a `classname` attribute, a camelCase
 * callback is never called. `withoutRemovedProps` keeps such a name off the
 * DOM, and a dev build says which name to use, or what to do instead.
 *
 * Not here: the members of `zabi-components/types` that were never props of
 * their component. (Textarea `size` is not a removed name: the one 9 had did
 * nothing, and 10.0 has one that works.)
 */

const OPEN = { isOpen: "open" } as const;
const CLASS = { className: "class" } as const;
const LABEL = { ariaLabel: "aria-label" } as const;

/** The name that replaces a removed one, or what to do when nothing on the component does. */
export type RemovedProp = string | { readonly instead: string };

/**
 * SidebarFooter draws the profile button alone, so nothing ever called these
 * two callbacks, in either spelling, and the five props of the sign-out row
 * and the theme row had no row to act on; SidebarNavigation only handed them
 * all to its footer. Both rows are in SidebarAccountPanel.
 */
const neverCalled = (name: string): RemovedProp => ({
    instead: `It was never called; use SidebarAccountPanel's "${name}".`,
});
const drewNothing = (name: string): RemovedProp => ({
    instead: `It drew nothing; use SidebarAccountPanel's "${name}".`,
});
const NO_FOOTER_ROWS = {
    onLogout: neverCalled("onlogout"),
    onlogout: neverCalled("onlogout"),
    onThemeToggle: neverCalled("onthemetoggle"),
    onthemetoggle: neverCalled("onthemetoggle"),
    showLogout: drewNothing("showLogout"),
    logoutLabel: drewNothing("logoutLabel"),
    showThemeToggle: drewNothing("showThemeToggle"),
    isLightMode: drewNothing("isLightMode"),
    // The panel has no prop of this name: the words of its theme row are in `strings`.
    lightModeLabel: { instead: `It drew nothing; the theme row is SidebarAccountPanel's, and its words are in "strings".` },
} as const;

export const REMOVED_PROPS: Readonly<Record<string, Readonly<Record<string, RemovedProp>>>> = {
    ActionPanel: { ...LABEL, ...CLASS },
    Alert: CLASS,
    BottomSheet: OPEN,
    Button: { isFullWidth: "fullWidth" },
    Card: { ...LABEL, ...CLASS },
    CardContent: CLASS,
    CardFooter: CLASS,
    CardHeader: CLASS,
    CodeBlock: CLASS,
    ComponentDemo: CLASS,
    // No rest props: nothing unknown reaches the DOM, the name is only reported.
    ContactForm: CLASS,
    Drawer: OPEN,
    Dropdown: { ...OPEN, ...LABEL, ariaLabelledby: "aria-labelledby", onOptionClick: "onoptionclick" },
    Form: CLASS,
    List: { ...LABEL, ...CLASS },
    // `onclick` reported a close. It is not put on the dialog panel either: a
    // callback written for the close would run on every click inside it.
    Modal: { ...OPEN, onclick: { instead: 'It is not called; use "onclose", which gets { reason } and no event.' } },
    NavigationMenu: { ...LABEL, ...CLASS },
    NavigationMenuContent: CLASS,
    NavigationMenuItem: CLASS,
    NavigationMenuLink: CLASS,
    NavigationMenuList: CLASS,
    NavigationMenuTrigger: CLASS,
    OptimizedImage: CLASS,
    // No rest props: only reported.
    Page: CLASS,
    PhotoViewer: OPEN,
    Section: CLASS,
    Select: { onEmptyStateAction: "onemptystateaction" },
    SidebarAccountPanel: {
        onThemeToggle: "onthemetoggle",
        onThemeModeChange: "onthememodechange",
        onLogout: "onlogout",
        onAccount: "onaccount",
        onClose: "onclose",
    },
    // No rest props: only reported.
    SidebarBrandHeader: CLASS,
    // No rest props: only reported.
    SidebarFooter: {
        ...CLASS,
        ...NO_FOOTER_ROWS,
        onProfileClick: "onprofileclick",
    },
    // No rest props: only reported.
    SidebarNavSection: CLASS,
    SidebarNavigation: {
        ...OPEN,
        ...LABEL,
        ...CLASS,
        onNavigate: "onnavigate",
        onSearchClick: "onsearchclick",
        ...NO_FOOTER_ROWS,
        onEmptyStateAction: "onemptystateaction",
        onProfileClick: "onprofileclick",
    },
    SidebarPanel: {
        ...LABEL,
        ...CLASS,
        onSelect: "onselect",
        onClose: "onclose",
        onEmptyStateAction: "onemptystateaction",
    },
    SidebarShell: { ...OPEN, ...LABEL, ...CLASS },
    // As Modal's: `onclick` reported a close, and is not put on the panel.
    SlideUp: { ...OPEN, onclick: { instead: 'It is not called; use "onclose", which gets { reason } and no event.' } },
    TopNavbar: { ...LABEL, ...CLASS },
};

/**
 * Every removed name, once: what docs and samples must not show as a prop.
 * Some are still props elsewhere: `onlogout`, `onthemetoggle`, `showLogout`,
 * `logoutLabel`, `showThemeToggle` and `isLightMode` of SidebarAccountPanel,
 * as `onclick` is still an attribute everywhere but Modal and SlideUp.
 */
export const REMOVED_PROP_NAMES: readonly string[] = [
    ...new Set(Object.values(REMOVED_PROPS).flatMap((names) => Object.keys(names))),
];

/** `Component name`, so each is reported once per page load (once per process on the server). */
const reported = new Set<string>();

function report(component: string, name: string, removed: RemovedProp): void {
    const key = `${component} ${name}`;
    if (reported.has(key)) return;
    reported.add(key);
    const what = typeof removed === "string" ? `Use "${removed}".` : removed.instead;
    console.warn(`[zabi-components] <${component}>: "${name}" was removed in 10.0. ${what}`);
}

/**
 * The component's unknown props without the names 10.0 removed, for spreading
 * on an element. In a dev build each name found is reported once.
 *
 * Returns `props` itself when it holds none of them, which is every app that
 * uses the current names. Needs no DOM, so it runs on the server as well.
 */
export function withoutRemovedProps<T extends object>(component: string, props: T): T {
    const removed = REMOVED_PROPS[component];
    if (!removed) return props;
    let kept: Record<string, unknown> | undefined;
    for (const name in removed) {
        if (!(name in props)) continue;
        if (isDevBuild()) report(component, name, removed[name]);
        kept ??= { ...(props as Record<string, unknown>) };
        delete kept[name];
    }
    return (kept as T | undefined) ?? props;
}

/**
 * For a component that spreads no unknown props: in a dev build, reports each
 * removed name among them. Does nothing in production. Called once while the
 * component is set up, with a function so that it reads the props then.
 */
export function warnRemovedProps(component: string, unknownProps: () => object): void {
    if (!isDevBuild()) return;
    const removed = REMOVED_PROPS[component];
    const props = unknownProps();
    for (const name in removed) {
        if (name in props) report(component, name, removed[name]);
    }
}
