import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import StickyActionBar from "../src/components/molecules/StickyActionBar.svelte";

/** Which media queries match; jsdom has none of its own. */
function media(matching: string[]) {
    const asked: string[] = [];
    vi.stubGlobal("matchMedia", (query: string) => {
        asked.push(query);
        return { matches: matching.includes(query), addEventListener() {}, removeEventListener() {} };
    });
    return asked;
}
const classes = (container: HTMLElement) => container.querySelector("[data-bar-edge]")!.className.split(/\s+/);

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("StickyActionBar shortScreen", () => {
    it("asks for nothing by default, and for the wide and short screen with scroll", async () => {
        const asked = media([]);
        const { container, rerender } = render(StickyActionBar, { props: {} });
        expect(asked).toEqual([]);
        expect(classes(container)).toContain("sticky");
        await rerender({ shortScreen: "scroll" });
        expect(asked).toEqual(["(max-height: 30rem) and (orientation: landscape)"]);
        expect(classes(container)).toContain("[@media(max-height:30rem)_and_(orientation:landscape)]:relative");
    });

    it("lets go at the app's own height, asks once for a new object, and takes hold again without it", async () => {
        const asked = media(["(max-height: 40rem)"]);
        const { container, rerender } = render(StickyActionBar, { props: { shortScreen: { maxHeight: "40rem" } } });
        await vi.waitFor(() => expect(classes(container)).toContain("relative"));
        expect(classes(container)).not.toContain("sticky");
        expect(classes(container)).toContain("bottom-auto!");
        expect(asked).toHaveLength(2);
        await rerender({ shortScreen: { maxHeight: "40rem" } });
        expect(asked).toHaveLength(2);
        await rerender({ shortScreen: "stick" });
        await vi.waitFor(() => expect(classes(container)).toContain("sticky"));
        expect(classes(container)).not.toContain("bottom-auto!");
    });
});
