import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Button from "../src/components/atoms/Button.svelte";
import IconButton from "../src/components/atoms/IconButton.svelte";

/**
 * docs/VARIANTS.md tells an app to make a Button 44px tall with a mouse too by
 * `class="min-h-11"`, and an IconButton by `size-11` (docs/GAPS.md, G54). What
 * it measures is in playwright/button-height-class.spec.ts.
 */

afterEach(cleanup);
const classes = () => screen.getByRole("button").className.split(/\s+/);

describe("44px by class", () => {
    it.each(["sm", "md"] as const)("Button %s: the height is replaced, the text size and the wrapping are not", (size) => {
        render(Button, { text: "Search", size, class: "min-h-11" });
        const list = classes();
        expect(list.filter((name) => /^(min-h|h|size)-/.test(name))).toEqual(["min-h-11"]);
        expect(list).toContain("text-sm");
        expect(list).toContain("pointer-coarse:min-h-11");
    });

    it.each(["sm", "md"] as const)("IconButton %s: the square is replaced", (size) => {
        render(IconButton, { label: "Filter", size, class: "size-11" });
        expect(classes().filter((name) => /^(min-h|h|w|size)-/.test(name))).toEqual(["size-11"]);
    });
});
