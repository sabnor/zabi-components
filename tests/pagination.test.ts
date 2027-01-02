import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Pagination from "../src/components/molecules/Pagination.svelte";
import PaginationHarness from "./fixtures/PaginationHarness.svelte";

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const nav = () => screen.getByRole("navigation");
const list = () => within(nav()).getByRole("list");
/** The visible text of every control in the row, in order: the numbers, Previous and Next. */
const controls = () => [...nav().querySelectorAll<HTMLElement>("button, a")];
const pageNumbers = () =>
    controls()
        .filter((control) => control.hasAttribute("data-page"))
        .map((control) => Number(control.getAttribute("data-page")));
/** The gaps of the full row. The ones only the shorter row of a phone has are hidden by CSS, which jsdom does not apply. */
const gaps = () =>
    [...nav().querySelectorAll("[data-pagination-gap]")].filter((gap) => !gap.classList.contains("hidden"));
const bound = () => screen.getByTestId("bound").textContent;
const previous = () => screen.getByRole("button", { name: "Previous" });
const next = () => screen.getByRole("button", { name: "Next" });
const page = (n: number) => nav().querySelector<HTMLElement>(`[data-page="${n}"]`)!;
const status = () => document.querySelector("[data-pagination-status]")!;

describe("Pagination", () => {
    it("is a navigation landmark with a named list, and the current page says so", () => {
        render(PaginationHarness, { initial: 5, pageCount: 10 });
        expect(nav().getAttribute("aria-label")).toBe("Pagination");
        expect(nav().className).toContain("from-the-app");
        expect(nav().getAttribute("data-testid")).toBe("pagination");
        expect(list().tagName).toBe("UL");
        expect(pageNumbers()).toEqual([1, 4, 5, 6, 10]);
        const current = nav().querySelectorAll('[aria-current="page"]');
        expect(current).toHaveLength(1);
        expect(current[0]).toBe(page(5));
        expect(page(5).getAttribute("aria-label")).toBe("Page 5");
        expect(page(5).textContent!.trim()).toBe("5");
    });

    it("takes its landmark name from `label`, or leaves it to aria-labelledby", () => {
        render(Pagination, { props: { pageCount: 5, label: "Orders pages" } });
        expect(nav().getAttribute("aria-label")).toBe("Orders pages");
        cleanup();
        render(Pagination, { props: { pageCount: 5, "aria-labelledby": "heading" } });
        expect(nav().hasAttribute("aria-label")).toBe(false);
        expect(nav().getAttribute("aria-labelledby")).toBe("heading");
    });

    it("has named Previous and Next, and gaps that are not focusable or read", () => {
        render(PaginationHarness, { initial: 10, pageCount: 20 });
        expect(previous()).toBeTruthy();
        expect(next()).toBeTruthy();
        expect(gaps()).toHaveLength(2);
        for (const gap of gaps()) {
            expect(gap.getAttribute("aria-hidden")).toBe("true");
            expect(gap.querySelector("button, a, [tabindex]")).toBeNull();
        }
        // Everything focusable in the row is a control: Previous, Next and the pages.
        expect(controls()).toHaveLength(2 + pageNumbers().length);
    });

    it("renders nothing for 0 or 1 pages, and for a total that is not a number", () => {
        for (const pageCount of [0, 1, -3, NaN, Infinity]) {
            const view = render(Pagination, { props: { pageCount, page: 1 } });
            expect(screen.queryByRole("navigation"), String(pageCount)).toBeNull();
            view.unmount();
        }
    });

    it("renders two pages", () => {
        render(PaginationHarness, { initial: 1, pageCount: 2 });
        expect(pageNumbers()).toEqual([1, 2]);
        expect(gaps()).toHaveLength(0);
    });

    it("shows an out-of-range page as the nearest one and leaves the bound value alone", () => {
        render(PaginationHarness, { initial: 99, pageCount: 10 });
        expect(page(10).getAttribute("aria-current")).toBe("page");
        expect(bound()).toBe("99");
        expect(next().hasAttribute("disabled")).toBe(true);
        cleanup();
        render(PaginationHarness, { initial: -4, pageCount: 10 });
        expect(page(1).getAttribute("aria-current")).toBe("page");
        expect(previous().hasAttribute("disabled")).toBe(true);
        expect(bound()).toBe("-4");
    });

    it("does not throw for a very large total, and the row stays short", () => {
        render(PaginationHarness, { initial: 5_000_000, pageCount: 1e15 });
        expect(pageNumbers()).toEqual([1, 4_999_999, 5_000_000, 5_000_001, 1e15]);
        expect(gaps()).toHaveLength(2);
    });

    it("shows the page instead of a gap that would hide a single one", () => {
        render(PaginationHarness, { initial: 4, pageCount: 20 });
        expect(pageNumbers()).toEqual([1, 2, 3, 4, 5, 20]);
        expect(gaps()).toHaveLength(1);
    });

    it("takes siblings", () => {
        render(PaginationHarness, { initial: 50, pageCount: 100, siblings: 2 });
        expect(pageNumbers()).toEqual([1, 48, 49, 50, 51, 52, 100]);
    });

    describe("as buttons", () => {
        it("goes to the page pressed: bound, and called once", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 5, pageCount: 10, onpagechange });
            expect(controls().every((control) => control.tagName === "BUTTON")).toBe(true);
            await userEvent.click(page(6));
            expect(bound()).toBe("6");
            expect(onpagechange).toHaveBeenCalledTimes(1);
            expect(onpagechange).toHaveBeenCalledWith(6);
            expect(page(6).getAttribute("aria-current")).toBe("page");
        });

        it("steps with Previous and Next", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 5, pageCount: 10, onpagechange });
            await userEvent.click(next());
            await userEvent.click(next());
            await userEvent.click(previous());
            expect(onpagechange.mock.calls.map(([n]) => n)).toEqual([6, 7, 6]);
            expect(bound()).toBe("6");
        });

        it("does nothing for a press on the current page", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 5, pageCount: 10, onpagechange });
            await userEvent.click(page(5));
            expect(onpagechange).not.toHaveBeenCalled();
        });

        it("steps from the page that is shown when the bound one is out of range", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 99, pageCount: 10, onpagechange });
            await userEvent.click(previous());
            expect(onpagechange).toHaveBeenCalledWith(9);
        });

        it("follows the page set from outside", async () => {
            render(PaginationHarness, { initial: 5, pageCount: 10 });
            await userEvent.click(screen.getByRole("button", { name: "First" }));
            expect(page(1).getAttribute("aria-current")).toBe("page");
            await userEvent.click(screen.getByRole("button", { name: "Far" }));
            expect(page(10).getAttribute("aria-current")).toBe("page");
        });

        it("disables Previous on the first page and Next on the last", () => {
            render(PaginationHarness, { initial: 1, pageCount: 10 });
            expect(previous().hasAttribute("disabled")).toBe(true);
            expect(next().hasAttribute("disabled")).toBe(false);
            cleanup();
            render(PaginationHarness, { initial: 10, pageCount: 10 });
            expect(previous().hasAttribute("disabled")).toBe(false);
            expect(next().hasAttribute("disabled")).toBe(true);
        });
    });

    describe("as links", () => {
        const href = (n: number) => `/orders?page=${n}`;

        it("makes every control a link with the page's address", () => {
            render(PaginationHarness, { initial: 5, pageCount: 10, href });
            expect(controls().every((control) => control.tagName === "A")).toBe(true);
            expect(page(6).getAttribute("href")).toBe("/orders?page=6");
            expect(page(5).getAttribute("href")).toBe("/orders?page=5");
            expect(screen.getByRole("link", { name: "Previous" }).getAttribute("href")).toBe("/orders?page=4");
            expect(screen.getByRole("link", { name: "Next" }).getAttribute("href")).toBe("/orders?page=6");
            expect(page(5).getAttribute("aria-current")).toBe("page");
        });

        it("gives the unavailable end no address and no Tab stop", () => {
            render(PaginationHarness, { initial: 1, pageCount: 10, href });
            const first = screen.getByRole("link", { name: "Previous" });
            expect(first.hasAttribute("href")).toBe(false);
            expect(first.getAttribute("aria-disabled")).toBe("true");
            expect(first.getAttribute("tabindex")).toBeNull();
            expect(screen.getByRole("link", { name: "Next" }).hasAttribute("href")).toBe(true);
        });

        it("follows a plain click and tells the app, but a click with a modifier only follows", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 5, pageCount: 10, href, onpagechange });
            // jsdom does not navigate; what matters is that the click is not cancelled.
            const click = (init: MouseEventInit) => {
                const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init });
                page(6).dispatchEvent(event);
                return event;
            };
            expect(click({ metaKey: true }).defaultPrevented).toBe(false);
            expect(click({ ctrlKey: true }).defaultPrevented).toBe(false);
            expect(click({ shiftKey: true }).defaultPrevented).toBe(false);
            expect(click({ button: 1 }).defaultPrevented).toBe(false);
            expect(onpagechange).not.toHaveBeenCalled();
            expect(click({}).defaultPrevented).toBe(false);
            expect(onpagechange).toHaveBeenCalledWith(6);
        });
    });

    describe("focus at the two ends", () => {
        it("moves to the current page when Next is pressed into the last page", async () => {
            render(PaginationHarness, { initial: 9, pageCount: 10 });
            next().focus();
            await userEvent.keyboard("{Enter}");
            expect(bound()).toBe("10");
            expect(next().hasAttribute("disabled")).toBe(true);
            expect(document.activeElement).toBe(page(10));
            expect(document.activeElement).not.toBe(document.body);
        });

        it("moves to the current page when Previous is pressed into the first page", async () => {
            render(PaginationHarness, { initial: 2, pageCount: 10 });
            previous().focus();
            await userEvent.keyboard("{Enter}");
            expect(bound()).toBe("1");
            expect(document.activeElement).toBe(page(1));
        });

        it("keeps focus on Previous and Next while they stay available", async () => {
            render(PaginationHarness, { initial: 5, pageCount: 10 });
            next().focus();
            await userEvent.keyboard("{Enter}");
            expect(document.activeElement).toBe(next());
            await userEvent.keyboard(" ");
            expect(document.activeElement).toBe(next());
            expect(bound()).toBe("7");
        });

        it("keeps focus on a page that was pressed, as it becomes the current one", async () => {
            render(PaginationHarness, { initial: 5, pageCount: 20 });
            page(6).focus();
            await userEvent.keyboard("{Enter}");
            expect(document.activeElement).toBe(page(6));
        });

        it("does not move focus that was elsewhere", async () => {
            render(PaginationHarness, { initial: 9, pageCount: 10 });
            const outside = screen.getByRole("button", { name: "First" });
            outside.focus();
            await userEvent.click(next());
            // The press moved focus to Next, which is then unavailable: it goes to the page.
            expect(document.activeElement).toBe(page(10));
            outside.focus();
            await userEvent.click(page(10));
            expect(document.activeElement).toBe(page(10));
        });
    });

    describe("direction", () => {
        it("draws its arrows so they turn over in a right-to-left page", () => {
            render(PaginationHarness, { initial: 5, pageCount: 10 });
            for (const icon of nav().querySelectorAll("button svg")) {
                expect(icon.getAttribute("aria-hidden")).toBe("true");
                expect(icon.getAttribute("class")).toContain("rtl:rotate-180");
            }
            expect(nav().querySelectorAll("button svg")).toHaveLength(2);
        });
    });

    describe("strings", () => {
        it("translates every word", () => {
            render(PaginationHarness, {
                initial: 3,
                pageCount: 8,
                strings: {
                    label: "Sidor",
                    previous: "Föregående",
                    next: "Nästa",
                    pageLabel: (n, total) => `Sida ${n} av ${total}`,
                },
            });
            expect(nav().getAttribute("aria-label")).toBe("Sidor");
            expect(screen.getByRole("button", { name: "Föregående" })).toBeTruthy();
            expect(screen.getByRole("button", { name: "Nästa" })).toBeTruthy();
            expect(page(3).getAttribute("aria-label")).toBe("Sida 3 av 8");
            // The visible text of a page is its number, in any language.
            expect(page(3).textContent!.trim()).toBe("3");
        });

        it("puts the label prop above the label string", () => {
            render(PaginationHarness, { label: "Orders", strings: { label: "Sidor" } });
            expect(nav().getAttribute("aria-label")).toBe("Orders");
        });
    });

    describe("announcement", () => {
        it("is silent at first, reads the page out when it changes, and takes it away again", async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            render(PaginationHarness, { initial: 5, pageCount: 10 });
            expect(status().getAttribute("role")).toBe("status");
            expect(status().textContent).toBe("");
            await userEvent.click(next());
            expect(status().textContent).toBe("Page 6 of 10");
            await vi.advanceTimersByTimeAsync(3100);
            expect(status().textContent).toBe("");
        });

        it("says the page that is shown for one that is out of range, once", async () => {
            render(PaginationHarness, { initial: 5, pageCount: 10 });
            await userEvent.click(screen.getByRole("button", { name: "Far" }));
            expect(status().textContent).toBe("Page 10 of 10");
        });
    });

    it("passes other attributes on to the nav", () => {
        render(Pagination, { props: { pageCount: 5, id: "pager", "data-x": "1" } as never });
        expect(nav().id).toBe("pager");
        expect(nav().getAttribute("data-x")).toBe("1");
    });

    it("renders the page, Previous and Next at a size a thumb can press", () => {
        render(PaginationHarness, { initial: 5, pageCount: 10 });
        for (const control of controls()) {
            // 44px on a coarse pointer, written where the size is (see touch-target.ts).
            expect(control.className, control.textContent ?? "").toContain("pointer-coarse:min-h-11");
            expect(control.className).toContain("pointer-coarse:min-w-11");
        }
    });
});

