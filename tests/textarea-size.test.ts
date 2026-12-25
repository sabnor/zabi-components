import { cleanup, render, screen } from "@testing-library/svelte";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import Textarea from "../src/components/atoms/Textarea.svelte";

/**
 * Textarea `size` (docs/GAPS.md G12). The one 9.x had did nothing, every
 * value gave the same classes; 10.0 has one that works as on Input.
 *
 * The fixture holds what a Textarea without `size` renders in 10.0, for each
 * case below. A run never rewrites it: the test only writes the file when it
 * is missing, which is how it was made. A difference in a case without
 * `size`, or with `size="md"`, means an app's existing Textarea changed.
 *
 * It was first captured from the 9.x component, before it had a size. 10.0
 * changed it in four places, each listed in CHANGELOG.md under "Looks
 * different in 10.0", and the file was captured again:
 *
 *   - the label: `mb-1` became `mb-2`, the gap Input has;
 *   - the hint, the message and the count: `mt-1` became `mt-2`, as on Input;
 *   - the textarea gained `pointer-coarse:min-h-11`, so a one-row field is
 *     44px tall on a touch screen and not 42px;
 *   - with `autogrow` the inline `min-height` and `max-height` became the
 *     custom properties `--zabi-textarea-min` and `--zabi-textarea-max`, read
 *     by the classes `min-h-(--zabi-textarea-min)`,
 *     `pointer-coarse:min-h-[max(var(--zabi-textarea-min),2.75rem)]` (in
 *     place of `pointer-coarse:min-h-11`) and `max-h-(--zabi-textarea-max)`:
 *     an inline minimum beat the 44px one of a touch screen.
 */
afterEach(cleanup);

const FIXTURE = resolve(__dirname, "fixtures/textarea-before-size.json");

const CASES: Record<string, Record<string, unknown>> = {
    "label only": { label: "Notes" },
    "placeholder, rows and a value": { label: "Notes", placeholder: "Write here", rows: 2, value: "Hello" },
    "autogrow between two and six rows": { label: "Notes", autogrow: true, rows: 2, maxRows: 6 },
    "error, hint and required": { label: "Notes", error: "Too short", hint: "At least ten words", required: true },
    "loading": { label: "Notes", loading: true },
    "count": { label: "Notes", count: true, maxlength: 200, value: "Hello" },
    "class of the app's own, disabled, no grip": { label: "Notes", class: "max-w-sm", disabled: true, resize: "none" },
};

/** Without the marks for an app's own CSS (tests/field-text-attributes.test.ts), which draw nothing, and Svelte's comments. */
const markup = (props: Record<string, unknown>) => {
    const { container } = render(Textarea, { props: { id: "notes", ...props } });
    const html = container.innerHTML.replace(/<!--[\s\S]*?-->/g, "").replace(/ data-field-(label|hint)=""/g, "");
    cleanup();
    return html;
};

const field = () => screen.getByLabelText("Notes") as HTMLTextAreaElement;
const classesOf = (element: Element) => element.className.split(/\s+/);

describe("Textarea without size, and with size md", () => {
    const now = () => Object.fromEntries(Object.entries(CASES).map(([title, props]) => [title, markup(props)]));
    if (!existsSync(FIXTURE)) writeFileSync(FIXTURE, `${JSON.stringify(now(), null, 1)}\n`);
    const recorded = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;

    it("has a recorded page for every case", () => {
        expect(Object.keys(recorded).sort()).toEqual(Object.keys(CASES).sort());
        for (const html of Object.values(recorded)) expect(html).toContain("<textarea");
    });

    it.each(Object.keys(CASES))("%s: renders what the recorded 10.0 field does", (title) => {
        expect(markup(CASES[title])).toBe(recorded[title]);
    });

    it.each(Object.keys(CASES))("%s: size md is the same field", (title) => {
        expect(markup({ ...CASES[title], size: "md" })).toBe(recorded[title]);
    });

    it("no size attribute reaches the textarea", () => {
        render(Textarea, { props: { label: "Notes", size: "lg" } });
        expect(field().hasAttribute("size")).toBe(false);
    });
});

