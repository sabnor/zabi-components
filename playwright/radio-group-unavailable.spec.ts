import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";

/** An unavailable option of RadioGroup: what a real browser does with a press, Space, Tab and hydration. */

const LAB = "/chaos-lab/radio-unavailable";

for (const kind of ["list", "tile"]) {
    test(`${kind}: a press and Space choose nothing, and the earlier choice stays`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const group = page.getByTestId(kind);
        const [post, courier, , collect] = await group.getByRole("radio").all();
        const unchanged = async () => {
            await expect(post).toBeChecked();
            await expect(courier).not.toBeChecked();
            await expect(group.locator("output")).toHaveText("post");
        };
        await group.getByText("Courier").click({ force: true });
        await unchanged();
        await courier.dispatchEvent("click");
        await unchanged();

        await post.focus();
        await page.keyboard.press("ArrowDown");
        await expect(courier).toBeFocused();
        await expect(courier).toHaveAccessibleDescription("Not on a Sunday");
        await unchanged();
        await page.keyboard.press("Space");
        await unchanged();
        await expect(courier).toBeFocused();

        await page.keyboard.press("ArrowDown");
        await expect(collect).toBeFocused();
        await expect(collect).toBeChecked();
        await expect(group.locator("output")).toHaveText("collect");
    });

    test(`${kind}: Tab leaves the group from the option, and comes back to the choice`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const radios = page.getByTestId(kind).getByRole("radio");
        await radios.first().focus();
        await page.keyboard.press("ArrowDown");
        await expect(radios.nth(1)).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(kind === "list" ? page.getByTestId("tile").getByRole("radio").first() : page.getByRole("button", { name: "After" })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(radios.first()).toBeFocused();
    });

    test(`${kind}: the group is one Tab stop from the option, whichever side the choice is on`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const radios = page.getByTestId(kind).getByRole("radio");
        const inGroup = () => page.getByTestId(kind).evaluate((el) => el.contains(document.activeElement));
        // The choice is before it: Shift+Tab leaves.
        await radios.first().focus();
        await page.keyboard.press("ArrowDown");
        await expect(radios.nth(1)).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        expect(await inGroup()).toBe(false);
        await page.keyboard.press("Tab");
        await expect(radios.first()).toBeFocused();
        // The choice is after it: Tab leaves.
        await page.keyboard.press("ArrowUp");
        await expect(radios.nth(3)).toBeChecked();
        await page.keyboard.press("ArrowUp");
        await expect(radios.nth(1)).toBeFocused();
        await page.keyboard.press("Tab");
        expect(await inGroup()).toBe(false);
        await page.keyboard.press("Shift+Tab");
        await expect(radios.nth(3)).toBeFocused();
    });

    test(`${kind}: hover changes nothing, and the reason is not dimmed`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const row = page.getByTestId(kind).locator("label").nth(1);
        const look = () => row.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el.querySelector("input")!.parentElement!).borderColor]);
        const rest = await look();
        await row.hover();
        await page.waitForTimeout(400);
        expect(await look()).toEqual(rest);
        const opacity = (text: string) => row.getByText(text, { exact: true }).evaluate((el) => getComputedStyle(el).opacity);
        expect([await opacity("Courier"), await opacity("Not on a Sunday")]).toEqual(["0.5", "1"]);
    });
}

test("picked before the page hydrated, it is not taken as the choice", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto(LAB, { waitUntil: "commit" });
    const group = page.getByTestId("list");
    await group.getByText("Courier").click({ force: true });
    await expect(group.getByRole("radio").nth(1)).toBeChecked();
    await release();
    await waitForHydration(page);
    await expect(group.getByRole("radio").first()).toBeChecked();
    await expect(group.getByRole("radio").nth(1)).not.toBeChecked();
    await expect(group.locator("output")).toHaveText("post");
});

