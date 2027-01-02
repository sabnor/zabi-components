// @vitest-environment node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Stepper from "../src/components/molecules/Stepper.svelte";

/**
 * `orientation` and a step's `href` are additions: a Stepper given neither
 * leaves the server exactly as it did before they existed.
 *
 * The fixture holds the markup of 9.2 for each case below, captured from the
 * component as it was before the two were added. It is never rewritten by a
 * run: the test only writes it when the file is missing, which is how it was
 * made. A difference here means an app's existing Stepper changed.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const FIXTURE = fileURLToPath(new URL("./fixtures/stepper-markup-9.2.json", import.meta.url));

const described = [
    { label: "Details", description: "Name and date" },
    { label: "Ratings", description: "One per round" },
    { label: "Result + notes" },
];

const CASES: Record<string, Record<string, unknown>> = {
    "labels, first step": { steps: ["Details", "Ratings", "Result + notes"] },
    "labels, second step": { steps: ["Details", "Ratings", "Result + notes"], current: 1 },
    "descriptions, last step": { steps: described, current: 2 },
    "interactive": { steps: described, current: 2, interactive: true },
    "full, small": { steps: described, current: 1, layout: "full", size: "sm" },
    "compact, large": { steps: described, current: 1, layout: "compact", size: "lg" },
    "long labels, auto": {
        steps: ["Uppgifter", "Leveransadress", "Betalningsuppgifter", "Granska beställning", "Bekräftelse", "Klart"],
        current: 3,
    },
    "own label, class and attributes": {
        steps: described,
        current: 0,
        label: "Checkout",
        class: "from-the-app",
        id: "checkout-steps",
        "data-testid": "stepper",
    },
    "one step": { steps: ["Only"] },
    "no steps": { steps: [] },
};

const markup = () =>
    Object.fromEntries(
        Object.entries(CASES).map(([name, props]) => [name, renderOnServer(Stepper, { props: props as never }).body]),
    );

describe("Stepper without the new props", () => {
    it("renders byte for byte what 9.2 rendered", () => {
        const now = markup();
        if (!existsSync(FIXTURE)) writeFileSync(FIXTURE, `${JSON.stringify(now, null, 4)}\n`);
        const before = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
        expect(Object.keys(before)).toEqual(Object.keys(CASES));
        for (const name of Object.keys(CASES)) expect(now[name], name).toBe(before[name]);
    });

    it("has no orientation attribute and no link in any of them", () => {
        for (const [name, body] of Object.entries(markup())) {
            expect(body, name).not.toContain("data-orientation");
            expect(body, name).not.toContain("data-links");
            expect(body, name).not.toContain("<a ");
        }
    });
});
