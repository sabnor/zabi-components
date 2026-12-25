import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * Floating panels open in the browser's top layer (src/components/util/float.ts).
 *
 * The page is src/routes/chaos-lab/float-layer. Each component sits in a trap:
 * a box with a running transform animation (so a stacking context) and
 * `overflow: hidden`, followed by a solid sibling later in the page. A panel
 * positioned in the page's flow, as they all were, is cut off by the box and
 * painted under the sibling. Here each panel has to be on screen, the topmost
 * thing at points all over it (`elementFromPoint`), and placed against its
 * trigger: below it, and above it when the trigger is near the bottom of the
 * screen. The same again inside a Modal.
 */

test.use({ locale: "en-US", viewport: { width: 1024, height: 800 } });

interface Case {
    /** The trap's test id. */
    id: string;
    /** Opens the panel and returns it, with the element it hangs from. */
    open: (trap: Locator) => Promise<{ panel: Locator; anchor: Locator }>;
    /** Opens on either side; false for a panel that always opens below. */
    flips: boolean;
    /** The panel starts at the anchor's left edge (else its right edge, or only somewhere along it). */
    align: "start" | "end" | "any";
}

const dropdown: Case["open"] = async (trap) => {
    const anchor = trap.getByRole("button", { name: "Actions" });
    await anchor.click();
    return { panel: trap.locator("[data-resolved-placement]"), anchor };
};

const select: Case["open"] = async (trap) => {
    const anchor = trap.getByRole("combobox");
    await anchor.click();
    return { panel: trap.locator("[data-resolved-placement]"), anchor };
};

const combobox: Case["open"] = async (trap) => {
    const anchor = trap.getByRole("combobox");
    await anchor.click();
    await anchor.pressSequentially("o");
    return { panel: trap.locator("[data-combobox-popup]"), anchor };
};

const multi: Case["open"] = async (trap) => {
    await trap.getByRole("combobox").click();
    return { panel: trap.locator("[data-multi-select-popup]"), anchor: trap.locator("[data-multi-select-box]") };
};

const color: Case["open"] = async (trap) => {
    const anchor = trap.locator("[data-color-picker-open]");
    await anchor.click();
    return { panel: trap.getByRole("dialog"), anchor };
};

const nav: Case["open"] = async (trap) => {
    const anchor = trap.getByRole("button", { name: "Teams" });
    await anchor.click();
    return { panel: trap.locator("[data-navigation-menu-content]"), anchor };
};

const tooltip: Case["open"] = async (trap) => {
    const anchor = trap.getByRole("button", { name: "Hover me" });
    await anchor.hover();
    const panel = trap.getByRole("tooltip");
    await expect(panel).toHaveAttribute("data-visible", "true");
    // The bubble grows from 95% as it fades in: measured once that is over.
    await panel.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
    return { panel, anchor };
};

const CASES: Case[] = [
    { id: "dropdown", open: dropdown, flips: true, align: "start" },
    { id: "select", open: select, flips: true, align: "start" },
    { id: "combobox", open: combobox, flips: true, align: "start" },
    { id: "multi", open: multi, flips: true, align: "start" },
    // 20rem wide from the right edge of a swatch 300px from the left: slid back on screen, so not lined up.
    { id: "color", open: color, flips: false, align: "any" },
    { id: "nav", open: nav, flips: false, align: "start" },
    // Centred on its trigger.
    { id: "tooltip", open: tooltip, flips: true, align: "any" },
];

const MODAL_CASES: Case[] = [
    { id: "modal-dropdown", open: dropdown, flips: true, align: "start" },
    { id: "modal-select", open: select, flips: true, align: "start" },
    { id: "modal-combobox", open: combobox, flips: true, align: "start" },
    { id: "modal-multi", open: multi, flips: true, align: "start" },
];

interface Seen {
    panel: { left: number; right: number; top: number; bottom: number; width: number; height: number };
    anchor: { left: number; right: number; top: number; bottom: number };
    onScreen: boolean;
    /** At each sample point: what is there, when it is not the panel. */
    covered: string[];
}