test.describe("one Tab stop, in and out both ways", () => {
    // One letter for each option: free, unavailable, disabled. `chosen` and `focused` are places in it.
    type State = { kinds: string; chosen: number | undefined };
    const KINDS = ["f", "u", "d"].flatMap((a) => ["f", "u", "d"].flatMap((b) => ["f", "u", "d"].map((c) => a + b + c)));
    const CHOSEN = [undefined, 0, 1, 2];
    const STATES: State[] = KINDS.flatMap((kinds) => CHOSEN.map((chosen) => ({ kinds, chosen })));

    /**
     * What the first two options are. Together the parts are all the states,
     * and a test for each part lets them run side by side: in one test they
     * outlast its time on a busy computer.
     */
    const PARTS = [...new Set(KINDS.map((kinds) => kinds.slice(0, 2)))];

    const set = (page: Page, { kinds, chosen }: State) =>
        page.evaluate(
            async ([letters, value]) => {
                const options = [...letters].map((kind, i) => ({ value: `${i}`, label: `Option ${i}`, unavailable: kind === "u", disabled: kind === "d" }));
                window.dispatchEvent(new CustomEvent("lab", { detail: { options, value } }));
                await new Promise((resolve) => setTimeout(resolve));
            },
            [kinds, chosen?.toString()] as const,
        );
    const focus = (page: Page, target: string) => page.evaluate((selector) => document.querySelector<HTMLElement>(selector)!.focus(), target);
    const radio = (place: number) => `[data-testid=any] input[value="${place}"]`;
    const press = async (page: Page, key: string) => {
        await page.keyboard.press(key);
        return page.evaluate(() => {
            const el = document.activeElement as HTMLInputElement;
            return el.id === "in" || el.id === "out" ? el.id : el.value;
        });
    };
    /** The chosen option if it can have focus, else the first that can. */
    const stop = ({ kinds, chosen }: State) =>
        chosen !== undefined && kinds[chosen] !== "d" ? chosen : [...kinds].findIndex((kind) => kind !== "d");

    async function check(page: Page, state: State, wrong: string[], how: string) {
        const at = stop(state);
        const walk = async (from: string, key: string) => {
            await focus(page, from);
            const seen = [await press(page, key)];
            if (at !== -1) seen.push(await press(page, key));
            return seen.join(" ");
        };
        const wanted = at === -1 ? ["out", "in"] : [`${at} out`, `${at} in`];
        const got = [await walk("#in", "Tab"), await walk("#out", "Shift+Tab")];
        if (got.join() !== wanted.join()) wrong.push(`${state.kinds} chosen ${state.chosen}, ${how}: ${got} instead of ${wanted}`);
    }
    const places = (kinds: string) => [0, 1, 2].filter((place) => kinds[place] !== "d");

    test.beforeEach(async ({ page }) => {
        test.setTimeout(240_000);
        await gotoHydrated(page, LAB);
    });

    for (const part of PARTS) {
        test(`${part}?: after focus was on any option, and left by Tab`, async ({ page }) => {
            const wrong: string[] = [];
            for (const state of STATES.filter(({ kinds }) => kinds.startsWith(part))) {
                await set(page, state);
                await check(page, state, wrong, "fresh");
                for (const place of places(state.kinds)) {
                    for (const [key, side] of [["Tab", "out"], ["Shift+Tab", "in"]]) {
                        await set(page, state);
                        await focus(page, radio(place));
                        const left = await press(page, key);
                        // Focus put by script on a free option that is not chosen is no state the keyboard reaches.
                        const reached = state.kinds[place] === "u" || place === stop(state);
                        if (reached && left !== side) wrong.push(`${state.kinds} chosen ${state.chosen}: ${key} from ${place} went to ${left}`);
                        await check(page, state, wrong, `after ${key} from ${place}`);
                    }
                }
            }
            expect(wrong).toEqual([]);
        });

        // A disabled first option is left out of what was there before; it is in what comes after.
        if (!part.startsWith("d")) test(`${part}?: after the options or the choice changed while focus was elsewhere, or on the option`, async ({ page }) => {
            const wrong: string[] = [];
            for (const before of STATES.filter(({ kinds }) => kinds.startsWith(part))) {
                for (const place of places(before.kinds)) {
                    const swap = (kind: string) => before.kinds.slice(0, place) + kind + before.kinds.slice(place + 1);
                    const after: State[] = [
                        { ...before, chosen: undefined },
                        { ...before, chosen: 2 },
                        { ...before, kinds: swap("d") },
                        { kinds: swap("d"), chosen: undefined },
                        { ...before, kinds: swap(before.kinds[place] === "u" ? "f" : "u") },
                    ];
                    for (const [index, state] of after.entries()) {
                        await set(page, before);
                        await focus(page, radio(place));
                        if (index % 2 === place % 2) await focus(page, "#in");
                        await set(page, state);
                        await check(page, state, wrong, `was ${before.kinds} chosen ${before.chosen} with focus on ${place}`);
                    }
                }
            }
            expect(wrong).toEqual([]);
        });
    }
});

test.describe("on a touch screen", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("the lifted radio of an unavailable option stays under a later bar, and over its own text", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const radio = page.getByTestId("list").getByRole("radio", { name: "Courier" });
        await radio.scrollIntoViewIfNeeded();
        const read = await radio.evaluate((input) => {
            const area = input.getBoundingClientRect();
            const x = area.left + area.width / 2;
            const y = area.top + area.height / 2;
            // 2px inside the end of the 44px area: over the label.
            const overText = document.elementFromPoint(area.right - 2, y) === input;
            const bar = document.createElement("div");
            bar.style.cssText = `position: fixed; inset-inline: 0; top: ${area.top}px; height: ${area.height}px; z-index: 1`;
            document.body.append(bar);
            const barOnTop = document.elementFromPoint(x, y) === bar;
            bar.remove();
            return { size: Math.round(area.width), overText, barOnTop };
        });
        expect(read).toEqual({ size: 44, overText: true, barOnTop: true });
    });
});

