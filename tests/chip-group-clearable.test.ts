import { cleanup, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Harness from "./fixtures/ChipGroupClearableHarness.svelte";

afterEach(cleanup);

const chip = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;
const ticked = () => (screen.getAllByRole("checkbox") as HTMLInputElement[]).filter((input) => input.checked).map((input) => input.value);
const value = () => screen.getByTestId("value").textContent;
const form = () => screen.getByTestId("form") as HTMLFormElement;
const sent = () => new FormData(form()).getAll("distance");
const later = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("ChipGroup clearable", () => {
    it("a press chooses, another chip replaces it, and a press on the chosen one clears", async () => {
        const onchange = vi.fn();
        render(Harness, { props: { onchange } });
        expect(sent()).toEqual([]);
        await userEvent.click(chip("1 km"));
        expect([ticked(), value(), sent()]).toEqual([["1"], "1", ["1"]]);
        await userEvent.click(chip("5 km"));
        expect([ticked(), value(), sent()]).toEqual([["5"], "5", ["5"]]);
        await userEvent.click(chip("5 km"));
        expect([ticked(), value(), sent()]).toEqual([[], "none", []]);
        expect(onchange.mock.calls).toEqual([["1"], ["5"], [undefined]]);
    });

    it("by keyboard: every chip is a Tab stop, Space chooses and clears", async () => {
        render(Harness, { props: { start: "1" } });
        await userEvent.tab();
        expect(document.activeElement).toBe(chip("1 km"));
        await userEvent.keyboard(" ");
        expect(value()).toBe("none");
        await userEvent.tab();
        expect(document.activeElement).toBe(chip("5 km"));
        await userEvent.keyboard(" ");
        expect([ticked(), value()]).toEqual([["5"], "5"]);
    });

    it("in a grid the arrow keys choose nothing", async () => {
        render(Harness, { props: { start: "1", layout: "grid" } });
        chip("1 km").focus();
        await userEvent.keyboard("{ArrowDown}");
        expect(value()).toBe("1");
        expect(document.activeElement).toBe(chip("1 km"));
    });

    it("is a group, and ignores required: no asterisk, no aria-required, and the empty form is valid", () => {
        render(Harness);
        const group = screen.getByRole("group", { name: "Distance" });
        expect(group.hasAttribute("aria-required")).toBe(false);
        expect(screen.getByText("Distance").className).not.toContain("after:");
        expect(form().checkValidity()).toBe(true);
        expect(chip("50 km").disabled).toBe(true);
    });

    it("warns in a dev build that required is ignored, and only with clearable", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(Harness);
        expect(warn.mock.calls.flat().filter((text) => String(text).includes("ChipGroup: `required`"))).toHaveLength(1);
        warn.mockClear();
        cleanup();
        render(Harness, { props: { clearable: false } });
        expect(warn).not.toHaveBeenCalled();
        warn.mockRestore();
    });

    it("follows the parent's value, and a form reset clears it", async () => {
        render(Harness, { props: { start: "1" } });
        await userEvent.click(screen.getByRole("button", { name: "Set 10" }));
        expect(ticked()).toEqual(["10"]);
        await userEvent.click(screen.getByRole("button", { name: "Reset" }));
        await later();
        expect([ticked(), value()]).toEqual([[], "none"]);
    });

    it("without it the chips are radios, and a press on the chosen one changes nothing", async () => {
        render(Harness, { props: { clearable: false, start: "1" } });
        expect(screen.getByRole("radiogroup", { name: "Distance" }).getAttribute("aria-required")).toBe("true");
        await userEvent.click(screen.getByRole("radio", { name: "1 km" }));
        expect(value()).toBe("1");
    });
});
