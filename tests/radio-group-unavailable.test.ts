import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import RadioUnavailableHarness from "./fixtures/RadioUnavailableHarness.svelte";

afterEach(cleanup);

/** G55 in docs/GAPS.md. Presses, Space and hydration are in playwright/radio-group-unavailable.spec.ts: jsdom does not put a cancelled radio back. */
const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta", unavailable: true, description: "Not in your plan" },
    { value: "c", label: "Gamma", disabled: true },
    { value: "d", label: "Delta" },
];
const radio = (name: string) => screen.getByRole<HTMLInputElement>("radio", { name });
const value = () => screen.getByTestId("value").textContent;
const sent = () => new FormData(screen.getByTestId<HTMLFormElement>("form")).get("plan");
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

describe.each(["list", "tile"] as const)("RadioGroup: an unavailable option (%s)", (appearance) => {
    it("is aria-disabled, not disabled, and its reason is its description", () => {
        render(RadioUnavailableHarness, { props: { options, initial: "a", appearance } });
        const held = radio("Beta");
        expect(held.disabled).toBe(false);
        expect(held.getAttribute("aria-disabled")).toBe("true");
        expect(document.getElementById(held.getAttribute("aria-describedby")!)?.textContent?.trim()).toBe("Not in your plan");
        for (const name of ["Alpha", "Gamma", "Delta"]) expect(radio(name).hasAttribute("aria-disabled")).toBe(false);
    });

    it("the arrow keys stop on it without choosing it, and go on from there", async () => {
        render(RadioUnavailableHarness, { props: { options, initial: "a", appearance } });
        radio("Alpha").focus();
        await press("ArrowDown");
        expect(document.activeElement).toBe(radio("Beta"));
        expect([value(), radio("Alpha").checked, radio("Beta").checked, sent()]).toEqual(["a", true, false, "a"]);
        await press("ArrowDown");
        expect(document.activeElement).toBe(radio("Delta"));
        expect(value()).toBe("d");
        await press("ArrowUp");
        expect(document.activeElement).toBe(radio("Beta"));
        expect(value()).toBe("d");
        await press("ArrowUp");
        expect([document.activeElement, value()]).toEqual([radio("Alpha"), "a"]);
    });

    it("chosen before it became unavailable, it stays chosen and is submitted", async () => {
        const free = options.map((option) => ({ ...option, unavailable: false }));
        const { rerender } = render(RadioUnavailableHarness, { props: { options: free, initial: "b", appearance } });
        await rerender({ options });
        expect([value(), radio("Beta").checked, radio("Beta").tabIndex, sent()]).toEqual(["b", true, 0, "b"]);
    });
});

describe("RadioGroup: an unavailable option at an end", () => {
    const ends = [{ ...options[1] }, options[0], { value: "z", label: "Omega", unavailable: true }];

    it("with nothing chosen it is the Tab stop when it is the first that is not disabled", async () => {
        render(RadioUnavailableHarness, { props: { options: [options[2], ...ends] } });
        expect(screen.getAllByRole<HTMLInputElement>("radio").map((el) => el.tabIndex)).toEqual([-1, 0, -1, -1]);
        radio("Beta").focus();
        await press("ArrowDown");
        expect([document.activeElement, value()]).toEqual([radio("Alpha"), "a"]);
    });

    it("Home and End reach it and choose nothing", async () => {
        render(RadioUnavailableHarness, { props: { options: ends, initial: "a" } });
        radio("Alpha").focus();
        await press("End");
        expect([document.activeElement, value()]).toEqual([radio("Omega"), "a"]);
        await press("Home");
        expect([document.activeElement, value()]).toEqual([radio("Beta"), "a"]);
    });

    it("disabled wins", () => {
        render(RadioUnavailableHarness, { props: { options: [{ ...options[1], disabled: true }, options[0]] } });
        expect(radio("Beta").disabled).toBe(true);
        expect(radio("Beta").hasAttribute("aria-disabled")).toBe(false);
        expect(radio("Alpha").tabIndex).toBe(0);
    });
});
