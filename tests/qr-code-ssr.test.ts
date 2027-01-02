// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import QrCode from "../src/components/atoms/QrCode.svelte";
import { encodeQr, qrPath } from "../src/components/util/qr-code";

/** Compiled for the server, with no `document`; see avatar-ssr.test.ts. */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("QrCode on the server", () => {
    it("renders the whole code with its name", () => {
        expect(typeof document).toBe("undefined");
        const value = "https://example.com/join";
        const { body } = renderOnServer(QrCode, { props: { value, label: "Join the quiz" } });
        expect(body).toMatch(/<svg[^>]*role="img"[^>]*aria-label="Join the quiz"/);
        expect(body).toContain(`d="${qrPath(encodeQr(value, "M")!)}"`);
    });

    it("renders nothing, and does not throw, for a value that cannot be drawn", () => {
        for (const value of ["", "a".repeat(20000), undefined as unknown as string]) {
            expect(renderOnServer(QrCode, { props: { value, label: "Code" } }).body).not.toContain("<svg");
        }
    });
});
