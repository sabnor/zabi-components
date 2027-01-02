// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { announce } from "../src/components/util/announce.js";

describe("announce on the server", () => {
    it("does nothing, and starts no timer", () => {
        vi.useFakeTimers();
        expect(() => announce("Your turn", { assertive: true })).not.toThrow();
        expect(vi.getTimerCount()).toBe(0);
        vi.useRealTimers();
    });
});
