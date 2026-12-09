import { cleanup, render, screen } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import Progress from "../src/components/atoms/Progress.svelte";

afterEach(cleanup);

describe("Progress attributes", () => {
    it("puts other attributes on the wrapper and keeps the name on the progressbar", () => {
        // Typed as the component's props, for an editor: svelte-check does not
        // read tests/. The WrapperAttributes story in src/stories/atoms/
        // Progress.stories.ts is what `npm run check` type-checks.
        const props = {
            value: 40,
            "aria-label": "Upload",
            "data-testid": "upload-progress",
            id: "upload-wrapper",
            style: "max-width: 20rem",
            title: "Upload status",
        } satisfies ComponentProps<typeof Progress>;
        render(Progress, props);

        const wrapper = screen.getByTestId("upload-progress");
        const bar = screen.getByRole("progressbar", { name: "Upload" });
        expect(wrapper.contains(bar)).toBe(true);
        expect(wrapper).not.toBe(bar);
        expect(wrapper.id).toBe("upload-wrapper");
        expect(wrapper.getAttribute("style")).toContain("max-width: 20rem");
        expect(wrapper.getAttribute("title")).toBe("Upload status");
        expect(wrapper.hasAttribute("role")).toBe(false);
        expect(wrapper.hasAttribute("aria-label")).toBe(false);
        expect(bar.getAttribute("aria-valuenow")).toBe("40");
    });

    it("sends aria-labelledby to the progressbar, segmented too", () => {
        render(Progress, {
            value: 2,
            max: 5,
            segmented: true,
            "aria-labelledby": "outside-name",
            "data-testid": "steps",
        });
        const wrapper = screen.getByTestId("steps");
        const bar = screen.getByRole("progressbar");
        expect(bar.getAttribute("aria-labelledby")).toBe("outside-name");
        expect(wrapper.hasAttribute("aria-labelledby")).toBe(false);
    });
});
