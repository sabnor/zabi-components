/**
 * The encoder behind `QrCode`, written from ISO/IEC 18004: QR Code model 2,
 * versions 1 to 40, all four error correction levels. Pure functions with no
 * DOM, so the server draws the same code as the browser.
 *
 * Internal: not exported from the package.
 */

export type QrErrorCorrection = "L" | "M" | "Q" | "H";

export interface QrMatrix {
    /** Modules along one side, without the quiet zone. */
    size: number;
    version: number;
    /** The data mask that was chosen, 0 to 7. */
    mask: number;
    /** Row by row; 1 is a dark module. */
    modules: Uint8Array;
}

/** The light margin a scanner needs around the code, in modules on each side. */
export const QUIET_ZONE = 4;

const MAX_VERSION = 40;

/** The two bits that name a level in the format information, and its row in the tables below. */
const LEVELS: Record<QrErrorCorrection, { bits: number; row: number }> = {
    L: { bits: 1, row: 0 },
    M: { bits: 0, row: 1 },
    Q: { bits: 3, row: 2 },
    H: { bits: 2, row: 3 },
};

/** Table 9 of the standard: error correction codewords in each block, for versions 1 to 40. */
const EC_PER_BLOCK = [
    [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
];

/** Table 9 again: how many blocks the codewords are divided into. */
const BLOCKS = [
    [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
];

const sizeOf = (version: number) => 17 + 4 * version;

/** Annex E: the rows and columns the alignment patterns are centred on. */
function alignmentCentres(version: number): number[] {
    if (version === 1) return [];
    const count = Math.floor(version / 7) + 2;
    const last = sizeOf(version) - 7;
    // Evenly spaced from the far edge, in even steps; what is left over goes
    // to the first gap. Version 32 is the one the table rounds down.
    const step = version === 32 ? 26 : Math.ceil((last - 6) / (count - 1) / 2) * 2;
    const centres = [6];
    for (let index = count - 2; index >= 0; index -= 1) centres.push(last - index * step);
    return centres;
}

/** Codewords a version holds, data and error correction together. */
function totalCodewords(version: number): number {
    const size = sizeOf(version);
    const centres = alignmentCentres(version).length;
    // Finders with their separators, timing patterns, format information and the dark module.
    let taken = 3 * 64 + 2 * (size - 16) + 31;
    if (centres) {
        // Three of the crossings are finders; those on a timing pattern share five modules with it.
        taken += (centres * centres - 3) * 25 - 2 * (centres - 2) * 5;
    }
    if (version >= 7) taken += 36;
    return Math.floor((size * size - taken) / 8);
}

function dataCodewords(version: number, level: QrErrorCorrection): number {
    const { row } = LEVELS[level];
    return totalCodewords(version) - EC_PER_BLOCK[row][version - 1] * BLOCKS[row][version - 1];
}

/** Bits, most significant first. */
class BitWriter {
    readonly bits: number[] = [];

    push(value: number, length: number): void {
        for (let shift = length - 1; shift >= 0; shift -= 1) this.bits.push((value >>> shift) & 1);
    }
}

const ALPHANUMERIC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

interface Segment {
    /** The mode indicator. */
    mode: number;
    /** Characters, or bytes in byte mode. */
    count: number;
    /** Bits in the character count, for versions 1-9, 10-26 and 27-40. */
    countBits: [number, number, number];
    bitLength: number;
    write: (out: BitWriter) => void;
}

/** The whole value in the most compact mode that can hold it. */
function segmentOf(value: string): Segment {
    const count = value.length;
    if (/^[0-9]+$/.test(value)) {
        return {
            mode: 1,
            count,
            countBits: [10, 12, 14],
            bitLength: Math.floor(count / 3) * 10 + [0, 4, 7][count % 3],
            write(out) {
                for (let at = 0; at < count; at += 3) {
                    const digits = value.slice(at, at + 3);
                    out.push(Number(digits), digits.length * 3 + 1);
                }
            },
        };
    }
    if (/^[0-9A-Z $%*+\-./:]+$/.test(value)) {
        return {
            mode: 2,
            count,
            countBits: [9, 11, 13],
            bitLength: Math.floor(count / 2) * 11 + (count % 2) * 6,
            write(out) {
                for (let at = 0; at < count; at += 2) {
                    const first = ALPHANUMERIC.indexOf(value[at]);
                    if (at + 1 < count) out.push(first * 45 + ALPHANUMERIC.indexOf(value[at + 1]), 11);
                    else out.push(first, 6);
                }
            },
        };
    }
    // UTF-8 with no ECI header in front: scanners recognise it, and some of
    // them do not read a code that has the header.
    const bytes = new TextEncoder().encode(value);
    return {
        mode: 4,
        count: bytes.length,
        countBits: [8, 16, 16],
        bitLength: bytes.length * 8,
        write(out) {
            for (const byte of bytes) out.push(byte, 8);
        },
    };
}

const countBitsFor = (segment: Segment, version: number) =>
    segment.countBits[version < 10 ? 0 : version < 27 ? 1 : 2];

/** The smallest version that holds the segment, or 0 when none does. */
function versionFor(segment: Segment, level: QrErrorCorrection): number {
    for (let version = 1; version <= MAX_VERSION; version += 1) {
        const needed = 4 + countBitsFor(segment, version) + segment.bitLength;
        if (needed <= dataCodewords(version, level) * 8) return version;
    }
    return 0;
}

function dataFor(segment: Segment, version: number, level: QrErrorCorrection): number[] {
    const capacity = dataCodewords(version, level);
    const out = new BitWriter();
    out.push(segment.mode, 4);
    out.push(segment.count, countBitsFor(segment, version));
    segment.write(out);
    // The terminator, shortened when there is no room for all of it, then up to a whole codeword.
    out.push(0, Math.min(4, capacity * 8 - out.bits.length));
    out.push(0, (8 - (out.bits.length % 8)) % 8);

    const codewords: number[] = [];
    for (let at = 0; at < out.bits.length; at += 8) {
        let codeword = 0;
        for (let bit = 0; bit < 8; bit += 1) codeword = (codeword << 1) | out.bits[at + bit];
        codewords.push(codeword);
    }
    for (let pad = 0xec; codewords.length < capacity; pad ^= 0xec ^ 0x11) codewords.push(pad);
    return codewords;
}

/** Multiplication in GF(2^8) with the polynomial of the standard, x^8 + x^4 + x^3 + x^2 + 1. */
function multiply(a: number, b: number): number {
    let product = 0;
    for (; b; b >>= 1) {
        if (b & 1) product ^= a;
        a = (a << 1) ^ (a & 0x80 ? 0x11d : 0);
    }
    return product;
}

/** The Reed-Solomon generator polynomial of a degree, without its leading 1. */
function generatorOf(degree: number): number[] {
    let polynomial = [1];
    let root = 1;
    for (let index = 0; index < degree; index += 1) {
        const next = [...polynomial, 0];
        polynomial.forEach((factor, at) => (next[at + 1] ^= multiply(factor, root)));
        polynomial = next;
        root = multiply(root, 2);
    }
    return polynomial.slice(1);
}

/** What is left after dividing the block by the generator: its error correction codewords. */
function errorCorrectionOf(block: number[], generator: number[]): number[] {
    const remainder = generator.map(() => 0);
    for (const codeword of block) {
        const factor = codeword ^ (remainder.shift() ?? 0);
        remainder.push(0);
        if (factor) generator.forEach((term, at) => (remainder[at] ^= multiply(term, factor)));
    }
    return remainder;
}

/** Every codeword in the order it is drawn: the blocks interleaved, data before error correction. */
function interleave(data: number[], version: number, level: QrErrorCorrection): number[] {
    const { row } = LEVELS[level];
    const blockCount = BLOCKS[row][version - 1];
    const generator = generatorOf(EC_PER_BLOCK[row][version - 1]);
    const shortLength = Math.floor(data.length / blockCount);
    // The blocks that hold one codeword more come last.
    const shortBlocks = blockCount - (data.length % blockCount);

    const blocks: number[][] = [];
    for (let index = 0, at = 0; index < blockCount; index += 1) {
        const length = shortLength + (index < shortBlocks ? 0 : 1);
        blocks.push(data.slice(at, at + length));
        at += length;
    }
    const corrections = blocks.map((block) => errorCorrectionOf(block, generator));

    const out: number[] = [];
    for (const group of [blocks, corrections]) {
        const longest = group[group.length - 1].length;
        for (let at = 0; at < longest; at += 1) {
            for (const block of group) if (at < block.length) out.push(block[at]);
        }
    }
    return out;
}

/** The value followed by the remainder of its division by a BCH generator. */
function withRemainder(value: number, generator: number, degree: number): number {
    let remainder = value << degree;
    while (remainder >= 1 << degree) {
        remainder ^= generator << (Math.clz32(generator) - Math.clz32(remainder));
    }
    return (value << degree) | remainder;
}

/** Everything but the data: which modules are taken, and those whose colour is already known. */
function functionPatterns(version: number): { modules: Uint8Array; taken: Uint8Array } {
    const size = sizeOf(version);
    const modules = new Uint8Array(size * size);
    const taken = new Uint8Array(size * size);
    const set = (row: number, column: number, dark: boolean | number) => {
        if (row < 0 || column < 0 || row >= size || column >= size) return;
        modules[row * size + column] = dark ? 1 : 0;
        taken[row * size + column] = 1;
    };

    for (let at = 0; at < size; at += 1) {
        set(6, at, at % 2 === 0);
        set(at, 6, at % 2 === 0);
    }

    // The three finders, each with its light separator.
    for (const [row, column] of [[3, 3], [3, size - 4], [size - 4, 3]]) {
        for (let y = -4; y <= 4; y += 1) {
            for (let x = -4; x <= 4; x += 1) {
                const ring = Math.max(Math.abs(x), Math.abs(y));
                set(row + y, column + x, ring !== 2 && ring !== 4);
            }
        }
    }

    const centres = alignmentCentres(version);
    const last = centres.length - 1;
    centres.forEach((row, rowIndex) => {
        centres.forEach((column, columnIndex) => {
            const onFinder =
                (rowIndex === 0 && columnIndex === 0) ||
                (rowIndex === 0 && columnIndex === last) ||
                (rowIndex === last && columnIndex === 0);
            if (onFinder) return;
            for (let y = -2; y <= 2; y += 1) {
                for (let x = -2; x <= 2; x += 1) {
                    set(row + y, column + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
                }
            }
        });
    });

    if (version >= 7) {
        const information = withRemainder(version, 0x1f25, 12);
        for (let bit = 0; bit < 18; bit += 1) {
            const dark = (information >> bit) & 1;
            const along = Math.floor(bit / 3);
            const across = size - 11 + (bit % 3);
            set(along, across, dark);
            set(across, along, dark);
        }
    }

    // Kept free for the format information, which depends on the mask.
    drawFormat(set, size, 0);
    return { modules, taken };
}

/** The 15 bits of format information, twice, and the module that is always dark. */
function drawFormat(set: (row: number, column: number, dark: number) => void, size: number, information: number): void {
    for (let bit = 0; bit < 15; bit += 1) {
        const dark = (information >> bit) & 1;
        // Round the top left finder, stepping over the timing patterns.
        if (bit < 8) set(bit < 6 ? bit : bit + 1, 8, dark);
        else set(8, bit === 8 ? 7 : 14 - bit, dark);
        // Below the top right finder and beside the bottom left one.
        if (bit < 8) set(8, size - 1 - bit, dark);
        else set(size - 15 + bit, 8, dark);
    }
    set(size - 8, 8, 1);
}

/** Table 10: where each mask turns a module over. */
const MASKS: Array<(row: number, column: number) => boolean> = [
    (row, column) => (row + column) % 2 === 0,
    (row) => row % 2 === 0,
    (_, column) => column % 3 === 0,
    (row, column) => (row + column) % 3 === 0,
    (row, column) => (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0,
    (row, column) => ((row * column) % 2) + ((row * column) % 3) === 0,
    (row, column) => (((row * column) % 2) + ((row * column) % 3)) % 2 === 0,
    (row, column) => (((row + column) % 2) + ((row * column) % 3)) % 2 === 0,
];

/** Table 11: how hard a masked symbol would be to read. The lowest score is used. */
function penaltyOf(modules: Uint8Array, size: number): number {
    let penalty = 0;
    let dark = 0;

    for (let line = 0; line < size; line += 1) {
        for (const [start, step] of [[line * size, 1], [line, size]]) {
            let run = 0;
            let previous = -1;
            // The last eleven modules. The quiet zone counts as light, so it is
            // read before the line (the zeros here) and after it.
            let recent = 0;
            for (let at = 0; at < size + QUIET_ZONE; at += 1) {
                const inside = at < size;
                const module = inside ? modules[start + at * step] : 0;
                if (inside) {
                    // Five or more alike in a row.
                    run = module === previous ? run + 1 : 1;
                    if (run === 5) penalty += 3;
                    else if (run > 5) penalty += 1;
                    previous = module;
                }
                // Something like a finder (1:1:3:1:1) with four light modules on one side.
                recent = ((recent << 1) | module) & 0x7ff;
                if (recent === 0b10111010000 || recent === 0b00001011101) penalty += 40;
            }
        }
    }

    for (let row = 0; row < size; row += 1) {
        for (let column = 0; column < size; column += 1) {
            const at = row * size + column;
            const module = modules[at];
            dark += module;
            // Blocks of two by two alike.
            if (
                row + 1 < size &&
                column + 1 < size &&
                module === modules[at + 1] &&
                module === modules[at + size] &&
                module === modules[at + size + 1]
            ) {
                penalty += 3;
            }
        }
    }

    // Ten for each whole 5 % the dark share is away from a half.
    return penalty + Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
}

/**
 * The code for a value, in the smallest version that holds it at that level.
 * `null` when the value is empty or no version holds it.
 *
 * The mask is the one with the lowest penalty score; `mask` picks one, for a
 * test that compares with a code whose mask is known.
 */
export function encodeQr(value: string, level: QrErrorCorrection, mask?: number): QrMatrix | null {
    // Even as digits no code holds more, so a very long text is not encoded to find that out.
    if (!value || value.length > 7089) return null;
    const segment = segmentOf(value);
    const version = versionFor(segment, level);
    if (!version) return null;

    const size = sizeOf(version);
    const { modules: base, taken } = functionPatterns(version);
    const codewords = interleave(dataFor(segment, version, level), version, level);

    // Two columns at a time from the right, up and down in turns, past the
    // vertical timing pattern. What is left over at the end stays light.
    let bit = 0;
    for (let pair = 0, right = size - 1; right > 0; pair += 1, right -= right === 8 ? 3 : 2) {
        for (let step = 0; step < size; step += 1) {
            const row = pair % 2 === 0 ? size - 1 - step : step;
            for (const at of [row * size + right, row * size + right - 1]) {
                if (taken[at]) continue;
                base[at] = ((codewords[bit >> 3] ?? 0) >> (7 - (bit & 7))) & 1;
                bit += 1;
            }
        }
    }

    let best: QrMatrix | null = null;
    let lowest = Infinity;
    for (let candidate = 0; candidate < MASKS.length; candidate += 1) {
        if (mask !== undefined && candidate !== mask) continue;
        const modules = base.slice();
        for (let at = 0; at < modules.length; at += 1) {
            if (!taken[at] && MASKS[candidate](Math.floor(at / size), at % size)) modules[at] ^= 1;
        }
        const format = withRemainder((LEVELS[level].bits << 3) | candidate, 0x537, 10) ^ 0x5412;
        drawFormat((row, column, dark) => (modules[row * size + column] = dark), size, format);
        const penalty = penaltyOf(modules, size);
        if (penalty < lowest) {
            lowest = penalty;
            best = { size, version, mask: candidate, modules };
        }
    }
    return best;
}

/** The dark modules as one path, a rectangle for each run in a row, moved in by the quiet zone. */
export function qrPath({ size, modules }: QrMatrix): string {
    let path = "";
    for (let row = 0; row < size; row += 1) {
        for (let column = 0; column < size; column += 1) {
            if (!modules[row * size + column]) continue;
            const start = column;
            while (column + 1 < size && modules[row * size + column + 1]) column += 1;
            const width = column - start + 1;
            path += `M${start + QUIET_ZONE} ${row + QUIET_ZONE}h${width}v1h-${width}z`;
        }
    }
    return path;
}
