import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import CommonWordsHarness from "./fixtures/CommonWordsHarness.svelte";

/**
 * The chart table headings and the sidebar's sign-out row were English an app
 * could only replace one prop at a time. They are common words now: said in
 * English with no provider, in the provider's words with one, and a prop on
 * the component still wins over both.
 */

afterEach(cleanup);

const sv = {
    common: { chartCategory: "Kategori", chartValue: "Värde", chartShare: "Andel", signOut: "Logga ut" },
    // The row's second line is the panel's own sentence, which starts with the same English words.
    sidebarAccountPanel: { signOut: "Avsluta sessionen" },
};
const said = () => document.body.textContent ?? "";
const headings = () => [...document.querySelectorAll("th[scope=col]")].map((cell) => cell.textContent?.trim());

describe("chart table headings and the sign-out row", () => {
    it("are English with no provider", () => {
        render(CommonWordsHarness);
        expect(headings()).toEqual(["Category", "Value", "Category", "Value", "Share"]);
        expect(said()).toContain("Sign out");
    });

    it("are the provider's words under one", () => {
        render(CommonWordsHarness, { strings: sv });
        expect(headings()).toEqual(["Kategori", "Värde", "Kategori", "Värde", "Andel"]);
        expect(said()).toContain("Logga ut");
        expect(said()).not.toContain("Sign out");
    });

    it("a prop on the component wins over the provider", () => {
        render(CommonWordsHarness, { strings: sv, own: true });
        expect(headings()).toEqual(["Own category", "Värde", "Kategori", "Värde", "Own share"]);
        expect(said()).toContain("Own sign out");
        expect(said()).not.toContain("Logga ut");
    });
});
