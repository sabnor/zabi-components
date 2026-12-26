import { parse } from "svelte/compiler";

/**
 * Finds a top-level value of a component's script that is worked out from a
 * name declared further down. See tests/derived-order.test.ts, which says why
 * that matters.
 *
 * A value is worked out where it is declared when it is a plain expression,
 * a `$derived(expression)` or a `$derived.by(() => …)`. A function is not:
 * `const f = () => later` reads `later` when it is called. So what a value
 * reads is what its expression names, and what the top-level functions it
 * names read in turn, whether or not this run would call them.
 *
 * What the scan does not follow, so a read through one of these is not found:
 *
 *   - a function passed to an effect, a context or a callback;
 *   - a getter or a method of an object literal: `const box = { get value()
 *     { return later; } }` followed by `const now = box.value` reads `later`
 *     too early and is not reported, since `box.value` names only `box`;
 *   - a class: a field's initialiser, the constructor and the methods of a
 *     class declared in the script, run by `new Name()` or a call on what it
 *     gives;
 *   - a function reached through anything but its own top-level name: one
 *     held in an object or an array, returned by another function, or
 *     imported from another file.
 *
 * The components keep to plain names for what the script works out while it
 * is set up; the compatibility gate renders every one of them on the lowest
 * Svelte the package allows and is the check for the rest.
 */

type Node = { type: string; start: number; [key: string]: unknown };

const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

/** Statements that run nothing while the component is set up on the server. */
const DEFERRED_CALLS = new Set(["$effect", "$effect.pre", "$effect.root", "$inspect", "onMount", "onDestroy", "untrack"]);

function isNode(value: unknown): value is Node {
    return !!value && typeof value === "object" && typeof (value as Node).type === "string";
}

function children(node: Node): Node[] {
    const found: Node[] = [];
    for (const [key, value] of Object.entries(node)) {
        if (key === "loc" || key === "leadingComments" || key === "trailingComments") continue;
        if (Array.isArray(value)) found.push(...value.filter(isNode));
        else if (isNode(value)) found.push(value);
    }
    return found;
}

/** The names a pattern declares: `a`, `{ a, b: c }`, `[a, ...rest]`, `a = 1`. */
function declared(pattern: Node | null | undefined, into: string[] = []): string[] {
    if (!pattern) return into;
    if (pattern.type === "Identifier") into.push(pattern.name as string);
    else if (pattern.type === "ObjectPattern") {
        for (const property of pattern.properties as Node[]) declared((property.type === "RestElement" ? property.argument : property.value) as Node, into);
    } else if (pattern.type === "ArrayPattern") for (const element of pattern.elements as (Node | null)[]) declared(element, into);
    else if (pattern.type === "RestElement") declared(pattern.argument as Node, into);
    else if (pattern.type === "AssignmentPattern") declared(pattern.left as Node, into);
    return into;
}

function calleeName(node: Node): string | null {
    if (node.type !== "CallExpression") return null;
    const callee = node.callee as Node;
    if (callee.type === "Identifier") return callee.name as string;
    if (callee.type === "MemberExpression" && (callee.object as Node).type === "Identifier" && (callee.property as Node).type === "Identifier") {
        return `${(callee.object as Node).name}.${(callee.property as Node).name}`;
    }
    return null;
}

/**
 * The identifiers a node reads. A type is skipped whole. `intoFunctions`
 * says whether the body of a function written inside counts: it does where
 * the function is run on the spot, as in `$derived.by(() => …)`.
 */
function reads(node: Node, intoFunctions: boolean, found = new Set<string>(), top = true): Set<string> {
    if (node.type.startsWith("TS") && node.type !== "TSAsExpression" && node.type !== "TSNonNullExpression" && node.type !== "TSSatisfiesExpression") {
        return found;
    }
    if (FUNCTIONS.has(node.type) && !top && !intoFunctions) return found;
    if (node.type === "Identifier") {
        found.add(node.name as string);
        return found;
    }
    for (const [key, value] of Object.entries(node)) {
        if (key === "loc" || key === "typeAnnotation" || key === "returnType" || key === "typeParameters" || key === "typeArguments") continue;
        // `object.name` and `{ name: value }` do not read `name`.
        if (node.type === "MemberExpression" && key === "property" && !node.computed) continue;
        if (node.type === "Property" && key === "key" && !node.computed) continue;
        if (node.type === "MethodDefinition" && key === "key" && !node.computed) continue;
        if (node.type === "PropertyDefinition" && key === "key" && !node.computed) continue;
        for (const child of Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : []) {
            // An IIFE runs on the spot, whatever the caller asked for.
            const iife = node.type === "CallExpression" && key === "callee" && FUNCTIONS.has(child.type);
            reads(child, intoFunctions || iife, found, iife);
        }
    }
    return found;
}

