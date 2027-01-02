import { createHash } from "node:crypto";

import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import QrCode from "../src/components/atoms/QrCode.svelte";
import { encodeQr, type QrErrorCorrection } from "../src/components/util/qr-code";
import recorded from "./fixtures/qr-codes.json";

/**
 * The codes in fixtures/qr-codes.json were made by another encoder (the npm
 * package `qrcode` 1.5.4, not a dependency here): seven whole codes, and the
 * fullest code of every version and level as `[bytes, mask, hash]`, with the
 * value "a" repeated. Two encoders may choose different masks for the same
 * value, so the mask is taken from the record.
 */
const LEVELS: QrErrorCorrection[] = ["L", "M", "Q", "H"];
const full = recorded.full as unknown as Record<QrErrorCorrection, [number, number, string][]>;

function rowsOf(code: { size: number; modules: Uint8Array } | null): string[] {
    if (!code) return [];
    return Array.from({ length: code.size }, (_, row) =>
        code.modules.slice(row * code.size, (row + 1) * code.size).join(""),
    );
}

/** The path drawn on a grid, so that a wrong rectangle shows. */
function rowsOfDrawing(svg: Element): string[] {
    const side = Number(svg.getAttribute("viewBox")!.split(" ")[2]);
    const grid = Array.from({ length: side }, () => Array<number>(side).fill(0));
    const d = svg.querySelector("path")!.getAttribute("d")!;
    const runs = [...d.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)];
    expect(runs.map((run) => run[0]).join("")).toBe(d);
    for (const [, x, y, width, back] of runs) {
        expect(back).toBe(width);
        for (let at = 0; at < Number(width); at += 1) grid[Number(y)][Number(x) + at] += 1;
    }
    return grid.map((row) => row.join(""));
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe("the encoder", () => {
    it.each(recorded.codes)("draws $value at $level as another encoder does", ({ value, level, version, mask, rows }) => {
        const code = encodeQr(value, level as QrErrorCorrection, mask);
        expect(code?.version).toBe(version);
        expect(rowsOf(code)).toEqual(rows);
    });

    it.each(LEVELS)("fills every version at level %s as another encoder does, and goes up one when it is full", (level) => {
        expect(full[level]).toHaveLength(40);
        full[level].forEach(([bytes, mask, hash], index) => {
            const code = encodeQr("a".repeat(bytes), level, mask);
            expect(code?.version, `${bytes} bytes`).toBe(index + 1);
            expect(createHash("sha256").update(rowsOf(code).join("")).digest("hex").slice(0, 16), `version ${index + 1}`).toBe(hash);
            const next = encodeQr("a".repeat(bytes + 1), level, 0);
            expect(next?.version).toBe(index === 39 ? undefined : index + 2);
        });
    });

    it("holds as many digits and capitals as the standard says, and no more", () => {
        for (const [level, digits, capitals] of [["L", 7089, 4296], ["M", 5596, 3391], ["Q", 3993, 2420], ["H", 3057, 1852]] as const) {
            expect(encodeQr("7".repeat(digits), level, 0)?.version).toBe(40);
            expect(encodeQr("7".repeat(digits + 1), level, 0)).toBeNull();
            expect(encodeQr("A".repeat(capitals), level, 0)?.version).toBe(40);
            expect(encodeQr("A".repeat(capitals + 1), level, 0)).toBeNull();
        }
    });

    it("chooses one mask, the same each time, and takes half a surrogate pair without throwing", () => {
        const first = encodeQr("https://example.com", "M")!;
        expect(first.mask).toBeGreaterThanOrEqual(0);
        expect(first.mask).toBeLessThan(8);
        expect(encodeQr("https://example.com", "M")).toEqual(first);
        expect(encodeQr("\ud83d", "M")).toEqual(encodeQr("\ufffd", "M"));
    });
});

describe("QrCode", () => {
    const url = "https://example.com/join";

    it("is one image with its name, a light ground and one path", () => {
        render(QrCode, { value: url, label: "Join the quiz", id: "code", "data-testid": "code" } as never);
        const svg = screen.getByRole("img", { name: "Join the quiz" });
        expect(svg.id).toBe("code");
        expect(svg.dataset.testid).toBe("code");
        expect(svg.getAttribute("shape-rendering")).toBe("crispEdges");
        expect([...svg.children].map((child) => child.tagName)).toEqual(["rect", "path"]);
        const side = svg.getAttribute("viewBox")!.split(" ")[2];
        expect(svg.querySelector("rect")!.getAttribute("width")).toBe(side);
        expect(svg.querySelector("rect")!.getAttribute("height")).toBe(side);
        expect(svg.querySelector("rect")!.getAttribute("fill")).toBe("#fff");
        expect(svg.querySelector("path")!.getAttribute("fill")).toBe("#000");
    });

    it("draws the encoder's modules inside four light ones on every side", () => {
        const { container } = render(QrCode, { value: url, label: "Code" });
        const rows = rowsOf(encodeQr(url, "M"));
        const blank = "0".repeat(rows.length + 8);
        const margin = Array<string>(4).fill(blank);
        expect(rowsOfDrawing(container.querySelector("svg")!)).toEqual([
            ...margin,
            ...rows.map((row) => `0000${row}0000`),
            ...margin,
        ]);
    });

    it("follows value and errorCorrection, with M as the default and for a level that does not exist", async () => {
        const { container, rerender } = render(QrCode, { value: url, label: "Code" });
        const path = () => container.querySelector("path")!.getAttribute("d");
        const medium = path();
        await rerender({ errorCorrection: "H" });
        expect(path()).not.toBe(medium);
        await rerender({ errorCorrection: "X" as never });
        expect(path()).toBe(medium);
        await rerender({ value: `${url}?a=1` });
        expect(path()).not.toBe(medium);
    });

    it("takes its size from size, and a width in class wins", async () => {
        const { container, rerender } = render(QrCode, { value: url, label: "Code" });
        const classes = () => container.querySelector("svg")!.getAttribute("class")!.split(" ");
        expect(classes()).toContain("w-48");
        await rerender({ size: "lg" });
        expect(classes()).toContain("w-64");
        await rerender({ class: "w-full" });
        expect(classes()).toContain("w-full");
        expect(classes()).not.toContain("w-64");
    });

    it("draws nothing for an empty or too long value, says so in a dev build, and comes back", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const { container, rerender } = render(QrCode, { value: "", label: "Code" });
        expect(container.querySelector("svg")).toBeNull();
        expect(warn).toHaveBeenLastCalledWith(expect.stringContaining("`value` is empty"));
        await rerender({ value: "a".repeat(2332) });
        expect(container.querySelector("svg")).toBeNull();
        expect(warn).toHaveBeenLastCalledWith(expect.stringContaining("error correction M"));
        expect(warn).toHaveBeenCalledTimes(2);
        await rerender({ value: undefined as never });
        expect(container.querySelector("svg")).toBeNull();
        await rerender({ value: url });
        expect(container.querySelector("svg")).not.toBeNull();
        expect(warn).toHaveBeenCalledTimes(3);
    });

    it("says in a dev build that the name is missing", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(QrCode, { value: url, label: "" });
        expect(warn).toHaveBeenCalledWith(expect.stringContaining("`label`"));
    });
});