describe("Pagination, round 2", () => {
    it("as buttons, a click with a modifier key is a press (only a link leaves it to the browser)", async () => {
        const onpagechange = vi.fn();
        render(PaginationHarness, { initial: 5, pageCount: 10, onpagechange });
        await fireEvent.click(page(6), { metaKey: true });
        await fireEvent.click(page(7), { shiftKey: true });
        await fireEvent.click(next(), { ctrlKey: true });
        await fireEvent.click(previous(), { altKey: true });
        expect(onpagechange.mock.calls.map(([n]) => n)).toEqual([6, 7, 8, 7]);
    });

    describe("focus when the app changes the page or the count", () => {
        it("goes to the current page when the page is set to the last one while Next has focus", async () => {
            const view = render(Pagination, { props: { pageCount: 10, page: 9 } });
            next().focus();
            await view.rerender({ page: 10 });
            expect(next().hasAttribute("disabled")).toBe(true);
            expect(document.activeElement).toBe(page(10));
        });

        it("goes to the current page when the page is set to the first one while Previous has focus", async () => {
            const view = render(Pagination, { props: { pageCount: 10, page: 2 } });
            previous().focus();
            await view.rerender({ page: 1 });
            expect(document.activeElement).toBe(page(1));
        });

        it("goes to the current page when the count shrinks and Next becomes unavailable", async () => {
            const view = render(Pagination, { props: { pageCount: 10, page: 5 } });
            next().focus();
            await view.rerender({ pageCount: 5 });
            expect(document.activeElement).toBe(page(5));
        });

        it("goes to the current page when the focused page leaves the row", async () => {
            const view = render(Pagination, { props: { pageCount: 20, page: 10 } });
            page(11).focus();
            await view.rerender({ page: 1 });
            expect(page(11)).toBeNull();
            expect(document.activeElement).toBe(page(1));
        });

        it("leaves focus alone when it is elsewhere on the page", async () => {
            const view = render(Pagination, { props: { pageCount: 10, page: 9 } });
            const other = document.createElement("button");
            document.body.append(other);
            other.focus();
            await view.rerender({ page: 10 });
            expect(document.activeElement).toBe(other);
            other.remove();
        });

        it("leaves focus alone while the focused control stays available, and on mount", async () => {
            const view = render(Pagination, { props: { pageCount: 10, page: 5 } });
            expect(document.activeElement).toBe(document.body);
            next().focus();
            await view.rerender({ page: 6 });
            expect(document.activeElement).toBe(next());
        });
    });

    describe("announcement", () => {
        it("is not made when focus was put on the current page, which focus reads out", async () => {
            render(PaginationHarness, { initial: 9, pageCount: 10 });
            next().focus();
            await userEvent.keyboard("{Enter}");
            expect(document.activeElement).toBe(page(10));
            expect(status().textContent).toBe("");
        });

        it("is made when the change is from outside and focus is not touched", async () => {
            const view = render(Pagination, { props: { pageCount: 10, page: 5 } });
            await view.rerender({ page: 8 });
            expect(status().textContent).toBe("Page 8 of 10");
        });

        it("is not made when the pages first appear after loading", async () => {
            const view = render(Pagination, { props: { pageCount: 0, page: 1 } });
            await view.rerender({ pageCount: 12 });
            expect(screen.getByRole("navigation")).toBeTruthy();
            expect(status().textContent).toBe("");
            await view.rerender({ page: 2 });
            expect(status().textContent).toBe("Page 2 of 12");
        });

        it("does not leave an older page in the status when the next change moves focus (within the 3 seconds)", async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            render(PaginationHarness, { initial: 3, pageCount: 5 });
            await userEvent.click(page(4));
            expect(status().textContent).toBe("Page 4 of 5");
            next().focus();
            await userEvent.keyboard("{Enter}");
            expect(document.activeElement).toBe(page(5));
            expect(status().textContent).toBe("");
            // And it stays empty after the first timer's three seconds, which was cancelled.
            await vi.advanceTimersByTimeAsync(4000);
            expect(status().textContent).toBe("");
        });

        it("does not leave an older page in the status when the pages go away and come back", async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            const view = render(Pagination, { props: { pageCount: 10, page: 5 } });
            await view.rerender({ page: 6 });
            expect(status().textContent).toBe("Page 6 of 10");
            await view.rerender({ pageCount: 0 });
            expect(screen.queryByRole("navigation")).toBeNull();
            await view.rerender({ pageCount: 12 });
            expect(status().textContent).toBe("");
            await vi.advanceTimersByTimeAsync(4000);
            expect(status().textContent).toBe("");
        });

        it("does not keep a total that is out of date", async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            const view = render(Pagination, { props: { pageCount: 10, page: 5 } });
            await view.rerender({ page: 8 });
            expect(status().textContent).toBe("Page 8 of 10");
            await view.rerender({ pageCount: 9 });
            expect(status().textContent).not.toContain("of 10");
        });

        it("is not made when the row first appears as the count goes from 1 to more, even if the page changes with it", async () => {
            const view = render(Pagination, { props: { pageCount: 1, page: 3 } });
            expect(screen.queryByRole("navigation")).toBeNull();
            await view.rerender({ pageCount: 5 });
            expect(page(3).getAttribute("aria-current")).toBe("page");
            expect(status().textContent).toBe("");
        });
    });

    describe("with href, the address decides the page", () => {
        const href = (n: number) => `/orders?page=${n}`;
        const click = (target: HTMLElement) => fireEvent.click(target, { button: 0 });

        it("a plain click calls onpagechange with the page asked for, and leaves page as the app passed it", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 5, pageCount: 10, href, onpagechange });
            await click(page(6));
            expect(onpagechange).toHaveBeenCalledWith(6);
            // The bound value and the control are what they were: the navigation may be cancelled.
            expect(bound()).toBe("5");
            expect(page(5).getAttribute("aria-current")).toBe("page");
            expect(page(6).hasAttribute("aria-current")).toBe(false);
        });

        it("Previous and Next ask for the neighbours and change nothing either", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 5, pageCount: 10, href, onpagechange });
            await click(screen.getByRole("link", { name: "Next" }));
            await click(screen.getByRole("link", { name: "Previous" }));
            expect(onpagechange.mock.calls.map(([n]) => n)).toEqual([6, 4]);
            expect(bound()).toBe("5");
        });

        it("follows the page the app passes next, and says it then", async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            const view = render(Pagination, { props: { pageCount: 10, page: 5, href } });
            await click(page(6));
            expect(status().textContent).toBe("");
            await view.rerender({ page: 6 });
            expect(page(6).getAttribute("aria-current")).toBe("page");
            expect(status().textContent).toBe("Page 6 of 10");
        });

        it("says nothing when a navigation is cancelled: the app never passes the page", async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            render(Pagination, { props: { pageCount: 10, page: 5, href } });
            await click(page(6));
            await vi.advanceTimersByTimeAsync(4000);
            expect(status().textContent).toBe("");
            expect(page(5).getAttribute("aria-current")).toBe("page");
        });

        it("moves focus to the current page when the navigation ends later and Next becomes unavailable", async () => {
            const view = render(Pagination, { props: { pageCount: 10, page: 9, href } });
            const next = screen.getByRole("link", { name: "Next" });
            next.focus();
            expect(document.activeElement).toBe(next);
            await click(next);
            // Nothing has changed yet: focus is where it was.
            expect(document.activeElement).toBe(next);
            await view.rerender({ page: 10 });
            expect(next.hasAttribute("href")).toBe(false);
            expect(document.activeElement).toBe(page(10));
            expect(status().textContent).toBe("");
        });

        it("a click with a modifier key still only follows the link", async () => {
            const onpagechange = vi.fn();
            render(PaginationHarness, { initial: 5, pageCount: 10, href, onpagechange });
            await fireEvent.click(page(6), { metaKey: true });
            expect(onpagechange).not.toHaveBeenCalled();
        });
    });
});

