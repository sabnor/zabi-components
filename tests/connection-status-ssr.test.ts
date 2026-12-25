// @vitest-environment node
import { render as renderOnServer } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

import ConnectionStatus from "../src/components/molecules/ConnectionStatus.svelte";

/** Compiled for the server, with no `document` (see tests/zabi-strings-ssr.test.ts for the mock). */
vi.mock("svelte", async () => (await import("./svelte-server.js")).svelteOnServer());

describe("ConnectionStatus on the server (G51)", () => {
    it.each([{}, { online: false }, { online: false, delay: 0 }, { online: true }])("says nothing with %o", (props) => {
        expect(typeof document).toBe("undefined");
        const { body } = renderOnServer(ConnectionStatus, { props });
        expect(body.replace(/<!--.*?-->/g, "").trim()).toBe("");
    });
});
