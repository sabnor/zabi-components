import { createRawSnippet } from "svelte";
import { cleanup, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Chip from "../src/components/atoms/Chip.svelte";
import ZabiStringsProvider from "../src/components/atoms/ZabiStringsProvider.svelte";
import ChipProgressProbe from "./fixtures/ChipProgressProbe.svelte";

/** `progress` on Chip: a line along the edge while something loads for the chip. */

afterEach(cleanup);

const label = createRawSnippet(() => ({ render: () => `<span>Open now</span>` }));
const bar = (root: Element) => root.querySelector<HTMLElement>("[data-chip-progress]");
const description = (control: Element) =>
    (control.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim());

const FORMS = [
    ["toggle", {}, () => screen.getByRole("button", { name: "Open now" })],
    ["link", { href: "#a" }, () => screen.getByRole("link", { name: "Open now" })],
    ["checkbox", { type: "checkbox", value: "a" }, () => screen.getByRole("checkbox", { name: "Open now" })],
    ["radio", { type: "radio", value: "a" }, () => screen.getByRole("radio", { name: "Open now" })],
] as const;

describe.each(FORMS)("Chip progress, %s", (_name, props, control) => {
    it("draws and says nothing without it", () => {
        for (const progress of [undefined, false]) {
            const { container } = render(Chip, { props: { ...props, progress, children: label } });
            expect(bar(container)).toBeNull();
            expect(control().hasAttribute("aria-describedby")).toBe(false);
            cleanup();
        }
    });

    it("draws a known share and says it, with the name as it was", () => {
        const { container } = render(Chip, { props: { ...props, progress: 0.4, children: label } });
        expect((bar(container)!.firstElementChild as HTMLElement).style.inlineSize || bar(container)!.innerHTML).toContain("40%");
        expect(description(control())).toEqual(["Loading, 40%"]);
    });

    it("true: something loads, and nobody knows how much", () => {
        const { container } = render(Chip, { props: { ...props, progress: true, children: label } });
        expect(bar(container)!.dataset.chipProgress).toBe("unknown");
        expect(description(control())).toEqual(["Loading"]);
    });

    it("the chip can be used all the same, and is neither busy nor unavailable", () => {
        render(Chip, { props: { ...props, progress: true, children: label } });
        for (const name of ["aria-busy", "aria-disabled", "disabled"]) expect(control().hasAttribute(name)).toBe(false);
    });

    it("keeps a description the app gives", () => {
        render(Chip, { props: { ...props, progress: 0.4, "aria-describedby": "mine", children: label } });
        expect(control().getAttribute("aria-describedby")).toMatch(/^mine \S+$/);
        cleanup();
        render(Chip, { props: { ...props, "aria-describedby": "mine", children: label } });
        expect(control().getAttribute("aria-describedby")).toBe("mine");
    });
});

describe("Chip progress", () => {
    it.each([
        [0, "Loading, 0%"],
        [0.29, "Loading, 29%"],
        [0.334, "Loading, 33%"],
        // Only what is done says 100.
        [0.996, "Loading, 99%"],
        [0.99999999999999, "Loading, 99%"],
        [1, "Loading, 100%"],
        [1.4, "Loading, 100%"],
        [-3, "Loading, 0%"],
        [Number.NaN, "Loading"],
    ])("%s is said as “%s”", (progress, words) => {
        render(Chip, { props: { progress, children: label } });
        expect(description(screen.getByRole("button"))).toEqual([words]);
    });

    it("warns in development about a number over 1, and about no other", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        for (const progress of [0, 0.4, 1, true, false]) render(Chip, { props: { progress, children: label } });
        expect(warn).not.toHaveBeenCalled();
        render(Chip, { props: { progress: 40, children: label } });
        expect(warn).toHaveBeenCalledWith(expect.stringMatching(/Chip: `progress` is from 0 to 1/));
        warn.mockRestore();
    });

    it("keeps a description the app gives as aria-description or title", () => {
        for (const own of [{ "aria-description": "Within 2 km" }, { title: "Within 2 km" }, { "aria-description": "Within 2 km", title: "Not this" }]) {
            render(Chip, { props: { ...own, progress: 0.4, children: label } });
            expect(description(screen.getByRole("button", { name: "Open now" }))).toEqual(["Within 2 km", "Loading, 40%"]);
            cleanup();
        }
        // The app's own aria-describedby wins over both without progress, so here too.
        render(Chip, { props: { title: "Not this", "aria-describedby": "mine", progress: 0.4, children: label } });
        expect(screen.getByRole("button").getAttribute("aria-describedby")).toMatch(/^mine \S+$/);
    });

    it("a press still toggles", async () => {
        const onchange = vi.fn();
        render(Chip, { props: { progress: 0.4, onchange, children: label } });
        await userEvent.click(screen.getByRole("button"));
        expect(onchange).toHaveBeenCalledWith(true);
    });

    it("beside loading the press is still swallowed and the share still drawn", async () => {
        const onclick = vi.fn();
        const { container } = render(Chip, { props: { type: "submit", loading: true, progress: 0.4, onclick, children: label } });
        await userEvent.click(screen.getByRole("button", { name: "Open now" }));
        expect(onclick).not.toHaveBeenCalled();
        expect(bar(container)).not.toBeNull();
    });

    it("takes its words from strings, then the provider, then English", () => {
        expect(ZabiStringsProvider).toBeTruthy();
        render(ChipProgressProbe, {
            words: { chip: { loading: "Hämtar", loadingShare: (percent: number) => `Hämtar, ${percent} procent` } },
            own: { loading: "Söker" },
        });
        expect(description(screen.getByRole("button", { name: "Share" }))).toEqual(["Hämtar, 40 procent"]);
        expect(description(screen.getByRole("button", { name: "Unknown" }))).toEqual(["Hämtar"]);
        expect(description(screen.getByRole("button", { name: "Own" }))).toEqual(["Söker"]);
    });

    it("keeps the same description element while the share grows", async () => {
        const { rerender } = render(Chip, { props: { progress: 0.1, children: label } });
        const id = screen.getByRole("button").getAttribute("aria-describedby");
        await rerender({ progress: 0.6 });
        expect(screen.getByRole("button").getAttribute("aria-describedby")).toBe(id);
        expect(description(screen.getByRole("button"))).toEqual(["Loading, 60%"]);
        await rerender({ progress: false });
        expect(screen.getByRole("button").hasAttribute("aria-describedby")).toBe(false);
    });
});
