import { createRawSnippet } from "svelte";
import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Chip from "../src/components/atoms/Chip.svelte";

/** `wrapLabel` on Chip. How many lines and how tall is measured in playwright/chip.spec.ts. */

afterEach(cleanup);

const label = createRawSnippet(() => ({ render: () => `<span>Open late on public holidays</span>` }));
const classes = (element: Element) => element.className.split(/\s+/);

const FORMS = [
    ["toggle", {}, () => screen.getByRole("button")],
    ["link", { href: "#a" }, () => screen.getByRole("link")],
    ["checkbox", { type: "checkbox", value: "a" }, () => screen.getByRole("checkbox").closest("label")!],
] as const;

const HEIGHTS = { sm: ["h-7", "min-h-7"], md: ["h-8", "min-h-8"], lg: ["h-10", "min-h-10"], xl: ["h-11", "min-h-11"] } as const;

describe.each(FORMS)("Chip wrapLabel, %s", (_name, props, chip) => {
    it("is one cut line of a fixed height without it", () => {
        render(Chip, { props: { ...props, children: label } });
        expect(classes(chip())).toEqual(expect.arrayContaining(["h-8", "whitespace-nowrap", "rounded-pill"]));
        expect(chip().querySelector(".truncate")).not.toBeNull();
    });

    it.each(Object.entries(HEIGHTS))("%s: the height becomes a minimum and nothing cuts the label", (size, [fixed, least]) => {
        render(Chip, { props: { ...props, size: size as "sm", wrapLabel: true, children: label } });
        expect(classes(chip())).toContain(least);
        expect(classes(chip())).not.toContain(fixed);
        expect(classes(chip())).not.toContain("whitespace-nowrap");
        expect(chip().querySelector(".truncate, [class*='line-clamp']")).toBeNull();
    });
});
