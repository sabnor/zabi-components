/**
 * The 9 → 10 transform.
 *
 * 10.0 removes the older name of every prop that had two. This file holds the
 * list (the tables under "Breaking" in CHANGELOG.md) and rewrites an app's
 * source to the names that are left. Every new name already works in 9.2.0,
 * so the result runs on 9.2.0 and on 10. What 10.0 removed with nothing to
 * rename it to is reported with its line and left as it is.
 *
 * It only touches a component it can trace to an import from zabi-components.
 * A prop called `isOpen` on an app's own component, or `className` on a
 * component from another library, is left as it is.
 */

import { parseFile, walk, applyEdits, lineAt } from './lib/source.js';

const OPEN = ['Modal', 'Drawer', 'SlideUp', 'BottomSheet', 'Dropdown', 'PhotoViewer', 'SidebarShell', 'SidebarNavigation'];

const CALLBACKS = {
    Select: ['onEmptyStateAction'],
    Dropdown: ['onOptionClick'],
    SidebarFooter: ['onProfileClick'],
    SidebarAccountPanel: ['onThemeToggle', 'onThemeModeChange', 'onLogout', 'onAccount', 'onClose'],
    SidebarNavigation: ['onNavigate', 'onSearchClick', 'onEmptyStateAction', 'onProfileClick'],
    SidebarPanel: ['onSelect', 'onClose', 'onEmptyStateAction'],
};

const ARIA_LABEL = [
    'ActionPanel',
    'Card',
    'List',
    'Dropdown',
    'NavigationMenu',
    'SidebarNavigation',
    'SidebarPanel',
    'SidebarShell',
    'TopNavbar',
];

const CLASS_NAME = [
    'ActionPanel',
    'Alert',
    'Card',
    'CardContent',
    'CardFooter',
    'CardHeader',
    'CodeBlock',
    'ComponentDemo',
    'ContactForm',
    'Form',
    'List',
    'NavigationMenu',
    'NavigationMenuContent',
    'NavigationMenuItem',
    'NavigationMenuLink',
    'NavigationMenuList',
    'NavigationMenuTrigger',
    'OptimizedImage',
    'Page',
    'Section',
    'SidebarBrandHeader',
    'SidebarFooter',
    'SidebarNavSection',
    'SidebarNavigation',
    'SidebarPanel',
    'SidebarShell',
    'TopNavbar',
];

/**
 * component → old prop → new prop. Each pair is a rename with the same value
 * and the same meaning, which is what makes it safe to rewrite.
 * @type {Record<string, Record<string, string>>}
 */
export const RENAMES = {};
const rename = (component, from, to) => {
    (RENAMES[component] ??= {})[from] = to;
};
for (const component of OPEN) rename(component, 'isOpen', 'open');
for (const [component, names] of Object.entries(CALLBACKS)) {
    for (const name of names) rename(component, name, name.toLowerCase());
}
for (const component of ARIA_LABEL) rename(component, 'ariaLabel', 'aria-label');
rename('Dropdown', 'ariaLabelledby', 'aria-labelledby');
for (const component of CLASS_NAME) rename(component, 'className', 'class');
rename('Button', 'isFullWidth', 'fullWidth');

/** The only renamed prop that could be bound. */
const BINDABLE = new Set(['isOpen']);

/**
 * component → prop → what to do. These are not renames: the prop is gone or
 * its replacement is called differently, so the line is reported and left.
 * @type {Record<string, Record<string, string>>}
 */
export const MANUAL = {
    Modal: {
        onclick:
            'Modal does not call `onclick` in 10.0. Use `onclose`: it is called at the same moments with `{ reason }` ' +
            '("escape", "backdrop" or "close-button") and no event. A handler that reads the event needs rewriting.',
    },
    SlideUp: {
        onclick:
            'SlideUp does not call `onclick` in 10.0. Use `onclose`: it is called at the same moments with `{ reason }` ' +
            '("escape", "backdrop", "close-button" or "swipe") and no event. A handler that reads the event needs rewriting.',
    },
};