/**
 * The function a declaration holds without running it: `const f = () => …`,
 * and `const f = $derived(() => …)`, whose value is the function.
 */
function heldFunction(init: Node | null): Node | null {
    if (!init) return null;
    if (FUNCTIONS.has(init.type)) return init;
    const argument = calleeName(init) === "$derived" ? (init.arguments as Node[])[0] : null;
    return argument && FUNCTIONS.has(argument.type) ? argument : null;
}

export interface OrderFinding {
    file: string;
    line: number;
    /** The name whose value is worked out too early. */
    name: string;
    /** The later name it reads, and the function it reads it through, if any. */
    reads: string;
    through?: string;
}

export function readsBeforeDeclared(source: string, file: string): OrderFinding[] {
    const ast = parse(source, { modern: true, filename: file }) as unknown as { instance?: { content: { body: Node[] } } };
    const body = ast.instance?.content.body ?? [];
    const lineOf = (node: Node) => source.slice(0, node.start).split("\n").length;

    // Where every top-level name is declared, and which of them are in the "temporal dead zone" until then.
    const position = new Map<string, number>();
    const functions = new Map<string, Node>();
    body.forEach((statement, index) => {
        if (statement.type === "VariableDeclaration") {
            for (const declarator of statement.declarations as Node[]) {
                for (const name of declared(declarator.id as Node)) position.set(name, index);
                const held = heldFunction(declarator.init as Node | null);
                if (held && (declarator.id as Node).type === "Identifier") functions.set((declarator.id as Node).name as string, held);
            }
        } else if (statement.type === "ClassDeclaration") position.set((statement.id as Node).name as string, index);
        else if (statement.type === "FunctionDeclaration") functions.set((statement.id as Node).name as string, statement);
    });

    /** Every top-level name a function reads when it runs, through the top-level functions it uses. */
    const through = new Map<string, Map<string, string>>();
    const functionReads = (name: string, seen = new Set<string>()): Map<string, string> => {
        if (through.has(name)) return through.get(name)!;
        const result = new Map<string, string>();
        if (seen.has(name)) return result;
        seen.add(name);
        const node = functions.get(name)!;
        const parameters = new Set((node.params as Node[]).flatMap((parameter) => declared(parameter)));
        for (const read of reads(node, true)) {
            if (parameters.has(read) || read === name) continue;
            if (position.has(read) && !result.has(read)) result.set(read, name);
            if (functions.has(read)) for (const [inner, via] of functionReads(read, seen)) if (!result.has(inner)) result.set(inner, via);
        }
        through.set(name, result);
        return result;
    };

    const findings: OrderFinding[] = [];
    const check = (index: number, label: string, node: Node, expression: Node, intoFunctions: boolean) => {
        const direct = reads(expression, intoFunctions);
        const all = new Map<string, string | undefined>();
        for (const read of direct) {
            if (position.has(read)) all.set(read, undefined);
            if (functions.has(read)) for (const [inner, via] of functionReads(read)) if (!all.has(inner)) all.set(inner, via);
        }
        for (const [read, via] of all) {
            if (position.get(read)! > index) findings.push({ file, line: lineOf(node), name: label, reads: read, ...(via ? { through: via } : {}) });
        }
    };

    body.forEach((statement, index) => {
        if (statement.type === "VariableDeclaration") {
            for (const declarator of statement.declarations as Node[]) {
                const init = declarator.init as Node | null;
                if (!init || heldFunction(init)) continue;
                const label = declared(declarator.id as Node).join(", ");
                const rune = calleeName(init);
                if (rune === "$derived" || rune === "$derived.by") {
                    // Svelte before 5.52.0 works a derived out where it is declared when it renders on the server.
                    for (const argument of init.arguments as Node[]) check(index, label, declarator, argument, true);
                } else check(index, label, declarator, init, false);
                // A default in the pattern (`let { a = later } = $props()`) is worked out with it.
                if ((declarator.id as Node).type !== "Identifier") {
                    const defaults = children(declarator.id as Node).flatMap(function collect(node: Node): Node[] {
                        return node.type === "AssignmentPattern" ? [node.right as Node] : children(node).flatMap(collect);
                    });
                    for (const value of defaults) check(index, label, declarator, value, false);
                }
            }
        } else if (statement.type === "ExpressionStatement") {
            const expression = statement.expression as Node;
            if (DEFERRED_CALLS.has(calleeName(expression) ?? "")) return;
            check(index, "(statement)", statement, expression, false);
        }
    });
    return findings;
}
