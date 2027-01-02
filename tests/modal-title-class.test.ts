import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import Modal from "../src/components/molecules/Modal.svelte";

describe("Modal: titleClass", () => {
    it.each(["dialog", "sheet"] as const)("wins over the size and the weight as a %s, and keeps the name", async (presentation) => {
        render(Modal, {
            props: { open: true, title: "Edit the note", presentation, titleClass: "text-xl font-semibold" },
        });
        const dialog = await screen.findByRole("dialog", { name: "Edit the note" });
        const heading = within(dialog).getByRole("heading", { name: "Edit the note" });
        expect([...heading.classList]).toEqual(expect.arrayContaining(["text-xl", "font-semibold"]));
        expect(heading.classList.contains("font-normal")).toBe(false);
        expect(heading.className).not.toContain("text-[length:");
        expect(dialog.getAttribute("aria-labelledby")).toBe(heading.id);
    });

    it("is the default look without it", async () => {
        render(Modal, { props: { open: true, title: "Edit the note" } });
        const heading = await screen.findByRole("heading", { name: "Edit the note" });
        expect(heading.classList.contains("font-normal")).toBe(true);
        expect(heading.className).toContain("text-[length:min(1.5rem,31.2px)]");
    });
});