/** Where the panel and its anchor are, and whether the panel is the topmost thing all over. */
async function look(panel: Locator, anchor: Locator): Promise<Seen> {
    const anchorHandle = await anchor.elementHandle();
    return panel.evaluate((element, anchorElement) => {
        const box = element.getBoundingClientRect();
        const near = (anchorElement as Element).getBoundingClientRect();
        const middleX = box.left + box.width / 2;
        const middleY = box.top + box.height / 2;
        // The middles of the four edges, just inside, and the centre: clear of rounded corners.
        const points: [number, number][] = [
            [middleX, box.top + 4],
            [middleX, box.bottom - 4],
            [box.left + 4, middleY],
            [box.right - 4, middleY],
            [middleX, middleY],
        ];
        const covered = points.flatMap(([x, y]) => {
            const hit = document.elementFromPoint(x, y);
            if (hit && element.contains(hit)) return [];
            const name = hit
                ? `${hit.tagName.toLowerCase()}${hit.getAttribute("data-testid") ? `[${hit.getAttribute("data-testid")}]` : ""}`
                : "nothing";
            return [`${Math.round(x)},${Math.round(y)}: ${name}`];
        });
        const root = document.documentElement;
        return {
            panel: {
                left: box.left,
                right: box.right,
                top: box.top,
                bottom: box.bottom,
                width: box.width,
                height: box.height,
            },
            anchor: { left: near.left, right: near.right, top: near.top, bottom: near.bottom },
            onScreen:
                box.top >= 0 && box.left >= 0 && box.bottom <= root.clientHeight && box.right <= root.clientWidth,
            covered,
        };
    }, anchorHandle);
}

/** Below (or above) the anchor, a few px from it, and lined up with it. */
function expectAgainst(seen: Seen, side: "below" | "above", align: Case["align"]) {
    const { panel, anchor } = seen;
    if (side === "below") {
        const gap = panel.top - anchor.bottom;
        expect(gap, "The panel opens just under its trigger").toBeGreaterThanOrEqual(-1);
        expect(gap, "The panel opens just under its trigger").toBeLessThanOrEqual(16);
    } else {
        const gap = anchor.top - panel.bottom;
        expect(gap, "The panel opens just above its trigger").toBeGreaterThanOrEqual(-1);
        expect(gap, "The panel opens just above its trigger").toBeLessThanOrEqual(16);
    }
    if (align === "start") expect(Math.abs(panel.left - anchor.left)).toBeLessThanOrEqual(2);
    if (align === "end") expect(Math.abs(panel.right - anchor.right)).toBeLessThanOrEqual(2);
    // The panel is across from its trigger, not somewhere else on the screen.
    expect(panel.right).toBeGreaterThan(anchor.left);
    expect(panel.left).toBeLessThan(anchor.right);
}

/** Scrolls the page so the trap is near the top of the screen, under the site's sticky header: room below it. */
async function trapNearTop(trap: Locator) {
    await trap.evaluate((element) => {
        element.scrollIntoView({ block: "start" });
        window.scrollBy(0, -96);
    });
}

/** Scrolls the page so the trigger is 24px above the bottom of the screen: no room below it. */
async function triggerNearBottom(trap: Locator) {
    await trap.evaluate((element) => {
        const target =
            element.querySelector("[data-multi-select-box]") ??
            element.querySelector("[role=combobox]") ??
            element.querySelector("button");
        (target ?? element).scrollIntoView({ block: "end" });
        window.scrollBy(0, 24);
    });
}

async function settled(panel: Locator, anchor: Locator): Promise<Seen> {
    await expect(panel).toBeVisible();
    // The placement runs once more on the next frame (a resize, a scroll): wait for it to stop moving.
    await panel.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    let last = await look(panel, anchor);
    await expect
        .poll(async () => {
            const now = await look(panel, anchor);
            const still = now.panel.top === last.panel.top && now.panel.left === last.panel.left;
            last = now;
            return still;
        })
        .toBe(true);
    return last;
}

async function openPage(page: Page) {
    await gotoHydrated(page, "/chaos-lab/float-layer");
}

test.describe("floating panels escape a transformed, clipping box", () => {
    for (const item of CASES) {
        test(`${item.id}: on screen, on top of the next sibling, under its trigger`, async ({ page }) => {
            await openPage(page);
            const trap = page.getByTestId(`trap-${item.id}`);
            await trapNearTop(trap);
            const { panel, anchor } = await item.open(trap);
            const seen = await settled(panel, anchor);
            expect(seen.onScreen, `The panel is on screen: ${JSON.stringify(seen.panel)}`).toBe(true);
            expect(seen.covered, "Nothing covers the panel").toEqual([]);
            // It reaches out of the 120px box, which would otherwise cut it off.
            const trapBox = (await trap.boundingBox())!;
            expect(seen.panel.bottom).toBeGreaterThan(trapBox.y + trapBox.height);
            expectAgainst(seen, "below", item.align);
        });

        if (item.flips) {
            test(`${item.id}: near the bottom of the screen, it opens above its trigger`, async ({ page }) => {
                await openPage(page);
                const trap = page.getByTestId(`trap-${item.id}`);
                await triggerNearBottom(trap);
                const { panel, anchor } = await item.open(trap);
                const seen = await settled(panel, anchor);
                expect(seen.onScreen, `The panel is on screen: ${JSON.stringify(seen.panel)}`).toBe(true);
                expect(seen.covered, "Nothing covers the panel").toEqual([]);
                expectAgainst(seen, "above", item.align);
            });
        }
    }

    test("the panel follows its trigger when the page scrolls", async ({ page }) => {
        await openPage(page);
        const trap = page.getByTestId("trap-multi");
        await trapNearTop(trap);
        const { panel, anchor } = await multi(trap);
        const before = await settled(panel, anchor);
        await page.evaluate(() => window.scrollBy(0, 40));
        const after = await settled(panel, anchor);
        expect(after.anchor.top).toBeCloseTo(before.anchor.top - 40, 0);
        expectAgainst(after, "below", "start");
        expect(after.covered).toEqual([]);
    });
});

