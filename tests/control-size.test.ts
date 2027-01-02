import { cleanup, render } from "@testing-library/svelte";
import { readdirSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import ControlSizeHarness from "./fixtures/ControlSizeHarness.svelte";

/**
 * G76: one size for the controls of a whole app. A control under a
 * ZabiSizeProvider is the control its own `size` would have made it, so the
 * two are compared as markup, ids apart.
 */

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

const FOLLOWS = [
    "Button", "IconButton", "CopyButton", "ThemeToggle", "Input", "Textarea", "Select", "Combobox", "MultiSelect",
    "NumberField", "DateField", "TimeField", "MonthField", "DateRangeField", "PickerField", "SegmentedControl", "Slider", "ImageUpload",
    "ColorPicker",
];
/** Components with a `size` that is a scale of its own, or no size of a control. */
const STAYS = [
    "AvatarGroup", "Avatar", "Badge", "Card", "Chip", "CodeField", "Drawer", "EmptyState", "Heading", "Icon", "Modal",
    "PieChart", "Progress", "QrCode", "Rating", "Section", "Spinner", "Stat", "Stepper", "Text",
];

type Props = { provider?: "sm" | "md" | "lg" | false; own?: "sm" | "md" | "lg" };

/** The markup of each control in the row. The ids are made at random: the same ones for each render, so they do not differ. */
function row(props: Props, part: "follows" | "stays" = "follows") {
    let seed = 0;
    vi.spyOn(Math, "random").mockImplementation(() => ((seed += 1) * 0.6180339887) % 1);
    const { container } = render(ControlSizeHarness, { props });
    const drawn = Object.fromEntries(
        Array.from(container.querySelectorAll(`[data-${part}] > [data-control]`)).map((control) => [
            control.getAttribute("data-control")!,
            control.innerHTML.replace(/\b[cs]\d+\b/g, "id"),
        ]),
    );
    cleanup();
    return drawn;
}

describe("ZabiSizeProvider", () => {
    it("the row holds every control that follows", () => {
        expect(Object.keys(row({}))).toEqual(FOLLOWS);
    });

    it("without one, every control is md, as it always was", () => {
        expect(row({})).toEqual(row({ own: "md" }));
        expect(row({ provider: "md" })).toEqual(row({ own: "md" }));
    });

    it.each(["sm", "lg"] as const)("%s: each control is what its own size makes it", (size) => {
        const under = row({ provider: size });
        const own = row({ own: size });
        const plain = row({});
        for (const name of FOLLOWS) {
            expect(under[name], name).toBe(own[name]);
            expect(under[name], `${name} at ${size} is not md`).not.toBe(plain[name]);
        }
    });

    it("a control's own size wins", () => {
        expect(row({ provider: "sm", own: "lg" })).toEqual(row({ own: "lg" }));
    });

    it("leaves a component with a scale of its own, and the parts a component sizes to fit itself", () => {
        const plain = row({}, "stays");
        expect(Object.keys(plain)).toEqual(["Chip", "CodeField", "Rating", "Calendar", "Pagination"]);
        for (const provider of ["sm", "lg"] as const) expect(row({ provider }, "stays")).toEqual(plain);
    });

    it("one inside another wins for its own part, and one with no size passes the outer on", async () => {
        const { getByTestId, rerender } = render(ControlSizeHarness, { props: { kind: "nested", provider: "lg", inner: "sm" } });
        expect(getByTestId("outer").className).toContain("min-h-12");
        expect(getByTestId("inner").className).toContain("min-h-8");
        await rerender({ kind: "nested", provider: "lg", inner: undefined });
        expect(getByTestId("inner").className).toContain("min-h-12");
        // A change reaches every control that is there.
        await rerender({ kind: "nested", provider: "sm", inner: undefined });
        expect(getByTestId("outer").className).toContain("min-h-8");
        expect(getByTestId("inner").className).toContain("min-h-8");
    });

    it("a size not every control has is as none", () => {
        const { getByTestId } = render(ControlSizeHarness, { props: { kind: "nested", provider: "lg", inner: "xl" as never } });
        expect(getByTestId("inner").className).toContain("min-h-12");
    });

    it("reaches a dialog drawn in body", () => {
        const { getByTestId, container } = render(ControlSizeHarness, { props: { kind: "modal", provider: "lg" } });
        const button = getByTestId("in-modal");
        expect(container.contains(button)).toBe(false);
        expect(button.className).toContain("min-h-12");
    });
});

/** A new component with a `size` is put on one of the lists on purpose, and what is written about them is kept true. */
describe("which components follow", () => {
    const sources = ["atoms", "molecules", "organisms"].flatMap((layer) =>
        readdirSync(`src/components/${layer}`)
            .filter((file) => file.endsWith(".svelte"))
            .map((file) => ({ name: file.replace(".svelte", ""), source: readFileSync(`src/components/${layer}/${file}`, "utf8") })),
    );

    it("every component that takes a size is on one of the two lists", () => {
        const sized = sources.filter(({ source }) => /^ {8}(size|buttonSize)\?:/m.test(source)).map(({ name }) => name);
        // TemporalField is what DateField, TimeField and MonthField are drawn by; it is not exported.
        expect(sized.filter((name) => !["TemporalField", "ZabiSizeProvider"].includes(name)).sort()).toEqual([...FOLLOWS, ...STAYS].sort());
    });

    /**
     * A following control drawn inside a component without a `size` takes the app's. That is right for the buttons
     * and fields a person sees as such, and wrong where the component's layout counts on one size.
     */
    const MEANT_TO_FOLLOW: Record<string, { count: number; why: string }> = {
        "ConfirmDialog > Button": { count: 2, why: "the answers of a dialog, as a Modal's own buttons" },
        "ContactForm > Button": { count: 1, why: "the submit button of a form" },
        "ContactForm > Input": { count: 2, why: "a field of a form" },
        "ContactForm > Textarea": { count: 1, why: "a field of a form" },
        "TemporalField > Button": { count: 2, why: "Clear and Done in the foot of a sheet, as a dialog's buttons" },
        "TopNavbar > IconButton": { count: 1, why: "the menu button, in a row with the app's own actions" },
        "TopNavbar > ThemeToggle": { count: 2, why: "in a row with the app's own actions" },
        "UnsavedChangesBar > Button": { count: 2, why: "Save and Discard, in a row with the app's own actions" },
    };

    /** The opening tags in a component's markup: to the `>` that is in no expression and no quotes. */
    function openingTags(source: string, names: string[]) {
        const markup = source.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "");
        return Array.from(markup.matchAll(new RegExp(`<(${names.join("|")})(?=[\\s/>])`, "g"))).map((match) => {
            let depth = 0;
            let quote = "";
            let end = match.index + match[0].length;
            for (; end < markup.length; end += 1) {
                const char = markup[end];
                if (quote) quote = char === quote ? "" : quote;
                else if (char === '"' && depth === 0) quote = char;
                else if (char === "{") depth += 1;
                else if (char === "}") depth -= 1;
                else if (char === ">" && depth === 0) break;
            }
            return { name: match[1], tag: markup.slice(match.index, end) };
        });
    }

    it("a following control inside a component names its size, or is meant to follow", () => {
        const found: Record<string, number> = {};
        let named = 0;
        for (const { name, source } of sources) {
            for (const inner of openingTags(source, [...FOLLOWS, "TemporalField"])) {
                if (/\s(?:size|buttonSize)=|\s\{size\}/.test(inner.tag)) named += 1;
                else found[`${name} > ${inner.name}`] = (found[`${name} > ${inner.name}`] ?? 0) + 1;
            }
        }
        expect(found).toEqual(Object.fromEntries(Object.entries(MEANT_TO_FOLLOW).map(([key, { count }]) => [key, count])));
        // The scan reads tags at all, also those over many lines.
        expect(named).toBeGreaterThan(25);
        expect(openingTags('<Button onclick={() => a > b} size="sm">x</Button><Input />', FOLLOWS).map(({ tag }) => tag)).toEqual(['<Button onclick={() => a > b} size="sm"', "<Input /"]);
    });

    it("the provider's own text and THEMING.md name each that follows", () => {
        const text = sources.find(({ name }) => name === "ZabiSizeProvider")!.source;
        const theming = readFileSync("THEMING.md", "utf8").split("#### One size for every control")[1].split("\n- A control's own")[0];
        for (const name of FOLLOWS) {
            expect(text, name).toMatch(new RegExp(`\\b${name}\\b`));
            expect(theming, name).toMatch(new RegExp(`\\b${name}\\b`));
        }
    });
});