describe("Pagination in link mode keeps focus after a navigation", () => {
    const href = (n: number) => `?page=${n}`;

    it("the nav carries data-sveltekit-keepfocus with href, and not without it", () => {
        const { unmount } = render(Pagination, { page: 2, pageCount: 5, href });
        expect(nav().hasAttribute("data-sveltekit-keepfocus")).toBe(true);
        expect(nav().getAttribute("data-sveltekit-keepfocus")).not.toBe("off");
        unmount();
        render(Pagination, { page: 2, pageCount: 5 });
        expect(nav().hasAttribute("data-sveltekit-keepfocus")).toBe(false);
    });

    it("the app can opt out with data-sveltekit-keepfocus=off", () => {
        render(Pagination, { page: 2, pageCount: 5, href, "data-sveltekit-keepfocus": "off" });
        expect(nav().getAttribute("data-sveltekit-keepfocus")).toBe("off");
    });

    it("every link is inside the element that carries it", () => {
        render(Pagination, { page: 2, pageCount: 5, href });
        for (const link of nav().querySelectorAll("a[href]")) {
            expect(link.closest("[data-sveltekit-keepfocus]")).toBe(nav());
        }
    });

    it("the page number can be left out of the status, to avoid saying it twice with a page title", async () => {
        const plain = render(Pagination, { page: 2, pageCount: 5, href });
        await plain.rerender({ page: 3 });
        await waitFor(() => expect(status().textContent).toBe("Page 3 of 5"));
        plain.unmount();
        const silenced = render(Pagination, { page: 2, pageCount: 5, href, strings: { status: () => "" } });
        await silenced.rerender({ page: 3 });
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(status().textContent).toBe("");
    });
});

