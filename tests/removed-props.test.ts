import fs from "node:fs";
import path from "node:path";

import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { createRawSnippet, type Component } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NAVIGATION_MENU_CONTEXT_KEY } from "../src/components/molecules/navigation-menu-context";
import { REMOVED_PROP_NAMES, REMOVED_PROPS } from "../src/components/util/removed-props";

/**
 * A prop name that 10.0 removed, still passed from untyped code, is reported
 * in a dev build with the name to use, and never reaches the DOM.
 *
 * The names are in one map, `REMOVED_PROPS`. It is held against the tables of
 * CHANGELOG.md here, so neither can gain or lose a row alone, and every row
 * is rendered: a component that forgets to call the helper fails by name.
 * The same names are searched for in what the package shows as examples.
 */

const root = path.resolve(__dirname, "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = Component<any>;
const modules = import.meta.glob<{ default: AnyComponent }>("../src/components/{atoms,molecules,organisms}/*.svelte");
const load = async (name: string): Promise<AnyComponent> => {
    const key = Object.keys(modules).find((file) => file.endsWith(`/${name}.svelte`));
    if (!key) throw new Error(`No component file for ${name}`);
    return (await modules[key]()).default;
};

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));
/** What a component needs to draw the element its unknown props go to. */
const needs: Record<string, Record<string, unknown>> = {
    ActionPanel: { title: "Billing", description: "Invoices" },
    Dropdown: { trigger: snippet("<span>trigger</span>") },
    Modal: { open: true, title: "T" },
    NavigationMenuContent: { value: "one" },
    Drawer: { open: true, title: "T" },
    SlideUp: { open: true, title: "T" },
    BottomSheet: { open: true, title: "T" },
    PhotoViewer: { open: true, photos: [{ src: "/a.jpg", alt: "A" }] },
    OptimizedImage: { src: "/a.jpg", alt: "A" },
    Select: { label: "Team", options: [] },
    SidebarNavigation: { items: [{ id: "home", label: "Home", href: "#home" }] },
    SidebarNavSection: { children: snippet("<span>links</span>") },
    TopNavbar: { brand: "Zabi" },
};

/** NavigationMenuContent draws its panel only as the open item of a menu around it. */
const contexts: Record<string, Map<unknown, unknown>> = {
    NavigationMenuContent: new Map([
        [NAVIGATION_MENU_CONTEXT_KEY, { activeItem: "one", setActiveItem: () => {}, isMobile: false, menuInstanceId: "menu" }],
    ]),
};
const draw = (Subject: AnyComponent, component: string, props: Record<string, unknown>) =>
    render(Subject, { props: { ...needs[component], ...props }, context: contexts[component] });

const rows = Object.entries(REMOVED_PROPS).flatMap(([component, names]) =>
    Object.entries(names).map(([was, is]) => [component, was, is] as const),
);
const message = (component: string, was: string, is: string) =>
    `[zabi-components] <${component}>: "${was}" was removed in 10.0. Use "${is}".`;
const valueFor = (name: string): unknown =>
    /^on/.test(name) ? vi.fn() : name === "isOpen" || name === "open" || /fullwidth/i.test(name) ? true : "given";

let warn: ReturnType<typeof vi.spyOn<Console, "warn">>;
const removalWarnings = () =>
    warn.mock.calls.map(([first]) => String(first)).filter((text) => text.includes("was removed in 10.0"));

beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
});

