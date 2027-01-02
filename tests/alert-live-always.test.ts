import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Alert from "../src/components/molecules/Alert.svelte";

/** `live="always"` (G21): the live region is in the page before there is anything to say. */

afterEach(cleanup);

const words = { title: "Not saved", message: "Try again." };

describe('Alert live="always"', () => {
    it("keeps one region, empty while closed, and fills that same one", async () => {
        const { rerender } = render(Alert, { variant: "error", live: "always", open: false, ...words });
        const region = screen.getByRole("alert");
        expect(region.childElementCount).toBe(0);
        expect(region.textContent).toBe("");
        expect(region.hidden).toBe(false);
        expect(region.getAttribute("aria-atomic")).toBe("true");

        await rerender({ open: true });
        expect(screen.getByRole("alert"), "one region, and the same element").toBe(region);
        expect(region.textContent).toContain("Not saved");

        await rerender({ open: false });
        expect(screen.getByRole("alert")).toBe(region);
        expect(region.childElementCount).toBe(0);
    });

    it("the close button empties the region and leaves it", async () => {
        render(Alert, { variant: "info", live: "always", closable: true, ...words });
        const region = screen.getByRole("status");
        await fireEvent.click(screen.getByRole("button", { name: "Close alert" }));
        expect(screen.getByRole("status")).toBe(region);
        expect(region.childElementCount).toBe(0);
    });

    it("the live attributes go on the region, the others on the alert", () => {
        render(Alert, { live: "always", role: "log", "aria-live": "assertive", id: "saved", class: "mt-4", ...words });
        const region = screen.getByRole("log");
        const box = document.getElementById("saved")!;
        expect(region.getAttribute("aria-live")).toBe("assertive");
        expect(box.parentElement).toBe(region);
        expect(box.classList.contains("mt-4")).toBe(true);
        for (const name of ["role", "aria-live", "aria-atomic"]) expect(box.hasAttribute(name), name).toBe(false);
    });

    it("the name goes on the region too, which is what has the role", () => {
        render(Alert, { live: "always", "aria-label": "Save", id: "saved", ...words });
        expect(screen.getByRole("status", { name: "Save" })).toBeTruthy();
        expect(document.getElementById("saved")!.hasAttribute("aria-label")).toBe(false);
    });

    it("without it, a closed alert is not in the page, as before", () => {
        const { container } = render(Alert, { open: false, ...words });
        expect(container.querySelector("div div")).toBeNull();
        expect(screen.queryByRole("status")).toBeNull();
    });
});
