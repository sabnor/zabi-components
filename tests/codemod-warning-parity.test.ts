import { describe, expect, it } from "vitest";

// @ts-expect-error a plain JS module with no declarations: the codemod ships as it is written
import { MANUAL, RENAMES } from "../codemod/v10.js";
import { REMOVED_PROPS } from "../src/components/util/removed-props";

/**
 * The codemod and the dev-build warning are two lists of the same thing: the
 * prop names 10.0 removed. `codemod/v10.js` has them as `RENAMES` (rewritten)
 * and `MANUAL` (reported), `src/components/util/removed-props.ts` as
 * `REMOVED_PROPS` (warned about). tests/removed-props.test.ts holds the
 * warnings to the changelog's tables and tests/codemod.test.js holds the
 * codemod to the components; this holds the two lists to each other, so a row
 * added to one alone fails here by name.
 *
 * Nothing below names a component or a prop except the exceptions, so a new
 * row needs no change here as long as it goes into both lists.
 */

/**
 * In the codemod and not in the warning map, on purpose. Textarea's `size`
 * did nothing and still reaches the `<textarea>` as an attribute browsers
 * ignore, so there is nothing to keep off the DOM and nothing to warn about
 * (CHANGELOG.md, "Textarea has no `size`").
 */
const CODEMOD_ONLY = ["Textarea.size"];
/** In the warning map and not in the codemod. None. */
const WARNING_ONLY: string[] = [];

const keys = (map: Record<string, Record<string, unknown>>) =>
    Object.entries(map).flatMap(([component, names]) => Object.keys(names).map((name) => `${component}.${name}`));

const renames = RENAMES as Record<string, Record<string, string>>;
const manual = MANUAL as Record<string, Record<string, string>>;

describe("the v10 codemod and the removed-props warnings list the same names", () => {
    const codemod = [...keys(renames), ...keys(manual)];
    const warned = keys(REMOVED_PROPS);

    it("no name is both rewritten and reported by the codemod", () => {
        expect(keys(renames).filter((key) => keys(manual).includes(key))).toEqual([]);
    });

    it("every name the codemod knows is warned about, except the listed ones", () => {
        expect(codemod.filter((key) => !warned.includes(key)).sort()).toEqual([...CODEMOD_ONLY].sort());
    });

    it("every name that is warned about is known to the codemod, except the listed ones", () => {
        expect(warned.filter((key) => !codemod.includes(key)).sort()).toEqual([...WARNING_ONLY].sort());
    });

    it("an exception that no longer applies is taken off its list", () => {
        expect(CODEMOD_ONLY.filter((key) => !codemod.includes(key))).toEqual([]);
        expect(WARNING_ONLY.filter((key) => !warned.includes(key))).toEqual([]);
    });

    it("a rename goes to the name the warning gives", () => {
        const differing = keys(renames)
            .filter((key) => warned.includes(key))
            .map((key) => {
                const [component, name] = key.split(".");
                return { key, codemod: renames[component][name], warning: REMOVED_PROPS[component][name] };
            })
            .filter((row) => row.codemod !== row.warning);
        expect(differing).toEqual([]);
    });

    it("a name the codemod only reports is one the warning has no replacement for", () => {
        const withReplacement = keys(manual)
            .filter((key) => warned.includes(key))
            .filter((key) => {
                const [component, name] = key.split(".");
                return typeof REMOVED_PROPS[component][name] === "string";
            });
        expect(withReplacement).toEqual([]);
    });
});