test("a required group whose chosen option is disabled: in the Tab order, valid, and one choice after a new one", async ({ page }) => {
    // Safari lets Tab in at the checked radio alone, and a disabled one cannot have focus.
    await gotoHydrated(page, LAB);
    const form = page.getByTestId("stuck");
    const facts = () =>
        form.evaluate((element: HTMLFormElement) => ({
            valid: element.checkValidity(),
            sent: [...new FormData(element)].map(([name, value]) => `${name}=${value}`),
            checked: [...element.querySelectorAll<HTMLInputElement>("input:checked")].map((input) => input.value),
        }));
    expect(await facts()).toEqual({ valid: true, sent: [], checked: ["old", "old", "old", "old"] });
    for (const [before, name] of [["#stuck-in", "radio-plan"], ["#stuck-between", "segment-plan"], ["#stuck-chips", "chip-plan"], ["#stuck-loose", "loose-plan"]]) {
        await page.locator(before).focus();
        await page.keyboard.press("Tab");
        const small = form.locator(`input[value="small"][name="${name}"]`);
        await expect(small).toBeFocused();
        await page.keyboard.press("Space");
        await expect(small).toBeChecked();
    }
    expect(await facts()).toEqual({ valid: true, sent: ["radio-plan=small", "segment-plan=small", "chip-plan=small", "loose-plan=small"], checked: ["small", "small", "small", "small"] });
    for (const name of ["radio-plan", "segment-plan", "chip-plan", "loose-plan"]) {
        await expect(form.locator(`input[name="${name}"]`), "Every radio is back in its group").toHaveCount(3);
        await expect(form.locator(`input[name="${name}"][required]`), "And as required as it was").toHaveCount(3);
    }
});

test("a segment that is disabled while it has focus: Tab still reaches the others", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const group = page.getByTestId("segments");
    for (const [from, key] of [["#segments-in", "Tab"], ["#segments-out", "Shift+Tab"]]) {
        await page.evaluate(() => window.dispatchEvent(new CustomEvent("lab-segments", { detail: false })));
        const one = group.getByRole("radio", { name: "One" });
        await expect(one).toBeEnabled();
        await one.focus();
        await page.evaluate(() => window.dispatchEvent(new CustomEvent("lab-segments", { detail: true })));
        await expect(one).toBeDisabled();
        await page.locator(from).focus();
        await page.keyboard.press(key);
        await expect(group.getByRole("radio", { name: "Two" }), key).toBeFocused();
    }
});

test.describe("options that are disabled in place, in the four components with radios", () => {
    const KINDS = ["place-group", "place-segments", "place-chips", "place-loose"];
    const place = (page: Page, disabled: string[], value: string | undefined) =>
        page.evaluate(
            async (detail) => {
                window.dispatchEvent(new CustomEvent("lab-place", { detail }));
                await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            },
            { disabled: ["one", "two", "three"].map((one) => disabled.includes(one)), value },
        );
    /** Where Tab from before the group, and Shift+Tab from after it, end up: the value of a radio, or the id of a button. */
    const reached = async (page: Page, kind: string) => {
        const after = KINDS[KINDS.indexOf(kind) + 1] ?? "place-end";
        const seen: string[] = [];
        for (const [from, key] of [[kind, "Tab"], [after, "Shift+Tab"]]) {
            await page.locator(`#${from}`).focus();
            await page.keyboard.press(key);
            seen.push(await page.evaluate(() => (document.activeElement as HTMLInputElement).value || document.activeElement!.id));
        }
        return seen;
    };

    for (const kind of KINDS) {
        test(kind, async ({ page }) => {
            await gotoHydrated(page, LAB);
            const radio = (value: string) => page.locator(`#${kind} ~ * input[type="radio"][value="${value}"], #${kind} ~ input[value="${value}"]`).first();
            const free = async (disabled: string[], value: string | undefined, how: string) => {
                await place(page, disabled, value);
                for (const end of await reached(page, kind)) {
                    expect(["one", "two", "three"].filter((one) => !disabled.includes(one)), how).toContain(end);
                }
            };
            await free([], "two", "nothing disabled");
            await free(["two"], "two", "the chosen one, which had focus before");
            await free([], "two", "free again");
            await radio("two").focus();
            await free(["two"], "two", "the chosen one, while it has focus");
            await free([], "two", "free again");
            await free(["one", "two"], "two", "and the one before it");
            await free([], "one", "free again, with another choice");
            await radio("one").focus();
            await free(["one"], "two", "one that had focus, as the choice moves on");
            await free(["one", "two"], "two", "then the new choice too");
            await free([], "two", "free again");
            await radio("two").focus();
            await free([], undefined, "the choice is taken away while it has focus");
            await free(["two"], undefined, "and it is disabled");
        });
    }
});

test("a required option added while the disabled one is chosen: the group stays valid, and is required again after", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const form = page.getByTestId("stuck");
    const valid = () => form.evaluate((element: HTMLFormElement) => element.checkValidity());
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("lab-more")));
    await expect(form.locator('input[value="more"]')).toHaveCount(2);
    expect(await valid()).toBe(true);
    for (const name of ["chip-plan", "loose-plan"]) {
        await form.locator(`input[name="${name}"][value="small"]`).focus();
        await page.keyboard.press("Space");
        await expect(form.locator(`input[name="${name}"][required]`)).toHaveCount(4);
    }
    expect(await valid()).toBe(true);
});
