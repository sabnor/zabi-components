import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import TableSelectionHarness from "./fixtures/TableSelectionHarness.svelte";

/**
 * A click changes the native `checked` and clears the native `indeterminate`;
 * the app decides what the selection is. Whatever it decides, the boxes must
 * show it, or a row looks selected that a bulk delete will not touch.
 *
 * Each case checks first that the app heard the change (`calls`), so a case
 * that fails is the table out of step and not a click that never arrived.
 */

afterEach(cleanup);

const all = () => screen.getByRole("checkbox", { name: /select all rows/i }) as HTMLInputElement;
const row = (name: string) => screen.getByRole("checkbox", { name: `Select ${name}` }) as HTMLInputElement;
const calls = () => screen.getByTestId("calls").textContent;
const held = () => screen.getByTestId("raw").textContent;
const settle = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
const mixed = (box: HTMLInputElement) => ({ checked: box.checked, indeterminate: box.indeterminate });

describe("a rejected change", () => {
    it("puts a row's box back", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "reject" } });
        expect(row("Ada").checked).toBe(false);
        expect(calls()).toBe("0");

        await user.click(row("Ada"));
        expect(calls(), "the app heard the change").toBe("1");
        expect(held()).toBe("");
        await settle();
        expect(row("Ada").checked).toBe(false);
    });

    it("puts a selected row's box back, so it does not look unselected while it is held", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "reject", initial: ["a"] } });
        expect(row("Ada").checked).toBe(true);
        await user.click(row("Ada"));
        expect(calls()).toBe("1");
        expect(held()).toBe("a");
        await settle();
        expect(row("Ada").checked).toBe(true);
    });

    it("keeps select-all mixed when the app rejects a press from the mixed state", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "reject", initial: ["a"] } });
        expect(mixed(all())).toEqual({ checked: false, indeterminate: true });
        await user.click(all());
        expect(calls()).toBe("1");
        await settle();
        expect(mixed(all())).toEqual({ checked: false, indeterminate: true });
    });

    it("keeps select-all empty when the app rejects a press from empty", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "reject" } });
        expect(mixed(all())).toEqual({ checked: false, indeterminate: false });
        await user.click(all());
        expect(calls()).toBe("1");
        await settle();
        expect(mixed(all())).toEqual({ checked: false, indeterminate: false });
        expect(row("Ada").checked).toBe(false);
    });

    it("keeps select-all ticked when the app rejects a press from ticked", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "reject", initial: ["a", "b", "d"] } });
        expect(mixed(all())).toEqual({ checked: true, indeterminate: false });
        await user.click(all());
        expect(calls()).toBe("1");
        await settle();
        expect(mixed(all())).toEqual({ checked: true, indeterminate: false });
        expect(row("Dan").checked).toBe(true);
    });
});

describe("an app that takes only some of a change", () => {
    it("select-all shows what the app took: mixed, not ticked", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "some" } });
        await user.click(all());
        expect(calls()).toBe("1");
        expect(held()).toBe("a,b");
        await settle();
        expect(mixed(all())).toEqual({ checked: false, indeterminate: true });
        expect(row("Ada").checked).toBe(true);
        expect(row("Dan").checked).toBe(false);
    });
});

describe("an app that answers later", () => {
    it("a row ends selected once the app says so, and shows the app's state until then", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "later" } });
        await user.click(row("Ada"));
        expect(calls()).toBe("1");
        expect(held(), "the app has not answered yet").toBe("");
        // Until it answers the box shows what the app holds.
        await waitFor(() => expect(row("Ada").checked).toBe(false));
        await waitFor(() => expect(held()).toBe("a"));
        await waitFor(() => expect(row("Ada").checked).toBe(true));
        expect(mixed(all())).toEqual({ checked: false, indeterminate: true });
    });

    it("select-all ends ticked once the app says so, and a row can then be cleared later too", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { mode: "later" } });
        await user.click(all());
        expect(calls()).toBe("1");
        await waitFor(() => expect(held()).toBe("a,b,d"));
        await waitFor(() => expect(mixed(all())).toEqual({ checked: true, indeterminate: false }));
        expect(row("Bo").checked).toBe(true);

        await user.click(row("Bo"));
        expect(calls()).toBe("2");
        await waitFor(() => expect(held()).toBe("a,d"));
        await waitFor(() => expect(row("Bo").checked).toBe(false));
        expect(mixed(all())).toEqual({ checked: false, indeterminate: true });
    });
});