/**
 * component → prop → what to look at. The prop is not removed and the line
 * needs no change to build: it does something in 10.0 that it did not do in 9,
 * so the line is listed with the spreads (`?`), which do not hold `--check`.
 * @type {Record<string, Record<string, string>>}
 */
export const CHECK = {
    Textarea: {
        size:
            'Textarea `size` works in 10.0, as on Input: `sm` and `lg` change the padding and the text size. ' +
            'In 9 every value drew the `md` field. Remove it to keep the field as it was.',
    },
};

/**
 * Removed with no replacement on the same component: the props of a sign-out
 * row and a theme row that SidebarFooter does not draw. It draws the profile
 * button alone, and SidebarNavigation only handed these to its footer. The
 * two callbacks, in the 9.x camelCase spelling and in the lowercase one, were
 * never called; the rest drew nothing. What they were meant for belongs on
 * SidebarAccountPanel, which is another tag, so the line is reported and left.
 */
const PANEL = 'the panel in the `profilePanel` snippet';
const neverCalled = (component, prop) =>
    `${component} has no \`${prop}\` in 10.0. It was never called. Remove it here and pass the handler to ` +
    `SidebarAccountPanel's \`${prop}\`, ${PANEL}: its sign-out row and theme row call it.`;
const drewNothing = (component, prop) =>
    `${component} has no \`${prop}\` in 10.0. It drew nothing. Remove it here; ` +
    `if the value is meant for the sign-out row or the theme row, pass it to SidebarAccountPanel's \`${prop}\`, ${PANEL}.`;
const hidRow = (component, prop) =>
    `${drewNothing(component, prop)} With \`showProfile={false}\` the footer is not drawn in 10.0, whatever this was.`;
for (const component of ['SidebarFooter', 'SidebarNavigation']) {
    MANUAL[component] = {
        onLogout: neverCalled(component, 'onlogout'),
        onlogout: neverCalled(component, 'onlogout'),
        onThemeToggle: neverCalled(component, 'onthemetoggle'),
        onthemetoggle: neverCalled(component, 'onthemetoggle'),
        showLogout: hidRow(component, 'showLogout'),
        showThemeToggle: hidRow(component, 'showThemeToggle'),
        logoutLabel: drewNothing(component, 'logoutLabel'),
        isLightMode: drewNothing(component, 'isLightMode'),
        lightModeLabel:
            `${component} has no \`lightModeLabel\` in 10.0. It drew nothing. Remove it; ` +
            `the words of the theme row are in the \`strings\` of SidebarAccountPanel, ${PANEL}.`,
    };
}

/**
 * Members of the exported `*Props` types that were never props of the
 * component. They did nothing when passed, so the new name would start doing
 * something: reported, not rewritten.
 * @type {Record<string, Record<string, string>>}
 */
export const TYPE_ONLY = {
    ButtonProps: {
        className: 'use `class`',
        iconLeft: 'render the icon in `children`',
        iconRight: 'render the icon in `children`',
        ariaLabel: 'use `aria-label`',
        ariaDescribedBy: 'use `aria-describedby`',
        ariaExpanded: 'use `aria-expanded`',
        ariaControls: 'use `aria-controls`',
        ariaPressed: 'use `aria-pressed`',
    },
    AlertProps: { type: 'use `variant`' },
    TooltipProps: { position: 'use `placement`', className: 'use `class`' },
};
for (const name of ['Heading', 'Input', 'Checkbox', 'Select', 'Textarea', 'Modal', 'Badge', 'Progress', 'Toggle']) {
    (TYPE_ONLY[`${name}Props`] ??= {}).className = 'use `class`';
}

