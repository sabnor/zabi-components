import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import FileUpload from "../src/components/molecules/FileUpload.svelte";
import { FILE_UPLOAD_STRINGS, readableFileSize } from "../src/components/util/file-upload";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

const input = () => screen.getByLabelText("SIE") as HTMLInputElement;
const drop = (...files: File[]) =>
    fireEvent.drop(document.querySelector("label[for]")!, { dataTransfer: { types: ["Files"], files } });
const named = (name: string, type = "") => new File(["a"], name, { type });
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;
const FSI = "⁨";
const PDI = "⁩";
const NBSP = " ";

describe("maxFiles below 1 or not a number is no limit", () => {
    it.each([0, -1, 0.5, Number.NaN])("%s takes every file, and says so in development", async (maxFiles) => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const onfiles = vi.fn();
        const files = [named("a.se"), named("b.se"), named("c.se")];
        render(FileUpload, { props: { label: "SIE", multiple: true, maxFiles, onfiles } });
        await drop(...files);
        expect(onfiles).toHaveBeenCalledWith(files);
        expect(screen.queryByRole("alert")).toBeNull();
        expect(warn).toHaveBeenCalled();
        expect(String(warn.mock.calls[0][0])).toContain("maxFiles");
    });

    it("a limit of 2.7 is 2, and the message names 2", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(FileUpload, { props: { label: "SIE", multiple: true, maxFiles: 2.7 } });
        await drop(named("a.se"), named("b.se"), named("c.se"));
        expect(alertText()).toContain("Choose up to 2 files at a time.");
        expect(warn).not.toHaveBeenCalled();
    });

    it("no maxFiles is no limit and no warning", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const onfiles = vi.fn();
        render(FileUpload, { props: { label: "SIE", multiple: true, onfiles } });
        await drop(named("a.se"), named("b.se"));
        expect(onfiles).toHaveBeenCalled();
        expect(warn).not.toHaveBeenCalled();
    });
});

describe("a file added right after a form reset", () => {
    it("is kept, not wiped by the reset that is handled in a task", async () => {
        const form = document.createElement("form");
        document.body.append(form);
        render(FileUpload, { target: form, props: { label: "SIE", name: "sie" } });
        await drop(named("old.se"));
        expect(document.querySelector("[data-file-upload-names]")!.textContent).toContain("old.se");
        form.reset();
        await drop(named("new.se"));
        await new Promise((resolve) => setTimeout(resolve, 30));
        const shown = document.querySelector("[data-file-upload-names]");
        expect(shown?.textContent).toContain("new.se");
        expect(shown?.textContent).not.toContain("old.se");
        form.remove();
    });

    it("files the app puts in the input itself, with no change event, are kept too", async () => {
        const form = document.createElement("form");
        document.body.append(form);
        render(FileUpload, { target: form, props: { label: "SIE", name: "sie" } });
        await drop(named("old.se"));
        form.reset();
        // What the browser holds after the reset, then what the app sets.
        Object.defineProperty(input(), "files", { configurable: true, value: [named("set.se")] });
        await new Promise((resolve) => setTimeout(resolve, 30));
        const shown = document.querySelector("[data-file-upload-names]");
        expect(shown?.textContent).toContain("set.se");
        expect(shown?.textContent).not.toContain("old.se");
        form.remove();
    });

    it("a reset with nothing added still empties it", async () => {
        const form = document.createElement("form");
        document.body.append(form);
        render(FileUpload, { target: form, props: { label: "SIE", name: "sie" } });
        await drop(named("old.se"));
        form.reset();
        await waitFor(() => expect(document.querySelector("[data-file-upload-names]")).toBeNull());
        form.remove();
    });
});

describe("file names in right-to-left text", () => {
    it("the list wraps each name in bdi", async () => {
        render(FileUpload, { props: { label: "SIE", name: "sie", multiple: true } });
        await drop(named("שלום.se"), named("b.se"));
        const bdis = Array.from(document.querySelectorAll("[data-file-upload-names] bdi"));
        expect(bdis.map((bdi) => bdi.textContent)).toEqual(["שלום.se", "b.se"]);
    });

    it("the messages isolate each name", async () => {
        render(FileUpload, { props: { label: "SIE", accept: ".se" } });
        await drop(named("שלום.txt"));
        expect(alertText()).toContain(`"${FSI}שלום.txt${PDI}"`);
    });

    it("what a custom string is given is the plain names", async () => {
        const rejectedType = vi.fn(() => "x");
        render(FileUpload, { props: { label: "SIE", accept: ".se", strings: { rejectedType } } });
        await drop(named("b.txt"));
        expect(rejectedType).toHaveBeenCalledWith(["b.txt"], ".se");
    });
});

describe("sizes in the reader's language", () => {
    it("English is as it was", () => {
        expect(readableFileSize(512)).toBe("512 bytes");
        expect(readableFileSize(1)).toBe("1 byte");
        expect(readableFileSize(1.5 * 1024 ** 2)).toBe("1.5 MB");
        expect(readableFileSize(1.5 * 1024 ** 2, "en-GB")).toBe("1.5 MB");
    });

    it("Swedish has a decimal comma and a no-break space", () => {
        expect(readableFileSize(1.5 * 1024 ** 2, "sv")).toBe(`1,5${NBSP}MB`);
        expect(readableFileSize(10 * 1024 ** 2, "sv-SE")).toBe(`10${NBSP}MB`);
        expect(readableFileSize(512, "sv")).toBe(`512${NBSP}byte`);
        expect(readableFileSize(1536, "sv")).toBe(`1,5${NBSP}KB`);
    });

    it("rounds down in any language", () => {
        expect(readableFileSize(1.99 * 1024 ** 2, "sv")).toBe(`1,9${NBSP}MB`);
    });

    it("a locale on the component reaches the message", async () => {
        render(FileUpload, { props: { label: "SIE", locale: "sv", maxSize: 1.5 * 1024 ** 2 } });
        await drop(new File([new Uint8Array(2 * 1024 ** 2)], "a.se"));
        expect(alertText()).toContain(`1,5${NBSP}MB`);
    });

    it("the default strings take the locale as a third argument", () => {
        expect(FILE_UPLOAD_STRINGS.rejectedSize(["a"], 1.5 * 1024 ** 2, "sv")).toContain(`1,5${NBSP}MB`);
    });
});

describe("the hint", () => {
    it("is not drawn again when a rejection is", async () => {
        render(FileUpload, { props: { label: "SIE", accept: ".se", hint: "One file" } });
        const hint = screen.getByText("One file");
        await drop(named("a.txt"));
        await drop(named("b.txt"));
        expect(screen.getByText("One file")).toBe(hint);
        expect(input().getAttribute("aria-describedby")).toContain(hint.id);
        // The message still comes before the hint.
        const message = screen.getByRole("alert");
        expect(message.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
});

describe("a cancelled file chooser", () => {
    it("clears what was said about the last choice, and leaves the files", async () => {
        render(FileUpload, { props: { label: "SIE", name: "sie", accept: ".se" } });
        await drop(named("a.se"));
        await drop(named("b.txt"));
        expect(alertText()).toContain("b.txt");
        await fireEvent(input(), new Event("cancel"));
        expect(screen.queryByRole("alert")).toBeNull();
        expect(document.querySelector("[data-file-upload-names]")!.textContent).toContain("a.se");
    });

    it("leaves the app's own error alone", async () => {
        render(FileUpload, { props: { label: "SIE", error: "Choose another" } });
        await fireEvent(input(), new Event("cancel"));
        expect(alertText()?.trim()).toBe("Choose another");
    });
});
