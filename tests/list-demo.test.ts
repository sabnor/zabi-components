import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import ListDemo from "../src/routes/components/demos/ListDemo.svelte";
import { getComponentDocByName } from "../src/lib/showcase/component-docs";

const doc = getComponentDocByName("List")!;
const titles = [doc.defaultExample, ...(doc.examples ?? [])].map((example) => example.title);
const draw = (title: string) => {
    expect(titles).toContain(title);
    return render(ListDemo, { props: { exampleIndex: titles.indexOf(title) } });
};

describe("the live examples of List are the ones their titles name", () => {
    it.each([
        ["Minimal rows", "Quick settings"],
        ["Helper line under the label", "Account settings"],
        ["Leading icons", "Security and notifications"],
        ["Leading avatars", "People"],
        ["Active row and list chrome", "Settings sections"],
        ["Trailing slot (manual ListItem)", "Plans"],
        ["Item fields + trailing snippet", "Recent invoices"],
        ["In line with the page's text", "Account settings, flush"],
        ["More than plain text in a row", "Messages"],
        ["A row that opens, with actions beside it", "Budget posts"],
        ["A row that cannot be used now", "Ways to pay"],
    ])("%s", (title, name) => {
        draw(title);
        expect(screen.getByRole("list", { name })).toBeTruthy();
    });

    it("the log is an ordered list with a date and the kind in words, and its markers are hidden", () => {
        draw("A log of what has happened");
        const list = screen.getByRole("list", { name: "What has happened" });
        expect(list.tagName).toBe("OL");
        const entries = within(list).getAllByRole("listitem");
        const dates = entries.map((entry) => entry.querySelector("time")!.getAttribute("datetime")!);
        expect(dates).toEqual([...dates].sort().reverse());
        for (const entry of entries) {
            expect(entry.textContent).toMatch(/Note by|Logged automatically/);
            expect(entry.firstElementChild!.getAttribute("aria-hidden")).toBe("true");
            const title = entry.querySelector("p")!.textContent!;
            expect(within(entry).getByRole("button", { name: `Correct the date of ${title}` })).toBeTruthy();
        }
    });
});
