/**
 * Reads a component's API out of its `.svelte` source: the members of its
 * `Props` declaration and what the `$props()` destructuring says about each
 * (default value, `$bindable`, whether the rest is passed on).
 *
 * The docs catalogue describes props in prose but does not say which are
 * bindable, and it has no entry for a few exported components. The generated
 * docs take those facts from here, so they are the source's, not a second copy.
 *
 * This is a reader for the shapes the components use, not a TypeScript parser.
 * tests/agent-docs.test.ts fails when a component stops parsing.
 */

export interface SourceProp {
    name: string;
    /** The declared type, on one line. */
    type: string;
    optional: boolean;
    /** The JSDoc comment above the member, as one paragraph. */
    doc?: string;
    bindable: boolean;
    /** The default in the destructuring, when it is a plain literal. */
    defaultValue?: string;
}

export interface SourceApi {
    props: SourceProp[];
    /** True when `...rest` is destructured: other attributes are passed on. */
    rest: boolean;
    /** What `Props` is intersected with, such as `Omit<HTMLAttributes<HTMLDivElement>, "class">`. */
    inherits?: string;
    /** `type X = …` declarations in the same script, for resolving a prop's type. */
    aliases: Record<string, string>;
}

const OPENERS = "{([";
const CLOSERS = "})]";

/** The first `<script>` that declares `Props`, else the first one. */
function scriptOf(source: string): string {
    const scripts = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
    return scripts.find((script) => /(?:interface|type)\s+Props\b/.test(script)) ?? scripts[0] ?? source;
}

/** Index of the bracket that closes the one at `from`, skipping strings and comments. */
function closing(text: string, from: number): number {
    let depth = 0;
    for (let i = from; i < text.length; i += 1) {
        const char = text[i];
        if (char === '"' || char === "'" || char === "`") {
            i = skipString(text, i);
        } else if (char === "/" && text[i + 1] === "*") {
            i = text.indexOf("*/", i + 2) + 1;
            if (i === 0) return -1;
        } else if (char === "/" && text[i + 1] === "/") {
            const end = text.indexOf("\n", i);
            if (end === -1) return -1;
            i = end;
        } else if (OPENERS.includes(char)) {
            depth += 1;
        } else if (CLOSERS.includes(char)) {
            depth -= 1;
            if (depth === 0) return i;
        }
    }
    return -1;
}

