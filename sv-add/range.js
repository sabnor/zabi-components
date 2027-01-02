/**
 * The highest major version a dependency range allows, read from the range as
 * it stands in a package.json. It imports nothing.
 *
 * The add-on asks one question of a project's `svelte` and `tailwindcss`
 * ranges: can this project be on the major the library needs? The first
 * number of the range is the wrong answer for `^3 || ^4` and for
 * `>=3.4.0 <5`, which both allow 4.
 *
 *     highestMajor('^4.1.0')          4
 *     highestMajor('^3 || ^4')        4
 *     highestMajor('>=3.4.0 <5')      4
 *     highestMajor('>=3.4.0')         Infinity   no upper end
 *     highestMajor('latest')          NaN        not a range of versions
 *
 * NaN compares false with everything, so a range that cannot be read is not
 * held against the project.
 */

const WILDCARD = /^[x*]$/i;

/** The major of `1.2.3`, `1.2`, `1`, `v1.2.3`; Infinity for `x` and `*`; NaN for anything else. */
function majorOf(version) {
    const text = version.replace(/^[v=]+/i, '');
    const first = text.split('.')[0];
    if (WILDCARD.test(first)) return Number.POSITIVE_INFINITY;
    return /^\d+$/.test(first) ? Number(first) : Number.NaN;
}

/** `<5`, `<5.0.0` and `<5.0.0-0` stop below 5; `<5.1.0` still allows 5. */
function belowMajor(version) {
    const major = majorOf(version);
    const [, minor = '0', patch = '0'] = version.replace(/^[v=]+/i, '').split(/[.-]/);
    const atStart = /^(0|x|\*)$/i.test(minor) && /^(0|x|\*)$/i.test(patch);
    return atStart ? major - 1 : major;
}

/** One alternative of a range (the part between `||`): the highest major it allows. */
function highestOfSet(set) {
    const text = set.trim();
    if (text === '' || WILDCARD.test(text)) return Number.POSITIVE_INFINITY;
    const hyphen = /^(\S+)\s+-\s+(\S+)$/.exec(text);
    if (hyphen) return majorOf(hyphen[2]);
    // ">= 3.4.0" is one comparator: the operator is joined to its version.
    const comparators = text.replace(/([<>=~^]+)\s+/g, '$1').split(/\s+/);
    let upper = Number.POSITIVE_INFINITY;
    for (const comparator of comparators) {
        const [, operator, version] = /^([<>=~^]*)(.*)$/.exec(comparator);
        let bound;
        if (operator === '>' || operator === '>=') {
            if (Number.isNaN(majorOf(version))) return Number.NaN;
            continue;
        } else if (operator === '<') bound = belowMajor(version);
        else if (['', '=', '^', '~', '<=', '~>'].includes(operator)) bound = majorOf(version);
        else return Number.NaN;
        if (Number.isNaN(bound)) return Number.NaN;
        upper = Math.min(upper, bound);
    }
    return upper;
}

/**
 * @param {unknown} range A range from `dependencies`: `^4.1.0`, `>=3 <5`, `^3 || ^4`, `workspace:^4`, `npm:name@^4`.
 * @returns {number} The highest major it allows, Infinity when it has no upper end, NaN when it is not a range of versions.
 */
export function highestMajor(range) {
    if (typeof range !== 'string') return Number.NaN;
    const text = range
        .trim()
        .replace(/^workspace:/, '')
        .replace(/^npm:(?:@[^/@]+\/)?[^@]+@/, '');
    const sets = text.split('||').map(highestOfSet);
    const readable = sets.filter((value) => !Number.isNaN(value));
    return readable.length === 0 ? Number.NaN : Math.max(...readable);
}