describe("the map and CHANGELOG.md", () => {
    /** `Component Was` → `Is`, from the tables between the first removal heading and the types section. */
    function changelogRows(): Map<string, string> {
        const text = read("CHANGELOG.md");
        const start = text.indexOf("#### `isOpen` is removed: use `open`");
        const end = text.indexOf("#### `zabi-components/types`", start);
        expect(start).toBeGreaterThan(-1);
        expect(end).toBeGreaterThan(start);
        const section = text.slice(start, end);
        const first = (cell: string) => /`(?:bind:)?([^`]+)`/.exec(cell)?.[1];
        const found = new Map<string, string>();

        // Tables with a Component column: one row per component and name.
        for (const line of section.split("\n")) {
            const cells = line.split("|").map((cell) => cell.trim());
            if (cells.length < 5 || !/^[A-Z][A-Za-z]+$/.test(cells[1])) continue;
            const [was, is] = [first(cells[2]), first(cells[3])];
            if (was && is) found.set(`${cells[1]} ${was}`, is);
        }

        // `className`: the components are a sentence, the names a table of one row.
        const classSection = section.slice(section.indexOf("#### `className` is removed"));
        const sentence = /\nOn ([^.]+)\./.exec(classSection)?.[1] ?? "";
        const components = sentence.split(/,|\band\b/).map((name) => name.trim()).filter(Boolean);
        expect(components.length).toBeGreaterThan(20);
        for (const component of components) found.set(`${component} className`, "class");

        return found;
    }

    it("hold the same rows", () => {
        const fromChangelog = [...changelogRows()].map(([key, is]) => `${key} → ${is}`).sort();
        const fromMap = rows.map(([component, was, is]) => `${component} ${was} → ${is}`).sort();
        expect(fromChangelog.length).toBeGreaterThan(60);
        expect(fromMap).toEqual(fromChangelog);
    });

    it("names every component by a file that exists", async () => {
        for (const component of Object.keys(REMOVED_PROPS)) await expect(load(component)).resolves.toBeTruthy();
    });
});

describe("a removed name in a dev build", () => {
    it.each(rows)("<%s %s>: reported once, with %s, and kept off the DOM", async (component, was, is) => {
        const Subject = await load(component);
        const listen = vi.spyOn(EventTarget.prototype, "addEventListener");
        const given = valueFor(was);

        draw(Subject, component, { [was]: given });
        draw(Subject, component, { [was]: given });

        expect(removalWarnings()).toEqual([message(component, was, is)]);
        expect(document.querySelector(`[${was.toLowerCase()}]`)).toBeNull();
        if (/^on/.test(was)) {
            const type = was.slice(2).toLowerCase();
            if (type !== "click") {
                expect(listen.mock.calls.filter(([name]) => name.toLowerCase() === type)).toEqual([]);
            }
            for (const element of document.body.querySelectorAll("*")) await fireEvent.click(element);
            expect(given).not.toHaveBeenCalled();
        }
    });

    it("the probe sees an unknown callback that is not a removed name", async () => {
        const listen = vi.spyOn(EventTarget.prototype, "addEventListener");
        render(await load("Card"), { props: { onLogout: () => {}, isOpen: "given" } });
        expect(listen.mock.calls.filter(([name]) => name.toLowerCase() === "logout")).not.toEqual([]);
        expect(document.querySelector("[isopen]")).not.toBeNull();
        expect(removalWarnings()).toEqual([]);
    });

    it("a component that hands its unknown props to another reports under its own name only", async () => {
        // Reported by the cases above already, so this run reports nothing; what matters is the inner shell.
        draw(await load("SidebarNavigation"), "SidebarNavigation", { isOpen: true, className: "x", ariaLabel: "x" });
        expect(removalWarnings().filter((text) => !text.includes("<SidebarNavigation>"))).toEqual([]);
    });
});

describe("the current names", () => {
    it.each(Object.keys(REMOVED_PROPS))("<%s> with every replacement reports nothing", async (component) => {
        const replacements = Object.fromEntries(
            Object.values(REMOVED_PROPS[component]).map((is) => [is, valueFor(is)]),
        );
        draw(await load(component), component, replacements);
        expect(removalWarnings()).toEqual([]);
    });
});

describe("a production build", () => {
    // A copy of the module that has reported nothing yet, so only the build decides.
    async function freshHelper(dev: boolean) {
        vi.resetModules();
        vi.doMock("../src/components/util/app-shell", async (original) => ({
            ...(await original<typeof import("../src/components/util/app-shell")>()),
            isDevBuild: () => dev,
        }));
        const helper = await import("../src/components/util/removed-props");
        vi.doUnmock("../src/components/util/app-shell");
        return helper;
    }
    const rest = { isOpen: true, id: "kept" };

    it("reports nothing, and the name is kept off what is spread all the same", async () => {
        const helper = await freshHelper(false);
        expect(helper.withoutRemovedProps("Drawer", rest)).toEqual({ id: "kept" });
        helper.warnRemovedProps("Page", () => ({ className: "x" }));
        expect(warn).not.toHaveBeenCalled();
    });

    it("the same calls report in a dev build, so it is the build that silences them", async () => {
        const helper = await freshHelper(true);
        expect(helper.withoutRemovedProps("Drawer", rest)).toEqual({ id: "kept" });
        helper.warnRemovedProps("Page", () => ({ className: "x" }));
        expect(removalWarnings()).toEqual([message("Drawer", "isOpen", "open"), message("Page", "className", "class")]);
    });

    it("hands back the same object when there is nothing to remove", async () => {
        const { withoutRemovedProps } = await import("../src/components/util/removed-props");
        const rest = { id: "kept", "aria-label": "Name" };
        expect(withoutRemovedProps("Drawer", rest)).toBe(rest);
        expect(withoutRemovedProps("NotInTheMap", rest)).toBe(rest);
    });
});

describe("examples and docs", () => {
    const files = [
        "README.md",
        // Not the migration guide: naming each removed prop beside its replacement is what it is for.
        ...fs
            .readdirSync(path.join(root, "docs"))
            .filter((file) => file.endsWith(".md") && file !== "MIGRATING-10.md")
            .map((file) => `docs/${file}`),
        ...fs
            .readdirSync(path.join(root, "src/lib/showcase"), { recursive: true, encoding: "utf-8" })
            .filter((file) => /\.(ts|svelte)$/.test(file))
            .map((file) => `src/lib/showcase/${file}`),
    ];

    // As an attribute: ` isOpen={`, ` className="`, `bind:isOpen`. `onclick` was removed from Modal alone.
    const attributeNames = REMOVED_PROP_NAMES.filter((name) => name !== "onclick");
    const asAttribute = new RegExp(`(?:\\s|bind:)(${attributeNames.join("|")})=[{"'&]|bind:(${attributeNames.join("|")})\\b`);
    // In a sentence. `isOpen` stays a word: the sidebar `trigger` snippet gets one, and samples name a variable so.
    const wordNames = attributeNames.filter((name) => name !== "isOpen");
    const asWord = new RegExp(`\\b(${wordNames.join("|")})\\b`);
    // A line may name one to say it is gone, and a component reads `class` into a variable of that name.
    const allowed = /\bremoved\b|class: className\b/;

    it("the list has the names of every family", () => {
        expect(REMOVED_PROP_NAMES).toEqual(
            expect.arrayContaining(["isOpen", "className", "ariaLabel", "ariaLabelledby", "isFullWidth", "onSearchClick", "onclick"]),
        );
        expect(new Set(REMOVED_PROP_NAMES).size).toBe(REMOVED_PROP_NAMES.length);
        expect(files.length).toBeGreaterThan(3);
        expect(files).toContain("src/lib/showcase/components-catalog.ts");
    });

    it("the two patterns find what they are for", () => {
        expect(asAttribute.test('<SidebarNavigation searchMode="button" onSearchClick={() => open()} />')).toBe(true);
        expect(asAttribute.test("&lt;Modal bind:isOpen&gt;")).toBe(true);
        expect(asAttribute.test("&lt;Modal bind:open={isOpen}&gt;")).toBe(false);
        expect(asAttribute.test("onclick={() => (isOpen = false)}")).toBe(false);
        expect(asWord.test("the theme row flips isLightMode and calls onThemeToggle")).toBe(true);
        expect(asWord.test("calls onthemetoggle")).toBe(false);
    });

    it.each(files)("%s shows no removed name as a prop", (file) => {
        const hits = read(file)
            .split("\n")
            .map((line, index) => ({ line, at: `${file}:${index + 1}` }))
            .filter(({ line }) => !allowed.test(line) && (asAttribute.test(line) || asWord.test(line)))
            .map(({ line, at }) => `${at} ${line.trim().slice(0, 160)}`);
        expect(hits).toEqual([]);
    });
});