test.describe("floating panels in a Modal", () => {
    for (const item of MODAL_CASES) {
        test(`${item.id}: on top of the dialog and of the next sibling, under its trigger`, async ({ page }) => {
            await openPage(page);
            await page.getByTestId("open-modal").click();
            const dialog = page.getByRole("dialog", { name: "Panels in a dialog" });
            await expect(dialog).toBeVisible();
            const trap = page.getByTestId(`trap-${item.id}`);
            await trap.evaluate((element) => element.scrollIntoView({ block: "start" }));
            const { panel, anchor } = await item.open(trap);
            const seen = await settled(panel, anchor);
            expect(seen.covered, "Nothing covers the panel").toEqual([]);
            expect(seen.onScreen).toBe(true);
            // Below, or above when the dialog put the trigger low on the screen.
            const side = seen.panel.top >= seen.anchor.bottom - 1 ? "below" : "above";
            expectAgainst(seen, side, item.align);
            // Still part of the dialog: a press on an option is not a press outside it.
            await panel.locator("[role=option], [role=menuitem]").first().click();
            await expect(dialog).toBeVisible();
        });
    }
});

test("the panel follows its trigger when content above it moves it, with no scroll", async ({ page }) => {
    await openPage(page);
    const trap = page.getByTestId("trap-dropdown");
    await trapNearTop(trap);
    const { panel, anchor } = await dropdown(trap);
    const before = await settled(panel, anchor);
    // A banner appears above: the trigger moves, nothing scrolls or resizes.
    await trap.evaluate((element) => {
        const banner = document.createElement("div");
        banner.style.height = "48px";
        banner.setAttribute("data-testid", "banner");
        element.before(banner);
    });
    await expect.poll(async () => (await look(panel, anchor)).anchor.top).toBeCloseTo(before.anchor.top + 48, 0);
    const after = await settled(panel, anchor);
    expectAgainst(after, "below", "start");
    expect(after.covered).toEqual([]);
});

test.describe("without the Popover API", () => {
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(() => {
            delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
        });
    });

    test("panels stay in the page's flow, positioned as before", async ({ page }) => {
        await gotoHydrated(page, "/chaos-lab/dropdown");
        const host = page.getByTestId("lab-in-scroller");
        const trigger = host.getByRole("button").first();
        await trigger.scrollIntoViewIfNeeded();
        await trigger.click();
        const panel = host.getByRole("menu").locator("xpath=..");
        await expect(panel).toBeVisible();
        // Not lifted: the old way out of a scrolling box, `position: fixed`.
        await expect(panel.locator("xpath=..")).toHaveAttribute("data-float-layer", "");
        await expect(panel.locator("xpath=..")).not.toHaveAttribute("popover");
        expect(await panel.evaluate((element) => getComputedStyle(element).position)).toBe("fixed");
    });
});

/**
 * Toasts and overlays are lifted too (util/float.ts `liftOverlay`): the top
 * layer is in the order things were shown, so a toast or an overlay shown
 * after a panel is above it, and a panel opened inside an overlay is above
 * that overlay.
 */
