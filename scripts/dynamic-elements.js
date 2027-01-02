/**
 * Finds `<svelte:element>` in a component's source.
 *
 * A dynamic element is taken out and put back when the page hydrates. A field
 * or a link inside it that the user had already focused is blurred on the way,
 * and what they type next is lost (playwright/hydration-focus.spec.ts). Write
 * one branch per tag over a shared snippet instead.
 *
 * Used by scripts/check-component-imports.js on src/components.
 */

/** The opening tag, whatever follows its name: a space, `>`, `/` or the end of the line. */
export const DYNAMIC_ELEMENT_RE = /<svelte:element(?=[\s>\/]|$)/;

/** The lines (from 1) of `text` that open a dynamic element. HTML comments may name it. */
export function dynamicElementLines(text) {
    const found = [];
    text.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '))
        .split('\n')
        .forEach((line, index) => {
            if (DYNAMIC_ELEMENT_RE.test(line)) found.push(index + 1);
        });
    return found;
}
