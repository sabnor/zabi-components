import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import FileUpload from "../src/components/molecules/FileUpload.svelte";
import FileUploadBindHarness from "./fixtures/FileUploadBindHarness.svelte";

/**
 * `bind:files` on FileUpload: the files the field holds, in a variable of
 * the page. It follows a choice, `clear()` and a form reset, so a page that
 * validates in the browser needs no `onfiles` and no `bind:this` to know
 * what is in the field; set to `[]`, it empties the field.
 *
 * `onfiles` is as it was: called with the files of a choice that passed,
 * never with an empty list. An app may call `clear()` from it
 * (tests/alpha-14.test.ts), which a call for the clearing would turn into a
 * loop.
 */

afterEach(cleanup);

const input = () => screen.getByLabelText("SIE") as HTMLInputElement;
const names = () => screen.getByTestId("names").textContent;
const shown = () => document.querySelector("[data-file-upload-names]")?.textContent?.trim() ?? "";
const file = (name: string) => new File(["a"], name);

describe("FileUpload bind:files", () => {
    it("starts empty and takes the files of a choice", async () => {
        render(FileUploadBindHarness, { props: { name: "sie" } });
        expect(names()).toBe("");
        await userEvent.setup().upload(input(), file("a.se"));
        expect(names()).toBe("a.se");
        expect(shown()).toBe("a.se");
    });

    it("holds only the files that passed", async () => {
        render(FileUploadBindHarness, { props: { name: "sie", multiple: true, accept: ".se" } });
        await userEvent.setup({ applyAccept: false }).upload(input(), [file("a.se"), file("b.txt"), file("c.se")]);
        expect(names()).toBe("a.se,c.se");
    });

    it("keeps the files when a later choice has none that pass", async () => {
        render(FileUploadBindHarness, { props: { name: "sie", accept: ".se" } });
        const user = userEvent.setup({ applyAccept: false });
        await user.upload(input(), file("a.se"));
        await user.upload(input(), file("b.txt"));
        expect(names()).toBe("a.se");
    });

    it("is emptied by clear(), and onfiles is not called for it", async () => {
        const onfiles = vi.fn();
        render(FileUploadBindHarness, { props: { name: "sie", onfiles } });
        const user = userEvent.setup();
        await user.upload(input(), file("a.se"));
        expect(onfiles).toHaveBeenCalledTimes(1);
        await user.click(screen.getByRole("button", { name: "Clear" }));
        expect(names()).toBe("");
        expect(shown()).toBe("");
        expect(onfiles).toHaveBeenCalledTimes(1);
    });

    it("is emptied by a form reset, and onfiles is not called for it", async () => {
        const onfiles = vi.fn();
        render(FileUploadBindHarness, { props: { name: "sie", onfiles } });
        const user = userEvent.setup();
        await user.upload(input(), file("a.se"));
        await user.click(screen.getByRole("button", { name: "Reset" }));
        await waitFor(() => expect(names()).toBe(""));
        expect(shown()).toBe("");
        expect(onfiles).toHaveBeenCalledTimes(1);
    });

    it("set to an empty list, empties the field and what it said about the last choice", async () => {
        render(FileUploadBindHarness, { props: { name: "sie", multiple: true, accept: ".se" } });
        const user = userEvent.setup({ applyAccept: false });
        await user.upload(input(), [file("a.se"), file("b.txt")]);
        expect(document.querySelector('[role="alert"]')).not.toBeNull();
        await user.click(screen.getByRole("button", { name: "Empty" }));
        await waitFor(() => expect(shown()).toBe(""));
        expect(names()).toBe("");
        expect(input().value).toBe("");
        expect(document.querySelector('[role="alert"]')).toBeNull();
    });

    it("emptied in place with length = 0, empties the field and what it said about the last choice", async () => {
        const onvalue = vi.fn();
        render(FileUploadBindHarness, { props: { name: "sie", multiple: true, accept: ".se", onvalue } });
        const user = userEvent.setup({ applyAccept: false });
        await user.upload(input(), [file("a.se"), file("b.se"), file("c.txt")]);
        expect(shown()).toContain("a.se");
        expect(document.querySelector('[role="alert"]')).not.toBeNull();
        await user.click(screen.getByRole("button", { name: "Truncate" }));
        await waitFor(() => expect(shown()).toBe(""));
        expect(names()).toBe("");
        expect(input().value).toBe("");
        expect(document.querySelector('[role="alert"]')).toBeNull();
        // It settles: the page is told the empty list and nothing after it.
        const calls = onvalue.mock.calls.length;
        await new Promise((resolve) => setTimeout(resolve, 30));
        expect(onvalue.mock.calls.length).toBe(calls);
        expect(onvalue.mock.lastCall?.[0]).toEqual([]);
    });

    it("a file taken out in place with splice or pop leaves the field with the others", async () => {
        const onvalue = vi.fn();
        const onfiles = vi.fn();
        render(FileUploadBindHarness, { props: { name: "sie", multiple: true, onvalue, onfiles } });
        const user = userEvent.setup();
        await user.upload(input(), [file("a.se"), file("b.se"), file("c.se")]);
        expect(names()).toBe("a.se,b.se,c.se");
        await user.click(screen.getByRole("button", { name: "Remove first" }));
        await waitFor(() => expect(shown()).not.toContain("a.se"));
        expect(shown()).toContain("b.se");
        expect(shown()).toContain("c.se");
        expect(names()).toBe("b.se,c.se");
        await user.click(screen.getByRole("button", { name: "Remove last" }));
        await waitFor(() => expect(shown()).not.toContain("c.se"));
        expect(shown()).toContain("b.se");
        expect(names()).toBe("b.se");
        // The app took them out: no choice was made, and nothing goes round.
        expect(onfiles).toHaveBeenCalledTimes(1);
        const calls = onvalue.mock.calls.length;
        await new Promise((resolve) => setTimeout(resolve, 30));
        expect(onvalue.mock.calls.length).toBe(calls);
        // A choice after it is taken as any other.
        await user.upload(input(), [file("d.se")]);
        expect(names()).toBe("d.se");
        await waitFor(() => expect(shown()).toBe("d.se"));
    });

    it.each([{ required: true }, { required: "mark" as const }])("holds files for %o too", async (props) => {
        render(FileUploadBindHarness, { props });
        await userEvent.setup().upload(input(), file("a.se"));
        expect(names()).toBe("a.se");
    });

    it("holds nothing with neither name nor required: the files go to onfiles only", async () => {
        const onfiles = vi.fn();
        const onvalue = vi.fn();
        render(FileUploadBindHarness, { props: { onfiles, onvalue } });
        await userEvent.setup().upload(input(), file("a.se"));
        expect(onfiles).toHaveBeenCalledTimes(1);
        expect(names()).toBe("");
        expect(onvalue.mock.calls.every(([files]) => files.length === 0)).toBe(true);
    });

    it("unbound, works as before: a drop is taken and shown", async () => {
        const onfiles = vi.fn();
        render(FileUpload, { props: { label: "SIE", name: "sie", onfiles } });
        const dropped = file("a.se");
        await fireEvent.drop(document.querySelector("label[for]")!, { dataTransfer: { types: ["Files"], files: [dropped] } });
        expect(onfiles).toHaveBeenCalledWith([dropped]);
        expect(shown()).toBe("a.se");
    });
});
