import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import Button from "../src/components/atoms/Button.svelte";
import Checkbox from "../src/components/atoms/Checkbox.svelte";
import List from "../src/components/atoms/List.svelte";
import TableSortHeader from "../src/components/atoms/TableSortHeader.svelte";
import BottomSheet from "../src/components/molecules/BottomSheet.svelte";
import FileUpload from "../src/components/molecules/FileUpload.svelte";
import { fileMatchesAccept } from "../src/components/util/file-upload";
import { SELECTION_CONTROL_INPUT } from "../src/components/atoms/selection-control.styles";

afterEach(cleanup);

describe("selection control touch target", () => {
    it("stays 44px and ends at the box when nothing follows it", () => {
        const classes = SELECTION_CONTROL_INPUT.split(" ");
        expect(classes).toContain("pointer-coarse:size-[44px]");
        expect(classes).toContain("pointer-coarse:[:is(:last-child,.order-last)>&]:-end-0.5");
        render(Checkbox, { props: { label: "Row", controlPosition: "end" } });
        expect(screen.getByRole("checkbox").parentElement!.matches(":is(:last-child,.order-last)")).toBe(true);
    });
    it("stays centred with a label after it", () => {
        render(Checkbox, { props: { label: "Row" } });
        expect(screen.getByRole("checkbox").parentElement!.matches(":is(:last-child,.order-last)")).toBe(false);
    });
});

describe("BottomSheet", () => {
    it("takes a share for fitMax", () => {
        render(BottomSheet, { props: { isOpen: true, title: "T", fit: true, fitMax: 0.85 } });
        expect(screen.getByRole("dialog").style.maxHeight).toContain("85%");
    });
    it("focuses the panel with focusOnOpen=panel", async () => {
        render(BottomSheet, { props: { isOpen: true, title: "T", focusOnOpen: "panel" } });
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("dialog")));
    });
    it("still focuses the first control by default", async () => {
        render(BottomSheet, { props: { isOpen: true, title: "T" } });
        await waitFor(() => expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true));
        expect(document.activeElement).not.toBe(screen.getByRole("dialog"));
    });
    it("draws the hairline only while scrolled", async () => {
        render(BottomSheet, { props: { isOpen: true, title: "T", headerHairline: true } });
        const box = document.querySelector<HTMLElement>("[data-bottom-sheet-content]")!;
        expect(document.querySelector("[data-sheet-hairline]")).toBeNull();
        box.scrollTop = 20;
        await fireEvent.scroll(box);
        await waitFor(() => expect(document.querySelector("[data-sheet-hairline]")).not.toBeNull());
    });
});

describe("List passes row options", () => {
    it("sets pressed by id", () => {
        render(List, { props: { items: [{ id: "a", label: "A" }, { id: "b", label: "B" }], pressedIds: ["b"], onclick: () => {} } });
        expect(screen.getByRole("button", { name: /B/ }).getAttribute("aria-pressed")).toBe("true");
        expect(screen.getByRole("button", { name: /A/ }).getAttribute("aria-pressed")).toBe("false");
    });
});

describe("Button gradient", () => {
    it("is on by default and can be turned off", () => {
        const on = render(Button, { props: { text: "On" } });
        expect(screen.getByRole("button").className).toContain("bg-control-gradient");
        on.unmount();
        render(Button, { props: { text: "Off", gradient: false } });
        expect(screen.getByRole("button").className).not.toContain("bg-control-gradient");
    });
});

describe("TableSortHeader", () => {
    it("exposes aria-sort and asks for the next order", async () => {
        const onsort = vi.fn();
        const table = document.createElement("tr");
        document.body.append(table);
        render(TableSortHeader, { target: table, props: { label: "Name", direction: "asc", onsort } });
        expect(table.querySelector("th")!.getAttribute("aria-sort")).toBe("ascending");
        await fireEvent.click(screen.getByRole("button", { name: "Name" }));
        expect(onsort.mock.calls[0][0]).toBe("desc");
        table.remove();
    });
});

describe("FileUpload", () => {
    it("matches extensions whatever the MIME type", () => {
        expect(fileMatchesAccept({ name: "BOKF.SE", type: "" }, ".se,.csv")).toBe(true);
        expect(fileMatchesAccept({ name: "a.pdf", type: "application/pdf" }, ".se")).toBe(false);
    });
    it("splits a drop into taken and rejected files", async () => {
        const onfiles = vi.fn();
        const onfilereject = vi.fn();
        render(FileUpload, { props: { label: "SIE", accept: ".se", maxSize: 3, multiple: true, onfiles, onfilereject } });
        const good = new File(["ab"], "a.se");
        const big = new File(["abcd"], "b.se");
        const wrong = new File(["a"], "c.txt");
        const zone = document.querySelector("label[for]")!;
        await fireEvent.drop(zone, { dataTransfer: { types: ["Files"], files: [good, big, wrong] } });
        expect(onfiles).toHaveBeenCalledWith([good]);
        expect(onfilereject).toHaveBeenCalledWith(big, "size");
        expect(onfilereject).toHaveBeenCalledWith(wrong, "type");
    });
    it("names the input by its label", () => {
        render(FileUpload, { props: { label: "SIE file" } });
        expect(screen.getByLabelText("SIE file").getAttribute("type")).toBe("file");
    });
});