describe("Textarea size, as on Input", () => {
    it("md: 12px at the sides, 8px above and below, 14px text that is 16px on a phone", () => {
        render(Textarea, { props: { label: "Notes" } });
        expect(classesOf(field())).toEqual(expect.arrayContaining(["px-3", "py-2", "text-sm", "max-sm:text-base", "leading-6"]));
    });

    it("sm and md are never under 44px on a touch screen, with one row too; lg is 50px already", () => {
        for (const [size, held] of [["sm", true], ["md", true], ["lg", false]] as const) {
            render(Textarea, { props: { label: "Notes", size, rows: 1 } });
            expect(classesOf(field()).includes("pointer-coarse:min-h-11"), size).toBe(held);
            cleanup();
        }
    });

    it("autogrow keeps that minimum: the least height is the greater of its rows and 44px on a touch screen", () => {
        for (const size of ["sm", "md"] as const) {
            render(Textarea, { props: { label: "Notes", size, autogrow: true, rows: 1 } });
            const classes = classesOf(field());
            expect(classes, size).toContain("min-h-(--zabi-textarea-min)");
            expect(classes, size).toContain("pointer-coarse:min-h-[max(var(--zabi-textarea-min),2.75rem)]");
            // Not the plain 44px class as well: two rules for one property, and the order would decide.
            expect(classes, size).not.toContain("pointer-coarse:min-h-11");
            // Nothing inline that would win over a class.
            expect(field().style.minHeight, size).toBe("");
            cleanup();
        }
        render(Textarea, { props: { label: "Notes", size: "lg", autogrow: true, rows: 1 } });
        expect(classesOf(field())).toContain("min-h-(--zabi-textarea-min)");
        expect(classesOf(field()).some((name) => name.startsWith("pointer-coarse:min-h"))).toBe(false);
    });

    it("the label and the text under the field are as far from it as on Input", async () => {
        const { default: Input } = await import("../src/components/atoms/Input.svelte");
        const gaps = (Component: typeof Textarea, name: string) => {
            const { container } = render(Component as never, { props: { label: name, hint: "A hint", error: "An error" } });
            const found = {
                label: classesOf(container.querySelector("label")!).filter((item) => /^mb-/.test(item)),
                hint: classesOf(container.querySelector('[id$="-hint"]')!).filter((item) => /^mt-/.test(item)),
                message: classesOf(container.querySelector('[role="alert"]')!).filter((item) => /^mt-/.test(item)),
            };
            cleanup();
            return found;
        };
        expect(gaps(Textarea, "Notes")).toEqual(gaps(Input as never, "Name"));
        expect(gaps(Textarea, "Notes")).toEqual({ label: ["mb-2"], hint: ["mt-2"], message: ["mt-2"] });
        const { container } = render(Textarea, { props: { label: "Notes", count: true, maxlength: 20 } });
        expect(classesOf(container.querySelector("[data-textarea-count]")!)).toContain("mt-2");
    });

    it("sm: less padding above and below, the same text, and never under 44px on a touch screen", () => {
        render(Textarea, { props: { label: "Notes", size: "sm" } });
        expect(classesOf(field())).toEqual(
            expect.arrayContaining(["px-3", "py-1", "text-sm", "max-sm:text-base", "leading-6", "pointer-coarse:min-h-11"]),
        );
        expect(classesOf(field())).not.toContain("py-2");
    });

    it("lg: 16px at the sides, 12px above and below, 16px text", () => {
        render(Textarea, { props: { label: "Notes", size: "lg" } });
        expect(classesOf(field())).toEqual(expect.arrayContaining(["px-4", "py-3", "text-base", "leading-6"]));
        for (const gone of ["px-3", "py-2", "text-sm", "max-sm:text-base"]) expect(classesOf(field())).not.toContain(gone);
    });

    it("has the side padding and the text size Input has at each size", async () => {
        const { default: Input } = await import("../src/components/atoms/Input.svelte");
        for (const size of ["sm", "md", "lg"] as const) {
            render(Textarea, { props: { label: "Notes", size } });
            render(Input, { props: { label: "Name", size } });
            const input = classesOf(screen.getByLabelText("Name"));
            const area = classesOf(field());
            const shared = (classes: string[]) => classes.filter((name) => /^(px-\d+|text-(sm|base)|max-sm:text-base)$/.test(name)).sort();
            expect(shared(area), size).toEqual(shared(input));
            cleanup();
        }
    });

    it("autogrow: the least and the greatest height count the padding of the size", () => {
        const heights = (size?: "sm" | "md" | "lg") => {
            render(Textarea, { props: { label: "Notes", autogrow: true, rows: 2, maxRows: 6, ...(size ? { size } : {}) } });
            const found = [
                field().style.getPropertyValue("--zabi-textarea-min"),
                field().style.getPropertyValue("--zabi-textarea-max"),
            ];
            cleanup();
            return found;
        };
        const rems = (pair: string[]) => pair.map((value) => /([\d.]+)rem/.exec(value)?.[1]);
        expect(rems(heights())).toEqual(["4", "10"]);
        expect(rems(heights("sm"))).toEqual(["3.5", "9.5"]);
        expect(rems(heights("lg"))).toEqual(["4.5", "10.5"]);
        for (const value of heights()) expect(value).toContain("2px");
    });

    it("a value that is not a size is md, not a field without padding", () => {
        render(Textarea, { props: { label: "Notes", size: "huge" as never } });
        expect(classesOf(field())).toEqual(expect.arrayContaining(["px-3", "py-2", "text-sm"]));
    });
});
