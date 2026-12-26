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
        expect(Object.keys(plain)).toEqual(["Chip", "CodeField", "Rating", "ColorPicker", "Calendar", "Pagination"]);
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

    it("the provider's own text and THEMING.md name each that follows", () => {
        const text = sources.find(({ name }) => name === "ZabiSizeProvider")!.source;
        const theming = readFileSync("THEMING.md", "utf8").split("#### One size for every control")[1].split("\n- A control's own")[0];
        for (const name of FOLLOWS) {
            expect(text, name).toMatch(new RegExp(`\\b${name}\\b`));
            expect(theming, name).toMatch(new RegExp(`\\b${name}\\b`));
        }
    });
});
