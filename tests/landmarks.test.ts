import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import CardFooter from "../src/components/atoms/CardFooter.svelte";
import CardHeader from "../src/components/atoms/CardHeader.svelte";
import Modal from "../src/components/molecules/Modal.svelte";

afterEach(cleanup);

/**
 * G10: a `<header>` or `<footer>` that is not inside `main` or a sectioning
 * element (`article`, `aside`, `nav`, `section`) is the page's banner or
 * contentinfo landmark. A Modal is moved to `<body>`, so its header and
 * footer were exactly that: a screen reader's landmark list had a second
 * banner and a second contentinfo while a dialog was open, and "skip to
 * footer" went into the dialog. The same was true of any Card outside `main`.
 */
const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

describe("a dialog's header and footer are not page landmarks", () => {
    it("Modal: no banner and no contentinfo, in a dialog that sits directly under <body>", async () => {
        render(Modal, {
            props: {
                open: true,
                title: "Rename team",
                description: "Shown on the scoreboard.",
                children: snippet("<p>Body</p>"),
                footer: snippet("<button type='button'>Save</button>"),
            },
        });
        const dialog = await screen.findByRole("dialog", { name: "Rename team" });
        // Nothing between the dialog and <body> that would scope a header: this is the case that was wrong.
        expect(dialog.closest("main, article, aside, nav, section")).toBeNull();

        const header = dialog.querySelector("header")!;
        const footer = dialog.querySelector("footer")!;
        expect(header.getAttribute("role")).toBe("none");
        expect(footer.getAttribute("role")).toBe("none");
        await waitFor(() => expect(screen.queryAllByRole("banner")).toHaveLength(0));
        expect(screen.queryAllByRole("contentinfo")).toHaveLength(0);

        // What is in them is untouched: the title is still the dialog's heading and its name.
        expect(screen.getByRole("heading", { name: "Rename team" })).toBeTruthy();
        expect(header.contains(screen.getByRole("heading", { name: "Rename team" }))).toBe(true);
        expect(footer.contains(screen.getByRole("button", { name: "Save" }))).toBe(true);
        // No name and no focus on them, either of which would make a browser ignore role="none".
        for (const element of [header, footer]) {
            expect(element.hasAttribute("aria-label")).toBe(false);
            expect(element.hasAttribute("aria-labelledby")).toBe(false);
            expect(element.hasAttribute("tabindex")).toBe(false);
        }
    });

    it("CardHeader and CardFooter: the same outside a dialog, and a role the app sets wins", () => {
        render(CardHeader, { props: { title: "Team" } });
        render(CardFooter, { props: { children: snippet("<span>3 members</span>") } });
        expect(document.querySelector("header")!.getAttribute("role")).toBe("none");
        expect(document.querySelector("footer")!.getAttribute("role")).toBe("none");
        expect(screen.queryAllByRole("banner")).toHaveLength(0);
        expect(screen.queryAllByRole("contentinfo")).toHaveLength(0);
        cleanup();
        render(CardHeader, { props: { title: "Team", role: "group", "aria-label": "Team card" } as never });
        expect(screen.getByRole("group", { name: "Team card" }).tagName).toBe("HEADER");
    });
});