describe("a form reset around the table", () => {
    it("leaves the boxes showing what the app holds: reset is not a change of the selection", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { inForm: true, initial: ["a"] } });
        expect(row("Ada").checked).toBe(true);
        expect(mixed(all())).toEqual({ checked: false, indeterminate: true });

        await user.click(screen.getByTestId("reset"));
        await settle();
        expect(held(), "the app's selection is untouched").toBe("a");
        expect(row("Ada").checked).toBe(true);
        expect(row("Bo").checked).toBe(false);
        expect(mixed(all())).toEqual({ checked: false, indeterminate: true });
    });
});

describe("an accepted change", () => {
    it("is not undone: the box shows the app's new state, and the next change works from it", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        expect(row("Ada").checked).toBe(true);
        await user.click(all());
        expect(mixed(all())).toEqual({ checked: true, indeterminate: false });
        await user.click(all());
        expect(mixed(all())).toEqual({ checked: false, indeterminate: false });
        expect(row("Ada").checked).toBe(false);
        expect(held()).toBe("");
    });
});

/**
 * A reset button pressed with the reset left alone, cancelled before Svelte
 * looks (a capture listener on window) and cancelled after (a bubble listener
 * on window). jsdom renders on the client, so every box's default is "unchecked":
 * these cases hold rows the defaults do not, which is what a missed resync needs.
 * The opposite case (held none, defaults ticked) cannot happen on a hydrated page, where Svelte
 * has removed the `checked` attribute; here, as in playwright/table-selection.spec.ts, the test
 * ticks and unticks two boxes (so their checkedness is dirty) and then sets their default itself.
 */
describe("a reset button pressed, cancelled or not", () => {
    type User = ReturnType<typeof userEvent.setup>;
    const STATES = [
        { label: "some rows held", press: async (user: User) => void (await user.click(row("Ada"))), held: "a", all: { checked: false, indeterminate: true }, defaultAda: false },
        { label: "all rows held", press: async (user: User) => void (await user.click(all())), held: "a,b,d", all: { checked: true, indeterminate: false }, defaultAda: false },
        {
            label: "no rows held, defaults ticked",
            async press(user: User) {
                for (const name of ["Ada", "Dan"]) {
                    await user.click(row(name));
                    await user.click(row(name));
                }
                row("Ada").defaultChecked = true;
                row("Dan").defaultChecked = true;
                expect(row("Ada").checked, "setup: still unticked").toBe(false);
            },
            held: "",
            all: { checked: false, indeterminate: false },
            defaultAda: true,
        },
    ];

    for (const cancel of ["none", "early", "late"] as const) {
        for (const initial of STATES) {
            it(`${cancel === "none" ? "left alone" : `cancelled ${cancel}`}: ${initial.label}`, async () => {
                const user = userEvent.setup();
                render(TableSelectionHarness, { props: { inForm: true } });
                await initial.press(user);
                expect(held(), "setup: the app holds the rows").toBe(initial.held);
                expect(row("Ada").defaultChecked, "setup: the box's default").toBe(initial.defaultAda);
                expect(row("Ada").checked, "setup: and it differs from what the app holds").not.toBe(initial.defaultAda);
                const calls = calls_();

                const log = { seen: 0, prevented: null as boolean | null };
                if (cancel === "early") window.addEventListener("reset", (event) => event.preventDefault(), { capture: true, once: true });
                if (cancel === "late") window.addEventListener("reset", (event) => event.preventDefault(), { once: true });
                window.addEventListener(
                    "reset",
                    (event) => {
                        log.seen += 1;
                        log.prevented = event.defaultPrevented;
                    },
                    { once: true },
                );
                await user.click(screen.getByTestId("reset"));
                await settle();

                expect(log, "the reset was sent, and cancelled as planned").toEqual({ seen: 1, prevented: cancel !== "none" });
                expect(held(), "a reset is not a change of the selection").toBe(initial.held);
                expect(calls_(), "no change callback ran").toBe(calls);
                for (const [name, id] of [["Ada", "a"], ["Bo", "b"], ["Dan", "d"]] as const) {
                    expect(row(name).checked, `${name}`).toBe(initial.held.split(",").includes(id));
                }
                expect(mixed(all())).toEqual(initial.all);

                // Still working: the app hears the next press.
                await user.click(row("Dan"));
                expect(calls_()).toBe(String(Number(calls) + 1));
            });
        }
    }
});

const calls_ = () => screen.getByTestId("calls").textContent!;
