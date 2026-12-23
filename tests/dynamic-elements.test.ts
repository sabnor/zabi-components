import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

// @ts-expect-error a plain script, no types
import { dynamicElementLines } from "../scripts/dynamic-elements.js";

/**
 * `npm run check` refuses `<svelte:element>` in src/components
 * (scripts/check-component-imports.js). This holds what the check finds.
 */
describe("the check for dynamic elements", () => {
    it("finds the tag whatever follows its name", () => {
        expect(dynamicElementLines('<svelte:element this={tag}>')).toEqual([1]);
        expect(dynamicElementLines("<div>\n<svelte:element>\n</div>")).toEqual([2]);
        expect(dynamicElementLines("<svelte:element/>")).toEqual([1]);
    });

    it("finds a tag whose attributes start on the next line", () => {
        expect(dynamicElementLines('<p>\n    <svelte:element\n        this={tag}\n    >\n</p>')).toEqual([2]);
        expect(dynamicElementLines("<svelte:element\r\n this={tag}>")).toEqual([1]);
        expect(dynamicElementLines("<svelte:element")).toEqual([1]);
    });

    it("leaves a comment that names it, and other tags", () => {
        expect(dynamicElementLines("<!-- not a <svelte:element\n here -->\n<div></div>")).toEqual([]);
        expect(dynamicElementLines("<svelte:elementary>\n</svelte:element>")).toEqual([]);
    });

    it("no component in src/components has one", () => {
        const root = path.join(__dirname, "..", "src", "components");
        const found: string[] = [];
        for (const name of fs.readdirSync(root, { recursive: true }) as string[]) {
            if (!name.endsWith(".svelte")) continue;
            for (const line of dynamicElementLines(fs.readFileSync(path.join(root, name), "utf8"))) found.push(`${name}:${line}`);
        }
        expect(found).toEqual([]);
    });
});