test.describe("toasts and overlays stack with the panels", () => {
    /** What is at the centre of `locator`: the element itself, or an overlay. */
    async function hitAt(locator: Locator) {
        return locator.evaluate((element) => {
            const box = element.getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return {
                own: !!hit && (element === hit || element.contains(hit)),
                inOverlay: !!hit?.closest("[data-overlay-depth]"),
            };
        });
    }

    const scriptClick = (page: Page, id: string) =>
        page.getByTestId(id).evaluate((element) => (element as HTMLButtonElement).click());

    test("a toast shown while a MultiSelect list is open is topmost and can be pressed", async ({ page }) => {
        await page.setViewportSize({ width: 420, height: 620 });
        await openPage(page);
        const trap = page.getByTestId("trap-multi");
        // The box ends 330px down: the list hangs over the bottom of the screen, where the toasts are.
        await trap.evaluate((element) => {
            const box = element.querySelector("[data-multi-select-box]")!;
            box.scrollIntoView({ block: "start" });
            window.scrollBy(0, -(330 - box.getBoundingClientRect().height));
        });
        await trap.getByRole("combobox").click();
        const list = trap.locator("[data-multi-select-popup]");
        await expect(list).toBeVisible();

        await scriptClick(page, "push-toast");
        const undo = page.getByRole("button", { name: "Undo" });
        await expect(undo).toBeVisible();
        // The list is still open, and lies over the toast's button: the case reported.
        await expect(list).toBeVisible();
        const listBox = (await list.boundingBox())!;
        const undoBox = (await undo.boundingBox())!;
        expect(undoBox.y + undoBox.height / 2).toBeGreaterThan(listBox.y);
        expect(undoBox.y + undoBox.height / 2).toBeLessThan(listBox.y + listBox.height);

        await expect.poll(async () => (await hitAt(undo)).own).toBe(true);
        await page.mouse.click(undoBox.x + undoBox.width / 2, undoBox.y + undoBox.height / 2);
        await expect(page.getByTestId("undone")).toHaveText("1");
    });

    for (const overlay of ["modal", "drawer", "sheet"]) {
        test(`a ${overlay} opened while a Dropdown is open is above it`, async ({ page }) => {
            await openPage(page);
            const stack = page.getByTestId("stack");
            await stack.evaluate((element) => {
                element.scrollIntoView({ block: "start" });
                window.scrollBy(0, -96);
            });
            await stack.getByRole("button", { name: "Actions" }).click();
            const panel = stack.locator("[data-resolved-placement]");
            await expect(panel).toBeVisible();
            await expect.poll(async () => (await hitAt(panel)).own).toBe(true);

            await scriptClick(page, `open-stack-${overlay}`);
            await expect(page.getByTestId(`stack-${overlay}-body`)).toBeVisible();
            // The menu is still open, under the overlay's backdrop or panel.
            await expect(panel).toBeAttached();
            await expect
                .poll(async () => {
                    const hit = await hitAt(panel);
                    return !hit.own && hit.inOverlay;
                })
                .toBe(true);
        });
    }

    for (const { overlay, id } of [
        { overlay: "Drawer", id: "drawer" },
        { overlay: "BottomSheet", id: "sheet" },
    ]) {
        test(`a Dropdown opened inside a ${overlay} is above it`, async ({ page }) => {
            await openPage(page);
            await scriptClick(page, `open-menu-${id}`);
            const host = page.getByTestId(`${id}-menu`);
            await expect(host).toBeVisible();
            const anchor = host.getByRole("button", { name: "Actions" });
            await anchor.click();
            const panel = host.locator("[data-resolved-placement]");
            const seen = await settled(panel, anchor);
            expect(seen.covered, "Nothing covers the menu").toEqual([]);
            expect(seen.onScreen).toBe(true);
            expectAgainst(seen, seen.panel.top >= seen.anchor.bottom - 1 ? "below" : "above", "start");
            // Choosing closes the menu, not the overlay around it.
            await panel.getByRole("menuitem").first().click();
            await expect(panel).toHaveCount(0);
            await expect(host).toBeVisible();
        });
    }
});

// Chromium only (the suite's one browser): WebKit and Firefox are not checked here.
test("raising the toasts above a new layer keeps focus and the toasts already shown", async ({ page }) => {
    await openPage(page);
    const click = (id: string) => page.getByTestId(id).evaluate((element) => (element as HTMLButtonElement).click());
    const toasts = page.locator("[data-toast-id]");

    await click("push-toast");
    await expect(toasts).toHaveCount(1);
    await toasts
        .first()
        .evaluate((element) => Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished)));
    // Marked, to tell afterwards that it is the same element and was not rendered again.
    await toasts.first().evaluate((element) => ((element as HTMLElement & { __mark?: boolean }).__mark = true));
    const undo = toasts.first().getByRole("button", { name: "Undo" });
    await undo.focus();

    // A menu opens (by script, so focus stays on the toast): the toaster is shown again above it.
    await page
        .getByTestId("stack")
        .getByRole("button", { name: "Actions" })
        .evaluate((element) => (element as HTMLButtonElement).click());
    await expect(page.getByTestId("stack").locator("[data-resolved-placement]")).toBeVisible();
    // A second toast is added: the toaster is shown again once more.
    await click("push-toast");
    await expect(toasts).toHaveCount(2);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    await expect(undo).toBeFocused();
    expect(
        await toasts.first().evaluate((element) => !!(element as HTMLElement & { __mark?: boolean }).__mark),
        "The toast already shown is the same element",
    ).toBe(true);
    const region = page.locator("[data-zabi-toaster]");
    expect(await region.evaluate((element) => element.matches(":popover-open"))).toBe(true);
    // And it is above the menu opened after it.
    expect(
        await undo.evaluate((element) => {
            const box = element.getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return !!hit && element.contains(hit);
        }),
    ).toBe(true);
});
