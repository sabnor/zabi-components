// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import Stepper from "../src/components/molecules/Stepper.svelte";

/**
 * Compiled for the server, with no `document`: the vertical drawing and the
 * steps that are links are in the markup that leaves the server, so both work
 * before any script runs. A link needs none at all.
 */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

const pages = [
    { label: "Cart", description: "Three items", href: "/checkout/cart" },
    { label: "Delivery", description: "Address and time", href: "/checkout/delivery" },
    { label: "Payment", description: "Card or invoice", href: "/checkout/payment" },
];

const steps = (body: string) => body.match(/<li[^>]*class="stepper-step[^"]*"[^>]*>/g) ?? [];
const anchors = (body: string) => body.match(/<a [^>]*>/g) ?? [];

describe("Stepper on the server: vertical", () => {
    it("says the orientation on the host and is the full drawing", () => {
        expect(typeof document).toBe("undefined");
        const { body } = renderOnServer(Stepper, { props: { steps: pages.map(({ label }) => label), current: 1, orientation: "vertical" } });
        expect(body).toMatch(/<nav[^>]*data-orientation="vertical"/);
        expect(body).toMatch(/<nav[^>]*data-layout="full"/);
        expect(body).toMatch(/<nav[^>]*aria-label="Progress"/);
        expect(body.match(/<ol/g)).toHaveLength(1);
        expect(steps(body)).toHaveLength(3);
        expect(body.match(/class="stepper-connector/g)).toHaveLength(2);
    });

    it("works out no width for auto, whatever the labels are", () => {
        const six = ["Uppgifter", "Leveransadress", "Betalningsuppgifter", "Granska beställning", "Bekräftelse", "Klart"];
        const { body } = renderOnServer(Stepper, { props: { steps: six, current: 1, orientation: "vertical" } });
        expect(body).not.toContain("--zabi-stepper-full");
    });

    it("renders each description after its label", () => {
        const { body } = renderOnServer(Stepper, { props: { steps: pages, current: 0, orientation: "vertical" } });
        for (const page of pages) {
            expect(body).toMatch(
                new RegExp(`<span class="stepper-label[^"]*"[^>]*>${page.label}</span>\\s*(<!--[^>]*-->)*\\s*<span class="stepper-description[^"]*">${page.description}</span>`),
            );
        }
    });
});

describe("Stepper on the server: steps that are links", () => {
    it("renders real links for the completed and the current step, with the current one marked", () => {
        const { body } = renderOnServer(Stepper, { props: { steps: pages, current: 1 } });
        const links = anchors(body);
        expect(links).toHaveLength(2);
        expect(links[0]).toContain('href="/checkout/cart"');
        expect(links[0]).not.toContain("aria-current");
        expect(links[1]).toContain('href="/checkout/delivery"');
        expect(links[1]).toContain('aria-current="step"');
        expect(body).not.toContain("/checkout/payment");
        expect(body.match(/aria-current="step"/g)).toHaveLength(1);
        expect(steps(body).some((item) => item.includes("aria-current"))).toBe(false);
        expect(body).toMatch(/<nav[^>]*data-links=""/);
    });

    it("renders no button for a step that is a link, interactive or not", () => {
        const { body } = renderOnServer(Stepper, { props: { steps: pages, current: 2, interactive: true } });
        expect(anchors(body)).toHaveLength(3);
        expect(body).not.toContain("<button");
    });

    it("renders no link at all before the first step is given an address", () => {
        const { body } = renderOnServer(Stepper, {
            props: { steps: [{ label: "Cart" }, pages[1], pages[2]], current: 0 },
        });
        expect(anchors(body)).toHaveLength(0);
        expect(body).not.toContain("data-links");
        expect(steps(body)[0]).toContain('aria-current="step"');
    });
});
