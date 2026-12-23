import { cleanup, render, screen } from "@testing-library/svelte";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import Textarea from "../src/components/atoms/Textarea.svelte";

/**
 * Textarea `size` (docs/GAPS.md G12). The one 9.x had did nothing, every
 * value gave the same classes; 10.0 has one that works as on Input.
 *
 * The fixture holds what the component rendered before it had a size, for
 * each case below, captured from the component as it was. A run never
 * rewrites it: the test only writes the file when it is missing, which is
 * how it was made. A difference in a case without `size`, or with
 * `size="md"`, means an app's existing Textarea changed.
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

/** The ids count the components rendered before; nothing else is left out. */
const markup = (props: Record<string, unknown>) => {
    const { container } = render(Textarea, { props: { id: "notes", ...props } });
    const html = container.innerHTML.replace(/<!--[\s\S]*?-->/g, "");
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

    it.each(Object.keys(CASES))("%s: renders what it did before there was a size", (title) => {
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
        expect(classesOf(field())).not.toContain("pointer-coarse:min-h-11");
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
            const { minHeight, maxHeight } = field().style;
            cleanup();
            return [minHeight, maxHeight];
        };
        expect(heights()).toEqual(["calc(2px + 4rem)", "calc(2px + 10rem)"]);
        expect(heights("sm")).toEqual(["calc(2px + 3.5rem)", "calc(2px + 9.5rem)"]);
        expect(heights("lg")).toEqual(["calc(2px + 4.5rem)", "calc(2px + 10.5rem)"]);
    });

    it("a value that is not a size is md, not a field without padding", () => {
        render(Textarea, { props: { label: "Notes", size: "huge" as never } });
        expect(classesOf(field())).toEqual(expect.arrayContaining(["px-3", "py-2", "text-sm"]));
    });
});
