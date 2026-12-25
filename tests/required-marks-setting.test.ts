import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { portal } from "../src/components/util/portal";
import { formFields } from "./fixtures/form-fields";

/**
 * `data-required-marks="none"` (THEMING.md): the asterisk of a required field
 * is left out, by the theme alone. The markup is the same with and without it,
 * so what has to hold here is that the theme's selectors reach every asterisk
 * a field draws. That it is gone on screen, and that nothing else is, is
 * measured in playwright/required-marks.spec.ts.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");

const ASTERISK = "after:content-['*'_/_'']";
const withAsterisk = formFields.filter((field) => field.required && field.asterisk);

const rules: postcss.Rule[] = [];
postcss.parse(read("src/app.css")).walkRules((rule) => {
    if (rule.selector.includes("data-required-marks")) rules.push(rule);
});
/** The elements the theme leaves the asterisk off: the selectors without the pseudo-element. */
const reached = (host: HTMLElement) =>
    rules.flatMap((rule) => [...host.querySelectorAll(rule.selector.replace("::after", ""))]);

let mounted: ReturnType<typeof mount> | undefined;
afterEach(() => {
    if (mounted) void unmount(mounted);
    mounted = undefined;
    document.body.innerHTML = "";
});

function show(field: (typeof formFields)[number], props: Record<string, unknown>, setting?: string): HTMLElement {
    if (mounted) void unmount(mounted);
    document.body.innerHTML = "<div></div>";
    const host = document.body.querySelector("div")!;
    if (setting) host.setAttribute("data-required-marks", setting);
    mounted = mount(field.component, { target: host, props: { ...field.props, ...props } });
    flushSync();
    return host;
}

const asterisks = (host: HTMLElement) => [
    ...[...host.querySelectorAll("[class]")].filter((element) => element.getAttribute("class")!.includes(ASTERISK)),
    ...[...host.querySelectorAll('span[aria-hidden="true"]')].filter((element) => element.textContent === "*"),
];

describe('data-required-marks="none"', () => {
    it("is two rules: the ::after of a label, and FormField's own character", () => {
        expect(rules.map((rule) => rule.nodes.map(String).join("; "))).toEqual(["content: none", "display: none"]);
    });

    it.each(withAsterisk.map((field) => [field.name, field] as const))("reaches the asterisk of %s, and nothing without the setting", (_name, field) => {
        for (const required of [true, "mark"]) {
            const host = show(field, { required }, "none");
            expect(asterisks(host).length).toBeGreaterThan(0);
            expect(reached(host)).toEqual(asterisks(host));
            expect(reached(show(field, { required }))).toEqual([]);
        }
    });

    it("leaves an app's own coloured mark before hidden text alone", () => {
        document.body.innerHTML = `<div data-required-marks="none"><label><span class="text-error" aria-hidden="true">!</span><span class="sr-only">Changed</span></label></div>`;
        expect(reached(document.body)).toEqual([]);
    });

    it("the lab for the browser test has every field that draws one", () => {
        const lab = read("src/routes/chaos-lab/required-marks/+page.svelte");
        const names = new Set(withAsterisk.map((field) => field.source ?? field.name));
        expect([...names].filter((name) => !lab.includes(`data-field="${name}"`))).toEqual([]);
    });

    it("goes with an overlay moved to <body>, beside data-touch-targets, and comes off again", () => {
        const part = document.createElement("div");
        const node = document.createElement("div");
        part.append(node);
        document.body.append(part);
        part.setAttribute("data-required-marks", "none");
        part.setAttribute("data-touch-targets", "always");
        const action = portal(node, true)!;
        expect(node.parentElement).toBe(document.body);
        expect(node.getAttribute("data-required-marks")).toBe("none");
        expect(node.getAttribute("data-touch-targets")).toBe("always");
        action.update!(false);
        expect(node.getAttributeNames()).toEqual([]);
    });
});
