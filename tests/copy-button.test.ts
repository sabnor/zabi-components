import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import CodeBlock from "../src/components/atoms/CodeBlock.svelte";
import CopyButton from "../src/components/atoms/CopyButton.svelte";

/**
 * CopyButton (G24). What it copied, what it says after, and that a browser
 * that refuses is heard and seen, in CodeBlock as well.
 */

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

function clipboard(writeText: (text: string) => Promise<void>) {
    const spy = vi.fn(writeText);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: spy } });
    return spy;
}
const works = () => clipboard(async () => {});
const refuses = () => clipboard(async () => Promise.reject(new Error("NotAllowedError")));

const button = () => screen.getByRole("button");
const status = () => screen.getByRole("status");

describe("CopyButton", () => {
    it("copies the value and says so, in a region that was there before", async () => {
        const writeText = works();
        render(CopyButton, { value: "7F3K", copyLabel: "Copy the code", copiedLabel: "Code copied" });
        const region = status();
        expect(region.textContent).toBe("");
        await fireEvent.click(screen.getByRole("button", { name: "Copy the code" }));
        expect(writeText).toHaveBeenCalledWith("7F3K");
        await waitFor(() => expect(region.textContent).toBe("Code copied"));
        expect(status()).toBe(region);
        expect(button().getAttribute("aria-label")).toBe("Code copied");
    });

    it("says when the browser refuses", async () => {
        refuses();
        render(CopyButton, { value: "7F3K" });
        await fireEvent.click(button());
        await waitFor(() => expect(status().textContent).toBe("Could not copy"));
        expect(button().getAttribute("aria-label")).toBe("Could not copy");
    });

    it("says the same where there is no clipboard at all, as without HTTPS", async () => {
        vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
        render(CopyButton, { value: "7F3K" });
        await fireEvent.click(button());
        await waitFor(() => expect(status().textContent).toBe("Could not copy"));
    });

    it("says it again after a second press, though the words are the same", async () => {
        vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
        render(CopyButton, { value: "7F3K" });
        await fireEvent.click(button());
        await waitFor(() => expect(status().textContent).toBe("Could not copy"));
        // Another text, though it reads the same: a region emptied and filled
        // again before the browser has looked is not read again.
        const nbsp = String.fromCharCode(160);
        await fireEvent.click(button());
        await waitFor(() => expect(status().textContent).toBe(`Could not copy${nbsp}`));
        await fireEvent.click(button());
        await waitFor(() => expect(status().textContent).toBe("Could not copy"));
    });

    it("goes back to its own name: after two seconds, five when it failed", async () => {
        vi.useFakeTimers();
        works();
        const { unmount } = render(CopyButton, { value: "7F3K" });
        await fireEvent.click(button());
        await vi.advanceTimersByTimeAsync(1900);
        expect(button().getAttribute("aria-label")).toBe("Copied");
        await vi.advanceTimersByTimeAsync(200);
        expect(button().getAttribute("aria-label")).toBe("Copy");
        expect(status().textContent).toBe("");
        unmount();

        refuses();
        render(CopyButton, { value: "7F3K" });
        await fireEvent.click(button());
        await vi.advanceTimersByTimeAsync(4900);
        expect(button().getAttribute("aria-label")).toBe("Could not copy");
        await vi.advanceTimersByTimeAsync(200);
        expect(button().getAttribute("aria-label")).toBe("Copy");
    });

    it("a second press counts from that press, and an answer to an earlier one is ignored", async () => {
        vi.useFakeTimers();
        let refuseFirst: (reason: Error) => void = () => {};
        let calls = 0;
        clipboard(() => (calls++ === 0 ? new Promise((_, reject) => (refuseFirst = reject)) : Promise.resolve()));
        render(CopyButton, { value: "7F3K" });
        await fireEvent.click(button());
        await fireEvent.click(button());
        await vi.advanceTimersByTimeAsync(0);
        expect(status().textContent).toBe("Copied");
        refuseFirst(new Error("late"));
        await vi.advanceTimersByTimeAsync(0);
        expect(status().textContent).toBe("Copied");
    });

    it("leaves no timer behind when it goes away before the answer", async () => {
        vi.useFakeTimers();
        let answer: () => void = () => {};
        clipboard(() => new Promise((resolve) => (answer = resolve)));
        const { unmount } = render(CopyButton, { value: "7F3K" });
        await fireEvent.click(button());
        unmount();
        answer();
        await vi.advanceTimersByTimeAsync(0);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("draws the label with showLabel, and never submits a form", async () => {
        works();
        render(CopyButton, { value: "7F3K", showLabel: true, copyLabel: "Copy the code", copiedLabel: "Code copied" });
        expect(button().textContent?.trim()).toBe("Copy the code");
        expect(button().hasAttribute("aria-label")).toBe(false);
        expect(button().getAttribute("type")).toBe("button");
        await fireEvent.click(button());
        await waitFor(() => expect(button().textContent?.trim()).toBe("Code copied"));
    });

    it("does nothing while disabled", async () => {
        const writeText = works();
        render(CopyButton, { value: "7F3K", disabled: true });
        // The element's own click, as a user's: a dispatched event reaches a disabled button in jsdom.
        button().click();
        expect(writeText).not.toHaveBeenCalled();
    });
});

describe("CopyButton onresult", () => {
    it("is called once with how it went", async () => {
        works();
        const onresult = vi.fn();
        render(CopyButton, { value: "7F3K", onresult });
        expect(onresult).not.toHaveBeenCalled();
        await fireEvent.click(button());
        await waitFor(() => expect(onresult).toHaveBeenCalledTimes(1));
        expect(onresult).toHaveBeenCalledWith({ copied: true });
        expect(button().getAttribute("aria-label")).toBe("Copied");
    });

    it("says false when the browser refuses, and where there is no clipboard", async () => {
        const onresult = vi.fn();
        refuses();
        render(CopyButton, { value: "7F3K", onresult });
        await fireEvent.click(button());
        await waitFor(() => expect(onresult).toHaveBeenLastCalledWith({ copied: false }));
        expect(button().getAttribute("aria-label")).toBe("Could not copy");
        vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
        await fireEvent.click(button());
        await waitFor(() => expect(onresult).toHaveBeenCalledTimes(2));
        expect(onresult).toHaveBeenLastCalledWith({ copied: false });
    });

    it("answers for the last press only, as the button does, and not after it is gone", async () => {
        const answers: Array<(ok: boolean) => void> = [];
        clipboard(() => new Promise((resolve, reject) => answers.push((ok) => (ok ? resolve() : reject(new Error("no"))))));
        const onresult = vi.fn();
        const { unmount } = render(CopyButton, { value: "7F3K", onresult });
        await fireEvent.click(button());
        await fireEvent.click(button());
        answers[1](true);
        answers[0](false);
        await new Promise((resolve) => setTimeout(resolve));
        expect(onresult.mock.calls).toEqual([[{ copied: true }]]);
        await fireEvent.click(button());
        unmount();
        answers[2](true);
        await new Promise((resolve) => setTimeout(resolve));
        expect(onresult).toHaveBeenCalledTimes(1);
    });

    it("does not reach the element as an attribute", () => {
        render(CopyButton, { value: "7F3K", onresult: () => {} });
        expect(button().hasAttribute("onresult")).toBe(false);
    });
});

describe("CodeBlock", () => {
    it("says when the code could not be copied, in the app's words", async () => {
        refuses();
        render(CodeBlock, { code: "let a = 1;", failedLabel: "Det gick inte att kopiera" });
        await fireEvent.click(button());
        await waitFor(() => expect(status().textContent).toBe("Det gick inte att kopiera"));
    });
});
