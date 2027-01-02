import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import ListItem from "../src/components/atoms/ListItem.svelte";
import Harness from "./fixtures/ListItemContentHarness.svelte";

afterEach(cleanup);

const text = (element: Element) => element.textContent!.replace(/\s+/g, " ").trim();

describe("ListItem labelContent and descriptionContent", () => {
    it.each(["button", "link"] as const)("a %s row is named by the text in both, and the plain label is not drawn", (kind) => {
        render(Harness, { props: { kind } });
        const row = screen.getByRole(kind, { name: /^Mira sent a photo\s*2 new today$/ });
        expect(row.querySelector("bdi")!.getAttribute("translate")).toBe("no");
        expect(row.querySelector("strong")!.textContent).toBe("2 new");
        expect(row.textContent).not.toContain("Plain label");
    });

    it("a plain row draws them too", () => {
        render(Harness, { props: { kind: "plain" } });
        expect(text(screen.getByTestId("row"))).toBe("Mira sent a photo 2 new today");
    });

    it("each works without the other: a label of its own adds no second line, a description needs none on the item", () => {
        render(Harness, { props: { kind: "button", parts: "label" } });
        expect(text(screen.getByTestId("row"))).toBe("Mira sent a photo");
        expect(screen.getByTestId("row").querySelector(".text-description:not(svg)")).toBeNull();
        cleanup();
        render(Harness, { props: { kind: "button", parts: "description" } });
        expect(text(screen.getByTestId("row"))).toBe("Plain label 2 new today");
    });

    it("they stand in the elements of the plain texts, with the same classes in every state", () => {
        const classes = () => [...screen.getByTestId("row").querySelectorAll("span.block")].map((part) => part.className);
        for (const state of [{}, { pressed: true }, { unavailable: true }]) {
            render(Harness, { props: { kind: "button", ...state } });
            const own = classes();
            cleanup();
            const { pressed, unavailable } = state as { pressed?: boolean; unavailable?: boolean };
            render(ListItem, {
                props: { item: { id: "a", label: "A", description: "B", unavailable }, pressed, onclick: () => {}, "data-testid": "row" } as never,
            });
            expect(own).toHaveLength(2);
            expect(own).toEqual(classes());
            cleanup();
        }
    });

    it("descriptionLive covers a description of its own, and keeps its element when it changes", async () => {
        const { rerender } = render(Harness, { props: { kind: "button", live: true } });
        const region = screen.getByTestId("row").querySelector('[aria-live="polite"]')!;
        await rerender({ count: 3 });
        expect(region.isConnected).toBe(true);
        expect(text(region)).toBe("3 new today");
    });
});
