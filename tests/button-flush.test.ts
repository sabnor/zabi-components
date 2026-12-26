import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Button from "../src/components/atoms/Button.svelte";
import type { ButtonSize, ButtonVariant } from "../src/components/types/variants";

afterEach(cleanup);

const draw = (props: Record<string, unknown>, role: "button" | "link" = "button") => {
    cleanup();
    render(Button, { props: { text: "Go", ...props } as never });
    return screen.getByRole(role, { name: "Go" });
};
const names = (element: Element) => element.className.split(/\s+/);
const sides = (element: Element) => names(element).filter((name) => /^-?(p|m)[xse]-/.test(name));

describe("Button flush", () => {
    it.each(["text", "ghost"] as const)("%s: the padding at the sides is taken back by the margin, at every size and in every state", (variant) => {
        for (const size of ["sm", "md", "lg", "xl", "tv"] as ButtonSize[]) {
            for (const state of [{}, { disabled: true }, { loading: true }, { unavailable: true }]) {
                const button = draw({ variant, size, flush: true, ...state });
                expect(sides(button), `${size} ${JSON.stringify(state)}`).toEqual(["px-2", "-mx-2"]);
                expect(names(button)).toContain("justify-start");
                expect(names(button)).not.toContain("justify-center");
                expect(names(button)).toContain("border-0");
                expect(names(button).filter((name) => /^(disabled:)?forced-colors:border$/.test(name))).toEqual([]);
            }
        }
    });

    it("a disabled link has no border at the sides, which would move the label in", () => {
        const link = draw({ variant: "text", flush: true, href: "#a", disabled: true }, "link");
        expect(names(link)).toContain("border-0");
        expect(sides(link)).toEqual(["px-2", "-mx-2"]);
    });

    it("full width counts the margins in", () => {
        const button = draw({ variant: "ghost", flush: true, fullWidth: true });
        expect(names(button)).toContain("w-[calc(100%+1rem)]");
        expect(names(button)).not.toContain("w-full");
    });

    it("a class of the app still wins", () => {
        expect(sides(draw({ variant: "text", flush: true, class: "mx-0" }))).toEqual(["px-2", "mx-0"]);
    });

    it("the other variants, and a button without it, are as they were", () => {
        for (const variant of ["primary", "secondary", "tonal", "outline", "outline-danger", "link", "danger", "accent"] as ButtonVariant[]) {
            const before = draw({ variant }).outerHTML;
            expect(draw({ variant, flush: true }).outerHTML, variant).toBe(before);
        }
        const plain = draw({ variant: "ghost" });
        expect(sides(plain)).toEqual(["px-4"]);
        expect(names(plain)).toContain("justify-center");
    });
});