/** Index of the quote that ends the string starting at `from`. */
function skipString(text: string, from: number): number {
    const quote = text[from];
    for (let i = from + 1; i < text.length; i += 1) {
        if (text[i] === "\\") i += 1;
        else if (text[i] === quote) return i;
    }
    return text.length;
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").replace(/<\s+/g, "<").replace(/\s+>/g, ">").replace(/=>\s*$/, "=>").trim();

function jsdocText(comment: string): string {
    return oneLine(
        comment
            .replace(/^\/\*\*?/, "")
            .replace(/\*\/$/, "")
            .split("\n")
            .map((line) => line.replace(/^\s*\*\s?/, ""))
            .join("\n"),
    );
}

const MEMBER_START = /^\s*(?:\/\*|\/\/|(?:"[^"]+"|'[^']+'|[A-Za-z_$][\w$]*)\s*\??\s*:)/;

/** The members of an object type body: name, type, optional flag and JSDoc. */
function members(body: string): Omit<SourceProp, "bindable" | "defaultValue">[] {
    const found: Omit<SourceProp, "bindable" | "defaultValue">[] = [];
    let doc: string | undefined;
    let current = "";

    const flush = () => {
        const text = current.trim();
        current = "";
        if (!text) return;
        const match = /^(?:readonly\s+)?(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*(\?)?\s*:\s*([\s\S]+)$/.exec(text);
        if (match) {
            found.push({
                name: match[1] ?? match[2] ?? match[3],
                type: oneLine(match[5]).replace(/^\|\s*/, ""),
                optional: Boolean(match[4]),
                doc,
            });
        }
        doc = undefined;
    };

    let depth = 0;
    for (let i = 0; i < body.length; i += 1) {
        const char = body[i];
        if (char === '"' || char === "'" || char === "`") {
            const end = skipString(body, i);
            current += body.slice(i, end + 1);
            i = end;
        } else if (char === "/" && body[i + 1] === "*") {
            const end = body.indexOf("*/", i + 2);
            const comment = body.slice(i, end + 2);
            // Only a comment between members documents the next one.
            if (depth === 0 && !current.trim()) doc = jsdocText(comment);
            i = end + 1;
        } else if (char === "/" && body[i + 1] === "/") {
            const end = body.indexOf("\n", i);
            i = end === -1 ? body.length : end - 1;
        } else if (OPENERS.includes(char)) {
            depth += 1;
            current += char;
        } else if (CLOSERS.includes(char)) {
            depth -= 1;
            current += char;
        } else if (depth === 0 && (char === ";" || char === ",")) {
            flush();
        } else if (depth === 0 && char === "\n") {
            // A member may end without a semicolon; a type may also run over
            // several lines (`| "a"` on each). It ends here only when the next
            // line starts a member and this one is not waiting for more.
            const waiting = /(?:[|&:?,<(]|=>)\s*$/.test(current) || /^\s*[|&?:]/.test(body.slice(i + 1));
            if (current.trim() && !waiting && MEMBER_START.test(body.slice(i + 1))) flush();
            else current += char;
        } else {
            current += char;
        }
    }
    flush();
    return found;
}

/** Splits at top-level commas; generics such as `$bindable<A<B, C>>()` stay whole. */
function splitTopLevel(text: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let angle = 0;
    let current = "";
    for (let i = 0; i < text.length; i += 1) {
        const char = text[i];
        if (char === '"' || char === "'" || char === "`") {
            const end = skipString(text, i);
            current += text.slice(i, end + 1);
            i = end;
            continue;
        }
        if (char === "/" && text[i + 1] === "*") {
            i = text.indexOf("*/", i + 2) + 1;
            continue;
        }
        if (char === "/" && text[i + 1] === "/") {
            const end = text.indexOf("\n", i);
            i = end === -1 ? text.length : end;
            continue;
        }
        if (OPENERS.includes(char)) depth += 1;
        else if (CLOSERS.includes(char)) depth -= 1;
        else if (char === "<" && /[\w$]/.test(text[i - 1] ?? "")) angle += 1;
        else if (char === ">" && angle > 0 && text[i - 1] !== "=") angle -= 1;
        if (char === "," && depth === 0 && angle === 0) {
            parts.push(current);
            current = "";
        } else {
            current += char;
        }
    }
    parts.push(current);
    return parts.map((part) => part.trim()).filter(Boolean);
}

const LITERAL = /^(?:"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?|true|false|null|\[\]|\{\})$/;

interface Destructured {
    bindable: boolean;
    defaultValue?: string;
}

function destructuring(script: string): { names: Map<string, Destructured>; rest: boolean } {
    const names = new Map<string, Destructured>();
    const call = script.indexOf("$props()");
    if (call === -1) return { names, rest: false };
    let start = -1;
    for (const match of script.slice(0, call).matchAll(/let\s*\{/g)) start = match.index + match[0].length - 1;
    if (start === -1) return { names, rest: false };
    const end = closing(script, start);
    if (end === -1 || end > call) return { names, rest: false };

    let rest = false;
    for (const part of splitTopLevel(script.slice(start + 1, end))) {
        if (part.startsWith("...")) {
            rest = true;
            continue;
        }
        const match = /^(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*(?::\s*[A-Za-z_$][\w$]*)?\s*(?:=\s*([\s\S]+))?$/.exec(part);
        if (!match) continue;
        const initial = match[4]?.trim();
        const bindable = /^\$bindable\b/.test(initial ?? "");
        let value: string | undefined = initial;
        if (bindable && initial) {
            // `$bindable<…>(false)`: the argument, if any, is the default.
            value = /\(([^()]*)\)\s*$/.exec(initial)?.[1].trim() || undefined;
        }
        names.set(match[1] ?? match[2] ?? match[3], {
            bindable,
            defaultValue: value && LITERAL.test(value) ? value.replace(/^(["'])(.*)\1$/, "$2") : undefined,
        });
    }
    return { names, rest };
}

export function readSourceApi(source: string): SourceApi {
    const script = scriptOf(source);
    const aliases: Record<string, string> = {};
    for (const match of script.matchAll(/(?:^|\n)\s*(?:export\s+)?type\s+(\w+)\s*=\s*([^;{]+);/g)) {
        aliases[match[1]] = oneLine(match[2]).replace(/^\|\s*/, "");
    }

    const declaration = /(?:interface|type)\s+Props\b/.exec(script);
    if (!declaration) return { props: [], rest: false, aliases };
    const brace = script.indexOf("{", declaration.index);
    const end = brace === -1 ? -1 : closing(script, brace);
    if (end === -1) return { props: [], rest: false, aliases };

    const head = script.slice(declaration.index + declaration[0].length, brace);
    const inherits = /=\s*([\s\S]+?)\s*&\s*$/.exec(head)?.[1] ?? /extends\s+([\s\S]+?)\s*$/.exec(head)?.[1];

    const { names, rest } = destructuring(script);
    const props = members(script.slice(brace + 1, end)).map((member) => ({
        ...member,
        bindable: names.get(member.name)?.bindable ?? false,
        defaultValue: names.get(member.name)?.defaultValue,
    }));
    return { props, rest, inherits: inherits ? oneLine(inherits) : undefined, aliases };
}

/** `export type Name = …;` declarations of a TypeScript file, such as `types/variants.ts`. */
export function readTypeAliases(source: string): Record<string, string> {
    const aliases: Record<string, string> = {};
    for (const match of source.matchAll(/export\s+type\s+(\w+)\s*=\s*([^;{]+);/g)) {
        aliases[match[1]] = oneLine(match[2]).replace(/^\|\s*/, "");
    }
    return aliases;
}

const LITERAL_UNION = /^(?:(?:"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?|true|false)\s*(?:\|\s*|$))+$/;

/**
 * A prop typed with an alias of string literals (`ButtonVariant`) is written
 * out as the union, since the values are what a reader needs. Anything else
 * comes back unchanged.
 */
export function resolveLiteralUnion(type: string, aliases: Record<string, string>): string {
    const seen = new Set<string>();
    const expand = (text: string): string | null => {
        const parts = text.split("|").map((part) => part.trim()).filter(Boolean);
        const out: string[] = [];
        for (const part of parts) {
            if (LITERAL_UNION.test(part)) {
                out.push(part);
            } else if (/^[A-Za-z_]\w*$/.test(part) && aliases[part] && !seen.has(part)) {
                seen.add(part);
                const inner = expand(aliases[part]);
                if (inner === null) return null;
                out.push(inner);
            } else {
                return null;
            }
        }
        return out.join(" | ");
    };
    return expand(type) ?? type;
}