/**
 * A router that does not read `data-sveltekit-keepfocus` (SvelteKit 3 reads
 * `data-sveltekit-reset`, which would also keep the scroll position) takes
 * focus off the pressed link before it draws the new page, and leaves it on
 * `<body>`. The component puts it back itself. These tests are that router:
 * a press, then `blur()`, then the new page.
 */
describe("Pagination in link mode puts focus back when a router took it to <body>", () => {
    const href = (n: number) => `?page=${n}`;
    const press = (target: HTMLElement) => fireEvent.click(target, { button: 0 });
    /** What SvelteKit does to the focused element when a navigation resets focus. */
    const routerTakesFocus = () => (document.activeElement as HTMLElement).blur();
    const settled = () => new Promise((resolve) => setTimeout(resolve, 0));
    const link = (name: "Previous" | "Next") => screen.getByRole("link", { name });

    it("a pressed page link has focus again once it is the current page", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        routerTakesFocus();
        expect(document.activeElement).toBe(document.body);
        await view.rerender({ page: 6 });
        await settled();
        expect(page(6).getAttribute("aria-current")).toBe("page");
        expect(document.activeElement).toBe(page(6));
    });

    it("it is put back before the page changes too, so a slow navigation does not leave it on <body>", async () => {
        render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        routerTakesFocus();
        await settled();
        expect(document.activeElement).toBe(page(6));
    });

    it("Next keeps focus while there is a next page", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        link("Next").focus();
        await press(link("Next"));
        routerTakesFocus();
        await view.rerender({ page: 6 });
        await settled();
        expect(document.activeElement).toBe(link("Next"));
    });

    it("Next into the last page: focus goes to the current page, and the status says nothing", async () => {
        const view = render(Pagination, { page: 9, pageCount: 10, href });
        const next = link("Next");
        next.focus();
        await press(next);
        routerTakesFocus();
        await view.rerender({ page: 10 });
        await settled();
        expect(next.getAttribute("aria-disabled")).toBe("true");
        expect(document.activeElement).toBe(page(10));
        expect(status().textContent).toBe("");
    });

    it("focus is put back without scrolling: the router decides where the page scrolls to", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        const focus = vi.spyOn(HTMLElement.prototype, "focus");
        routerTakesFocus();
        await view.rerender({ page: 6 });
        await settled();
        expect(focus).toHaveBeenCalledTimes(1);
        expect(focus.mock.contexts[0]).toBe(page(6));
        expect(focus).toHaveBeenCalledWith({ preventScroll: true });
        focus.mockRestore();
    });

    it("focus that went anywhere else is left there", async () => {
        const elsewhere = document.createElement("input");
        document.body.append(elsewhere);
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        elsewhere.focus();
        await view.rerender({ page: 6 });
        await settled();
        expect(document.activeElement).toBe(elsewhere);
        // And a later loss of focus is not this component's to mend.
        elsewhere.blur();
        await settled();
        expect(document.activeElement).toBe(document.body);
        elsewhere.remove();
    });

    it.each(["off", "false"])("data-sveltekit-keepfocus=%s opts out: focus stays where the router left it", async (value) => {
        const view = render(Pagination, { page: 5, pageCount: 10, href, "data-sveltekit-keepfocus": value });
        page(6).focus();
        await press(page(6));
        routerTakesFocus();
        await view.rerender({ page: 6 });
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it("the opt-out is read when focus is lost, so an app can set it after the row is drawn", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        nav().setAttribute("data-sveltekit-keepfocus", "off");
        page(6).focus();
        await press(page(6));
        routerTakesFocus();
        await view.rerender({ page: 6 });
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it.each([
        ["a press elsewhere", () => fireEvent.pointerDown(document.body)],
        ["a key", () => fireEvent.keyDown(document.body, { key: "Tab" })],
    ])("focus the person moved away after the press is not taken back: %s", async (_name, act) => {
        render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await act();
        (document.activeElement as HTMLElement).blur();
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it("a link opened elsewhere (modifier key) is not a press: nothing is put back", async () => {
        render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await fireEvent.click(page(6), { button: 0, metaKey: true });
        (document.activeElement as HTMLElement).blur();
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it("focus lost with no press before it is left alone", async () => {
        render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        page(6).blur();
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it("as buttons nothing is put back: a press there never loses focus", async () => {
        render(Pagination, { page: 5, pageCount: 10 });
        page(6).focus();
        await press(page(6));
        (document.activeElement as HTMLElement).blur();
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it("nothing is put back, and nothing throws, when the row is gone by then", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        routerTakesFocus();
        view.unmount();
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it("an onfocusout from the app is still called", async () => {
        const onfocusout = vi.fn();
        render(Pagination, { page: 5, pageCount: 10, href, onfocusout });
        page(6).focus();
        page(6).blur();
        expect(onfocusout).toHaveBeenCalledTimes(1);
    });
});

/**
 * SvelteKit's real order: the new page is drawn first, then `<body>` takes
 * focus (`reset_focus`), in the same task or the next. And the end of it:
 * once the pressed navigation has landed, or was given up, a later loss of
 * focus is not that press's any more.
 */
describe("Pagination in link mode: the press ends when its navigation has landed", () => {
    const href = (n: number) => `?page=${n}`;
    const press = (target: HTMLElement) => fireEvent.click(target, { button: 0 });
    const settled = () => new Promise((resolve) => setTimeout(resolve, 0));
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    /** SvelteKit's `reset_focus`: `<body>` takes focus with a temporary tabindex. */
    const routerResetsFocus = () => {
        document.body.tabIndex = -1;
        document.body.focus({ preventScroll: true });
        document.body.removeAttribute("tabindex");
    };
    /** The document listeners that are on right now. */
    function liveListeners() {
        const live = new Map<string, number>();
        const count = (type: string, by: number) => live.set(type, (live.get(type) ?? 0) + by);
        const add = document.addEventListener.bind(document);
        const remove = document.removeEventListener.bind(document);
        vi.spyOn(document, "addEventListener").mockImplementation(((type: string, ...rest: [never, never]) => {
            count(type, 1);
            return add(type, ...rest);
        }) as never);
        vi.spyOn(document, "removeEventListener").mockImplementation(((type: string, ...rest: [never, never]) => {
            count(type, -1);
            return remove(type, ...rest);
        }) as never);
        return () => ["pointerdown", "keydown"].filter((type) => (live.get(type) ?? 0) > 0);
    }

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("page drawn first, then the router resets focus in the same task: focus is put back", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await view.rerender({ page: 6 });
        routerResetsFocus();
        expect(document.activeElement).toBe(document.body);
        await settled();
        expect(document.activeElement).toBe(page(6));
    });

    it("page drawn first, then the router resets focus in the next task: focus is put back", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await view.rerender({ page: 6 });
        await settled();
        routerResetsFocus();
        await settled();
        expect(document.activeElement).toBe(page(6));
    });

    it("a slow navigation with nothing pressed meanwhile: focus is still put back", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await wait(400);
        await view.rerender({ page: 6 });
        routerResetsFocus();
        await settled();
        expect(document.activeElement).toBe(page(6));
    });

    it("Next into the last page, page drawn first: focus is on the current page after the reset", async () => {
        const view = render(Pagination, { page: 9, pageCount: 10, href });
        const next = screen.getByRole("link", { name: "Next" });
        next.focus();
        await press(next);
        await view.rerender({ page: 10 });
        routerResetsFocus();
        await settled();
        expect(document.activeElement).toBe(page(10));
        expect(status().textContent).toBe("");
    });

    it("once the navigation has landed, a later focus reset with no input is left alone (browser Back)", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        // SvelteKit 2: focus never leaves the link.
        await view.rerender({ page: 6 });
        await settled();
        expect(document.activeElement).toBe(page(6));
        await wait(300);
        // Back from the toolbar: no key and no pointer in the page.
        await view.rerender({ page: 5 });
        routerResetsFocus();
        await settled();
        expect(page(5).getAttribute("aria-current")).toBe("page");
        expect(document.activeElement).toBe(document.body);
    });

    it("once the navigation has landed, a later blur with no page change is left alone too", async () => {
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await view.rerender({ page: 6 });
        await wait(300);
        (document.activeElement as HTMLElement).blur();
        await settled();
        expect(document.activeElement).toBe(document.body);
    });

    it("the document listeners are gone once the navigation has landed", async () => {
        const live = liveListeners();
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        expect(live()).toEqual(["pointerdown", "keydown"]);
        await view.rerender({ page: 6 });
        await wait(300);
        expect(live()).toEqual([]);
    });

    it("a navigation that never lands (cancelled): within 10 seconds a reset is still mended, after them a blur is left alone", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const live = liveListeners();
        render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await vi.advanceTimersByTimeAsync(9_900);
        expect(live()).toEqual(["pointerdown", "keydown"]);
        await vi.advanceTimersByTimeAsync(200);
        expect(live()).toEqual([]);
        (document.activeElement as HTMLElement).blur();
        await vi.advanceTimersByTimeAsync(0);
        expect(document.activeElement).toBe(document.body);
    });

    it("a navigation that takes 9 seconds still gets focus back", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await vi.advanceTimersByTimeAsync(9_000);
        await view.rerender({ page: 6 });
        routerResetsFocus();
        await vi.advanceTimersByTimeAsync(0);
        expect(document.activeElement).toBe(page(6));
    });

    it("a second press starts its own 10 seconds", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const view = render(Pagination, { page: 5, pageCount: 10, href });
        page(6).focus();
        await press(page(6));
        await vi.advanceTimersByTimeAsync(8_000);
        page(4).focus();
        await press(page(4));
        await vi.advanceTimersByTimeAsync(8_000);
        await view.rerender({ page: 4 });
        routerResetsFocus();
        await vi.advanceTimersByTimeAsync(0);
        expect(document.activeElement).toBe(page(4));
    });

    it.each(["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "F5", "Dead", "Unidentified"])(
        "a key that moves nothing, pressed while the navigation is pending, does not end the press: %s",
        async (key) => {
            const view = render(Pagination, { page: 5, pageCount: 10, href });
            page(6).focus();
            await press(page(6));
            await fireEvent.keyDown(page(6), { key });
            await view.rerender({ page: 6 });
            routerResetsFocus();
            await settled();
            expect(document.activeElement).toBe(page(6));
        },
    );

    it.each(["Tab", "Enter", " ", "ArrowDown", "ArrowLeft", "Home", "End", "PageDown", "Escape", "a", "/"])(
        "a key that moves focus or does something ends the press: %s",
        async (key) => {
            render(Pagination, { page: 5, pageCount: 10, href });
            page(6).focus();
            await press(page(6));
            await fireEvent.keyDown(document.body, { key });
            (document.activeElement as HTMLElement).blur();
            await settled();
            expect(document.activeElement).toBe(document.body);
        },
    );
});
