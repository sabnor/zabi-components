<script lang="ts">
    import type { SVGAttributes } from "svelte/elements";
    import { isDevBuild } from "../util/app-shell.js";
    import { cn } from "../util/cn.js";
    import { encodeQr, qrPath, QUIET_ZONE, type QrErrorCorrection } from "../util/qr-code.js";

    /**
     * A QR code: a text, most often an address, as an image a camera reads.
     * Plain SVG, drawn on the server too, with the light margin scanners need.
     *
     * It is dark on light in every theme. Give the address as text or a link
     * beside it as well: whoever reads the page on their only phone has
     * nothing to scan it with, and not everyone can see it.
     *
     * Other attributes (`id`, `data-*`, ...) land on the svg.
     */
    type Props = Omit<
        SVGAttributes<SVGSVGElement>,
        "class" | "children" | "role" | "aria-label" | "viewBox" | "shape-rendering" | "width" | "height"
    > & {
        /**
         * What the code says when it is scanned: an address with its
         * `https://`, or any text. A shorter one gives larger modules, which
         * are easier to scan. Nothing is drawn when it is empty, or longer
         * than a code holds: 2331 bytes at the default level.
         */
        value: string;
        /** What the image is called. Say what scanning it does ("QR code: open the menu"). */
        label: string;
        /**
         * How much of the code can be dirty or covered and still scan: about
         * 7, 15, 25 and 30 % for `L`, `M`, `Q` and `H`. More takes more
         * modules, so each one is smaller.
         */
        errorCorrection?: "L" | "M" | "Q" | "H";
        /**
         * Side of the square, margin included: 8, 12 and 16rem. It never
         * grows wider than what it stands in. For another size pass a width
         * through `class` (`w-full`).
         */
        size?: "sm" | "md" | "lg";
        /** Extra classes for the svg. */
        class?: string;
    };

    let {
        value,
        label,
        errorCorrection = "M",
        size = "md",
        class: className = "",
        ...restProps
    }: Props = $props();

    const SIZES = {
        sm: "w-32",
        md: "w-48",
        lg: "w-64",
    };

    /** A level that is not one of the four, from untyped code, is the default. */
    const level = $derived<QrErrorCorrection>(
        errorCorrection === "L" || errorCorrection === "Q" || errorCorrection === "H" ? errorCorrection : "M",
    );
    const code = $derived(encodeQr(String(value ?? ""), level));
    const side = $derived(code ? code.size + QUIET_ZONE * 2 : 0);

    $effect(() => {
        if (!isDevBuild()) return;
        if (!code) {
            console.warn(
                value
                    ? `[zabi-components] QrCode: \`value\` is longer than a code holds with error correction ${level}; nothing is drawn.`
                    : "[zabi-components] QrCode: `value` is empty; nothing is drawn.",
            );
        } else if (!label) {
            console.warn("[zabi-components] QrCode: without a `label` the image has no accessible name.");
        }
    });
</script>

<!-- Black on white, not theme tokens: a scanner needs dark modules on a light
ground, and many do not read the reverse, so a dark theme, a brand block and
forced colours must not change them. The ground is a shape in the drawing, not
a CSS background, so that print keeps it. `only light` keeps a browser's own
darkening off it. The fill is said twice: the style wins over an app's rule for
every `svg path`, and the attribute is there where a page forbids inline styles. -->
{#if code}
    <svg
        {...restProps}
        class={cn(
            "inline-block h-auto shrink-0 align-middle forced-color-adjust-none [color-scheme:only_light] [max-inline-size:100%]",
            SIZES[size] ?? SIZES.md,
            className,
        )}
        viewBox="0 0 {side} {side}"
        shape-rendering="crispEdges"
        role="img"
        aria-label={label || undefined}
        focusable="false"
    >
        <rect width={side} height={side} fill="#fff" style="fill: #fff" />
        <path d={qrPath(code)} fill="#000" style="fill: #000" />
    </svg>
{/if}
