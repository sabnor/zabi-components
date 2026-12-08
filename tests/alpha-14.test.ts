import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import TableSortHeader from "../src/components/atoms/TableSortHeader.svelte";
import FileUpload from "../src/components/molecules/FileUpload.svelte";
import { FILE_UPLOAD_STRINGS } from "../src/components/util/file-upload";
import TableHarness from "./fixtures/TableHarness.svelte";
import ZabiStringsHarness from "./fixtures/ZabiStringsHarness.svelte";

/**
 * jsdom has no `DataTransfer` constructor, so what the input holds after a
 * drop or a partly rejected choice, and what a form then submits, is measured
 * in playwright/alpha-14.spec.ts. So is `required`: user-event replaces the
 * input's `files`, and jsdom's validity does not read the replacement. So is
 * the stacked header row.
 */

afterEach(cleanup);

const input = () => screen.getByLabelText("SIE") as HTMLInputElement;
const drop = (...files: File[]) =>
    fireEvent.drop(document.querySelector("label[for]")!, { dataTransfer: { types: ["Files"], files } });
const good = () => new File(["a"], "a.se");
const wrong = () => new File(["a"], "b.txt");

describe("FileUpload as a form field", () => {
    it.each([{ required: true }, { name: "sie" }])("%o keeps a chosen file and shows its name", async (props) => {
        const onfiles = vi.fn();
        render(FileUpload, { props: { label: "SIE", onfiles, ...props } });
        await userEvent.setup().upload(input(), good());
        expect(onfiles).toHaveBeenCalledTimes(1);
        expect(input().files).toHaveLength(1);
        expect(document.querySelector("[data-file-upload-names]")!.textContent!.trim()).toBe("a.se");
    });

    it("holds nothing with neither, so the same file can be chosen again", async () => {
        render(FileUpload, { props: { label: "SIE" } });
        await userEvent.setup().upload(input(), good());
        expect(input().files).toHaveLength(0);
        expect(document.querySelector("[data-file-upload-names]")).toBeNull();
    });

    it("puts name on the input, not the box around it", () => {
        const { container } = render(FileUpload, { props: { label: "SIE", name: "sie" } });
        expect([...container.querySelectorAll("[name]")]).toEqual([input()]);
    });

    it("clear() empties it, also from onfiles", async () => {
        const { component } = render(FileUpload, {
            props: { label: "SIE", required: true, onfiles: () => component.clear() },
        });
        await userEvent.setup().upload(input(), good());
        expect(input().files).toHaveLength(0);
        await waitFor(() => expect(document.querySelector("[data-file-upload-names]")).toBeNull());
    });

    it("empties the input when it stops being a form field", async () => {
        const { rerender } = render(FileUpload, { props: { label: "SIE", name: "sie" } });
        await userEvent.setup().upload(input(), good());
        await rerender({ name: undefined });
        expect(input().files).toHaveLength(0);
    });

    it("a form reset takes the names away, and a cancelled reset does not", async () => {
        const form = document.createElement("form");
        document.body.append(form);
        render(FileUpload, { target: form, props: { label: "SIE", required: true } });
        await userEvent.setup().upload(input(), good());
        form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
        form.reset();
        await new Promise((resolve) => setTimeout(resolve));
        expect(document.querySelector("[data-file-upload-names]")).not.toBeNull();
        form.reset();
        await waitFor(() => expect(document.querySelector("[data-file-upload-names]")).toBeNull());
        form.remove();
    });
});

describe("FileUpload messages", () => {
    it("draws the same rejection anew so it is announced again, but not the app's error", async () => {
        const { rerender } = render(FileUpload, { props: { label: "SIE", accept: ".se" } });
        await drop(wrong());
        const first = screen.getByRole("alert");
        await drop(wrong());
        expect(screen.getByRole("alert")).not.toBe(first);
        await rerender({ error: "Choose another" });
        const own = screen.getByRole("alert");
        await drop(wrong());
        expect(screen.getByRole("alert")).toBe(own);
    });

    it("takes the words of a rejection from the provider", async () => {
        render(ZabiStringsHarness, {
            props: { kind: "FileUpload", strings: { fileUpload: { rejectedType: (names) => `Fel typ: ${names}` } } },
        });
        await drop(wrong());
        expect(screen.getByRole("alert").textContent!.trim()).toBe("Fel typ: b.txt");
    });

    it("says why a file was turned away, describes the input with it, and clears it on the next good file", async () => {
        render(FileUpload, { props: { label: "SIE", accept: ".se", hint: "One file", "aria-describedby": "own" } });
        await drop(wrong());
        const alert = screen.getByRole("alert");
        expect(alert.textContent!.replace(/[\u2068\u2069]/g, "")).toContain("\"b.txt\" can't be used. Accepted types: .se.");
        expect(input().getAttribute("aria-describedby")).toBe(`own ${input().id}-hint ${alert.id}`);
        // Nothing wrong with the field itself: it can still be left empty.
        expect(input().getAttribute("aria-invalid")).toBeNull();
        await drop(good());
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("shows the app's error instead, and nothing with showRejections off", async () => {
        const { rerender } = render(FileUpload, { props: { label: "SIE", accept: ".se", error: "Choose another" } });
        await drop(wrong());
        expect(screen.getByRole("alert").textContent!.trim()).toBe("Choose another");
        expect(input().getAttribute("aria-invalid")).toBe("true");
        await rerender({ error: "", showRejections: false });
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("names the files, says what to do, and never overstates the limit", () => {
        const { rejectedSize: sized, rejectedCount: counted } = FILE_UPLOAD_STRINGS;
        // The names are isolated for right-to-left text (U+2068 ... U+2069); the words around them are what is read here.
        const rejectedSize = (...args: Parameters<typeof sized>) => sized(...args).replace(/[\u2068\u2069]/g, "");
        const rejectedCount = (...args: Parameters<typeof counted>) => counted(...args).replace(/[\u2068\u2069]/g, "");
        expect(rejectedSize(["a"], 10 * 1024 * 1024)).toBe('"a" is too large. Choose files of 10 MB or less.');
        expect(rejectedSize(["a", "b"], 5_000_000)).toBe('"a", "b" are too large. Choose files of 4.7 MB or less.');
        expect(rejectedCount(["a"], 2)).toBe('"a" was left out. Choose up to 2 files at a time.');
        expect(rejectedCount(["a", "b", "c", "d"], 1)).toBe(
            '"a", "b", "c" and 1 more were left out. Choose one file at a time.',
        );
        expect(FILE_UPLOAD_STRINGS.rejectedType(["a"], ".csv,.sie")).toContain("Accepted types: .csv, .sie.");
    });
});

describe("TableSortHeader in a stacked Table", () => {
    it("carries the hook the stacked rules look for", () => {
        const row = document.createElement("tr");
        document.body.append(row);
        render(TableSortHeader, { target: row, props: { label: "Name" } });
        expect(row.querySelector("th")!.hasAttribute("data-table-sort")).toBe(true);
        row.remove();
    });

    it.each([
        ["sm", "max-sm:"],
        ["md", "max-md:"],
        ["lg", "max-lg:"],
        [true, ""],
    ] as const)("stacked=%s carries the rules that show a header row that sorts", (stacked, prefix) => {
        render(TableHarness, { props: { stacked } });
        const classes = screen.getByRole("table").className.split(/\s+/);
        expect(classes).toContain(`${prefix}[&>thead:has([data-table-sort])]:not-sr-only`);
        expect(classes).toContain(`${prefix}[&>thead:has([data-table-sort])>tr>:not([data-table-sort])]:sr-only`);
    });
});
