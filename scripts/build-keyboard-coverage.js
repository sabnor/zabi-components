#!/usr/bin/env node
/**
 * Which components have a keyboard test, and in which file.
 *
 * Writes src/lib/accessibility/keyboard-coverage.json, which the
 * accessibility page of the docs site reads. A component is listed only
 * with a test file that exists, is about that component and presses keys:
 *
 * - the file is about a component when its name starts with the
 *   component's name in kebab case (`date-range-field.spec.ts` is
 *   DateRangeField's; the longest match wins, so `chip-group.test.ts` is
 *   ChipGroup's and not Chip's) and it is not in NOT_ABOUT below, or when
 *   it is in FILES_ABOUT below;
 * - it presses keys when it calls Playwright's keyboard, `locator.press`
 *   or user-event's `keyboard` or `tab`.
 *
 * That a file presses keys does not say every key of the component is
 * covered: the page says "has a keyboard test" and links the file.
 *
 * Run it after adding or renaming a test: npm run sync:keyboard-coverage.
 * tests/accessibility-results.test.ts fails while the file is out of date.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const KEYBOARD_COVERAGE_PATH = "src/lib/accessibility/keyboard-coverage.json";

/**
 * Test files whose name does not say which component they are about. Each
 * must also mention the component by name, or the build refuses it.
 */
const FILES_ABOUT = {
    "tests/temporal-locale.test.ts": ["DateField", "TimeField"],
    "playwright/date-time-field.spec.ts": ["DateField", "TimeField"],
    "tests/widgets.test.ts": ["Tabs", "Toggle"],
    "playwright/chaos.spec.ts": ["Modal", "NavigationMenu"],
    "playwright/touch-menus.spec.ts": ["Select"],
    "playwright/qf-overlays.spec.ts": ["Tooltip", "Toaster"],
    "playwright/form-controls.spec.ts": ["Checkbox"],
};

/** Files whose name starts with a component's name and are about something else. */
const NOT_ABOUT = {
    "tests/text-fields.test.ts": "Text",
    "tests/form-controls.test.ts": "Form",
    "playwright/form-controls.spec.ts": "Form",
    "tests/list-item-actions.test.ts": "List",
};

const PRESSES_KEYS =
    /\bkeyboard\.(press|type|down)\(|\buser(Event)?\.(keyboard|tab)\(|\.press\(\s*["'`]|fireEvent\.keyDown\(/;

const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

function catalogNames() {
    const catalog = fs.readFileSync(path.join(root, "src/lib/showcase/components-catalog.ts"), "utf8");
    return [...catalog.matchAll(/^\s+name: "([A-Z][A-Za-z]+)",\r?\n\s+category: "/gm)].map((match) => match[1]);
}

function testFiles() {
    const from = (folder, suffix) =>
        fs
            .readdirSync(path.join(root, folder))
            .filter((file) => file.endsWith(suffix))
            .map((file) => `${folder}/${file}`);
    return [...from("playwright", ".spec.ts"), ...from("tests", ".test.ts")].sort();
}

export function buildKeyboardCoverage() {
    const names = catalogNames();
    const byKebab = names.map((name) => ({ name, kebab: kebab(name) })).sort((a, b) => b.kebab.length - a.kebab.length);
    const coverage = Object.fromEntries(names.map((name) => [name, []]));

    for (const file of testFiles()) {
        const source = fs.readFileSync(path.join(root, file), "utf8");
        if (!PRESSES_KEYS.test(source)) {
            if (FILES_ABOUT[file]) throw new Error(`${file} is in FILES_ABOUT and presses no key.`);
            continue;
        }
        const base = path.basename(file).replace(/\.(spec|test)\.ts$/, "");
        const owners = new Set();
        const named = byKebab.find((entry) => base === entry.kebab || base.startsWith(`${entry.kebab}-`));
        if (named && NOT_ABOUT[file] !== named.name) owners.add(named.name);
        for (const name of FILES_ABOUT[file] ?? []) {
            const words = kebab(name).replace(/-/g, "[ -]?");
            if (!new RegExp(`\\b${words}`, "i").test(source)) {
                throw new Error(`${file} is listed for ${name} in FILES_ABOUT and never mentions it.`);
            }
            owners.add(name);
        }
        for (const name of owners) coverage[name].push(file);
    }
    for (const file of Object.keys(FILES_ABOUT)) {
        if (!fs.existsSync(path.join(root, file))) throw new Error(`FILES_ABOUT names ${file}, which does not exist.`);
    }
    return Object.fromEntries(Object.entries(coverage).filter(([, files]) => files.length > 0));
}

export function keyboardCoverageText() {
    return `${JSON.stringify(buildKeyboardCoverage(), null, 4)}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    fs.writeFileSync(path.join(root, KEYBOARD_COVERAGE_PATH), keyboardCoverageText());
    const coverage = buildKeyboardCoverage();
    console.log(`Keyboard tests found for ${Object.keys(coverage).length} of ${catalogNames().length} components.`);
}