const ENTRY_POINTS = ['', '/atoms', '/molecules', '/organisms', '/types'];
const UTILITY_TYPES = new Set(['Partial', 'Readonly', 'Required']);
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * @typedef {{ line: number, component: string, from: string, to: string }} Rewrite
 * @typedef {{ line: number, component: string, message: string }} Report
 * @typedef {{ code: string, rewrites: Rewrite[], manual: Report[], notes: Report[] }} Result
 */

/**
 * @param {string} source
 * @param {string} filename  Decides the parser: `.svelte`, or a script module.
 * @param {{ from?: string[] }} [options]
 *   `from`: other module specifiers that re-export zabi-components, for an app
 *   that imports the components through a barrel of its own.
 * @returns {Result}
 */
export function transform(source, filename, options = {}) {
    if (filename.endsWith('.css')) return { code: source, rewrites: [], manual: [], notes: themeNotes(source) };
    const packages = new Set(ENTRY_POINTS.map((entry) => `zabi-components${entry}`));
    for (const specifier of options.from ?? []) packages.add(specifier);
    // No import, no work: this also keeps the parser away from files it need not read.
    if (![...packages].some((specifier) => source.includes(specifier))) {
        return { code: source, rewrites: [], manual: [], notes: [] };
    }

    const { ast, text, offset, tail } = parseFile(source, filename);

    /** local name → exported name, for what is imported by name */
    const imported = new Map();
    const namespaces = new Set();
    /** The quote the file writes its strings with, for a key that needs one ('aria-label'). */
    let fileQuote = null;
    walk(ast, (node) => {
        if (node.type !== 'ImportDeclaration' || !packages.has(node.source?.value)) return;
        fileQuote ??= text[node.source.start];
        for (const specifier of node.specifiers ?? []) {
            if (specifier.type === 'ImportNamespaceSpecifier') namespaces.add(specifier.local.name);
            else if (specifier.type === 'ImportSpecifier') {
                imported.set(specifier.local.name, specifier.imported.name ?? specifier.imported.value);
            }
        }
    });
    if (imported.size === 0 && namespaces.size === 0) return { code: source, rewrites: [], manual: [], notes: [] };

    /** `Modal`, `Z.Modal` → the exported name, or null when it is not from the package. */
    const resolveName = (name) => {
        if (typeof name !== 'string') return null;
        const dot = name.indexOf('.');
        if (dot === -1) return imported.get(name) ?? null;
        const rest = name.slice(dot + 1);
        return namespaces.has(name.slice(0, dot)) && !rest.includes('.') ? rest : null;
    };
    const resolveExpression = (node) => {
        if (node?.type === 'Identifier') return resolveName(node.name);
        if (node?.type === 'MemberExpression' && !node.computed && node.object.type === 'Identifier') {
            return resolveName(`${node.object.name}.${node.property.name}`);
        }
        if (node?.type === 'TSQualifiedName' && node.left.type === 'Identifier') {
            return resolveName(`${node.left.name}.${node.right.name}`);
        }
        return null;
    };

    const edits = [];
    /** @type {Rewrite[]} */
    const rewrites = [];
    /** @type {Report[]} */
    const manual = [];
    /** @type {Report[]} */
    const notes = [];
    const line = (position) => lineAt(text, position);
    const known = (component) => Boolean(RENAMES[component] || MANUAL[component] || CHECK[component]);
    /** Every prop a spread could carry that 10.0 treats differently: renamed, removed, or changed in meaning. */
    const oldNames = (component) => [
        ...Object.keys(RENAMES[component] ?? {}),
        ...Object.keys(MANUAL[component] ?? {}),
        ...Object.keys(CHECK[component] ?? {}),
    ];
    const spreadNote = (node, component, what) =>
        notes.push({
            line: line(node.start),
            component,
            message: `${what} may carry ${oldNames(component).map((name) => `\`${name}\``).join(', ')}: check the object it spreads.`,
        });
    const conflict = (node, component, from, to) =>
        manual.push({
            line: line(node.start),
            component,
            message: `both \`${from}\` and \`${to}\` are passed. Put the two values in \`${to}\` and remove \`${from}\`.`,
        });

    /* ---- markup: <Modal isOpen>, <Z.Modal bind:isOpen>, <svelte:component this={Modal}> ---- */

    const visitTag = (node, component) => {
        if (!known(component)) return;
        const renames = RENAMES[component] ?? {};
        const instructions = MANUAL[component] ?? {};
        const passed = new Set(
            node.attributes.filter((a) => a.type === 'Attribute' || a.type === 'BindDirective').map((a) => a.name),
        );
        for (const attribute of node.attributes) {
            if (attribute.type === 'SpreadAttribute') {
                spreadNote(attribute, component, `\`${text.slice(attribute.start, attribute.end)}\``);
                continue;
            }
            if (attribute.type !== 'Attribute' && attribute.type !== 'BindDirective') continue;
            const from = attribute.name;
            if (Object.hasOwn(instructions, from)) {
                manual.push({ line: line(attribute.start), component, message: instructions[from] });
                continue;
            }
            if (attribute.type === 'Attribute' && Object.hasOwn(CHECK[component] ?? {}, from)) {
                notes.push({ line: line(attribute.start), component, message: CHECK[component][from] });
                continue;
            }
            if (!Object.hasOwn(renames, from)) continue;
            const to = renames[from];
            if (passed.has(to)) {
                conflict(attribute, component, from, to);
                continue;
            }
            const written = text.slice(attribute.start, attribute.end);
            if (attribute.type === 'BindDirective') {
                const head = `bind:${from}`;
                if (!BINDABLE.has(from) || !written.startsWith(head)) {
                    manual.push({ line: line(attribute.start), component, message: `\`${written}\`: \`${from}\` is now \`${to}\`, which cannot be bound this way.` });
                } else if (written === head) {
                    // bind:isOpen is short for bind:isOpen={isOpen}; the variable keeps its name.
                    edits.push({ start: attribute.start, end: attribute.end, replacement: `bind:${to}={${from}}` });
                    rewrites.push({ line: line(attribute.start), component, from: head, to: `bind:${to}={${from}}` });
                } else if (/^\s*=/.test(written.slice(head.length))) {
                    edits.push({ start: attribute.start, end: attribute.start + head.length, replacement: `bind:${to}` });
                    rewrites.push({ line: line(attribute.start), component, from: head, to: `bind:${to}` });
                } else {
                    manual.push({ line: line(attribute.start), component, message: `\`${from}\` is now \`${to}\`. This form was not rewritten.` });
                }
                continue;
            }
            if (written === `{${from}}`) {
                edits.push({ start: attribute.start, end: attribute.end, replacement: `${to}={${from}}` });
                rewrites.push({ line: line(attribute.start), component, from: written, to: `${to}={${from}}` });
            } else if (written.startsWith(from) && /^(\s*=|$)/.test(written.slice(from.length))) {
                edits.push({ start: attribute.start, end: attribute.start + from.length, replacement: to });
                rewrites.push({ line: line(attribute.start), component, from, to });
            } else {
                manual.push({ line: line(attribute.start), component, message: `\`${from}\` is now \`${to}\`. This form was not rewritten.` });
            }
        }
    };

    /* ---- script: props written as an object ---- */

    const keyName = (property) => {
        if (property.computed) return null;
        if (property.key.type === 'Identifier') return property.key.name;
        if (property.key.type === 'Literal' && typeof property.key.value === 'string') return property.key.value;
        return null;
    };
    const visited = new WeakSet();
    const WRAPPERS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'ParenthesizedExpression']);
    // { … } as never, ({ … }): the object is what is inside.
    const unwrap = (node) => {
        while (node && WRAPPERS.has(node.type)) node = node.expression;
        return node;
    };
    const visitProps = (object, component, typeName) => {
        object = unwrap(object);
        if (object?.type !== 'ObjectExpression' || visited.has(object)) return;
        const typeOnly = (typeName && TYPE_ONLY[typeName]) || {};
        if (!known(component) && Object.keys(typeOnly).length === 0) return;
        visited.add(object);
        const renames = RENAMES[component] ?? {};
        const instructions = MANUAL[component] ?? {};
        const passed = new Set(object.properties.map((p) => (p.type === 'Property' ? keyName(p) : null)));
        for (const property of object.properties) {
            if (property.type === 'SpreadElement') {
                if (known(component)) spreadNote(property, component, `\`${text.slice(property.start, property.end)}\``);
                continue;
            }
            const from = property.type === 'Property' ? keyName(property) : null;
            if (from === null) continue;
            if (Object.hasOwn(instructions, from)) {
                manual.push({ line: line(property.start), component, message: instructions[from] });
            } else if (Object.hasOwn(CHECK[component] ?? {}, from)) {
                notes.push({ line: line(property.start), component, message: CHECK[component][from] });
            } else if (Object.hasOwn(renames, from)) {
                const to = renames[from];
                if (passed.has(to)) {
                    conflict(property, component, from, to);
                    continue;
                }
                const quote = property.key.type === 'Literal' ? text[property.key.start] : fileQuote;
                const key = property.key.type === 'Identifier' && IDENTIFIER.test(to) ? to : `${quote}${to}${quote}`;
                if (property.shorthand) {
                    edits.push({ start: property.start, end: property.end, replacement: `${key}: ${from}` });
                    rewrites.push({ line: line(property.start), component, from, to: `${key}: ${from}` });
                } else {
                    edits.push({ start: property.key.start, end: property.key.end, replacement: key });
                    rewrites.push({ line: line(property.start), component, from, to: key });
                }
            } else if (Object.hasOwn(typeOnly, from)) {
                manual.push({
                    line: line(property.start),
                    component,
                    message: `\`${typeName}\` has no \`${from}\` in 10.0. It was never a prop and did nothing: ${typeOnly[from]}, or remove it.`,
                });
            }
        }
    };

    /** A type annotation → { component, typeName } when it is the props of a zabi component. */
    const resolveType = (type) => {
        if (type?.type === 'TSTypeAnnotation') return resolveType(type.typeAnnotation);
        if (type?.type !== 'TSTypeReference') return null;
        const args = (type.typeArguments ?? type.typeParameters)?.params ?? [];
        if (type.typeName.type === 'Identifier') {
            if (UTILITY_TYPES.has(type.typeName.name) && !imported.has(type.typeName.name)) return resolveType(args[0]);
            if (type.typeName.name === 'ComponentProps' && args[0]?.type === 'TSTypeQuery') {
                const component = resolveExpression(args[0].exprName);
                return component ? { component, typeName: null } : null;
            }
        }
        const exported = resolveExpression(type.typeName);
        if (!exported || !exported.endsWith('Props')) return null;
        return { component: exported.slice(0, -'Props'.length), typeName: exported };
    };

    /**
     * A Storybook file (Component Story Format): the default export names the
     * component, and `args` and `argTypes` there and in each exported story
     * are its props.
     */
    const visitStories = (program) => {
        const declared = new Map();
        const declarators = (statement) => {
            const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
            return declaration?.type === 'VariableDeclaration' ? declaration.declarations : [];
        };
        for (const statement of program.body) {
            for (const declarator of declarators(statement)) {
                if (declarator.id.type === 'Identifier') declared.set(declarator.id.name, declarator.init);
            }
        }
        const exported = program.body.find((statement) => statement.type === 'ExportDefaultDeclaration');
        let meta = unwrap(exported?.declaration);
        if (meta?.type === 'Identifier') meta = unwrap(declared.get(meta.name));
        if (meta?.type !== 'ObjectExpression') return;
        const named = meta.properties.find((p) => p.type === 'Property' && keyName(p) === 'component');
        const component = named && resolveExpression(named.value);
        if (!component) return;
        const visitStory = (story) => {
            story = unwrap(story);
            if (story?.type !== 'ObjectExpression') return;
            for (const property of story.properties) {
                if (property.type === 'Property' && ['args', 'argTypes'].includes(keyName(property))) {
                    visitProps(property.value, component, null);
                }
            }
        };
        visitStory(meta);
        for (const statement of program.body) {
            if (statement.type !== 'ExportNamedDeclaration') continue;
            for (const declarator of declarators(statement)) visitStory(declarator.init);
        }
    };

    const RENDERERS = new Set(['mount', 'hydrate', 'render']);

    walk(ast, (node) => {
        switch (node.type) {
            case 'Program':
                visitStories(node);
                break;
            case 'Component': {
                const component = resolveName(node.name);
                if (component) visitTag(node, component);
                break;
            }
            case 'SvelteComponent': {
                const component = resolveExpression(node.expression);
                if (component) visitTag(node, component);
                break;
            }
            case 'CallExpression': {
                // mount(Modal, { props: { … } }), and Testing Library's render(Modal, { … }).
                if (node.callee.type !== 'Identifier' || !RENDERERS.has(node.callee.name)) break;
                const component = resolveExpression(node.arguments[0]);
                const options = node.arguments[1];
                if (!component || options?.type !== 'ObjectExpression') break;
                const props = options.properties.find((p) => p.type === 'Property' && keyName(p) === 'props');
                if (props) visitProps(props.value, component, null);
                else if (node.callee.name === 'render') visitProps(options, component, null);
                break;
            }
            case 'VariableDeclarator': {
                const resolved = resolveType(node.id?.typeAnnotation);
                if (resolved) visitProps(node.init, resolved.component, resolved.typeName);
                break;
            }
            case 'TSSatisfiesExpression':
            case 'TSAsExpression': {
                const resolved = resolveType(node.typeAnnotation);
                if (resolved) visitProps(node.expression, resolved.component, resolved.typeName);
                break;
            }
        }
    });

    const byLine = (a, b) => a.line - b.line;
    const edited = applyEdits(text, edits);
    return {
        code: edited.slice(offset, edited.length - tail),
        rewrites: rewrites.sort(byLine),
        manual: manual.sort(byLine),
        notes: notes.sort(byLine),
    };
}

/**
 * Primary buttons are neutral in 10.0 unless the theme says otherwise. A
 * stylesheet is never changed: what to do depends on where its colours came
 * from, and the rule may be in another file, so there is one line to check.
 * @param {string} source
 */
function themeNotes(source) {
    // Comments go, their line breaks stay, so a position still gives the line.
    const css = source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
    const sets = (token) => css.search(new RegExp(`(?<![\\w-])${token}\\s*:`));
    const note = (at, component, message) => [{ line: source.slice(0, at).split('\n').length, component, message }];
    if (sets('--color-brand-solid') !== -1) return [];
    const ramp = sets('--zabi-brand-600');
    const primary = sets('--color-action-primary');
    if (/Generated by zabi-theme/.test(source)) {
        return (ramp === -1 && primary === -1) || source.includes('(primary: neutral)')
            ? []
            : note(source.search(/Generated by zabi-theme/), 'theme', 'made by zabi-theme 9. Run zabi-theme again on 10.0 with the same options: without it the primary buttons are neutral, or their label cannot be read');
    }
    // The guide's own rule: the buttons are the solid brand.
    if (/(?<![\w-])--color-action-primary\s*:\s*var\(--color-brand-solid\)/.test(css)) return [];
    if (primary !== -1) {
        return note(primary, 'theme', 'sets --color-action-primary. In 10.0 set -hover, -active and -text beside it, and --color-brand-solid with the same three for what is chosen');
    }
    if (ramp !== -1) {
        return note(ramp, 'theme', 'sets the brand steps. Primary buttons are neutral in 10.0 unless a rule puts the brand on them');
    }
    return [];
}

export default { name: 'v10', description: 'zabi-components 9 → 10: the removed prop names', transform };
