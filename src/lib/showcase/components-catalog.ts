import type { ComponentMetadata } from "../../types/page.types";

export const componentsCatalog: Record<string, ComponentMetadata[]> = {
        atoms: [
            {
                name: "Button",
                category: "atoms",
                description:
                    "Nine variants, from primary to link, including tonal and text for quieter actions; four sizes up to 56px, with loading, disabled and unavailable states.",
                props: [
                    { name: "gradient", type: "boolean", required: false, defaultValue: "true", description: "The gradient and top highlight on a solid fill. false draws it flat. For a whole app, set --gradient-control: none, --gradient-control-accent: none and --shadow-control-highlight: 0 0 #0000." },
                    { name: "loading", type: "boolean", required: false, defaultValue: "false", description: "Shows a spinner, and a press does nothing, without taking focus from the button (aria-disabled and aria-busy). Do not pass disabled for the same wait: disabled wins, and the button loses the focus it had." },
                    {
                        name: "variant",
                        type: "string",
                        required: false,
                        defaultValue: "primary",
                        description:
                            "primary | secondary | danger | ghost | outline | link | accent | tonal | text. accent is the fill --color-accent with the label --color-on-accent. primary, accent and danger carry a soft gradient and top highlight. tonal is a brand-tinted fill with a brand label, for secondary actions and chosen answers; it can have an edge: set --color-action-tonal-border and --action-tonal-border-width (transparent and 0px by default). outline has a 3:1 edge. text is a standalone text action in the link colour with no underline; link is the underlined one for sentences. Corner and label weight follow --zabi-button-radius and --zabi-button-font-weight.",
                    },
                    {
                        name: "size",
                        type: "string",
                        required: false,
                        defaultValue: "md",
                        description:
                            "sm, md, lg, xl or tv: 32, 40, 48, 56 or 96px tall (xl and tv are Button only; tv is for TV screens, tune it with --button-height-tv, --button-text-tv and --button-padding-x-tv). On a touch screen sm and md are 44px tall, so a row of controls still lines up; class=\"min-h-11\" makes them 44px with a mouse too, with the text of md, and data-touch-targets=\"always\" on <html> does that for every control (THEMING.md, \"44px controls with a mouse too\"). Use lg or xl for the main action on a phone. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disable the button",
                    },
                    {
                        name: "unavailable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Cannot be used for a moment, without the spinner: it looks as disabled does and a press does nothing, but it keeps focus and stays a Tab stop (aria-disabled). For a button that may have focus when it turns, or that has a tooltip saying why. disabled and loading win over it.",
                    },
                    {
                        name: "flush",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "For the text and ghost variants: the label starts where the text of the column does, and ends there when the button is at the end of a row. The hover fill reaches 8px past the label at both sides, so give the column that much margin; the focus ring is drawn inside it. With fullWidth the label is at the start. Other variants ignore it.",
                    },
                    {
                        name: "unavailableLook",
                        type: "'immediate' | 'delayed'",
                        required: false,
                        defaultValue: "immediate",
                        description:
                            "When unavailable shows. delayed keeps the ordinary look for a second, for a button that is held for a moment after every press and would flash grey each time; it is aria-disabled and ignores a press from the start all the same. One that is unavailable when it is first drawn shows it at once.",
                    },
                    {
                        name: "type",
                        type: "string",
                        required: false,
                        defaultValue: "button",
                        description: "HTML button type",
                    },
                    {
                        name: "href",
                        type: "string",
                        required: false,
                        description:
                            "Makes this a link: an a element with the same look. While disabled, loading or unavailable it has no href, is aria-disabled and cannot be followed. With variant link it is a text link that flows with its sentence.",
                    },
                    {
                        name: "target",
                        type: "string",
                        required: false,
                        description:
                            "With href: where the link opens.",
                    },
                    {
                        name: "rel",
                        type: "string",
                        required: false,
                        description:
                            "With href: the link's relationship, such as noopener.",
                    },
                    {
                        name: "download",
                        type: "string | boolean",
                        required: false,
                        description:
                            "With href: download the address instead of opening it.",
                    },
                ],
                variants: [
                    "primary",
                    "secondary",
                    "danger",
                    "ghost",
                    "outline",
                    "link",
                    "accent",
                ],
                examples: [
                    {
                        title: "Basic Usage",
                        description: "Simple button with default styling",
                        code: "&lt;Button&gt;Click me&lt;/Button&gt;",
                    },
                    {
                        title: "Variants",
                        description: "Different button variants",
                        code: '&lt;Button variant="primary"&gt;Primary&lt;/Button&gt;\n&lt;Button variant="secondary"&gt;Secondary&lt;/Button&gt;\n&lt;Button variant="outline"&gt;Outline&lt;/Button&gt;\n&lt;Button variant="ghost"&gt;Ghost&lt;/Button&gt;\n&lt;Button variant="link"&gt;Link&lt;/Button&gt;\n&lt;Button variant="danger"&gt;Danger&lt;/Button&gt;',
                    },
                ],
            },
            {
                name: "Icon",
                category: "atoms",
                description:
                    "An icon on zabi's size scale. Decorative (hidden from assistive technology) unless given a label.",
                props: [
                    {
                        name: "icon",
                        type: "Component",
                        required: true,
                        description: "The icon component, such as an @lucide/svelte icon.",
                    },
                    {
                        name: "size",
                        type: "'xs' | 'sm' | 'md' | 'lg' | 'inherit'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "xs 12px, sm 16px, md 20px, lg 24px; inherit is 1em, the size of the text around it.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description:
                            "Gives the icon a name (role img and aria-label). Without it the icon is aria-hidden.",
                    },
                    {
                        name: "strokeWidth",
                        type: "number | string",
                        required: false,
                        description: "Stroke width passed to the icon.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description: "Extra classes on the svg, such as a colour.",
                    },
                ],
                examples: [
                    {
                        title: "Decorative",
                        description: "Next to text that already says it",
                        code: "&lt;Icon icon={Heart} size=&quot;sm&quot; /&gt;",
                    },
                    {
                        title: "Named",
                        description: "An icon that stands alone",
                        code: "&lt;Icon icon={TriangleAlert} label=&quot;Warning&quot; class=&quot;text-error&quot; /&gt;",
                    },
                ],
            },
            {
                name: "IconButton",
                category: "atoms",
                description:
                    "Icon-only button for compact actions and toolbars.",
                props: [
                    { name: "loading", type: "boolean", required: false, defaultValue: "false", description: "Shows a spinner in place of the icon, and a press does nothing, without taking focus from the button (aria-disabled and aria-busy). Do not pass disabled for the same wait: disabled wins, and the button loses the focus it had." },
                    {
                        name: "variant",
                        type: "string",
                        required: false,
                        defaultValue: "primary",
                        description:
                            "primary | secondary | danger | ghost | outline | link | accent",
                    },
                    {
                        name: "size",
                        type: "string",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Icon button size: xs (24px), sm (32px), md (40px) or lg (48px). On a touch screen sm and md are 44 by 44px; class=\"size-11\" makes them so with a mouse too. xs stays 24px on every pointer: it is for dense pointer-first layouts, so use sm or larger where the primary input is touch. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "tone",
                        type: "string",
                        required: false,
                        defaultValue: "default",
                        description:
                            "Colour intent for the ghost and outline variants: default or danger (quiet destructive action)",
                    },
                    {
                        name: "pressed",
                        type: "boolean",
                        required: false,
                        description:
                            "Makes a toggle button: when set it renders aria-pressed and an active style, and a click flips it (bindable). Passed one-way, call preventDefault() in onclick when the parent updates later or may refuse the change. Leave undefined for a plain button",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disable the icon button",
                    },
                    {
                        name: "unavailable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Cannot be used for a moment, without the spinner: it looks as disabled does and a press does nothing, a toggle included, but it keeps focus and stays a Tab stop (aria-disabled). For a button that may have focus when it turns, or that has a tooltip saying why. disabled and loading win over it.",
                    },
                    {
                        name: "unavailableLook",
                        type: "'immediate' | 'delayed'",
                        required: false,
                        defaultValue: "immediate",
                        description:
                            "When unavailable shows. delayed keeps the ordinary look for a second, for a button that is held for a moment after every press and would flash grey each time; it is aria-disabled and ignores a press from the start all the same. One that is unavailable when it is first drawn shows it at once.",
                    },
                    {
                        name: "type",
                        type: "string",
                        required: false,
                        defaultValue: "button",
                        description: "HTML button type",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Accessible label for icon-only buttons",
                    },
                    {
                        name: "count",
                        type: "number",
                        required: false,
                        description:
                            "A count drawn on the button in the attention colour, inside its own box, so a bar or an overflow ancestor cannot cut it. Nothing for 0, a negative number or undefined; hidden while loading. At xs and sm a dot is drawn instead of the number. Needs label: the accessible name becomes the label, a comma and countLabel(count).",
                    },
                    {
                        name: "countLabel",
                        type: "(count: number) => string",
                        required: false,
                        defaultValue: '"N new"',
                        description:
                            "What the count adds to the accessible name, after the label.",
                    },
                    {
                        name: "countMax",
                        type: "number",
                        required: false,
                        defaultValue: "99",
                        description:
                            "Above this the badge reads 99+. The accessible name keeps the real count.",
                    },
                    {
                        name: "href",
                        type: "string",
                        required: false,
                        description:
                            "Makes this a link: an a element with the same look. While disabled, loading or unavailable it has no href, is aria-disabled and cannot be followed. A link is not a toggle: pressed is ignored.",
                    },
                    {
                        name: "target",
                        type: "string",
                        required: false,
                        description:
                            "With href: where the link opens.",
                    },
                    {
                        name: "rel",
                        type: "string",
                        required: false,
                        description:
                            "With href: the link's relationship, such as noopener.",
                    },
                    {
                        name: "download",
                        type: "string | boolean",
                        required: false,
                        description:
                            "With href: download the address instead of opening it.",
                    },
                ],
                variants: [
                    "primary",
                    "secondary",
                    "danger",
                    "ghost",
                    "outline",
                    "link",
                    "accent",
                ],
                examples: [
                    {
                        title: "Basic Usage",
                        description: "Icon-only button with accessible label",
                        code: "&lt;IconButton label=&quot;Favorite&quot;&gt;\n  &lt;Heart /&gt;\n&lt;/IconButton&gt;",
                    },
                    {
                        title: "Variants",
                        description: "Different icon button variants",
                        code: '&lt;IconButton variant="primary" label="Favorite"&gt;\n  &lt;Heart /&gt;\n&lt;/IconButton&gt;\n&lt;IconButton variant="ghost" label="Favorite"&gt;\n  &lt;Heart /&gt;\n&lt;/IconButton&gt;',
                    },
                    {
                        title: "Toolbar toggle",
                        description:
                            "A pressed state announced through aria-pressed",
                        code: '&lt;IconButton variant="ghost" size="sm" label="Bold" bind:pressed={bold}&gt;\n  &lt;Bold size={16} /&gt;\n&lt;/IconButton&gt;',
                    },
                    {
                        title: "Inline delete",
                        description:
                            "A ghost danger button at the xs size for a dense card header",
                        code: '&lt;IconButton variant="ghost" tone="danger" size="xs" label="Delete"&gt;\n  &lt;Trash2 size={14} /&gt;\n&lt;/IconButton&gt;',
                    },
                    {
                        title: "Sizes",
                        description: "xs, sm, md and lg",
                        code: '&lt;IconButton variant="outline" size="sm" label="Favorite"&gt;\n  &lt;Heart size={16} /&gt;\n&lt;/IconButton&gt;',
                    },
                    {
                        title: "Disabled and unavailable",
                        description: "A disabled button cannot be reached with Tab; an unavailable one keeps focus and ignores presses",
                        code: '&lt;IconButton disabled label="Favorite"&gt;\n  &lt;Heart /&gt;\n&lt;/IconButton&gt;\n&lt;IconButton variant="outline" unavailable label="Favorite, not right now"&gt;\n  &lt;Heart /&gt;\n&lt;/IconButton&gt;',
                    },
                ],
            },
            {
                name: "Input",
                category: "atoms",
                description:
                    "Text input whose label, hint and error message are wired to the control for screen readers.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Input value",
                    },
                    {
                        name: "type",
                        type: "string",
                        required: false,
                        defaultValue: "text",
                        description: "Input type",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Input label",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Input placeholder",
                    },
                    {
                        name: "variant",
                        type: "string",
                        required: false,
                        defaultValue: "default",
                        description: "Input variant",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "32, 40 or 48px tall, as Button and Select. On a touch screen sm and md are 44px tall, so a row of controls still lines up. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the field, tied to it with aria-describedby and read out with it. Not a live region.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the field. It sets the error variant, marks the field invalid and is announced. It wins over variant and message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "leading",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn inside the field before the text: an icon, a unit. The field makes room for it. Decoration lets a press through to the field; a button or link in it is pressable.",
                    },
                    {
                        name: "trailing",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn inside the field after the text, before the loading spinner. A button in it sits 4px inside the field: give it rounded-[calc(var(--radius-control)-4px)].",
                    },
                    {
                        name: "revealable",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "With type password: a button at the end of the field that shows the password as text and hides it again. On by default; false leaves it out. It keeps the caret, leaves autocomplete alone, and has a 44px hit area at every size and pointer (the visible button may be smaller).",
                    },
                    {
                        name: "revealLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Show password",
                        description:
                            "Accessible name of the reveal button. It is the same in both states; aria-pressed says whether the password is showing.",
                    },
                    {
                        name: "aria-describedby",
                        type: "string",
                        required: false,
                        description:
                            "Ids of other elements that describe the field. The hint and the message are added after them, and only ids of elements that are rendered.",
                    },
                ],
                variants: ["default", "success", "warning", "error"],
                examples: [
                    {
                        title: "Basic Input",
                        description: "Simple input with label",
                        code: '&lt;Input label="Name" placeholder="Enter your name" /&gt;',
                    },
                    {
                        title: "Variants",
                        description: "Input with different variants",
                        code: `<Input variant="success" label="Email" />
<Input variant="warning" label="Password" />`,
                    },
                ],
            },
            {
                name: "CodeField",
                category: "atoms",
                description:
                    "For one-time and verification codes, a box per character. For a slug, identifier or source code use Input. One real input, so autofill and paste work.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "The code typed so far. Bindable.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "The name the code is posted under in a form, with scripts on or off.",
                    },
                    {
                        name: "length",
                        type: "number",
                        required: false,
                        defaultValue: "6",
                        description: "Places in the code: a whole number from 1 to 12.",
                    },
                    {
                        name: "mode",
                        type: "'numeric' | 'alphanumeric'",
                        required: false,
                        defaultValue: "numeric",
                        description: "numeric takes digits only and opens the numeric keyboard; alphanumeric also takes letters.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description: "Box size. sm is 44px tall, md 48px, lg 56px; the digit never gets wider than its box at large text.",
                    },
                    {
                        name: "groups",
                        type: "number | number[]",
                        required: false,
                        description: "Draws the boxes in groups with a wider gap: a number is each group's size (4 makes 4 and 4 of 8), a list gives each group's size. Only the drawing changes; one input, one value, and pasted spaces or dashes are dropped. A row that cannot fit wraps between groups.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description: "Names the field. Defaults to the strings provider's codeField.label, then 'Verification code'.",
                    },
                    {
                        name: "labelHidden",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Keeps the label for assistive technology and takes it off the screen.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "Help text under the field, read out with it.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: "''",
                        description: "An error under the field. It marks the field invalid and is announced; it wins over variant and message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "variant",
                        type: "SemanticVariant",
                        required: false,
                        defaultValue: "default",
                        description: "Colours the boxes' edge for success, warning or error; message shows with a non-default variant.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "Status text under the field, shown with a success, warning or error variant.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description: "Marks the input required. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disables the input.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Shows the code without letting it be changed.",
                    },
                    {
                        name: "oncomplete",
                        type: "(value: string) => void",
                        required: false,
                        description: "Called with the code when the last place is filled by typing, pasting or autofill. It does not submit anything.",
                    },
                    {
                        name: "strings",
                        type: "Partial<CodeFieldStrings>",
                        required: false,
                        defaultValue: "{}",
                        description: "Overrides for the built-in strings: label, description.",
                    },
                ],
                variants: ["default", "success", "warning", "error"],
                examples: [
                    {
                        title: "A login code",
                        description: "Six digits, posted as code; autofill and paste fill it",
                        code: '&lt;form method="POST"&gt;\n  &lt;CodeField name="code" required /&gt;\n  &lt;Button type="submit"&gt;Log in&lt;/Button&gt;\n&lt;/form&gt;',
                    },
                    {
                        title: "With an error",
                        description: "The error is tied to the input and announced",
                        code: '&lt;CodeField name="code" error="That code is not right." /&gt;',
                    },
                    {
                        title: "Eight digits in two groups",
                        description: "Read as 1234 5678; the value and the post stay 12345678",
                        code: '&lt;CodeField name="code" length={8} groups={4} /&gt;',
                    },
                    {
                        title: "Four letters and digits",
                        description: "A different length and letters allowed; oncomplete runs when the last place is in",
                        code: '&lt;CodeField length={4} mode="alphanumeric" oncomplete={(code) =&gt; check(code)} /&gt;',
                    },
                ],
            },
            {
                name: "NumberField",
                category: "atoms",
                description:
                    "An amount or a quantity as text in the person's locale, held as a number or null. Needs scripts to submit. For ids and phone numbers use Input.",
                props: [
                    {
                        name: "value",
                        type: "number | null",
                        required: false,
                        defaultValue: "null",
                        description: "The number, or null while the field is empty or its text is not a number. Never 0 or NaN for empty. Bindable. Changing locale or currency never changes it. Round a calculated amount such as 0.1 + 0.2 before passing it in: it is shown whole and flagged, not rounded for you.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "The name the number is submitted under, as a plain number such as 1234.5, never the shown text. Needs scripts: without them, or before the page has hydrated, nothing is submitted. The server must treat a missing amount as missing, never as 0 or unchanged, and reject a form that needs it: the browser's required check only sees the shown text.",
                    },
                    {
                        name: "locale",
                        type: "string | string[]",
                        required: false,
                        defaultValue: "en",
                        description: "The page's language. Sets the separators, the minus sign and the digits. Without it English, on the server and in the browser alike.",
                    },
                    {
                        name: "currency",
                        type: "string",
                        required: false,
                        description: "A currency code such as SEK. Shown after the number, sets the default decimals, and its symbol or code may be pasted with the number.",
                    },
                    {
                        name: "unit",
                        type: "string",
                        required: false,
                        description: "A unit such as kg, shown after the number. Ignored beside a currency.",
                    },
                    {
                        name: "decimals",
                        type: "number",
                        required: false,
                        description: "Most decimals, 0 to 20. The currency's own, else 2. More is an error, never a rounding.",
                    },
                    {
                        name: "min",
                        type: "number",
                        required: false,
                        description: "The least the number may be. Never applied to what is typed: a smaller one is an error. With min={0} or more, where no negative amount is allowed, a phone opens the number pad; otherwise the full keyboard, which has a minus key.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        description: "The most the number may be. A larger one is an error and stays the value.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "Visible label, tied to the input.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "The label is not drawn and stays as the field's name. Inside a FormField, whose label names the field, nothing is added.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "Shown while the field is empty. Not a label.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "Help text under the field, read out with it.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: "''",
                        description: "An error under the field. It marks the field invalid and is announced; it wins over variant, message and the field's own. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "variant",
                        type: "SemanticVariant",
                        required: false,
                        defaultValue: "default",
                        description: "Colours the edge for success, warning or error; message shows with a non-default variant.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "Status text under the field, shown with a success, warning or error variant.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description: "Height on the scale Input and Button use. At least 44px on a touch screen. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description: "Marks the input required. An empty field then stops a native submit, and says so once it has. Check on the server as well: without scripts the amount is not sent at all. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disables the input and leaves the number out of a submit.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Shows the number without letting it be changed; it is still submitted.",
                    },
                    {
                        name: "strings",
                        type: "Partial<NumberFieldStrings>",
                        required: false,
                        defaultValue: "{}",
                        description: "Overrides for what the field says: notANumber, ambiguous, required (an empty required field after a stopped submit), outdated (text typed before the locale or currency changed), tooManyDecimals, tooManyDigits, belowMin, aboveMax.",
                    },
                    {
                        name: "onchange",
                        type: "(value: number | null) => void",
                        required: false,
                        description: "Called with the new number when the person changes it, or the form is reset. Not for a change made from outside.",
                    },
                    {
                        name: "onissuechange",
                        type: "(issue: NumberIssue | null) => void",
                        required: false,
                        description: "Called with what is wrong with the text, or null once it is right. Text that is not a number makes value null, so this is how an app tells it from an empty field.",
                    },
                ],
                variants: ["default", "success", "warning", "error"],
                examples: [
                    {
                        title: "Swedish kronor",
                        description: "Written 1 234,50; a pasted 1 234,50 kr is read, and the words come from the provider",
                        code: '&lt;NumberField label="Belopp" locale="sv" currency="SEK" bind:value={amount} /&gt;',
                    },
                    {
                        title: "US dollars with a range",
                        description: "Written 1,234.50; out of range is an error, not a clamp",
                        code: '&lt;NumberField label="Amount" locale="en-US" currency="USD" min={0} max={1000000} bind:value={dollars} /&gt;',
                    },
                    {
                        title: "A quantity with a unit",
                        description: "Three decimals and a kg after the number, read out as the description",
                        code: '&lt;NumberField label="Vikt" locale="sv" unit="kg" decimals={3} min={0} bind:value={weight} /&gt;',
                    },
                    {
                        title: "In a form",
                        description: "Submits a plain number such as 1234.5; required, native validation and reset work",
                        code: '&lt;form onsubmit={send}&gt;\n  &lt;NumberField label="Price" name="price" locale="en-GB" currency="GBP" required bind:value={price} /&gt;\n  &lt;Button type="submit"&gt;Send&lt;/Button&gt;\n&lt;/form&gt;',
                    },
                ],
            },
            {
                name: "Block",
                category: "atoms",
                description:
                    "A full-width, square-cornered colour section, one colour per block. It does not break out of a padded parent: put it outside, or pass -mx-4.",
                props: [
                    {
                        name: "tone",
                        type: "SurfaceTone",
                        required: false,
                        defaultValue: "neutral",
                        description:
                            "neutral (the card surface), tint, brand or accent.",
                    },
                    {
                        name: "fill",
                        type: "string",
                        required: false,
                        description:
                            "A fill of your own, any CSS colour (var(--group-colour)). Wins over tone. The library cannot check the contrast of fill and onFill: you must.",
                    },
                    {
                        name: "onFill",
                        type: "string",
                        required: false,
                        description:
                            "The label colour on fill, any CSS colour. Without it the label is the block's own text colour.",
                    },
                    {
                        name: "padding",
                        type: '"none" | "sm" | "md" | "lg"',
                        required: false,
                        defaultValue: "md",
                        description:
                            "Inner space: sm 16 and 16, md 16 inline and 24 block, lg 24 and 32.",
                    },
                    {
                        name: "as",
                        type: '"div" | "section" | "header" | "footer" | "article" | "aside"',
                        required: false,
                        defaultValue: "div",
                        description:
                            "The element. A section needs a name: aria-label or aria-labelledby.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description:
                            "Extra classes, such as -mx-4 to reach the edges of a padded parent.",
                    },
                ],
                variants: ["neutral", "tint", "brand", "accent"],
                examples: [
                    {
                        title: "Two blocks in a page",
                        description:
                            "A brand block followed by a tint block, one colour each.",
                        code: `<Block as="section" tone="brand" aria-labelledby="offer">
  <Heading id="offer" level={2} text="Join the club" />
  <Button variant="outline" href="/join" text="Join" />
</Block>
<Block tone="tint">...</Block>`,
                    },
                ],
            },
            {
                name: "Card",
                category: "atoms",
                description:
                    "Container with four surface treatments, a tone or a fill of your own, a padding step, a clickable or link mode, and an optional reveal.",
                props: [
                    {
                        name: "variant",
                        type: "CardVariant",
                        required: false,
                        defaultValue: "default",
                        description:
                            "Surface treatment: default, elevated, outlined or flat.",
                    },
                    {
                        name: "size",
                        type: "SizeVariant",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Padding step. The corner radius does not change with it.",
                    },
                    {
                        name: "tone",
                        type: "SurfaceTone",
                        required: false,
                        defaultValue: "neutral",
                        description:
                            "Fill: neutral (the card surface), tint, brand or accent. A filled card has no border; brand and accent re-point the text, links, Button, Badge and Rating inside to the fill's label colour.",
                    },
                    {
                        name: "fill",
                        type: "string",
                        required: false,
                        description:
                            "A fill of your own, any CSS colour. Wins over tone. Set onFill beside it; the library cannot check their contrast, you must.",
                    },
                    {
                        name: "onFill",
                        type: "string",
                        required: false,
                        description:
                            "The label colour on fill, any CSS colour.",
                    },
                    {
                        name: "href",
                        type: "string",
                        required: false,
                        description:
                            "The card itself is a link (an a element): the whole card, with the focus ring on its edge and a pressed state. It works without scripts. A link card must not contain a link, a button or a field.",
                    },
                    {
                        name: "target",
                        type: "string",
                        required: false,
                        description: "With href: where the link opens.",
                    },
                    {
                        name: "rel",
                        type: "string",
                        required: false,
                        description: "With href: the link's relationship, such as noopener.",
                    },
                    {
                        name: "type",
                        type: '"submit" | "button" | "reset"',
                        required: false,
                        description:
                            "The card itself is a <button>, drawn and pressed as a link card is, with the 44px minimum. submit posts the form around it without scripts. Ignored with href. Like a link card it must not contain other interactive elements.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        description: "With type: the name the button submits under.",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        description: "With type: what the button submits.",
                    },
                    {
                        name: "form",
                        type: "string",
                        required: false,
                        description: "With type: the id of the form the button belongs to, when it is not inside one.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "With type: the card cannot be pressed, is dimmed and is skipped by the keyboard.",
                    },
                    {
                        name: "loading",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "With type: the card's action is on its way, as Button's and Chip's loading. aria-busy and aria-disabled (not disabled), the press swallowed (nothing is submitted and onclick does not run), the pressed look held, size and Tab stop kept. No spinner. Ignored by a link card and a plain card.",
                    },
                    {
                        name: "fullWidth",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Fill the container's width.",
                    },
                    {
                        name: "onclick",
                        type: "(event: MouseEvent) => void",
                        required: false,
                        description:
                            "Makes the whole card a control (role button, a Tab stop, Enter and Space), for content that is only read. Pair it with aria-label. A card with actions takes neither href nor onclick: put a link or a button in it, on its title for instance, beside the others. A press on a control that is inside all the same is that control's alone.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name. Required when onclick is set.",
                    },
                    {
                        name: "reveal",
                        type: 'boolean | "rise" | "fade" | "scale"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "The card arrives with motion: rise (or true), fade or scale. Transform and opacity only, and nothing is left on the card once it has arrived, so a menu inside is not trapped. Under reduced motion it is simply there.",
                    },
                    {
                        name: "revealOn",
                        type: '"scroll" | "load"',
                        required: false,
                        defaultValue: "scroll",
                        description:
                            "With reveal: scroll shows the card as it scrolls into view, scrubbed by the scroll position; load shows it once, when it is first drawn.",
                    },
                    {
                        name: "revealIndex",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description:
                            "With reveal: the card's place in a stagger. Each step is 70ms later on load and 24px further down the scroll (not on a phone).",
                    },
                ],
                variants: [
                    "default",
                    "elevated",
                    "outlined",
                    "flat",
                ],
                examples: [
                    {
                        title: "Card variants, link and tones",
                        description:
                            "The three surface treatments, a card that is one link, a card with actions, and the tint, brand and accent fills.",
                        code: `<Card>
  <CardHeader title="Default" />
  <CardContent><p>A hairline edge and no shadow.</p></CardContent>
</Card>

<Card variant="elevated">…</Card>
<Card variant="flat">…</Card>

<!-- The whole card is one link -->
<Card href="/pubs/42">
  <CardHeader title="Link" />
  <CardContent><p>Hover, pressed and focus states.</p></CardContent>
</Card>

<!-- A card with actions is not a control itself -->
<Card>
  <h3><a href="/pubs/42">The Anchor</a></h3>
  <Button size="sm" onclick={save}>Save</Button>
</Card>

<!-- Fills: text and controls inside take the fill's label colour -->
<Card tone="tint">…</Card>
<Card tone="brand">…</Card>
<Card tone="accent">…</Card>`,
                    },
                    {
                        title: "Reveal",
                        description:
                            "Cards that arrive as they scroll into view, a row staggered. Off by default; with reduced motion they are simply there.",
                        code: `{#each pubs as pub, index (pub.id)}
  <Card href={pub.href} reveal revealIndex={index % 3}>
    <CardHeader title={pub.name} />
  </Card>
{/each}

<!-- Once, when the page is drawn -->
<Card reveal="fade" revealOn="load">…</Card>`,
                    },
                ],
            },
            {
                name: "ColorPicker",
                category: "atoms",
                description:
                    "Saturation canvas with a hue slider and a hex field.",
                props: [
                    {
                        name: "strings",
                        type: "Partial<ColorPickerStrings>",
                        required: false,
                        description:
                            "The accessible names of its parts, for another language: hexInput, open, picker, hue, area, saturation and lightness for the colour map, and invalidHex for the message under the field.",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        description:
                            "Hex value. Bindable.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description:
                            "Field label.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: "#000000",
                        description:
                            "Placeholder for the hex input.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height of the field, as Input: 32, 40 or 48px, and of the swatch beside it (32, 44 or 48px). On a touch screen sm and md are 44px. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Disable the field.",
                    },
                    {
                        name: "onchange",
                        type: "(event: Event) => void",
                        required: false,
                        description:
                            "Runs when the value changes.",
                    },
                    {
                        name: "topLayer",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The panel opens in the browser's top layer, above any transformed, animated or clipping ancestor. False keeps it in the page's flow.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic Color Picker",
                        description:
                            "Color picker with predefined colors and hex input",
                        code: '&lt;ColorPicker label="Choose a color" /&gt;',
                    },
                    {
                        title: "With Initial Value",
                        description: "Color picker with pre-selected color",
                        code: '&lt;ColorPicker value="#3b82f6" label="Background Color" /&gt;',
                    },
                    {
                        title: "Disabled State",
                        description: "Disabled color picker",
                        code: '&lt;ColorPicker disabled={true} label="Disabled Picker" /&gt;',
                    },
                ],
            },
            {
                name: "List",
                category: "atoms",
                description:
                    "Semantic ul built from an items array, with optional icon, avatar, description, href and selection. Use ListItem with a trailing snippet for badges.",
                props: [
                    {
                        name: "items",
                        type: "ListItem[]",
                        required: true,
                        defaultValue: "[]",
                        description:
                            "Array of ListItemData: id, label, optional description, href, icon, avatar, avatarAlt, avatarPicture (a snippet: an inline drawing in the round, wins over avatar), disabled, unavailable (refuses a press and is aria-disabled, but keeps focus and its Tab stop; put the reason in description), link target / rel",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        defaultValue: "List items",
                        description: "Accessible label for the list container",
                    },
                    {
                        name: "selectedId",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Current selected item id for active styling",
                    },
                    {
                        name: "showArrow",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "Toggle the right arrow icon visibility",
                    },
                    { name: "leadingShape", type: "'circle' | 'square' | 'rounded'", required: false, defaultValue: "circle", description: "Shape of every row's leading image or picture." },
                    { name: "pressedIds", type: "readonly string[]", required: false, description: "Ids of the pressed rows. Button rows get aria-pressed, a fill and a check." },
                    { name: "descriptionLive", type: "boolean", required: false, defaultValue: "false", description: "Makes every row's description a polite live region." },
                    { name: "flush", type: "boolean", required: false, defaultValue: "false", description: "Rows without padding at the sides and with square corners, and dividers as wide as they are, so the list lines up with the text of the page. Height and states stay; the focus ring is drawn inside the row. Not inside a list-group. ListItem has the same prop." },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description:
                            "Additional Tailwind classes on the <ul> (e.g. border, padding, background)",
                    },
                    {
                        name: "onclick",
                        type: "(item, event) => void",
                        required: false,
                        defaultValue: "undefined",
                        description: "Callback fired when an item is clicked",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "List with links and selection",
                        description:
                            "Pass selectedId to highlight the active row (e.g. current settings section)",
                        code: `<List
  items={items}
  selectedId="billing"
  aria-label="Account navigation"
/>`,
                    },
                    {
                        title: "Icons on items",
                        description:
                            "Optional icon per ListItemData entry (Lucide or compatible component)",
                        code: `<script lang="ts">
  import User from "@lucide/svelte/icons/user";
  import CreditCard from "@lucide/svelte/icons/credit-card";
  const items = [
    { id: "profile", label: "Profile", icon: User, href: "/profile" },
    { id: "billing", label: "Billing", icon: CreditCard, href: "/billing" },
  ];
</script>

<List items={items} aria-label="Account" />`,
                    },
                    {
                        title: "Arrow hidden",
                        description:
                            "Set showArrow={false} for compact rows without a chevron",
                        code: `<List
  items={items}
  showArrow={false}
  aria-label="Options"
/>`,
                    },
                    {
                        title: "A row that opens, with actions beside it",
                        description:
                            "ListItem takes an actions snippet for controls of the row's own: a switch, a remove button. They sit beside the row's link or button, never inside it, so each is its own Tab stop after the row and a press on one does not open the row. Name each for its row. Other attributes of ListItem (id, data-*, aria-*) land on that link or button.",
                        code: `<script lang="ts">
  import { IconButton, ListItem, Toggle } from "zabi-components";
  import Trash2 from "@lucide/svelte/icons/trash-2";

  let posts = $state([
    { id: "rent", label: "Rent", description: "Due on the 1st", href: "/budget/rent", paid: true },
    { id: "power", label: "Electricity", description: "Due on the 15th", href: "/budget/power", paid: false },
  ]);
</script>

<ul class="list-group" role="list" aria-label="Budget posts">
  {#each posts as post (post.id)}
    <li>
      <ListItem item={post}>
        {#snippet actions()}
          <Toggle bind:checked={post.paid} aria-label={\`\${post.label} paid\`} />
          <IconButton
            label={\`Remove \${post.label}\`}
            variant="ghost"
            size="sm"
            onclick={() => (posts = posts.filter((item) => item.id !== post.id))}
          >
            <Trash2 size={16} aria-hidden="true" />
          </IconButton>
        {/snippet}
      </ListItem>
    </li>
  {/each}
</ul>`,
                    },
                    {
                        title: "More than plain text in a row",
                        description:
                            "ListItem takes labelContent and descriptionContent, drawn in place of the item's label and description in the same style. Their text is part of the row's accessible name. They are inside the row's link or button, so use inline elements and put links and controls in actions.",
                        code: `<ul class="list-group" role="list" aria-label="Messages">
  <li>
    <ListItem item={{ id: "mira", label: "Mira", href: "/messages/mira" }}>
      {#snippet labelContent()}
        <bdi translate="no">Mira</bdi> <span class="font-normal text-description">sent a photo</span>
      {/snippet}
      {#snippet descriptionContent()}
        <strong class="font-semibold text-headline">New</strong> · <time datetime="2026-12-24T18:05">24 December</time>
      {/snippet}
    </ListItem>
  </li>
</ul>`,
                    },
                    {
                        title: "A row that cannot be used now",
                        description:
                            "unavailable on an item refuses a press, but the row keeps focus and its Tab stop, so the reason in its description can be read. A reason put in trailing is dimmed with the row. disabled takes the row out of the Tab order.",
                        code: `<List
  items={[
    { id: "card", label: "Card", description: "Visa ending in 4242" },
    { id: "invoice", label: "Invoice", description: "From the second order", unavailable: true },
  ]}
  aria-label="Ways to pay"
  onclick={(item) => choose(item.id)}
/>`,
                    },
                ],
            },
            {
                name: "Badge",
                category: "atoms",
                description:
                    "Small status label in the semantic tones, plus neutral, energetic, the app's accent and the brand colour. No outline unless bordered.",
                props: [
                    {
                        name: "text",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Badge text content",
                    },
                    {
                        name: "variant",
                        type: "string",
                        required: false,
                        defaultValue: "default",
                        description: "Badge color variant",
                    },
                    {
                        name: "size",
                        type: "string",
                        required: false,
                        defaultValue: "md",
                        description:
                            "20, 24 or 28px tall for a label on one line. A label that does not fit wraps and the badge grows, keeping the corner of one line.",
                    },
                    {
                        name: "bordered",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Draws the family's edge on a subtle badge (the 8.1 look). Solid badges never have one.",
                    },
                ],
                variants: ["default", "success", "warning", "error", "info", "neutral", "energetic", "accent", "brand"],
                examples: [
                    {
                        title: "Basic Badge",
                        description: "Simple badge with text",
                        code: '&lt;Badge text="New" /&gt;',
                    },
                    {
                        title: "Variants",
                        description: "Different badge variants",
                        code: '&lt;Badge variant="success" text="Active" /&gt;\n&lt;Badge variant="warning" text="Pending" /&gt;\n&lt;Badge variant="error" text="Error" /&gt;',
                    },
                ],
            },
            {
                name: "Stat",
                category: "atoms",
                description:
                    "A figure with a label and an optional unit, in the display face, in three sizes.",
                props: [
                    {
                        name: "value",
                        type: "string | number",
                        required: true,
                        description: "The figure, shown as given. The app formats numbers for its locale.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description: "Text under the figure (or above it with labelPosition).",
                    },
                    {
                        name: "unit",
                        type: "string",
                        required: false,
                        description: "Drawn after the value, smaller, on the same baseline: value 4 and unit of 19.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description: "The value at 24, 36 or 48px.",
                    },
                    {
                        name: "align",
                        type: "'start' | 'center' | 'end'",
                        required: false,
                        defaultValue: "start",
                        description: "Where the figure and label sit in the width they are given.",
                    },
                    {
                        name: "labelPosition",
                        type: "'below' | 'above'",
                        required: false,
                        defaultValue: "below",
                        description: "The label follows the figure in reading order, or comes first.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description: "Replaces value for a figure that needs markup, such as a superscript.",
                    },
                ],
                variants: ["sm", "md", "lg", "start", "center", "end", "below", "above"],
                examples: [
                    {
                        title: "Value, unit and label",
                        description: "A score with its total",
                        code: '&lt;Stat value="4" unit="of 19" label="pubs visited" size="lg" /&gt;',
                    },
                ],
            },
            {
                name: "SpeechBubble",
                category: "atoms",
                description:
                    "A quotation in a bubble with a drawn tail: a figure with a caption and a blockquote, themed by four custom properties.",
                props: [
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description: "The caption that names the quotation, rendered as the figcaption and read before it.",
                    },
                    {
                        name: "labelHidden",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Keeps the caption for assistive technology and takes it off the screen.",
                    },
                    {
                        name: "side",
                        type: "'end' | 'start'",
                        required: false,
                        defaultValue: "end",
                        description: "The side the tail is on. Follows the text direction.",
                    },
                    {
                        name: "tone",
                        type: "'ink' | 'paper'",
                        required: false,
                        defaultValue: "ink",
                        description:
                            "ink: the headline colour as fill and the page colour as text. paper: the two swapped, for a filled block. --zabi-bubble-fill and --zabi-bubble-text win over both.",
                    },
                    {
                        name: "decoration",
                        type: "Snippet",
                        required: false,
                        description: "A drawing on the top corner of the tail's side, hidden from assistive technology.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description: "The quoted text: real, selectable text in the blockquote.",
                    },
                ],
                variants: ["end", "start", "ink", "paper"],
                examples: [
                    {
                        title: "A line to say",
                        description: "The label is read first, then the quotation",
                        code: '&lt;SpeechBubble label="Säg så här i luren"&gt;\n  &lt;p&gt;Hej, vi vill boka bord för quiz på onsdag.&lt;/p&gt;\n&lt;/SpeechBubble&gt;',
                    },
                    {
                        title: "A hand-cut shape",
                        description: "Radius, tilt and colours are custom properties on any ancestor",
                        code: '&lt;div style="--zabi-bubble-radius: 1.75rem 2.25rem 2rem 2.5rem / 2.25rem 1.75rem 2.5rem 1.9rem; --zabi-bubble-tilt: -1.2deg"&gt;\n  &lt;SpeechBubble label="Säg så här i luren" side="start"&gt;...&lt;/SpeechBubble&gt;\n&lt;/div&gt;',
                    },
                ],
            },
            {
                name: "Sparkline",
                category: "atoms",
                description:
                    "A small line with no axes, for a trend beside a figure or in a table cell. Plain SVG, named by its label.",
                props: [
                    {
                        name: "points",
                        type: "(number | null)[]",
                        required: true,
                        description:
                            "The values, in order. null leaves a gap.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "What the image is called. Without it the line is decoration, hidden from assistive technology.",
                    },
                    {
                        name: "color",
                        type: "ChartColor",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "primary, accent, success, warning, error, info, neutral, or any CSS colour. Without it, the first series colour.",
                    },
                    {
                        name: "min",
                        type: "number",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The bottom of the scale. Without it, the lowest value.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The top of the scale. Without it, the highest value.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Beside a figure",
                        description: "5rem by 1.5rem unless class says otherwise",
                        code: "<Sparkline points={[3, 5, 4, 7, 6, 9]} label=\"Poäng, sex senaste: stigande\" />",
                    },
                    {
                        title: "Sized and coloured",
                        description: "The line stretches to the box and keeps its thickness",
                        code: "<Sparkline points={values} label=\"Poäng, åtta senaste: stigande\" color=\"success\" class=\"h-8 w-full\" />",
                    },
                ],
            },
            {
                name: "QrCode",
                category: "atoms",
                description:
                    "A QR code as an SVG, dark on light in every theme. Give the address as text or a link beside it too, for whoever cannot scan the code.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: true,
                        description:
                            "What the code says when it is scanned: an address with its https://, or any text. Nothing is drawn when it is empty, or longer than a code holds (2331 bytes at the default level).",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: true,
                        description:
                            "What the image is called. Say what scanning it does.",
                    },
                    {
                        name: "errorCorrection",
                        type: "'L' | 'M' | 'Q' | 'H'",
                        required: false,
                        defaultValue: "M",
                        description:
                            "How much of the code can be dirty or covered and still scan: about 7, 15, 25 and 30 %. More takes more modules, so each one is smaller.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Side of the square, margin included: 8, 12 and 16rem. For another size pass a width through class.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "With the address beside it",
                        description:
                            "The link is for whoever has the page open on their only phone, and for whoever cannot see or scan the code",
                        code: `<QrCode value="https://example.com/join" label="QR code: join the quiz" />
<p>Or go to <a href="https://example.com/join">example.com/join</a></p>`,
                    },
                    {
                        title: "Sizes and error correction",
                        description:
                            "A higher level still scans with more of the code covered, and has smaller modules",
                        code: `<QrCode size="sm" value={url} label="QR code: menu, small" />
<QrCode size="sm" errorCorrection="H" value={url} label="QR code: menu, for a printed table sign" />`,
                    },
                ],
            },
            {
                name: "Chip",
                category: "atoms",
                description:
                    "A pill for filtering and choosing: a link, a toggle button, a checkbox or a radio, with one tonal selected look.",
                props: [
                    {
                        name: "href",
                        type: "string",
                        required: false,
                        description:
                            "Makes the chip a link. It works without scripts. A disabled link has no href and is aria-disabled.",
                    },
                    {
                        name: "current",
                        type: '"page" | "true" | "step" | "location" | "date" | "time"',
                        required: false,
                        defaultValue: '"true"',
                        description: "With href: what aria-current says while the chip is selected.",
                    },
                    {
                        name: "type",
                        type: '"checkbox" | "radio" | "submit" | "button"',
                        required: false,
                        description:
                            "checkbox or radio: a real input under the chip, which submits in a form without scripts. submit or button: a button that does not toggle; a press posts the form (submit, with name and value) or only calls onclick, and selected, which the app decides, is drawn as on a toggle and said with aria-pressed. Without a type, and without href, the chip is a toggle button (aria-pressed). Inside a ChipGroup with a type, the group's.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        description: "Name the input submits under. Inside a ChipGroup with a name, the group's.",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        description: "What the input submits, and what a ChipGroup's value holds when the chip is chosen.",
                    },
                    {
                        name: "selected",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The chip is chosen (bind:selected). One prop for checked, aria-pressed and aria-current. A toggle button or a checkbox chip turns off when pressed again; a radio never does.",
                    },
                    {
                        name: "size",
                        type: '"sm" | "md" | "lg" | "xl"',
                        required: false,
                        defaultValue: '"md"',
                        description:
                            "28, 32, 40 or 44px tall. Below xl, on a coarse pointer the touch target reaches 44px; the box does not grow. xl is 44px itself, so the visible chip is the target and nothing reaches the next chip. A selected chip can have an edge: set --color-chip-selected-border and --chip-selected-border-width (transparent and 0px by default).",
                    },
                    {
                        name: "leading",
                        type: "Snippet",
                        required: false,
                        description: "An icon or an avatar before the label.",
                    },
                    {
                        name: "checkmark",
                        type: "boolean",
                        required: false,
                        description:
                            "A check icon before the label while selected. On for a checkbox and a toggle button, off for a link and a radio.",
                    },
                    {
                        name: "wrapLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "A label too long for the chip goes on to as many lines as it needs and the chip grows with it; size is then the height of one line. Without it the label stays on one line and is cut with an ellipsis, the whole of it only in its title. No effect in a group inside a ChipGroup with layout row: that row scrolls sideways, so the whole label is there on one line.",
                    },
                    {
                        name: "loading",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "A button chip (submit, button or toggle) while its action is on its way: aria-busy and aria-disabled, a spinner over the label, the press swallowed. The label is hidden from sight only, so the name and the width stay, and focus is kept. progress keeps the label in view and lets presses through. Ignored by a link and by checkbox and radio chips.",
                    },
                    {
                        name: "progress",
                        type: "number | boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Something loads for this chip, such as what its filter shows: a line along the bottom edge, with the label in view and presses let through. A number from 0 to 1 is how much is done (0.4 is 40%), true is for when that is not known. For every form of the chip, links and inputs included, which can be used all the while. A screen reader reads it as the chip's description (Loading, 40%); it is not announced when it starts or ends. For a press that is on its way, use loading.",
                    },
                    {
                        name: "strings",
                        type: "Partial<ChipStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings, said while progress is set: loading (progress is true) and loadingShare(percent).",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Half transparent and out of reach.",
                    },
                    {
                        name: "required",
                        type: "boolean",
                        required: false,
                        description: "For an input chip: it must be chosen for the form to submit.",
                    },
                    {
                        name: "form",
                        type: "string",
                        required: false,
                        description: "The id of the form the chip belongs to.",
                    },
                    {
                        name: "onchange",
                        type: "(selected: boolean) => void",
                        required: false,
                        description: "Called with the new selected when a person changes it.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Link chips",
                        description: "Plain links that work before and without scripts",
                        code: '&lt;Chip href="/pubs?filter=open" selected&gt;Open&lt;/Chip&gt;\n&lt;Chip href="/pubs?filter=all"&gt;All&lt;/Chip&gt;',
                    },
                    {
                        title: "Toggle button",
                        description: "Pressed or not",
                        code: "&lt;Chip bind:selected&gt;Open now&lt;/Chip&gt;",
                    },
                    {
                        title: "While something loads for it",
                        description: "How much is done, from 0 to 1, or true when nobody knows; the chip can still be pressed",
                        code: "&lt;Chip bind:selected progress={0.4}&gt;Open now&lt;/Chip&gt;\n&lt;Chip bind:selected progress={isFetching}&gt;Near me&lt;/Chip&gt;",
                    },
                    {
                        title: "A long label",
                        description: "Goes on to more lines instead of being cut, and the chip grows",
                        code: "&lt;Chip wrapLabel bind:selected&gt;Open late on public holidays and the day before&lt;/Chip&gt;",
                    },
                ],
            },
            {
                name: "Checkbox",
                category: "atoms",
                description:
                    "Checkbox input with label, focus ring, and controlled/uncontrolled checked state.",
                props: [
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        defaultValue: "generated",
                        description: "Stable id; generated when omitted",
                    },
                    {
                        name: "checked",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Controlled checked state (supports bind:checked)",
                    },
                    {
                        name: "defaultChecked",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Initial checked state for uncontrolled usage",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Checkbox label",
                    },
                    {
                        name: "labelContent",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn in place of the label text, for markup of your own such as a name in bdi translate=no or words with a link. It names the control; label is not needed with it.",
                    },
                    {
                        name: "leading",
                        type: "Snippet",
                        required: false,
                        defaultValue: "undefined",
                        description:
                            "Drawn inside the one label, between the box and the label text, as decoration for the name label already gives (an Avatar, an icon). A leading image should have an empty alt: the label names the row.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'success' | 'warning' | 'error'",
                        required: false,
                        defaultValue: "default",
                        description:
                            "Status of the box. With a message it shows the text under it; error also marks the input invalid.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Status text under the box, shown with a success, warning or error variant. For neutral help, use hint.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Help text under the box, read out with it (aria-describedby).",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the box: announced as an alert and tied to the input. On a checkbox it also sets aria-invalid. It wins over variant and message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Input name submitted with forms",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: "on",
                        description: "What a ticked box is posted as, under name. Default on, as a native checkbox without a value.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disable the checkbox",
                    },
                    {
                        name: "loading",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows a spinner in place of the tick and disables interaction while true",
                    },
                    {
                        name: "onChange",
                        type: "(event: Event) => void",
                        required: false,
                        defaultValue: "undefined",
                        description: "Change handler (alias: onchange)",
                    },
                    {
                        name: "onchange",
                        type: "(event: Event) => void",
                        required: false,
                        defaultValue: "undefined",
                        description: "Alias for onChange",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        description:
                            "A line under the label, inside it, so a tap on it ticks the box. Tied to the box with aria-describedby; not part of the name.",
                    },
                    {
                        name: "descriptionSpoken",
                        type: "string",
                        required: false,
                        description:
                            "What a screen reader says for the description when the drawn line is in short forms. It takes the drawn line's place in aria-describedby and is not drawn.",
                    },
                    {
                        name: "controlPosition",
                        type: "'start' | 'end'",
                        required: false,
                        defaultValue: "start",
                        description:
                            "Where the box sits in the row. end puts it after the leading, the label and the description, at the far edge; the row is still one label and fills the width it is given.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic Checkbox",
                        description: "Simple checkbox with label",
                        code: '&lt;Checkbox label="Accept terms" /&gt;',
                    },
                    {
                        title: "Loading state",
                        description: "Disable and show a spinner while submitting.",
                        code: '&lt;Checkbox loading label="Saving…" checked={true} /&gt;',
                    },
                    {
                        title: "Disabled",
                        description: "A choice that cannot be changed",
                        code: '&lt;Checkbox disabled={true} label="Not available" /&gt;',
                    },
                ],
            },
            {
                name: "Radio",
                category: "atoms",
                description:
                    "Single radio input with label, focus ring, and controlled or uncontrolled checked state.",
                props: [
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        defaultValue: "generated",
                        description: "Stable id; generated when omitted",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description:
                            "Radio group name (native HTML grouping). In Safari a checked radio has no name while it is disabled, so that Tab reaches the others: [name=x]:checked finds nothing, and the value in form.elements is empty. FormData, validity and a reset are as elsewhere. Read the choice from checked.",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Radio value submitted with forms",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Visible label text",
                    },
                    {
                        name: "labelContent",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn in place of the label text, for markup of your own such as a name in bdi translate=no or words with a link. It names the control; label is not needed with it.",
                    },
                    {
                        name: "leading",
                        type: "Snippet",
                        required: false,
                        defaultValue: "undefined",
                        description:
                            "Drawn inside the one label, between the dot and the label text, as decoration for the name label already gives (an Avatar, an icon). A leading image should have an empty alt: the label names the row.",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        defaultValue: "undefined",
                        description:
                            "A line under the label, tied to the radio with aria-describedby. The label names the radio; the description does not join the name.",
                    },
                    {
                        name: "descriptionSpoken",
                        type: "string",
                        required: false,
                        description:
                            "What a screen reader says for the description when the drawn line is in short forms. It takes the drawn line's place in aria-describedby and is not drawn.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'success' | 'warning' | 'error'",
                        required: false,
                        defaultValue: "default",
                        description:
                            "Status of the radio. With a message it shows the text under it; error also marks the input invalid.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Status text under the radio, shown with a success, warning or error variant. For neutral help, use hint.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Help text under the radio, read out with it (aria-describedby).",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the radio: announced as an alert and tied to the input. On a checkbox it also sets aria-invalid. It wins over variant and message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "checked",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Controlled checked state (supports bind:checked)",
                    },
                    {
                        name: "defaultChecked",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Initial checked state for uncontrolled usage",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disable the radio",
                    },
                    {
                        name: "onChange",
                        type: "(event: Event) => void",
                        required: false,
                        defaultValue: "undefined",
                        description: "Change handler (alias: onchange)",
                    },
                    {
                        name: "onchange",
                        type: "(event: Event) => void",
                        required: false,
                        defaultValue: "undefined",
                        description: "Alias for onChange",
                    },
                    {
                        name: "controlPosition",
                        type: "'start' | 'end'",
                        required: false,
                        defaultValue: "start",
                        description:
                            "Where the radio sits in the row. end puts it last, at the far edge; the row is still one label and fills the width it is given.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic Radio",
                        description: "Simple radio with label",
                        code: '&lt;Radio name="plan" value="basic" label="Basic" /&gt;',
                    },
                    {
                        title: "Controlled",
                        description: "Bind checked state from parent",
                        code: '&lt;Radio name="plan" value="pro" label="Pro" bind:checked /&gt;',
                    },
                ],
            },
            {
                name: "Select",
                category: "atoms",
                description:
                    "Dropdown with type-ahead search and validation states. Fills its container; a width class narrows it, and it never outgrows it.",
                props: [
                    {
                        name: "options",
                        type: "array",
                        required: true,
                        defaultValue: "[]",
                        description:
                            "Select options: { value, label, disabled?, lang? }. lang is the label's language (BCP 47, \"en\") when it is not the page's, set on the option's row, on the trigger's text while it is chosen and on the native <option>. An option with the value \"\", such as None, is a choice like the others: it takes the place of the placeholder, is shown while value is \"\", undefined or null, and gives \"\" when chosen. With required the placeholder stays for undefined and null, which the browser refuses, while the value \"\" is that option and is accepted. A disabled one never replaces the placeholder.",
                    },
                    {
                        name: "value",
                        type: "string | number",
                        required: false,
                        defaultValue: "",
                        description: "Selected value",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height of the trigger: 32, 40 or 48px, as Button and Input. On a touch screen sm and md are 44px tall, so a row of controls still lines up. The options are 44px rows there too. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: "Select an option",
                        description: "Placeholder text",
                    },
                    {
                        name: "searchable",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "Enable search input",
                    },
                    {
                        name: "sheetFit",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "In a sheet, a short list (up to six options) without a search field gets a sheet as tall as the list, not half the screen. false keeps the half-height sheet.",
                    },
                    {
                        name: "searchPlaceholder",
                        type: "string",
                        required: false,
                        defaultValue: "Search options",
                        description: "Search input placeholder",
                    },
                    {
                        name: "maxMenuHeight",
                        type: "string",
                        required: false,
                        defaultValue: "60dvh",
                        description: "Max height for the options list. dvh follows a phone's collapsing browser bars.",
                    },
                    {
                        name: "presentation",
                        type: "'auto' | 'popover' | 'sheet' | 'native'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "How the list is shown. auto: in a BottomSheet on a phone (a touch screen narrower than 640px), under the field everywhere else, decided each time it opens. The sheet is titled by the label, keeps the search field under its header, has 48px rows and opens with the chosen option focused and in view; choosing closes it and returns focus to the field. The list, its roles, the keys and the form value are the same in both. popover and sheet are always the one or the other. native: only the browser's own select, styled as the field, with the platform's picker; it shows the options' labels and nothing else (no search field, descriptions, or loading and empty states).",
                    },
                    {
                        name: "strings",
                        type: "Partial<SelectStrings>",
                        required: false,
                        defaultValue: "DEFAULT_SELECT_STRINGS",
                        description:
                            "The component's own texts, for another language: placeholder, searchPlaceholder, noResults, loading, emptyTitle, emptyDescription, listLabel (the name of the option list), closeLabel, expandLabel and collapseLabel (the sheet on a phone). What is left out keeps its English default. The six older single-text props win over it.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the field, tied to it with aria-describedby and read out with it. Not a live region.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the field. It sets the error variant, marks the field invalid and is announced. It wins over variant and message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "aria-describedby",
                        type: "string",
                        required: false,
                        description:
                            "Ids of other elements that describe the field. The hint and the message are added after them, and only ids of elements that are rendered.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        description:
                            "Id of the trigger button, for a label of your own. Generated when omitted.",
                    },
                    {
                        name: "topLayer",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The list opens in the browser's top layer, above any transformed, animated or clipping ancestor. False keeps it in the page's flow.",
                    },
                ],
                variants: ["default", "success", "warning", "error"],
                examples: [
                    {
                        title: "Searchable Select",
                        description:
                            "Select with search and scrollable options list",
                        code: '&lt;Select label="Select a value" searchable={true} maxMenuHeight="50vh" options={options} /&gt;',
                    },
                ],
            },
            {
                name: "PickerField",
                category: "atoms",
                description:
                    "A Select-like field that opens whatever the app gives it, such as a sheet. One combobox named by its label. Set appearance row for a sidebar row.",
                props: [
                    {
                        name: "appearance",
                        type: "'field' | 'row'",
                        required: false,
                        defaultValue: "field",
                        description:
                            "field is the boxed field. row has no edge, fill or shadow at rest and fills on hover and press like a navigation row; the chevron stays. Without a visible label, name it with aria-label.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description:
                            "The label above the field, and the name of the combobox. Without a label, aria-label or a label element the control is a plain button.",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        description:
                            "The text of what is chosen: display text, and the second half of the control's name. formValue is what a form sends.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        description:
                            "Shown in the placeholder colour while there is no value.",
                    },
                    {
                        name: "lines",
                        type: "1 | 2 | 'all'",
                        required: false,
                        defaultValue: "all",
                        description:
                            "How many lines the value may take. all wraps it and the field grows with it, so a long name stays readable at 200 % text; 2 or 1 cut it with an ellipsis.",
                    },
                    {
                        name: "leading",
                        type: "Snippet",
                        required: false,
                        description:
                            "An icon or an avatar before the text.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description:
                            "Replaces the value text, for rich content. Give value too: it names the control.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height of the field: 32, 40 or 48px, as Select, Input and Button. 44px on a touch screen for sm and md. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Not pressable. A disabled link has no href and is aria-disabled.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'success' | 'warning' | 'error'",
                        required: false,
                        defaultValue: "default",
                        description:
                            "The edge colour. A message shows under it in the other three.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        description:
                            "Status text under the field, with a success, warning or error variant.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        description:
                            "Help text under the field, read out with it.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        description:
                            "An error under the field, announced. The control has aria-invalid and data-invalid, so a form can find it. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "haspopup",
                        type: "\"dialog\" | \"listbox\" | \"menu\" | \"true\"",
                        required: false,
                        defaultValue: "\"dialog\"",
                        description:
                            "What it opens: aria-haspopup. With dialog or listbox the control is a combobox; with menu or true it is a button. Not put on a link.",
                    },
                    {
                        name: "expanded",
                        type: "boolean",
                        required: false,
                        description:
                            "Whether what it opens is open: aria-expanded, and the chevron turns. Left out, a combobox says false. Not put on a link.",
                    },
                    {
                        name: "controls",
                        type: "string",
                        required: false,
                        description:
                            "Id of what it opens: aria-controls. Give it while expanded is true.",
                    },
                    {
                        name: "href",
                        type: "string",
                        required: false,
                        description:
                            "Makes the control a link, which works without scripts: a page that does the picking. With scripts, onclick may call preventDefault() and open a sheet instead.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        description:
                            "With formValue, a hidden input submits the choice under this name. Without a name there is no hidden input.",
                    },
                    {
                        name: "formValue",
                        type: "string",
                        required: false,
                        description:
                            "What the form submits, such as an id.",
                    },
                    {
                        name: "element",
                        type: "HTMLButtonElement | HTMLAnchorElement | null",
                        required: false,
                        description:
                            "Bindable. The inner button or link: focus it when your sheet closes.",
                    },
                    {
                        name: "onclick",
                        type: "(event: MouseEvent) => void",
                        required: false,
                        description:
                            "Opens your sheet. The component opens nothing itself.",
                    },
                    {
                        name: "aria-describedby",
                        type: "string",
                        required: false,
                        description:
                            "Ids of other elements that describe the field. The hint and the message are added after them.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        description:
                            "Id of the control. Generated when omitted.",
                    },
                ],
                variants: ["default", "success", "warning", "error"],
                examples: [
                    {
                        title: "Opens the app's sheet",
                        description: "A field that shows the chosen pub and opens a BottomSheet",
                        code: '&lt;PickerField label="Pub" value="The Bishops Arms" expanded={open} onclick={() => (open = true)} /&gt;',
                    },
                    {
                        title: "Link without scripts",
                        description: "A link to a page that does the picking",
                        code: '&lt;PickerField label="Pub" placeholder="Choose a pub" href="/pubs/choose" /&gt;',
                    },
                ],
            },
            {
                name: "Slider",
                category: "atoms",
                description:
                    "Native range input in the library's colours, with a label, an optional formatted value, helper text and three sizes.",
                props: [
                    {
                        name: "value",
                        type: "number",
                        required: false,
                        description:
                            "Current value. Bindable. Starts at min when not given.",
                    },
                    {
                        name: "min",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description:
                            "Lowest value.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        defaultValue: "100",
                        description:
                            "Highest value.",
                    },
                    {
                        name: "step",
                        type: "number",
                        required: false,
                        defaultValue: "1",
                        description:
                            "Distance between values.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Visible label, associated with the input.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The label is not drawn and stays as the field's name. Inside a FormField, whose label names the field, nothing is added.",
                    },
                    {
                        name: "showValue",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the current value beside the label.",
                    },
                    {
                        name: "formatValue",
                        type: "(value: number) => string",
                        required: false,
                        description:
                            "Turns the value into text with a unit. Used for the shown value and read by assistive technology.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height of the row, on the scale Input and Button use. The thumb takes a touch across 44px at every size. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Disables the input.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Helper or error text below the slider.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'success' | 'warning' | 'error' | 'info'",
                        required: false,
                        defaultValue: "default",
                        description:
                            "Colours the message; error also marks the input invalid.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Name the value is submitted under in a form.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        description:
                            "Id of the input; generated when omitted.",
                    },
                    {
                        name: "oninput",
                        type: "(event: Event) => void",
                        required: false,
                        description:
                            "Native input event: fires while the thumb moves.",
                    },
                    {
                        name: "onchange",
                        type: "(event: Event) => void",
                        required: false,
                        description:
                            "Native change event: fires when the thumb is released.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                    "disabled",
                    "error",
                ],
                examples: [
                    {
                        title: "Basic slider",
                        description: "A labelled slider from 0 to 100 bound to a number",
                        code: '<Slider label="Volume" bind:value={volume} />',
                    },
                    {
                        title: "With a shown value and a unit",
                        description:
                            "formatValue adds the unit for the display and for screen readers",
                        code: `<Slider
    label="Image quality"
    bind:value={quality}
    min={10}
    max={100}
    step={10}
    showValue
    formatValue={(value) => \`\${value} %\`}
    message="Lower quality makes smaller files."
/>`,
                    },
                    {
                        title: "Sizes",
                        description: "Rows of 32, 40 and 48px, as Input and Button",
                        code: `<Slider label="Small" size="sm" bind:value={small} showValue />
<Slider label="Medium" bind:value={medium} showValue />
<Slider label="Large" size="lg" bind:value={large} showValue />`,
                    },
                    {
                        title: "Disabled and error",
                        description: "A disabled slider, and one whose message turns into an error",
                        code: `<Slider label="Locked by your plan" value={30} showValue disabled />
<Slider
    label="Zoom"
    bind:value={zoom}
    min={1}
    max={10}
    showValue
    variant={zoom > 6 ? "error" : "default"}
    message={zoom > 6 ? "Above 6x the image is too blurred to print." : "Up to 6x prints sharply."}
/>`,
                    },
                ],
            },
            {
                name: "Rating",
                category: "atoms",
                description:
                    "Star rating from 1 to 5 that can be left empty, with a read-only mode that shows averages with half stars.",
                props: [
                    {
                        name: "value",
                        type: "number | null",
                        required: false,
                        defaultValue: "null",
                        description:
                            "Stars given, or null for no rating. Bindable.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        defaultValue: "5",
                        description:
                            "Number of stars.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Names the rating. Shown above the stars unless hideLabel is set.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Keeps the label as the accessible name only.",
                    },
                    {
                        name: "tone",
                        type: "'primary' | 'accent'",
                        required: false,
                        defaultValue: "primary",
                        description:
                            "Colour of a filled star: the solid brand colour or the app's accent. For any other colour set --zabi-rating-on (and --zabi-rating-off for the empty star) on the component or around it.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg' | 'xl' | 'display'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Size of a star: xl is 40px stars; display is a display-size compact score (a row of stars treats it as xl). An interactive star is a 44px target at every size. The empty star's outline is drawn in --color-control-border, 3:1 or better on every surface level in light and dark.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows a score as one image with one name; a star can be partly filled. A read-only rating has no inputs, so it submits nothing, even with name.",
                    },
                    {
                        name: "compact",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "A score for a list: one filled star and the number (\"4,0\") from the real value and max, with one accessible name (\"4 of 5 stars\"). Implies readonly; clearable, name, onchange and showValue are ignored. Sizes sm to display: 14, 16, 20, 28 and 40px stars.",
                    },
                    {
                        name: "empty",
                        type: "'outline' | 'soft'",
                        required: false,
                        defaultValue: "outline",
                        description:
                            "What an empty star looks like: a hollow outline, or a soft fill with no outline (--zabi-rating-off-fill, default --color-control-track). The soft fill is below 3:1 against the page, so use it with a visible label and value. An outline in forced colours.",
                    },
                    {
                        name: "clearable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Adds a clear button beside the stars, because pressing the selected star again never clears; Delete or Backspace clears too. Without it a rating can be changed but not removed.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Disables every star and the clear button.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Name the value is submitted under in a form. Nothing is submitted without a rating, or when readonly. Without a name the rating is not part of the form around it: it submits nothing and a form reset leaves it alone.",
                    },
                    {
                        name: "showValue",
                        type: "boolean",
                        required: false,
                        description:
                            "Shows the number beside the stars. On by default when readonly.",
                    },
                    {
                        name: "formatValue",
                        type: "(value: number) => string",
                        required: false,
                        description:
                            "Turns the value into text for a locale. At most one decimal by default.",
                    },
                    {
                        name: "strings",
                        type: "Partial<RatingStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: starLabel, clearLabel and noRating.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "Names the rating when there is no label.",
                    },
                    {
                        name: "aria-labelledby",
                        type: "string",
                        required: false,
                        description:
                            "Id of the element that names the rating, when there is no label.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the stars, read out with the group (aria-describedby). Not shown when readonly or compact.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the stars, announced as an alert. It marks the group aria-invalid and is tied to it with aria-describedby. Not shown when readonly or compact. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "A rating has to be given. The group says so (aria-required); with a name the radios are required too, so the form does not submit without one. Ignored when readonly or compact. \"mark\" only says so: no native required, and the app does the checking. Either way the label, when it is shown, has the asterisk.",
                    },
                    {
                        name: "onchange",
                        type: "(value: number | null) => void",
                        required: false,
                        description:
                            "Called when the user changes the rating; null when it was cleared.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                    "readonly",
                    "clearable",
                    "disabled",
                ],
                examples: [
                    {
                        title: "Basic rating",
                        description:
                            "Starts empty; a tap or the arrow keys give a rating. Place it on a page, card or inset surface",
                        code: `<Rating label="Quiz" bind:value={quiz} name="quiz" />`,
                    },
                    {
                        title: "Clearable",
                        description:
                            "A repeat press on the selected star never clears, so clearable adds a clear button beside the stars",
                        code: `<Rating label="Food" bind:value={food} clearable />`,
                    },
                    {
                        title: "Read-only",
                        description:
                            "Half stars and the number beside them, formatted your own way, and a score that is missing; a read-only rating submits nothing",
                        code: `<Rating label="Pub score" value={3.5} readonly />
<Rating
    label="Average"
    value={4.3}
    readonly
    formatValue={(value) => value.toFixed(2)}
    strings={{ starLabel: (value, max) => \`\${value} stars out of \${max}\` }}
/>
<Rating label="Not rated yet" value={null} readonly />`,
                    },
                    {
                        title: "Sizes",
                        description:
                            "Stars of 20, 24 and 32px; the tap target stays at 44px or more",
                        code: `<Rating label="Small" size="sm" bind:value={small} />
<Rating label="Medium" bind:value={medium} />
<Rating label="Large" size="lg" bind:value={large} />`,
                    },
                    {
                        title: "Translated",
                        description:
                            "A disabled rating, and one where the app gives the stars and the clear button names of its own. This is where an app passes its translations",
                        code: `<Rating label="Locked" value={3} disabled />
<Rating
    label="Mood"
    bind:value={mood}
    clearable
    strings={{
        starLabel: (value, max) => \`\${value} stars out of \${max}\`,
        clearLabel: "Remove my rating",
    }}
/>`,
                    },
                ],
            },
            {
                name: "CodeBlock",
                category: "atoms",
                description:
                    "Syntax-highlighted code block with a copy button.",
                props: [
                    {
                        name: "copyLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Copy code to clipboard",
                        description:
                            "Accessible name of the copy button.",
                    },
                    {
                        name: "copiedLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Code copied to clipboard",
                        description:
                            "Its name for the two seconds after the code was copied.",
                    },
                    {
                        name: "failedLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Could not copy the code",
                        description:
                            "Its name for the five seconds after the browser refused to copy.",
                    },
                    {
                        name: "code",
                        type: "string",
                        required: true,
                        description:
                            "Source to display.",
                    },
                    {
                        name: "language",
                        type: "string",
                        required: false,
                        defaultValue: "svelte",
                        description:
                            "Language label for the header.",
                    },
                    {
                        name: "showCopyButton",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Show the copy button.",
                    },
                    {
                        name: "trustHtml",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Render the code as HTML. Only for trusted, sanitised input.",
                    },
                    {
                        name: "compact",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Hide the title bar and tighten the padding, for a one-line snippet. The copy button stays, in the corner.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic Code Block",
                        description:
                            "Simple code block with syntax highlighting",
                        code: '&lt;CodeBlock code="console.log(\'Hello World\');" language="javascript" /&gt;',
                    },
                    {
                        title: "Without the copy button",
                        description: "A sample that is only shown",
                        code: '&lt;CodeBlock code="function example() {\n  return \'Hello\';\n}" language="javascript" showCopyButton={false} /&gt;',
                    },
                    {
                        title: "Compact",
                        description:
                            "One-line snippet without the title bar; the copy button stays in the corner",
                        code: '&lt;CodeBlock compact code="npm install zabi-components" language="bash" /&gt;',
                    },
                    {
                        title: "Pre-highlighted HTML",
                        description:
                            "Pass trustHtml when code contains markup from your highlighter",
                        code: '&lt;CodeBlock trustHtml code={highlightedHtml} language="typescript" /&gt;',
                    },
                ],
            },
            {
                name: "CopyButton",
                category: "atoms",
                description:
                    "Button that copies a text to the clipboard, and says whether it worked.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: true,
                        description:
                            "The text put on the clipboard.",
                    },
                    {
                        name: "copyLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Copy",
                        description:
                            "The button's name. Say what is copied when a page has more than one, such as Copy the link.",
                    },
                    {
                        name: "copiedLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Copied",
                        description:
                            "Its name for the two seconds after the text was copied. It is also read out from a status region.",
                    },
                    {
                        name: "failedLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Could not copy",
                        description:
                            "Its name for the five seconds after the browser refused, read out in the same way. A browser has no clipboard on a page served without HTTPS, and a user can deny it.",
                    },
                    {
                        name: "showLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Draw the label beside the icon. Without it the button is the icon alone, with the label as its name.",
                    },
                    {
                        name: "onresult",
                        type: "(detail: { copied: boolean }) => void",
                        required: false,
                        description:
                            "Called when the browser has answered a press. copied is false when it refused. For a message of the app's own that stays; the button shows and says its own words either way. Of two quick presses only the last one is answered, and it is not called once the button is gone from the page.",
                    },
                    {
                        name: "variant",
                        type: "ButtonVariant",
                        required: false,
                        defaultValue: "ghost",
                        description:
                            "As on Button.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "As on Button. Without showLabel, the sizes of IconButton. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description:
                            "Extra classes for the button.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Beside a link or a code",
                        description:
                            "The text stays in view next to the button, so it can be selected by hand where the browser refuses",
                        code: `<script lang="ts">
    import { CopyButton } from "zabi-components";

    const invite = "https://example.com/join/7F3K";
</script>

<p>
    {invite}
    <CopyButton value={invite} copyLabel="Copy the invite link" copiedLabel="Link copied" />
</p>`,
                    },
                    {
                        title: "With its label",
                        description: "The words on the button say what happened, as the icon does",
                        code: '<CopyButton value="7F3K" showLabel variant="outline" copyLabel="Copy the code" />',
                    },
                    {
                        title: "A message that stays when it failed",
                        description:
                            "onresult says how it went. The button goes back to its own name after five seconds; the alert stays until a copy works",
                        code: `<script lang="ts">
    import { Alert, CopyButton } from "zabi-components";

    let failed = $state(false);
</script>

<div class="flex flex-col gap-2">
    <p>7F3K <CopyButton value="7F3K" copyLabel="Copy the code" onresult={({ copied }) => (failed = !copied)} /></p>
    <Alert variant="warning" live="always" open={failed} message="Select the code and copy it by hand." />
</div>`,
                    },
                ],
            },
            {
                name: "FeatureCard",
                category: "atoms",
                description:
                    "Card for marketing and overview sections, composed from snippets.",
                props: [
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Feature title (kept short — one line).",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Supporting copy. Optional.",
                    },
                    {
                        name: "icon",
                        type: "Component<{ size?: number; class?: string }>",
                        required: false,
                        defaultValue: "",
                        description:
                            "Icon component rendered in the top slot. Pass a Lucide icon directly, e.g. icon={ShieldCheck}.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        defaultValue: "",
                        description:
                            "Optional footer content, e.g. a learn-more link or CTA.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Extra classes forwarded to the root element.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic Feature Card",
                        description:
                            "Simple feature card with title and description",
                        code: '&lt;FeatureCard title="Fast performance" description="Lightning fast loading times." /&gt;',
                    },
                    {
                        title: "With Lucide Icon",
                        description:
                            "Pass a Lucide icon component directly via the icon prop",
                        code: 'import ShieldCheck from "@lucide/svelte/icons/shield-check";\n\n&lt;FeatureCard icon={ShieldCheck} title="Secure" description="End-to-end encryption." /&gt;',
                    },
                ],
            },
            {
                name: "Heading",
                category: "atoms",
                description:
                    "Renders h1-h6, with an optional visual size that differs from the semantic level.",
                props: [
                    {
                        name: "level",
                        type: "1 | 2 | 3 | 4 | 5 | 6",
                        required: false,
                        defaultValue: "1",
                        description:
                            "Semantic heading level, and the default visual size.",
                    },
                    {
                        name: "size",
                        type: "1 | 2 | 3 | 4 | 5 | 6",
                        required: false,
                        description:
                            "Visual size, when it should differ from the level.",
                    },
                    {
                        name: "text",
                        type: "string",
                        required: false,
                        description:
                            "Heading text. Ignored when children are provided.",
                    },
                    {
                        name: "tone",
                        type: "'headline' | 'inherit' | 'on-brand' | 'on-accent'",
                        required: false,
                        defaultValue: "headline",
                        description:
                            "Text colour. On a filled block: inherit takes the block's own colour, on-brand and on-accent are the label colours of the solid brand and accent fills.",
                    },
                    {
                        name: "variant",
                        type: "'heading' | 'display'",
                        required: false,
                        defaultValue: "heading",
                        description:
                            "display sets the line in --font-family-display with larger steps (60px for level 1, 48 on a phone). Weight and tracking come from --zabi-display-weight and --zabi-display-tracking. The heading variant's weight, at every level, is --zabi-heading-font-weight when the app sets it (otherwise bold for levels 1-2, semibold for 3-6).",
                    },
                    {
                        name: "fluid",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "With variant display: levels 1-3 grow smoothly with the viewport between the phone step and the desktop step (24rem to 64rem wide) instead of jumping at sm. Levels 4-6 have one step and stay as they are. Ignored with variant heading.",
                    },
                    {
                        name: "fit",
                        type: "boolean | { min?: string; lines?: number; keepLineHeight?: boolean }",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Steps the text down until it fits on one line, and follows the width it has, new text and late fonts. The size it has without fit (fluid included) is the largest. It goes no lower than 0.75rem: text that is still too wide there wraps, or is cut with truncate or line-clamp-* in class. The line height shrinks with the text; { keepLineHeight: true } keeps it while the text is on one line, or on at most lines of them, for a name in a row with a fixed line height. It needs a set line height: normal still shrinks with the text. { min: '1rem' } sets another smallest size, any CSS length above 0. { lines: 2 } allows up to that many lines: the text gets the largest size at which it takes no more and no word is broken, and wraps on when it takes more at the smallest size. In a table cell with automatic layout, and beside a float, the text can take one line more than asked for, with plain fit too; table-layout: fixed works. A font that a script adds or removes after it has loaded is followed once the script calls document.fonts.dispatchEvent(new Event('loadingdone')). A custom property changed on something inside the text is not measured. The server renders the full size.",
                    },
                ],

                examples: [
                    {
                        title: "Basic Heading",
                        description: "Simple heading component",
                        code: "&lt;Heading level={1}&gt;Main Title&lt;/Heading&gt;",
                    },
                    {
                        title: "Display",
                        description: "The display face and larger steps",
                        code: '&lt;Heading level={1} variant="display"&gt;Display Heading&lt;/Heading&gt;\n&lt;Heading level={2} variant="display"&gt;Display level 2&lt;/Heading&gt;',
                    },
                    {
                        title: "Fluid display",
                        description: "A hero that scales with the viewport",
                        code: '&lt;Heading level={1} variant="display" fluid&gt;Built for the web&lt;/Heading&gt;',
                    },
                    {
                        title: "Fit on one line",
                        description: "A name that should not wrap or be cut steps down to the width it has",
                        code: "&lt;Heading level={2} size={1} text={name} fit /&gt;",
                    },
                    {
                        title: "Fit with a fixed line height",
                        description: "The text gets smaller and the row stays as tall, with the name in its middle",
                        code: "&lt;Heading level={2} size={1} text={name} fit={{ keepLineHeight: true }} /&gt;",
                    },
                    {
                        title: "Fit on two lines",
                        description: "The largest size at which a title takes at most two lines, no smaller than 1rem",
                        code: '&lt;Heading level={2} size={1} text={title} fit={{ min: "1rem", lines: 2 }} /&gt;',
                    },
                    {
                        title: "Motion attachment",
                        description: "Heading and Text pass an attachment to the element; wrap an action with fromAction",
                        code: "&lt;Heading level={1} {@attach reveal}&gt;Hello&lt;/Heading&gt;",
                    },
                ],
            },
            {
                name: "OptimizedImage",
                category: "atoms",
                description:
                    "Image with explicit width and height that always loads lazily.",
                props: [
                    {
                        name: "src",
                        type: "string",
                        required: true,
                        description:
                            "Image source.",
                    },
                    {
                        name: "alt",
                        type: "string",
                        required: false,
                        description:
                            "Alternative text.",
                    },
                    {
                        name: "width",
                        type: "number | string",
                        required: false,
                        defaultValue: "100%",
                        description:
                            "Rendered width.",
                    },
                    {
                        name: "height",
                        type: "number | string",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "Rendered height.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic Image",
                        description: "Simple optimized image",
                        code: '&lt;OptimizedImage src="/image.jpg" alt="Description" /&gt;',
                    },
                    {
                        title: "With Dimensions",
                        description: "Image with specific dimensions",
                        code: '&lt;OptimizedImage src="/image.jpg" alt="Description" width={300} height={200} /&gt;',
                    },
                ],
            },
            {
                name: "Skeleton",
                category: "atoms",
                description:
                    "Placeholder in the shape of the content it replaces: text lines, circles and blocks. Use it where the layout is predictable, in place of a spinner.",
                props: [
                    {
                        name: "variant",
                        type: "'text' | 'circle' | 'block'",
                        required: false,
                        defaultValue: "'text'",
                        description:
                            "Shape preset. text is a short rounded bar for lines of copy, circle is a square with full rounding for avatars and icon placeholders, block is a taller rectangle for media, cards, and hero regions.",
                    },
                    {
                        name: "width",
                        type: "string | number",
                        required: false,
                        defaultValue: "fills parent (circle: 2.5rem)",
                        description:
                            "Explicit width as a CSS length (e.g. '50%', '12rem') or pixel number. Omit to fill the parent, or pass a fixed Tailwind width via class (e.g. w-64).",
                    },
                    {
                        name: "height",
                        type: "string | number",
                        required: false,
                        defaultValue: "preset per variant",
                        description:
                            "Explicit height as a CSS length or pixel number. Defaults: text ≈ 0.75rem, circle matches width, block ≈ 8rem.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description:
                            "Extra classes forwarded to the root element. Useful for fixed Tailwind widths, rounding overrides, or margins.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        defaultValue: "'Loading…'",
                        description:
                            "Label announced by assistive tech. Defaults to the strings provider's skeleton.label, then 'Loading…'. Set something more specific (e.g. 'Loading profile') when the skeleton stands in for a named region.",
                    },
                    {
                        name: "strings",
                        type: "Partial<SkeletonStrings>",
                        required: false,
                        defaultValue: "{}",
                        description: "Overrides for the built-in strings: label.",
                    },
                    {
                        name: "decorative",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Draws the piece only: no role, no label, aria-hidden. For a piece beside a status of your own; a piece inside a SkeletonGroup is decorative already. Either way the piece carries data-skeleton (its variant), and other div attributes (id, data-testid, style, aria-*) reach it; role, aria-busy and aria-hidden are not overridden.",
                    },
                    {
                        name: "tone",
                        type: "'neutral' | 'on-color'",
                        required: false,
                        defaultValue: "'neutral'",
                        description:
                            "neutral is the quiet fill for a page or a card. on-color is the surface's label colour at 24%, for a brand, accent or fill block (on-brand, on-accent, on-fill, a Card with tone), in light and dark. Set --zabi-skeleton-fill on an ancestor to replace it.",
                    },
                    {
                        name: "lines",
                        type: "number",
                        required: false,
                        defaultValue: "undefined",
                        description:
                            "Text variant only: draws this many lines (1 to 20) as one placeholder with a shorter last line. class and width then apply to the whole paragraph, height to each line.",
                    },
                ],
                variants: ["text", "circle", "block"],
                examples: [
                    {
                        title: "Text line",
                        description:
                            "Default variant. Fills the parent width and stands in for a single line of copy.",
                        code: "&lt;Skeleton /&gt;",
                    },
                    {
                        title: "Avatar",
                        description:
                            "Circle variant — a perfect square with full rounding, sized for avatars and icon buttons.",
                        code: '&lt;Skeleton variant="circle" /&gt;',
                    },
                    {
                        title: "Media block",
                        description:
                            "Block variant for images, video thumbnails, cover art, and card headers. Fills the parent by default.",
                        code: '&lt;Skeleton variant="block" /&gt;',
                    },
                    {
                        title: "Custom size",
                        description:
                            "Use the width / height props for CSS lengths or pixel values, or class for a fixed Tailwind utility.",
                        code: '&lt;Skeleton width="50%" /&gt;\n&lt;Skeleton width={240} height={8} /&gt;\n&lt;Skeleton variant="block" class="w-64" /&gt;',
                    },
                    {
                        title: "User row",
                        description:
                            "Classic list-row pattern: avatar beside two stacked text lines of varying length. Wrap the text column in flex-1 so it adapts to the row width.",
                        code: '&lt;div class="flex items-center gap-3"&gt;\n  &lt;Skeleton variant="circle" /&gt;\n  &lt;div class="flex-1 space-y-2"&gt;\n    &lt;Skeleton variant="text" width="60%" /&gt;\n    &lt;Skeleton variant="text" width="40%" /&gt;\n  &lt;/div&gt;\n&lt;/div&gt;',
                    },
                    {
                        title: "Article card",
                        description:
                            "Media block above a title and description — a drop-in placeholder for feed cards, blog previews, and product tiles.",
                        code: '&lt;article class="space-y-3"&gt;\n  &lt;Skeleton variant="block" /&gt;\n  &lt;Skeleton variant="text" width="70%" height={16} /&gt;\n  &lt;div class="space-y-2"&gt;\n    &lt;Skeleton variant="text" /&gt;\n    &lt;Skeleton variant="text" width="85%" /&gt;\n  &lt;/div&gt;\n&lt;/article&gt;',
                    },
                    {
                        title: "One status for a screen",
                        description:
                            "SkeletonGroup is the one loading status; the pieces inside it are hidden from assistive tech.",
                        code: '&lt;SkeletonGroup&gt;\n  &lt;Skeleton variant="circle" /&gt;\n  &lt;Skeleton lines={2} /&gt;\n&lt;/SkeletonGroup&gt;',
                    },
                    {
                        title: "Paragraph",
                        description: "lines draws a paragraph in one piece: the last line is shorter.",
                        code: '&lt;Skeleton lines={3} /&gt;',
                    },
                    {
                        title: "On a colour block",
                        description: "tone=\"on-color\" reads on a brand, accent or fill block, in light and dark.",
                        code: '&lt;div class="on-brand p-4"&gt;\n  &lt;Skeleton variant="block" tone="on-color" /&gt;\n&lt;/div&gt;',
                    },
                ],
            },
            {
                name: "SkeletonGroup",
                category: "atoms",
                description:
                    "One loading status for the Skeleton pieces inside it: a single role=status with the label, its pieces hidden from assistive tech.",
                props: [
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        defaultValue: "'Loading…'",
                        description:
                            "Label announced for the whole group. Defaults to the strings provider's skeleton.label, then 'Loading…'.",
                    },
                    {
                        name: "strings",
                        type: "Partial<SkeletonStrings>",
                        required: false,
                        defaultValue: "{}",
                        description: "Overrides for the built-in strings: label.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "''",
                        description: "Extra classes on the group's element.",
                    },
                ],
                examples: [
                    {
                        title: "A screen's placeholders",
                        description: "Three pieces, announced once.",
                        code: '&lt;SkeletonGroup aria-label="Loading profile"&gt;\n  &lt;Skeleton variant="circle" /&gt;\n  &lt;Skeleton lines={3} /&gt;\n&lt;/SkeletonGroup&gt;',
                    },
                ],
            },
            {
                name: "Toast",
                category: "atoms",
                description:
                    "Toast atom for a single surface; use the Toaster molecule plus pushToast() for stacked app notifications with countdown and expandable detail.",
                props: [
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Toast message",
                    },
                    {
                        name: "type",
                        type: "'success' | 'error' | 'warning' | 'info'",
                        required: false,
                        defaultValue: "info",
                        description: "Semantic style",
                    },
                    {
                        name: "closable",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "Show close button",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close notification",
                        description: "Accessible name of the close button, for translation.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Extra classes on the toast container",
                    },
                    {
                        name: "onclick",
                        type: "(event: Event) => void",
                        required: false,
                        defaultValue: "",
                        description: "Called when the toast is closed",
                    },
                    {
                        name: "layout",
                        type: "'viewport' | 'inline'",
                        required: false,
                        defaultValue: "viewport",
                        description:
                            "viewport: fixed corner toast; inline: block width up to max (for demos inside a sized parent)",
                    },
                ],
                variants: ["info", "success", "warning", "error"],
                examples: [
                    {
                        title: "Toaster (recommended)",
                        description:
                            "Mount once in the app shell; pushToast() queues notifications shown here (bottom-right).",
                        code: "import { Toaster, pushToast } from 'zabi-components';\n\npushToast({ title: 'Changes saved', message: '…', type: 'success' });\n&lt;Toaster /&gt;",
                    },
                    {
                        title: "Toast atom — inline",
                        description:
                            "Use layout=\"inline\" for docs and embedded UI; default layout=\"viewport\" pins a single toast to the corner.",
                        code: '&lt;div class="max-w-lg"&gt;\n  &lt;Toast layout="inline" type="success" message="Operation completed" /&gt;\n&lt;/div&gt;',
                    },
                    {
                        title: "Semantic types",
                        description:
                            "type sets border and text: success, error, warning, or info.",
                        code: '&lt;Toast type="success" message="Success!" /&gt;\n&lt;Toast type="error" message="Error occurred" /&gt;',
                    },
                ],
            },
            {
                name: "Tooltip",
                category: "atoms",
                description:
                    "Tooltip on hover, focus or tap, on any of four sides and kept on screen. A hint only: on touch it is easy to miss, so never essential information.",
                props: [
                    {
                        name: "content",
                        type: "string",
                        required: false,
                        description:
                            "Tooltip text.",
                    },
                    {
                        name: "placement",
                        type: "'top' | 'bottom' | 'left' | 'right'",
                        required: false,
                        defaultValue: "top",
                        description:
                            "Side the bubble appears on.",
                    },
                    {
                        name: "delay",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description:
                            "Milliseconds before it opens.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Suppress the tooltip.",
                    },
                    {
                        name: "block",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Lay the trigger out as a block instead of an inline-block.",
                    },
                    {
                        name: "fixed",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Position against the viewport, to escape a scrolling ancestor.",
                    },
                    {
                        name: "touchDuration",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description:
                            "On a touch screen a tap on the trigger opens the tooltip and the trigger still acts. By default (0) it stays until a second tap, a tap elsewhere, Escape, scrolling or focus leaving, because the tap also leaves focus on the trigger. Give milliseconds to have it close by itself after that long too. A mouse and a keyboard are not affected.",
                    },
                    {
                        name: "tone",
                        type: '"material" | "inverted"',
                        required: false,
                        defaultValue: '"material"',
                        description:
                            "material: the bubble is thick glass with body text and no arrow. inverted: the 8.1 bubble, dark with light text and an arrow.",
                    },
                    {
                        name: "topLayer",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The bubble opens in the browser's top layer, above any transformed, animated or clipping ancestor. False keeps it in the page's flow.",
                    },
                ],
                variants: ["material", "inverted"],
                examples: [
                    {
                        title: "Basic Tooltip",
                        description:
                            "Shown on hover, on keyboard focus and, on a touch screen, on a tap: the button still acts, and the tooltip stays until it is dismissed. Only one tooltip is open at a time. It opens on another side or moves along its side when it would leave the screen. While it is open the bubble takes presses, so place it where it does not lie over another control: a click there goes to the tooltip. Say anything the user must know in the page itself",
                        code: '&lt;Tooltip content="This is a tooltip"&gt;\n  &lt;Button&gt;Hover me&lt;/Button&gt;\n&lt;/Tooltip&gt;',
                    },
                    {
                        title: "Positions",
                        description: "Tooltip with different positions",
                        code: '&lt;Tooltip content="Top tooltip" placement="top"&gt;\n  &lt;Button&gt;Top&lt;/Button&gt;\n&lt;/Tooltip&gt;',
                    },
                ],
            },
            {
                name: "Table",
                category: "atoms",
                description:
                    "Scrollable table shell with an optional caption; pass thead and tbody as children. Can stack rows on small screens.",
                props: [
                    {
                        name: "caption",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Table caption, and its accessible name",
                    },
                    {
                        name: "captionHidden",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Hide the caption from view; it still names the table for screen readers",
                    },
                    {
                        name: "stacked",
                        type: 'boolean | "sm" | "md" | "lg"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "Lay each row out as label and value pairs instead of scrolling sideways: always (true) or below a breakpoint. Each cell's label is its data-label attribute; a cell without one shows its content on the value side with no label, and an empty cell takes no room",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes on the wrapper",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic table",
                        description: "Caption plus header and body rows",
                        code: `<Table caption="Team">
  <thead>…</thead>
  <tbody>…</tbody>
</Table>`,
                    },
                    {
                        title: "Stacked on small screens",
                        description:
                            "Below 640px each row is a block of pairs; data-label supplies the label",
                        code: `<Table caption="Team" stacked="sm">
  <thead>
    <tr><th>Name</th><th>Role</th></tr>
  </thead>
  <tbody>
    <tr>
      <td data-label="Name">Ada</td>
      <td data-label="Role">Admin</td>
    </tr>
  </tbody>
</Table>`,
                    },
                ],
            },
            {
                name: "TableSortHeader",
                category: "atoms",
                description:
                    "A sortable column header for Table. The app sorts its rows and passes the direction back. In a stacked Table the sort buttons stay in view above the rows.",
                props: [
                    { name: "label", type: "string", required: true, description: "The column name" },
                    { name: "direction", type: "'asc' | 'desc' | null", required: false, defaultValue: "null", description: "This column's order; null when another column is sorted" },
                    { name: "onsort", type: "(next, event) => void", required: false, description: "Called on press with the next order" },
                    { name: "align", type: "'start' | 'end'", required: false, defaultValue: "start", description: "Side the label sits on" },
                ],
                examples: [
                    {
                        title: "Sorted column",
                        description: "A sortable column header for Table. The app sorts its rows and passes the direction back.",
                        code: `<TableSortHeader label="Name" direction="asc" onsort={(next) => (order = next)} />`,
                    },
                    {
                        title: "In a stacked table",
                        description: "On a phone the rows stack, and the sort buttons stay in a row above them.",
                        code: `<Table caption="Invoices" stacked="sm">
    <thead>
        <tr>
            <TableSortHeader label="Customer" direction="asc" onsort={sortByCustomer} />
            <th>Status</th>
            <TableSortHeader label="Amount" align="end" onsort={sortByAmount} />
        </tr>
    </thead>
    <tbody>…</tbody>
</Table>`,
                    },
                ],
            },
            {
                name: "TableSelectAll",
                category: "atoms",
                description:
                    "The select-all header cell for Table. A mixed box for a partial selection; the app keeps the selection and applies the change.",
                props: [
                    { name: "selected", type: "number", required: true, description: "How many of the selectable rows are selected" },
                    { name: "total", type: "number", required: true, description: "How many rows can be selected; the box is disabled at 0" },
                    { name: "onchange", type: "(checked: boolean, event: Event) => void", required: false, description: "Pressed: true selects all, false clears. A press while mixed selects all" },
                    { name: "label", type: "string", required: false, defaultValue: "Select all rows", description: "The box's name. Drawn beside it in a stacked table, hidden from view otherwise" },
                    { name: "disabled", type: "boolean", required: false, defaultValue: "false", description: "Disables the box" },
                    { name: "class", type: "string", required: false, defaultValue: '""', description: "Extra classes on the header cell" },
                ],
                variants: [],
                examples: [
                    {
                        title: "Default",
                        description: "The first header cell of a table with row checkboxes. Stays in view when the table is stacked.",
                        code: `<TableSelectAll selected={summary.count} total={summary.total} onchange={(all) => (selected = all ? new Set(enabledIds) : new Set())} />`,
                    },
                ],
            },
            {
                name: "TableRowSelect",
                category: "atoms",
                description:
                    "A row's checkbox cell for Table, named from the row so every box has its own name. The app keeps the selection.",
                props: [
                    { name: "label", type: "string", required: true, description: "The row's own name, such as a customer; the box is named Select and this" },
                    { name: "checked", type: "boolean", required: false, defaultValue: "false", description: "Whether the row is selected, from the app's selection" },
                    { name: "disabled", type: "boolean", required: false, defaultValue: "false", description: "A row that cannot be selected; the box is dimmed and not focusable" },
                    { name: "name", type: "string", required: false, description: "Submitted with a form, with value" },
                    { name: "value", type: "string", required: false, description: "Submitted with a form, as the row's id" },
                    { name: "onchange", type: "(checked: boolean, event: Event) => void", required: false, description: "Pressed: add or remove the row in the app's selection" },
                    { name: "class", type: "string", required: false, defaultValue: '""', description: "Extra classes on the cell" },
                ],
                variants: [],
                examples: [
                    {
                        title: "Default",
                        description: "The first cell of a row. A selected row is tinted, and the tick says it without colour.",
                        code: `<tr>
    <TableRowSelect label={row.customer} checked={selected.has(row.id)} onchange={(on) => toggle(row.id, on)} />
    <td data-label="Customer">{row.customer}</td>
</tr>`,
                    },
                ],
            },
            {
                name: "Toggle",
                category: "atoms",
                description:
                    "Accessible switch-style toggle with optional label and loading state. The off track is a light tint with a 1px edge; the on track is the solid brand fill.",
                props: [
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "The switch's accessible name when there is no visible label. It wins over the fallback: a switch with neither label, aria-label nor aria-labelledby is called Toggle, so always give it one of the three.",
                    },
                    {
                        name: "aria-labelledby",
                        type: "string",
                        required: false,
                        description:
                            "The id of an element of the page that names the switch.",
                    },
                    {
                        name: "checked",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Controlled state (bind:checked)",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Visible label. On a touch screen the switch takes taps a little past its edge: give two toggles side by side 16px between them, or a row each.",
                    },
                    {
                        name: "leading",
                        type: "Snippet",
                        required: false,
                        defaultValue: "undefined",
                        description:
                            "Drawn inside the one label, between the switch and the label text, as decoration for the name label already gives (an Avatar, an icon). A leading image should have an empty alt: the label names the row.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disable interaction",
                    },
                    {
                        name: "loading",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows a spinner and makes the button unavailable without taking focus from it: aria-disabled and aria-busy, still a Tab stop, and a press does nothing. Not the disabled attribute.",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        description:
                            "A line under the label, inside it, so a tap on it toggles. Tied to the switch with aria-describedby, after any ids passed in; not part of the name. It needs a label.",
                    },
                    {
                        name: "descriptionSpoken",
                        type: "string",
                        required: false,
                        description:
                            "What a screen reader says for the description when the drawn line is in short forms. It takes the drawn line's place in aria-describedby and is not drawn.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the switch, read out with it (aria-describedby, after the description).",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the switch, announced as an alert. It marks the switch aria-invalid and is tied to it with aria-describedby. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Basic toggle",
                        description: "Label and bindable checked state",
                        code: '<Toggle label="Notifications" bind:checked />',
                    },
                ],
            },
            {
                name: "Textarea",
                category: "atoms",
                description:
                    "Multi-line field with label, semantic variants, and validation message slot.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Value (bind:value)",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Field label",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The label is not drawn and stays as the field's name. Inside a FormField, whose label names the field, nothing is added.",
                    },
                    {
                        name: "resize",
                        type: "'auto' | 'none' | 'vertical'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "The resize grip. auto: the browser's vertical grip with a mouse or trackpad, none on a touch screen. vertical shows it everywhere, none never. An autogrow field has no grip.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "The padding and the text size, as on Input: a one-row field is 34, 42 and 50px tall. The height comes from rows or autogrow. sm is at least 44px tall on a touch screen, and the text is 16px on a phone at every size. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "autogrow",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The field grows with its content, from rows up to maxRows, and scrolls after that.",
                    },
                    {
                        name: "maxRows",
                        type: "number",
                        required: false,
                        description:
                            "The tallest an autogrow field gets, in rows. Without it the field has no limit.",
                    },
                    {
                        name: "variant",
                        type: "string",
                        required: false,
                        defaultValue: "default",
                        description: "default | success | warning | error",
                    },
                    {
                        name: "rows",
                        type: "number",
                        required: false,
                        defaultValue: "4",
                        description: "Visible rows",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the field, tied to it with aria-describedby and read out with it. Not a live region.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the field. It sets the error variant, marks the field invalid and is announced. It wins over variant and message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "aria-describedby",
                        type: "string",
                        required: false,
                        description:
                            "Ids of other elements that describe the field. The hint and the message are added after them, and only ids of elements that are rendered.",
                    },
                    {
                        name: "count",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "A character count under the field, at the end of the line the hint is on. It needs maxlength. Part of the field's description (aria-describedby) and not a live region, so it is not read out at every key.",
                    },
                    {
                        name: "countFrom",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description:
                            "The count is shown from this many characters on. 0: always.",
                    },
                    {
                        name: "countText",
                        type: "(count: { length: number; max: number; remaining: number }) => string",
                        required: false,
                        description:
                            "The words of the count, for the page's language. Default: 12 / 2000.",
                    },
                ],
                variants: ["default", "success", "warning", "error"],
                examples: [
                    {
                        title: "Basic textarea",
                        description: "Label and placeholder",
                        code: '<Textarea label="Notes" placeholder="…" />',
                    },
                    {
                        title: "Grows with its content",
                        description: "From two rows to six, then it scrolls; no resize grip",
                        code: '<Textarea label="Note" rows={2} maxRows={6} autogrow bind:value={note} />',
                    },
                    {
                        title: "Sizes",
                        description:
                            "size sets the padding and the text size as on Input, so a Textarea beside an Input of the same size lines up. The height still comes from rows.",
                        code: '<Textarea label="Small" size="sm" rows={2} />\n<Textarea label="Medium" rows={2} />\n<Textarea label="Large" size="lg" rows={2} />',
                    },
                ],
            },
            {
                name: "Progress",
                category: "atoms",
                description:
                    "Determinate progress bar with optional label and percentage readout.",
                props: [
                    {
                        name: "value",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description: "Current value",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        defaultValue: "100",
                        description: "Maximum value",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg' | 'xl'",
                        required: false,
                        defaultValue: "md",
                        description: "Bar height: 4, 8, 12 and 16px",
                    },
                    {
                        name: "segmented",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Draws max separate segments, value of them filled, for a count such as 4 of 19. max must be a whole number from 2 to 24, otherwise the continuous bar is drawn. The read-out beside the label is the count instead of the percent",
                    },
                    {
                        name: "strings",
                        type: "Partial<ProgressStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: valueText(value, max), the count of a segmented bar (\"4 of 19\")",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Optional label",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "Names the bar when there is no visible label. It and aria-labelledby reach the element with role=\"progressbar\"",
                    },
                    {
                        name: "aria-labelledby",
                        type: "string",
                        required: false,
                        description: "The id of another element that names the bar",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description:
                            "Extra classes for the wrapper. Other attributes (id, style, data-testid) land on the wrapper too, not on the bar: in a test, find the bar by its role, progressbar",
                    },
                ],
                variants: ["sm", "md", "lg", "xl"],
                examples: [
                    {
                        title: "Progress",
                        description: "Value relative to max",
                        code: '<Progress value={40} max={100} label="Upload" />',
                    },
                    {
                        title: "Segmented",
                        description: "A count such as 4 of 19",
                        code: '<Progress value={4} max={19} segmented label="Round" />',
                    },
                    {
                        title: "Small",
                        description: "A thinner bar; without a label it needs an aria-label",
                        code: '<Progress value={20} max={100} size="sm" aria-label="Upload" />',
                    },
                ],
            },
            {
                name: "CardHeader",
                category: "atoms",
                description:
                    "Card header with title, subtitle, description, and optional snippet content.",
                props: [
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Heading text",
                    },
                    {
                        name: "subtitle",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Subtitle line",
                    },
                    {
                        name: "level",
                        type: "1 | … | 6",
                        required: false,
                        defaultValue: "3",
                        description: "Heading level for title",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Card header",
                        description: "Use inside Card",
                        code: '<CardHeader title="Billing" subtitle="Manage payment methods" />',
                    },
                ],
            },
            {
                name: "CardContent",
                category: "atoms",
                description: "Card body region; optional hero image above children.",
                props: [
                    {
                        name: "image",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Optional image URL",
                    },
                    {
                        name: "imageAlt",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Alt text for image",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Card content",
                        description: "Wrap main card content",
                        code: "<CardContent>…</CardContent>",
                    },
                ],
            },
            {
                name: "CardFooter",
                category: "atoms",
                description: "Footer actions or metadata inside a Card.",
                props: [
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes, merged last so they win",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Card footer",
                        description: "Place actions at the bottom of a card",
                        code: "<CardFooter>…</CardFooter>",
                    },
                ],
            },
            {
                name: "ThemeToggle",
                category: "atoms",
                description:
                    "Button that switches light and dark, or steps through system, light and dark, and stores the choice. It reads and writes the theme on the html element.",
                props: [
                    {
                        name: "modes",
                        type: "'two' | 'three'",
                        required: false,
                        defaultValue: "two",
                        description:
                            "two flips light and dark, through data-theme where the page has it and the dark class otherwise. three steps system, light, dark and always writes data-theme.",
                    },
                    {
                        name: "mode",
                        type: "'auto' | 'light' | 'dark'",
                        required: false,
                        description:
                            "The page's mode; supports bind:mode. It follows the page, and assigning it switches the page.",
                    },
                    {
                        name: "onmodechange",
                        type: "(mode: 'auto' | 'light' | 'dark') => void",
                        required: false,
                        description: "Called with the new mode when a press changes it.",
                    },
                    {
                        name: "storageKey",
                        type: "string | null",
                        required: false,
                        defaultValue: '"theme"',
                        description:
                            "localStorage key the choice is kept under and restored from on mount. null keeps nothing.",
                    },
                    {
                        name: "labels",
                        type: "Partial<ThemeToggleLabels>",
                        required: false,
                        description:
                            "Texts of the accessible name: darkMode for two modes (the name is constant and aria-pressed says the state); auto, light, dark and describe(current, next) for three; beforeMount.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "A disabled button changes nothing.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description: "Control size. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'ghost' | 'outline'",
                        required: false,
                        defaultValue: "default",
                        description: "Visual style",
                    },
                ],
                variants: ["default", "ghost", "outline"],
                examples: [
                    {
                        title: "Theme toggle",
                        description: "Toggles light/dark theme",
                        code: "<ThemeToggle />",
                    },
                    {
                        title: "System, light and dark",
                        description:
                            "Steps through the three modes and writes data-theme. Its name says the mode and what a press does.",
                        code: '<ThemeToggle modes="three" bind:mode onmodechange={(mode) => save(mode)} />',
                    },
                ],
            },
            {
                name: "Divider",
                category: "atoms",
                description:
                    "Horizontal or vertical separator; optional inset and label.",
                props: [
                    {
                        name: "orientation",
                        type: "'horizontal' | 'vertical'",
                        required: false,
                        defaultValue: "horizontal",
                        description: "Layout axis",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "undefined",
                        description: "Centered text between lines",
                    },
                    {
                        name: "decorative",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "When true, omit separator role",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Divider",
                        description: "Separate sections",
                        code: '<Divider label="Or" />',
                    },
                ],
            },
            {
                name: "ZabiPlatformProvider",
                category: "atoms",
                description:
                    "Hands the library an app's own functions for vibration, the clipboard and links to other sites, for an app packaged for a phone; renders no element.",
                props: [
                    {
                        name: "haptic",
                        type: "(detail: { moment: ZabiHapticMoment }) => void | Promise<void>",
                        required: false,
                        defaultValue: "—",
                        description:
                            "Vibrates for what the person has just done. moment is selection (another segment of a SegmentedControl), toggle (a Toggle), swipe-action (an action of a SwipeableListItem), pull-to-refresh (a PullToRefresh pulled far enough, once in a pull) or destructive-confirm (the confirm button of a ConfirmDialog with variant danger). A minor release may add a moment: do nothing for one you do not know. Not called for a change your own code makes, nor for a segment picked before the page hydrated. Without it nothing vibrates.",
                    },
                    {
                        name: "copy",
                        type: "(detail: { text: string }) => void | Promise<void>",
                        required: false,
                        defaultValue: "—",
                        description:
                            "Puts a text on the clipboard, for CopyButton and CodeBlock. Throw or reject when it could not: the button then says so. Without it, the browser's clipboard.",
                    },
                    {
                        name: "openLink",
                        type: "(detail: { url: string }) => void | Promise<void>",
                        required: false,
                        defaultValue: "—",
                        description:
                            "Opens a link to another site. It gets every such link on the page (http or https, another origin, with or without target _blank), also those the library did not draw. A handler of yours that calls preventDefault() keeps the link; stopPropagation() or return false alone does not. The browser no longer opens the link, so handle a failure in the function: one that throws or rejects is only warned about, in development. These stay the browser's: a link with download, mailto and tel, a link in text being edited, and one whose target is a frame in the page. Where a provider outside this one has it too, the outer one gets them, and of two side by side the first. Without it, the browser opens links.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        defaultValue: "—",
                        description:
                            "What the functions apply to. A dialog or sheet drawn in body follows the provider it was written under.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Once, for the whole app",
                        description:
                            "Here `haptic` and `copy` only write down what they were called with; in an app they call the native ones. `openLink` calls `Browser` from `@capacitor/browser`. The demo leaves it out, because it takes the links of the whole page. See the guide Phone apps.",
                        code: `<ZabiPlatformProvider
  haptic={({ moment }) => (last = "Vibrate: " + moment)}
  copy={({ text }) => { last = "Copy: " + text; }}
  openLink={({ url }) => Browser.open({ url })}
>
  <Toggle label="Reminders" />
  <SegmentedControl label="View" options={views} bind:value={view} />
  <CopyButton value="7F3K" copyLabel="Copy the code" showLabel />
  <Button variant="secondary" href="https://svelte.dev">Svelte</Button>
</ZabiPlatformProvider>
<p>{last}</p>`,
                    },
                ],
            },
            {
                name: "ZabiSizeProvider",
                category: "atoms",
                description:
                    "Sets the size of the controls inside it that name none, once for a whole app or a part of it; renders no element.",
                props: [
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "—",
                        description:
                            "The size of the controls inside that have no size of their own. Followed by the controls on one height scale (32, 40 and 48px): Button, IconButton, CopyButton, ThemeToggle, Input, Textarea, Select, Combobox, MultiSelect, NumberField, DateField, TimeField, MonthField, DateRangeField, PickerField, SegmentedControl, Slider, ColorPicker and the button of an ImageUpload. Not by a component whose size is another scale or another thing: Chip, CodeField, Rating, Stepper, Progress, Badge, Avatar, Card, Modal, Drawer, Text and the rest keep their own default. Without it, the size of the provider outside, or md.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        defaultValue: "—",
                        description:
                            "What the size applies to. A dialog or sheet drawn in body follows the provider it was written under.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Once, for the whole app",
                        description:
                            "No control inside has a size: the fields and the buttons are 48px tall because the provider says lg.",
                        code: `<ZabiSizeProvider size="lg">
  <Input label="Name" />
  <Select label="Pub" options={pubs} bind:value={pub} />
  <Button variant="secondary">Cancel</Button>
  <Button>Save</Button>
</ZabiSizeProvider>`,
                    },
                    {
                        title: "A dense toolbar in a large app",
                        description:
                            "A provider inside another wins for its own part of the page, and a control's own size wins over both.",
                        code: `<ZabiSizeProvider size="lg">
  <Input label="Search" type="search" />
  <ZabiSizeProvider size="sm">
    <SegmentedControl label="View" options={views} bind:value={view} />
    <Button variant="secondary">Filter</Button>
    <Button size="md">New</Button>
  </ZabiSizeProvider>
</ZabiSizeProvider>`,
                    },
                ],
            },
            {
                name: "ZabiStringsProvider",
                category: "atoms",
                description:
                    "Sets the library's own words once for everything inside it; renders no element. Put it around the app, with the Toaster inside it.",
                props: [
                    {
                        name: "strings",
                        type: "ZabiStrings",
                        required: false,
                        defaultValue: "{}",
                        description:
                            "One optional entry per component that has a strings object (alert, avatarGroup, calendar, chip, codeBlock, colorPicker, componentDemo, contactForm, imageUpload, mediaGrid, photoGrid, photoViewer, propsTable, pullToRefresh, rating, select, sidebarAccountPanel, sidebarBrandHeader, sidebarFooter, sidebarNavigation, sortableList, stepper, swipeableListItem, themeToggle, toast, toaster, topNavbar, unsavedChangesBar; each with that component's own keys), and common for the words many single-text props default to: close, back, expand, collapse, required, showPassword, search, confirm, cancel. A component says its built-in English, then the provider's entry or common word, then its own strings, then its own single-text props; the later wins. A provider inside another replaces only the words it gives. Outside a provider nothing changes.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        defaultValue: "—",
                        description:
                            "What the words apply to. A dialog or sheet drawn in body still reads the provider it was written under. getZabiStrings() gives app code the same words.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Once, for the whole app",
                        description:
                            "Nothing is set on the components inside: their placeholder, search field and accessible names are the provider's. This is where an app passes its translations.",
                        code: `<script lang="ts">
  import { ZabiStringsProvider, type ZabiStrings } from "zabi-components";

  const appStrings: ZabiStrings = {
    common: { required: "(needed)", showPassword: "Reveal password", close: "Dismiss" },
    select: { placeholder: "Pick an option", searchPlaceholder: "Type to filter", listLabel: "Choices" },
  };
</script>

<ZabiStringsProvider strings={appStrings}>
  <Select label="Pub" options={pubs} bind:value={pub} />
  <Input label="Password" type="password" revealable />
</ZabiStringsProvider>`,
                    },
                    {
                        title: "A component's own texts still win",
                        description:
                            "The second Select has a placeholder of its own; the first says the provider's.",
                        code: `<ZabiStringsProvider strings={appStrings}>
  <Select label="From the provider" options={pubs} />
  <Select label="With its own text" options={pubs} placeholder="Which pub?" />
</ZabiStringsProvider>`,
                    },
                ],
            },
            {
                name: "Container",
                category: "atoms",
                description:
                    "Centered max-width wrapper with optional horizontal padding.",
                props: [
                    {
                        name: "as",
                        type: "'div' | 'section' | 'main' | 'article'",
                        required: false,
                        defaultValue: "div",
                        description: "Root element",
                    },
                    {
                        name: "maxWidth",
                        type: "string",
                        required: false,
                        defaultValue: "xl",
                        description: "sm | md | lg | xl | 2xl | full",
                    },
                    {
                        name: "padded",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "Apply horizontal padding",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Container",
                        description: "Page-level width constraint",
                        code: '<Container maxWidth="lg">…</Container>',
                    },
                ],
            },
            {
                name: "Text",
                category: "atoms",
                description:
                    "Typography primitive with tone and size tokens, rendered as p, span or div.",
                props: [
                    {
                        name: "as",
                        type: "'p' | 'span' | 'div'",
                        required: false,
                        defaultValue: "p",
                        description: "Element tag",
                    },
                    {
                        name: "tone",
                        type: "string",
                        required: false,
                        defaultValue: "body",
                        description:
                            "body | description | caption | headline | label | error, and for a filled block inherit | on-brand | on-accent",
                    },
                    {
                        name: "size",
                        type: "'xs' | 'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Text size — the bottom of the scale Heading sits on (md matches h6, lg matches h5)",
                    },
                    {
                        name: "weight",
                        type: "'normal' | 'medium' | 'semibold' | 'bold'",
                        required: false,
                        defaultValue: "normal (medium for tone=\"label\")",
                        description: "Font weight; overrides the weight the tone implies",
                    },
                    {
                        name: "fit",
                        type: "boolean | { min?: string; lines?: number; keepLineHeight?: boolean }",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Steps the text down until it fits on one line, and follows the width it has, new text and late fonts. size is the largest. It goes no lower than 0.75rem, so xs never changes: text that is still too wide there wraps, or is cut with truncate or line-clamp-* in class. The line height shrinks with the text; { keepLineHeight: true } keeps it while the text is on one line, or on at most lines of them, for a name in a row with a fixed line height. It needs a set line height: normal still shrinks with the text. { min: '1rem' } sets another smallest size, any CSS length above 0. { lines: 2 } allows up to that many lines: the text gets the largest size at which it takes no more and no word is broken, and wraps on when it takes more at the smallest size. In a table cell with automatic layout, and beside a float, the text can take one line more than asked for, with plain fit too; table-layout: fixed works. A font that a script adds or removes after it has loaded is followed once the script calls document.fonts.dispatchEvent(new Event('loadingdone')). A custom property changed on something inside the text is not measured. A span becomes an inline block. The server renders the full size.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Text",
                        description: "Semantic body copy",
                        code: '<Text tone="description">Supporting copy.</Text>',
                    },
                    {
                        title: "Fit on one line",
                        description: "A name that should not wrap or be cut steps down to the width it has",
                        code: '<Text size="lg" fit>{name}</Text>',
                    },
                    {
                        title: "Fit on two lines",
                        description: "The largest size at which a title takes at most two lines, no smaller than 0.875rem",
                        code: '<Text size="lg" fit={{ min: "0.875rem", lines: 2 }}>{title}</Text>',
                    },
                ],
            },
            {
                name: "ActionPanel",
                category: "atoms",
                description:
                    "Clickable or link card for primary actions with optional badge.",
                props: [
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Panel title",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Supporting text",
                    },
                    {
                        name: "href",
                        type: "string",
                        required: false,
                        defaultValue: "undefined",
                        description: "When set, renders as a link",
                    },
                    {
                        name: "badgeText",
                        type: "string",
                        required: false,
                        defaultValue: "undefined",
                        description: "Optional badge",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Action panel",
                        description: "Marketing or settings shortcut",
                        code: '<ActionPanel title="API keys" description="Create and rotate keys." href="/keys" />',
                    },
                ],
            },
            {
                name: "Spinner",
                category: "atoms",
                description:
                    "Loading ring in the text colour, decorative by default and announced as a status when given a label.",
                props: [
                    {
                        name: "size",
                        type: "'xs' | 'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Diameter: 12, 14, 16 or 20px, as the built-in loading states use. Pass a size utility through class for anything else.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "What is loading. With a label the spinner is a status and the label is read out; without one it is hidden from assistive technology.",
                    },
                ],
                variants: [
                    "xs",
                    "sm",
                    "md",
                    "lg",
                ],
                examples: [
                    {
                        title: "Beside text",
                        description: "Decorative: the text says what is happening",
                        code: `<div class="flex items-center gap-2 text-sm">
    <Spinner />
    Saving changes
</div>`,
                    },
                    {
                        title: "Sizes",
                        description: "The four sizes, and a custom one through class",
                        code: `<Spinner size="xs" />
<Spinner size="sm" />
<Spinner size="md" />
<Spinner size="lg" />
<Spinner class="size-8" />`,
                    },
                    {
                        title: "On its own",
                        description: "A label makes it a status that screen readers announce",
                        code: '<Spinner label="Loading projects" size="lg" class="text-link" />',
                    },
                ],
            },
            {
                name: "FloatingActionButton",
                category: "atoms",
                description:
                    "Round primary button that floats over the content, above the tab bar: the one main action of a screen.",
                props: [
                    {
                        name: "label",
                        type: "string",
                        required: true,
                        description:
                            "What the button does. Its accessible name, and its text when extended.",
                    },
                    {
                        name: "icon",
                        type: "Component",
                        required: false,
                        defaultValue: "Plus",
                        description:
                            "An icon component, such as a lucide icon, drawn at 24px.",
                    },
                    {
                        name: "extended",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the label as text beside the icon. The button grows sideways, and the label wraps before the button is wider than the screen.",
                    },
                    {
                        name: "href",
                        type: "string",
                        required: false,
                        description:
                            "Makes it a link to this address. Without it, it is a button: pass onclick.",
                    },
                    {
                        name: "position",
                        type: "'bottom-end' | 'bottom-start' | 'bottom-center'",
                        required: false,
                        defaultValue: "bottom-end",
                        description:
                            "The bottom corner it sits in, 16px from the edges. bottom-end is the right in a left-to-right page and the left in a right-to-left one.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes. Inside AppShell the button is placed against the shell, above --app-shell-bottom-inset; on its own it is fixed above the home indicator. Set --fab-bottom-offset (on the button or an ancestor) to lift it over something else fixed to the bottom, such as a BottomTabBar on its own.",
                    },
                ],
                variants: [
                    "extended",
                    "bottom-end",
                    "bottom-start",
                    "bottom-center",
                ],
                examples: [
                    {
                        title: "Above the tab bar",
                        description:
                            "56px round at any text size, 16px above the tab bar and from the edge. It stays put while the content scrolls; the list has padding at the end so its last row can scroll clear, and a row that takes keyboard focus is scrolled clear of the button. A Toaster on the same screen needs --toaster-bottom-offset: 72px to sit above it",
                        code: `<script lang="ts">
    import { AppShell, BottomTabBar, FloatingActionButton } from "zabi-components";
</script>

<AppShell>
    <!-- pb-24: room for the last row to scroll clear of the button. -->
    <ul class="p-4 pb-24">…</ul>

    <FloatingActionButton label="New quiz" onclick={newQuiz} />

    {#snippet footer()}
        <BottomTabBar {items} active={page.url.pathname} />
    {/snippet}
</AppShell>`,
                    },
                    {
                        title: "Extended, centred, with its own icon",
                        description:
                            "The label is shown beside the icon. Without a shell the button is fixed to the screen; lift it over a tab bar of your own with --fab-bottom-offset",
                        code: `<FloatingActionButton
    label="Write a question"
    icon={Pencil}
    extended
    position="bottom-center"
    onclick={write}
/>

<!-- Outside AppShell, over a fixed BottomTabBar: -->
<FloatingActionButton
    label="New quiz"
    href="/quiz/new"
    style="--fab-bottom-offset: 64px"
/>`,
                    },
                ],
            },
            {
                name: "DateField",
                category: "atoms",
                description:
                    "Date field styled like Input; with a locale it shows the date in that language and opens the library's calendar. The value is an ISO date.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The date as YYYY-MM-DD, or an empty string while empty. Bindable. It is this format whatever the field shows.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Label above the field.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the field, read out with it.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the field. It marks the field invalid and is announced. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "min",
                        type: "string",
                        required: false,
                        description:
                            "Earliest date that can be picked, as YYYY-MM-DD. Enforced by the browser's picker and its validation.",
                    },
                    {
                        name: "max",
                        type: "string",
                        required: false,
                        description:
                            "Latest date that can be picked, as YYYY-MM-DD.",
                    },
                    {
                        name: "step",
                        type: "number | 'any'",
                        required: false,
                        description:
                            "Steps between dates that can be picked, in days.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description: "The field must be filled in. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Cannot be changed, and is not submitted.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the value without letting it be changed; it is still submitted.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height, on the scale Input and Button use: 32, 40 and 48px, and at least 44px on a touch screen. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Name the value is submitted under in a form.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        defaultValue: "generated",
                        description:
                            "Id of the input. Inside FormField, spread the props it hands to its control.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The label is not drawn and stays as the field's name. Inside a FormField, whose label names the field, nothing is added.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the input. Other attributes land on the input too.",
                    },
                    {
                        name: "locale",
                        type: "string | string[]",
                        required: false,
                        description:
                            "Language of the field, as a BCP 47 tag such as sv or en-GB. With it the field shows the value in that language whatever the browser's is, and opens the library's own picker; the native input stays in the form, out of sight. Without it, and before the page has run or without scripts, the field is the native input.",
                    },
                    {
                        name: "format",
                        type: "Intl.DateTimeFormatOptions",
                        required: false,
                        description:
                            "With locale: how the value is shown. Default: what formatDate gives for the locale. The value itself stays in the native format.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "With locale: shown in the placeholder colour while the field is empty.",
                    },
                    {
                        name: "picker",
                        type: "'library' | 'native'",
                        required: false,
                        defaultValue: "library",
                        description:
                            "With locale: \"library\" (default) opens the library's Calendar in a sheet, with Clear unless the field is required; \"native\" opens the platform's own date picker.",
                    },
                    {
                        name: "strings",
                        type: "Partial<DateFieldStrings>",
                        required: false,
                        description:
                            "The words the field says: clear, chooseDate (the sheet's name when the field has no label). A ZabiStringsProvider can set them once as dateField.",
                    },
                    {
                        name: "openAt",
                        type: "string",
                        required: false,
                        description:
                            "With locale, while the field is empty: the day whose month the calendar opens in, as YYYY-MM-DD, kept within min and max. Nothing is chosen by it. A value wins. Only a valid YYYY-MM-DD counts; anything else is ignored.",
                    },
                    {
                        name: "onpick",
                        type: "(value: string) => void",
                        required: false,
                        description:
                            "With locale: runs with the value chosen in the library's or the platform's picker, just before onchange; \"\" when Clear is pressed. Not for a typed date.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                    "disabled",
                    "readonly",
                ],
                examples: [
                    {
                        title: "The device's picker, and the value as text",
                        description:
                            "The field shows the date in the format of the browser or device, not of the page: no attribute changes that. formatDate turns the value into text in the language you name, for the places that only show it",
                        code: `<script lang="ts">
    import { DateField, formatDate } from "zabi-components";

    let value = $state("2026-10-06");
</script>

<DateField label="Quiz date" name="date" bind:value required />

<!-- 6 okt. 2026 -->
<p>{formatDate(value, "en-GB")}</p>`,
                    },
                    {
                        title: "A locale: the library's own display and picker",
                        description:
                            "With locale the field shows the date in that language whatever the browser's is, and opens the Calendar in a sheet. The native input stays in the form, out of sight, and is what shows without scripts. format changes how the date is written; picker=\"native\" opens the platform's picker instead",
                        code: `<DateField label="Datum" name="date" locale="sv" bind:value placeholder="Välj datum" />

<!-- tis 6 okt -->
<DateField
    label="Datum"
    locale="sv"
    format={{ weekday: "short", day: "numeric", month: "short" }}
    bind:value
/>

<DateField label="Datum" locale="sv" picker="native" bind:value />`,
                    },
                    {
                        title: "Limits, a hint, an error, and inside FormField",
                        description:
                            "min and max are the browser's to enforce. The hint and the error are read out with the field. In a FormField, hide the field's own label and spread the props the FormField hands over",
                        code: `<DateField
    label="Last day to sign up"
    hint="Teams can join until the end of this day."
    error={error}
    min="2026-10-01"
    max="2026-12-31"
    bind:value
/>

<FormField label="Played on" required>
    {#snippet control(props)}
        <DateField hideLabel bind:value {...props} />
    {/snippet}
</FormField>`,
                    },
                    {
                        title: "Sizes and states",
                        description:
                            "The three sizes of Input, read only and disabled. On a touch screen sm and md are both 44px tall",
                        code: `<DateField label="Small" size="sm" bind:value />
<DateField label="Medium" size="md" bind:value />
<DateField label="Large" size="lg" bind:value />
<DateField label="Read only" readonly bind:value />
<DateField label="Disabled" disabled bind:value />`,
                    },
                ],
            },
            {
                name: "TimeField",
                category: "atoms",
                description:
                    "Time field styled like Input; with a locale it shows the time in that language and opens the library's hour and minute picker. The value is 24-hour HH:mm.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The time as HH:mm, or an empty string while empty. Bindable. It is this format whatever the field shows.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Label above the field.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the field, read out with it.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the field. It marks the field invalid and is announced. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "min",
                        type: "string",
                        required: false,
                        description:
                            "Earliest time that can be picked, as HH:mm. Enforced by the browser's picker and its validation.",
                    },
                    {
                        name: "max",
                        type: "string",
                        required: false,
                        description:
                            "Latest time that can be picked, as HH:mm.",
                    },
                    {
                        name: "step",
                        type: "number | 'any'",
                        required: false,
                        description:
                            "Steps between times that can be picked, in seconds: 300 for five minutes, 1 to ask for seconds.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description: "The field must be filled in. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Cannot be changed, and is not submitted.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the value without letting it be changed; it is still submitted.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height, on the scale Input and Button use: 32, 40 and 48px, and at least 44px on a touch screen. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Name the value is submitted under in a form.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        defaultValue: "generated",
                        description:
                            "Id of the input. Inside FormField, spread the props it hands to its control.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The label is not drawn and stays as the field's name. Inside a FormField, whose label names the field, nothing is added.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the input. Other attributes land on the input too.",
                    },
                    {
                        name: "locale",
                        type: "string | string[]",
                        required: false,
                        description:
                            "Language of the field, as a BCP 47 tag such as sv or en-GB. With it the field shows the value in that language whatever the browser's is, and opens the library's own picker; the native input stays in the form, out of sight. Without it, and before the page has run or without scripts, the field is the native input.",
                    },
                    {
                        name: "format",
                        type: "Intl.DateTimeFormatOptions",
                        required: false,
                        description:
                            "With locale: how the value is shown. Default: what formatTime gives for the locale. The value itself stays in the native format.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "With locale: shown in the placeholder colour while the field is empty.",
                    },
                    {
                        name: "picker",
                        type: "'library' | 'native'",
                        required: false,
                        defaultValue: "library",
                        description:
                            "With locale: \"library\" (default) opens hours and minutes in two columns in a sheet, with Done and Clear; \"native\" opens the platform's own time picker. A step under 60 seconds, or any, uses the platform's picker too.",
                    },
                    {
                        name: "strings",
                        type: "Partial<TimeFieldStrings>",
                        required: false,
                        description:
                            "The words the field says: clear, done, hours, minutes, chosenTime (beside Done, \"Chosen time 18:00\"), chooseTime (the sheet's name when the field has no label). A ZabiStringsProvider can set them once as timeField.",
                    },
                    {
                        name: "openAt",
                        type: "string",
                        required: false,
                        description:
                            "With locale, while the field is empty: the time the sheet's columns stand at when it opens, as HH:mm (\"18:30\"). Only where to scroll to: no row is chosen and value stays empty until the person chooses. Left out: now, on the minute step.",
                    },
                    {
                        name: "onpick",
                        type: "(value: string) => void",
                        required: false,
                        description:
                            "With locale: runs with the value chosen in the library's or the platform's picker, just before onchange; \"\" when Clear is pressed. Not for a typed time.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                    "disabled",
                    "readonly",
                ],
                examples: [
                    {
                        title: "The device's picker, and the value as text",
                        description:
                            "The field shows the time in the format of the browser or device, not of the page: no attribute changes that. formatTime turns the value into text in the language you name, for the places that only show it",
                        code: `<script lang="ts">
    import { TimeField, formatTime } from "zabi-components";

    let value = $state("19:00");
</script>

<TimeField label="Starts" name="time" bind:value required />

<!-- 19:00 -->
<p>{formatTime(value, "en-GB")}</p>`,
                    },
                    {
                        title: "A locale: the library's own display and picker",
                        description:
                            "With locale the field shows the time in that language (18:30 in Swedish, never 06:30 PM) and opens hours and minutes in a sheet, with Done. step is in seconds: 900 is every 15 minutes, none is every 5. A step under 60 uses the platform's picker. Without scripts it is the native input",
                        code: `<TimeField label="Tid" name="time" locale="sv" bind:value placeholder="Välj tid" />

<TimeField label="Tid" locale="sv" step={900} min="17:00" max="21:30" bind:value />`,
                    },
                    {
                        title: "Limits, a hint, an error, and inside FormField",
                        description:
                            "min and max are the browser's to enforce. The hint and the error are read out with the field. In a FormField, hide the field's own label and spread the props the FormField hands over",
                        code: `<TimeField
    label="Doors open"
    hint="In steps of 15 minutes."
    error={error}
    min="17:00"
    max="23:00"
    step={900}
    bind:value
/>

<FormField label="First question" required>
    {#snippet control(props)}
        <TimeField hideLabel bind:value {...props} />
    {/snippet}
</FormField>`,
                    },
                    {
                        title: "Sizes and states",
                        description:
                            "The three sizes of Input, read only and disabled. On a touch screen sm and md are both 44px tall",
                        code: `<TimeField label="Small" size="sm" bind:value />
<TimeField label="Medium" size="md" bind:value />
<TimeField label="Large" size="lg" bind:value />
<TimeField label="Read only" readonly bind:value />
<TimeField label="Disabled" disabled bind:value />`,
                    },
                ],
            },
            {
                name: "MonthField",
                category: "atoms",
                description:
                    "A month and a year, without a day: a field that opens a grid of months in a sheet, in every browser. The value is YYYY-MM.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The month as YYYY-MM, or an empty string while empty. Bindable. It is this format whatever the field shows: what an input of type month reads and writes. A value that is not a month (2026-13, a whole date, a word) is shown as an empty field, with no Clear, and is left as you set it until a month is chosen.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Label above the field. It names the sheet too.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the field, read out with it.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the field. It marks the field invalid and is announced. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "min",
                        type: "string",
                        required: false,
                        description:
                            "Earliest month that can be picked, as YYYY-MM. Earlier months of its year are struck through and say unavailable; earlier years cannot be reached, with the button or the keys.",
                    },
                    {
                        name: "max",
                        type: "string",
                        required: false,
                        description:
                            "Latest month that can be picked, as YYYY-MM. Later months of its year say unavailable; later years cannot be reached. With min after max no month can be picked, and a dev build warns.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "The field must be filled in. The sheet then has no Clear, and the field says it is required. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Cannot be changed, and is not submitted.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the value without letting it be changed, and does not open; it is still submitted.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height, on the scale Input and Button use: 32, 40 and 48px, and at least 44px on a touch screen. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Name the value is submitted under in a form. The form control is a native month input that stays in the form, out of sight once the page has run.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        defaultValue: "generated",
                        description:
                            "Id of the field. Inside FormField, spread the props it hands to its control.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The label is not drawn and stays as the field's name. Inside a FormField, whose label names the field, nothing is added.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the input. Other attributes land on the input too.",
                    },
                    {
                        name: "locale",
                        type: "string | string[]",
                        required: false,
                        description:
                            "Language of the month names, as a BCP 47 tag such as sv or en-GB, or a list of them. Left out, it is the language of the page (the lang of the html element), then of the browser. The field opens the library's picker with or without it: a native month input has a picker in some browsers only.",
                    },
                    {
                        name: "format",
                        type: "Intl.DateTimeFormatOptions",
                        required: false,
                        description:
                            "How the value is shown. Default: the long month and the year, October 2026. The value itself stays YYYY-MM.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Shown in the placeholder colour while the field is empty.",
                    },
                    {
                        name: "strings",
                        type: "Partial<MonthFieldStrings>",
                        required: false,
                        description:
                            "The words the field says: clear, chooseMonth (the sheet's name when the field has no label), previousYear, nextYear, and thisMonth, selected and unavailable, which are added to a month's name. A ZabiStringsProvider can set them once as monthField. The month names are not among them: they come from Intl in the locale.",
                    },
                    {
                        name: "openAt",
                        type: "string",
                        required: false,
                        description:
                            "While the field is empty: the month whose year the grid opens in, as YYYY-MM, kept within min and max. Only where to look: nothing is chosen and value stays empty. A value wins; left out: this year.",
                    },
                    {
                        name: "onpick",
                        type: "(value: string) => void",
                        required: false,
                        description:
                            "Runs with the month a person chose in the sheet, just before onchange; \"\" when Clear is pressed.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                    "disabled",
                    "readonly",
                ],
                examples: [
                    {
                        title: "A month and a year",
                        description:
                            "The field shows the month in words and opens a sheet with the twelve months of a year and a button to the year before and after. The value is YYYY-MM; formatMonth turns it into text in the language you name. Without scripts it is a native month input",
                        code: `<script lang="ts">
    import { MonthField, formatMonth } from "zabi-components";

    let value = $state("2026-10");
</script>

<MonthField label="Expires" name="expires" bind:value required />

<!-- October 2026 -->
<p>{formatMonth(value, "en-GB")}</p>`,
                    },
                    {
                        title: "A language, limits and where to open",
                        description:
                            "locale sets the language of the month names; left out, it is the page's. Months outside min and max cannot be chosen and years outside them cannot be reached. openAt is the year an empty field opens in",
                        code: `<MonthField label="Månad" name="month" locale="sv" bind:value placeholder="Välj månad" />

<MonthField label="Report for" locale="en-GB" min="2024-01" max="2026-12" bind:value />

<MonthField label="Started" locale="en-GB" openAt="2019-06" max="2026-12" bind:value />`,
                    },
                    {
                        title: "A hint, an error, and inside FormField",
                        description:
                            "The hint and the error are read out with the field. In a FormField, hide the field's own label and spread the props the FormField hands over",
                        code: `<MonthField
    label="Expires"
    hint="Printed on the front of the card."
    error={error}
    min="2026-12"
    bind:value
/>

<FormField label="Start month" required>
    {#snippet control(props)}
        <MonthField hideLabel bind:value {...props} />
    {/snippet}
</FormField>`,
                    },
                    {
                        title: "Sizes and states",
                        description:
                            "The three sizes of Input, read only and disabled. On a touch screen sm and md are both 44px tall",
                        code: `<MonthField label="Small" size="sm" bind:value />
<MonthField label="Medium" size="md" bind:value />
<MonthField label="Large" size="lg" bind:value />
<MonthField label="Read only" readonly bind:value />
<MonthField label="Disabled" disabled bind:value />`,
                    },
                    {
                        title: "Another way to show it, and the app's own words",
                        description:
                            "format takes the options of Intl.DateTimeFormat. strings replaces the words the field adds; the month names follow locale",
                        code: `<MonthField label="Period" locale="en-GB" format={{ month: "short", year: "2-digit" }} bind:value />

<MonthField
    label="Månad"
    locale="sv"
    strings={{ clear: "Rensa", previousYear: "Föregående år", nextYear: "Nästa år", selected: "vald" }}
    onpick={(month) => console.log(month)}
    bind:value
/>`,
                    },
                ],
            },
            {
                name: "Avatar",
                category: "atoms",
                description:
                    "Round picture of a person that falls back to their initials, or to an icon when there is no name.",
                props: [
                    {
                        name: "name",
                        type: "string",
                        required: true,
                        description:
                            "The person's name: the accessible name, and where the initials come from. The first letter of the first and of the last word; one letter for one word; a person icon for an empty name.",
                    },
                    {
                        name: "src",
                        type: "string",
                        required: false,
                        description:
                            "Address of the picture. Without it, or when it fails to load, the initials show. They are under the picture from the start, so nothing moves.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Diameter: 24, 32 and 48px at the default text size; with scale text it grows with the text.",
                    },
                    {
                        name: "scale",
                        type: "'fixed' | 'text'",
                        required: false,
                        defaultValue: "fixed",
                        description:
                            "fixed keeps the circle and the initials in px; text sets them in rem (1.5, 2 and 3rem), so the avatar grows with the text.",
                    },
                    {
                        name: "alt",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name, when it should differ from name. An empty alt makes the avatar decorative, for a name printed beside it.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description:
                            "The picture drawn inside the circle at the avatar's size, for an inline SVG that reads the page's tokens. Takes the place of src and the initials; presentational, the name is still name.",
                    },
                    {
                        name: "locale",
                        type: "string",
                        required: false,
                        description:
                            "Language the initials are upper-cased in. The page's own (html lang) by default, which the server cannot read: pass it where that matters.",
                    },
                ],
                variants: ["sm", "md", "lg"],
                examples: [
                    {
                        title: "Picture, initials, one word",
                        description:
                            "With a picture, without one, and a name of one word",
                        code: `<Avatar name="Ada Lovelace" src={picture} />
<Avatar name="Grace Hopper" />
<Avatar name="Plato" />`,
                    },
                    {
                        title: "Sizes",
                        description: "24, 32 and 48px",
                        code: `<Avatar name="Ada Lovelace" size="sm" />
<Avatar name="Ada Lovelace" size="md" />
<Avatar name="Ada Lovelace" size="lg" />`,
                    },
                    {
                        title: "An inline drawing",
                        description:
                            "An SVG as children fills the circle in place of the initials",
                        code: `<Avatar name="Ada Lovelace">
    <svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="var(--color-link)" /></svg>
</Avatar>`,
                    },
                    {
                        title: "Fallbacks and a decorative avatar",
                        description:
                            "A picture that does not load, an empty name, and alt left empty beside a printed name",
                        code: `<Avatar name="Alan Turing" src="/media/missing.jpg" />
<Avatar name="" alt="Unknown member" />
<span><Avatar name="Barbara Liskov" alt="" size="sm" /> Barbara Liskov</span>`,
                    },
                ],
            },
        ],
        molecules: [
            {
                name: "Alert",
                category: "molecules",
                description:
                    "Info, success, warning and error messages, with an optional close button.",
                props: [
                    {
                        name: "variant",
                        type: "string",
                        required: false,
                        defaultValue: "info",
                        description: "info | success | warning | error | neutral | energetic | brand. brand is the theme's brand tint with the link colour for the icon.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Alert title",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Alert message",
                    },
                    {
                        name: "closable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Show close button",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close alert",
                        description: "Accessible name of the close button a closable alert has, for translation.",
                    },
                    {
                        name: "live",
                        type: "boolean | 'always'",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Whether the alert is a live region of its own (role and aria-atomic). false leaves both off, for a page that speaks the same words from a region it already has. always keeps the region in the page, empty, while open is false: use it with open for an alert that answers something the user did, since a region added together with its text is often not read. For words that are only read out and not drawn, call announce(message) instead.",
                    },
                    {
                        name: "bordered",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "false makes the edge transparent; the box keeps its size. To remove the edge from every alert at once, set --zabi-alert-border-width: 0px on any ancestor (default 1px).",
                    },
                ],
                variants: ["info", "success", "warning", "error", "brand"],
                examples: [
                    {
                        title: "Basic Alert",
                        description: "Simple alert with message",
                        code: '&lt;Alert variant="info" message="This is an info alert" /&gt;',
                    },
                    {
                        title: "In answer to something",
                        description:
                            "live=\"always\" with open: the live region is in the page before there is anything to say",
                        code: '&lt;Alert variant="error" live="always" bind:open={failed} title="Not saved" message="Check your connection and try again." closable /&gt;',
                    },
                ],
            },
            {
                name: "ContactForm",
                category: "molecules",
                description:
                    "Name, email, message and a subscribe checkbox, ready to wire up with onsubmit.",
                props: [
                    {
                        name: "strings",
                        type: "Partial<ContactFormStrings>",
                        required: false,
                        description:
                            "Every label, placeholder, error and the heading. The form is ready-made and in English: an app in another language passes strings, or builds its own form from Form, FormField and the fields.",
                    },
                    {
                        name: "onsubmit",
                        type: "(event: SubmitEvent) => void",
                        required: false,
                        description:
                            "Runs on submit. The fields are markup, not a prop.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description:
                            "Extra classes for the form element.",
                    },
                ],

                examples: [
                    {
                        title: "Basic Contact Form",
                        description: "Simple contact form with standard fields",
                        code: "&lt;ContactForm /&gt;",
                    },
                    {
                        title: "With Custom Handler",
                        description:
                            "Contact form with custom submission handler",
                        code: "&lt;ContactForm onsubmit={handleSubmit} /&gt;",
                    },
                ],
            },
            {
                name: "Dropdown",
                category: "molecules",
                description:
                    "Menu anchored to your own trigger snippet, with arrow-key focus and four placements.",
                props: [
                    {
                        name: "trigger",
                        type: "Snippet<[DropdownTriggerProps]>",
                        required: true,
                        description:
                            "The control that opens the menu. Spread the ARIA props it receives onto your button.",
                    },
                    {
                        name: "options",
                        type: "DropdownOption[] ({ value, label, disabled?, icon?, tone?, description? })",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Menu items, when not supplying children. icon is a component such as a lucide icon, tone is default or danger, and description is a second line under the label. A disabled item stays focusable (aria-disabled) so its description can be read, but cannot be chosen.",
                    },
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Open state. Bindable. Rows that share one openId read it in the binding itself: bind:open={() => openId === id, (v) => (openId = v ? id : null)}. With a $derived of the row in its place, removing the open row sets openId to null, also when it was just given to another row, and Svelte may warn derived_inert in development.",
                    },
                    {
                        name: "menuRole",
                        type: "'menu' | 'listbox'",
                        required: false,
                        defaultValue: "menu",
                        description:
                            "Role for the popup; listbox for Select-style pickers.",
                    },
                    {
                        name: "placement",
                        type: "'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'",
                        required: false,
                        defaultValue: "bottom-start",
                        description:
                            "The side the menu opens on when it fits there. Near an edge of the screen, or of a box that scrolls around the trigger, it flips to the other side, and is narrowed or scrolls inside when the screen has room on neither. Inside a scrolling box with room on neither side it is placed against the viewport and reaches out of the box.",
                    },
                    {
                        name: "presentation",
                        type: "'auto' | 'popover' | 'sheet'",
                        required: false,
                        defaultValue: "popover",
                        description:
                            "How the menu is shown. popover: under its trigger. sheet: in a BottomSheet, with the same items, roles and arrow keys, 48px rows, and the sheet's focus trap, Escape, backdrop and swipe; this is the action sheet (Edit, Share, Delete from the bottom of the screen). auto: a sheet on a phone (a touch screen narrower than 640px), the pop-over elsewhere, decided each time it opens. Rendered on the server it is always the pop-over.",
                    },
                    {
                        name: "sheetTitle",
                        type: "string",
                        required: false,
                        defaultValue: "aria-label",
                        description:
                            "Heading of the sheet, and its accessible name. Without it, aria-label is.",
                    },
                    {
                        name: "sheetSnap",
                        type: "'half' | 'full'",
                        required: false,
                        defaultValue: "half up to six options, else full",
                        description:
                            "The height the sheet opens at. The grip moves it between the two either way.",
                    },
                    {
                        name: "sheetCloseLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close",
                        description:
                            "Accessible name of the sheet's close button.",
                    },
                    {
                        name: "sheetExpandLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Expand",
                        description:
                            "Accessible name of the sheet's grip while its button takes the sheet up a step.",
                    },
                    {
                        name: "sheetCollapseLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Collapse",
                        description:
                            "The same, while it takes the sheet down a step.",
                    },
                    {
                        name: "fullWidth",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The host fills its container instead of being as wide as its trigger, and the menu is at least as wide as the host. For a trigger that is a field, as in Select.",
                    },
                    {
                        name: "onoptionclick",
                        type: "(value: string | number) => void",
                        required: false,
                        description:
                            "Runs when an option is chosen.",
                    },
                    {
                        name: "onclose",
                        type: "(detail: { reason: 'escape' | 'outside' | 'tab' | 'backdrop' | 'close-button' | 'swipe' | 'back' }) => void",
                        required: false,
                        description:
                            "Called when the menu closes itself, with what the user did: Escape, a press outside, Tab out of the list, or in a sheet the backdrop, the close button or a swipe; and back, the browser's Back, only inside an overlay whose createBackToClose has pickersFirst. Not called when you set open yourself, which is what the handler of an item does. With a one-way open={value}, write the close back here. The type of reason is DropdownCloseReason.",
                    },
                    {
                        name: "returnFocus",
                        type: "HTMLElement | string | (() => HTMLElement | string | false | null | undefined) | false | null",
                        required: false,
                        description:
                            "Where focus goes when the menu closes with focus in it, instead of back to the trigger: an element, a CSS selector, or a function returning either, called once the menu has closed and the page has been updated. false leaves focus alone. A target that cannot take focus falls back to the trigger. Focus the handler of an item has already moved is left where it is.",
                    },
                    {
                        name: "topLayer",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The menu opens in the browser's top layer, above any transformed, animated or clipping ancestor. False keeps it in the page's flow.",
                    },
                ],

                examples: [
                    {
                        title: "Basic Dropdown",
                        description: "Simple dropdown with options",
                        code: '&lt;Dropdown bind:open={isOpen} options={[{ value: "1", label: "Option 1" }]} onoptionclick={choose}&gt;\n  {#snippet trigger(aria)}\n    &lt;Button text="Open" onclick={() => (isOpen = !isOpen)} {...aria} /&gt;\n  {/snippet}\n&lt;/Dropdown&gt;',
                    },
                    {
                        title: "Icons, a danger item and a disabled reason",
                        description:
                            "Options with an icon, a danger tone, and a description that explains a disabled item",
                        code: 'const options = [\n  { value: "edit", label: "Edit", icon: Pencil },\n  { value: "archive", label: "Archive", icon: Archive, disabled: true, description: "Only an owner can archive a project." },\n  { value: "delete", label: "Delete", icon: Trash2, tone: "danger" },\n];\n\n&lt;Dropdown bind:open={isOpen} {options} onoptionclick={choose}&gt;\n  {#snippet trigger(aria)}\n    &lt;Button text="Project actions" onclick={() => (isOpen = !isOpen)} {...aria} /&gt;\n  {/snippet}\n&lt;/Dropdown&gt;',
                    },
                    {
                        title: "Knowing that it closed",
                        description:
                            "onclose is called when the menu closes itself; with a one-way open it is where the close is written back",
                        code: `<Dropdown open={isOpen} aria-label="Row actions" {options} onoptionclick={run} onclose={() => (isOpen = false)}>
    {#snippet trigger(aria)}
        <Button onclick={() => (isOpen = !isOpen)} {...aria}>Actions</Button>
    {/snippet}
</Dropdown>`,
                    },
                ],
            },
            {
                name: "DropdownItem",
                category: "molecules",
                description:
                    "One menu item for custom Dropdown children, with an icon, a danger tone and a description; it joins the arrow-key order.",
                props: [
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description:
                            "The item's text and accessible name. Use children for custom content instead.",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        description:
                            "Second line under the label, linked as the item's description; use it to say why an item is disabled.",
                    },
                    {
                        name: "icon",
                        type: "Component<{ size?: number; class?: string }>",
                        required: false,
                        description:
                            "Icon component rendered before the label at 16px. Decorative.",
                    },
                    {
                        name: "tone",
                        type: "'default' | 'danger'",
                        required: false,
                        defaultValue: "default",
                        description:
                            "danger for a destructive action such as Delete.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Rendered as aria-disabled: the item stays focusable so its description can be read, but a click does nothing.",
                    },
                    {
                        name: "selected",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Marks the chosen option inside a listbox Dropdown (aria-selected).",
                    },
                    {
                        name: "role",
                        type: "string",
                        required: false,
                        description:
                            "Defaults to the role the surrounding Dropdown needs (menuitem, or option in a listbox); set menuitemradio or menuitemcheckbox yourself.",
                    },
                    {
                        name: "onclick",
                        type: "(event: MouseEvent) => void",
                        required: false,
                        description:
                            "Runs when the item is chosen. Not called while disabled. The Dropdown does not close itself; set open.",
                    },
                ],
                variants: ["default", "danger"],
                examples: [
                    {
                        title: "Custom children",
                        description:
                            "DropdownItem inside the children snippet of a Dropdown",
                        code: '&lt;Dropdown bind:open={isOpen} aria-label="Project actions"&gt;\n  {#snippet trigger(aria)}\n    &lt;Button text="Project actions" onclick={() => (isOpen = !isOpen)} {...aria} /&gt;\n  {/snippet}\n  {#snippet children()}\n    &lt;DropdownItem label="Edit" icon={Pencil} onclick={edit} /&gt;\n    &lt;DropdownItem label="Delete" icon={Trash2} tone="danger" onclick={remove} /&gt;\n  {/snippet}\n&lt;/Dropdown&gt;',
                    },
                ],
            },
            {
                name: "Form",
                category: "molecules",
                description:
                    "Form element with method, action and native validation you can switch off.",
                props: [
                    {
                        name: "method",
                        type: "'get' | 'post'",
                        required: false,
                        defaultValue: "post",
                        description:
                            "Form method.",
                    },
                    {
                        name: "action",
                        type: "string",
                        required: false,
                        description:
                            "Form action.",
                    },
                    {
                        name: "novalidate",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Skip the browser's own validation.",
                    },
                    {
                        name: "onsubmit",
                        type: "(event: SubmitEvent) => void",
                        required: false,
                        description:
                            "Runs on submit.",
                    },
                ],

                examples: [
                    {
                        title: "Basic Form",
                        description:
                            "The fields are its children; onsubmit gets the submit event. preventDefault keeps the browser on the page: without it the form is posted to its action",
                        code: `<script lang="ts">
  import { Button, Form, Input } from "zabi-components";

  let saved = $state("");

  function save(event: SubmitEvent) {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    saved = String(data.get("name") ?? "").trim();
  }
</script>

<Form onsubmit={save}>
  <Input label="Name" name="name" />
  <Button type="submit">Save</Button>
</Form>
<p role="status">{saved ? \`Saved: \${saved}\` : "Nothing saved yet."}</p>`,
                    },
                    {
                        title: "Your own validation",
                        description: "novalidate turns the browser's messages off; show yours through each field's error",
                        code: `<script lang="ts">
  import { Button, Form, Input } from "zabi-components";

  let email = $state("");
  let emailError = $state("");

  function validate(event: SubmitEvent) {
    event.preventDefault();
    emailError = /^\\S+@\\S+\\.\\S+$/.test(email.trim()) ? "" : "Enter an email address, for example ada@example.com.";
    if (!emailError) {
      // Send the address.
    }
  }
</script>

<Form novalidate onsubmit={validate}>
  <Input label="Email" name="email" type="email" bind:value={email} error={emailError} />
  <Button type="submit">Send</Button>
</Form>`,
                    },
                    {
                        title: "Focus the first field with an error",
                        description:
                            "After a failed submit, focusFirstInvalid moves focus to the first field that shows an error and scrolls it into view. Call it after tick(), when the messages are in the page. A field's error takes the list of messages a validation library gives and shows the first. required=\"mark\" says a field is required, with the asterisk and aria-required, and leaves the checking to the submit.",
                        code: `<script lang="ts">
  import { tick } from "svelte";
  import { Button, Form, Input, focusFirstInvalid } from "zabi-components";

  let values = $state({ name: "", email: "" });
  let errors = $state<{ name?: string[]; email?: string[] }>({});

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    // Read before the await: currentTarget is null after it.
    const form = event.currentTarget as HTMLFormElement;
    errors = {
      name: values.name.trim() ? [] : ["Enter your name."],
      email: values.email.includes("@") ? [] : ["Enter an email address, for example ada@example.com.", "Use 80 characters or fewer."],
    };
    await tick();
    if (!focusFirstInvalid(form)) {
      // No field shows an error: send the values.
    }
  }
</script>

<Form novalidate onsubmit={submit}>
  <Input label="Name" name="name" required="mark" bind:value={values.name} error={errors.name} />
  <Input label="Email" name="email" type="email" required="mark" bind:value={values.email} error={errors.email} />
  <Button type="submit">Send</Button>
</Form>`,
                    },
                    {
                        title: "A SvelteKit form action, enhanced",
                        description:
                            "use:enhance cannot be put on a component. An attachment is passed on to the form element: this one runs SvelteKit's enhance action on it. The action's answer is the form prop of the page. Shown as code: it needs a form action on the server",
                        code: `<script lang="ts">
  import { enhance } from "$app/forms";
  import { tick } from "svelte";
  import { Button, Form, Input, focusFirstInvalid } from "zabi-components";
  import type { PageProps, SubmitFunction } from "./$types";

  let { form }: PageProps = $props();
  let sending = $state(false);

  const submit: SubmitFunction = ({ formElement }) => {
    sending = true;
    return async ({ result, update }) => {
      await update();
      sending = false;
      if (result.type === "failure") {
        await tick();
        focusFirstInvalid(formElement);
      }
    };
  };
</script>

<Form novalidate {@attach (element) => enhance(element, submit).destroy}>
  <Input label="Email" name="email" type="email" required value={form?.values?.email ?? ""} error={form?.errors?.email} />
  <Button type="submit" loading={sending}>Send</Button>
</Form>`,
                    },
                    {
                        title: "Mark the optional fields instead",
                        description:
                            "data-required-marks=\"none\" on a form, on any part of the page or on the html element leaves out the asterisk of every required field in it. required and aria-required stay. Say which fields are optional in their labels",
                        code: `<Form data-required-marks="none">
  <Input label="Name" name="name" required />
  <Input label="Phone (optional)" name="phone" type="tel" />
  <Button type="submit">Send</Button>
</Form>`,
                    },
                ],
            },
            {
                name: "FileUpload",
                category: "molecules",
                description:
                    "File chooser and drop area for any file type, with accept, size and count checks. With name or required it keeps the accepted files for the form.",
                props: [
                    { name: "label", type: "string", required: true, description: "Visible label and accessible name" },
                    { name: "id", type: "string", required: false, description: "Id of the input" },
                    { name: "name", type: "string", required: false, description: "Submits the accepted files under this name" },
                    { name: "accept", type: "string", required: false, description: "Native accept, also applied to a drop" },
                    { name: "multiple", type: "boolean", required: false, defaultValue: "false", description: "Take several files" },
                    { name: "maxSize", type: "number", required: false, description: "Largest file in bytes" },
                    { name: "maxFiles", type: "number", required: false, description: "With multiple: how many files are taken from one choice, 1 or more (a fraction is dropped). Left out, below 1 or NaN means no limit (0 is a mistake, not a way to turn files away; development warns)" },
                    { name: "locale", type: "string", required: false, description: "Language of the sizes in the default messages, such as sv for 1,5 MB. English or none gives 1.5 MB" },
                    { name: "disabled", type: "boolean", required: false, defaultValue: "false", description: "Turns the control off" },
                    { name: "required", type: 'boolean | "mark"', required: false, defaultValue: "false", description: "A file must be chosen before the form is submitted. \"mark\" only says so, with the asterisk and the word in the input's name: no native required, and the app does the checking." },
                    { name: "hint", type: "string", required: false, description: "Help under the drop area" },
                    { name: "error", type: "string | string[]", required: false, description: "Error under the drop area; marks the input invalid and shows instead of a rejection. One message, or a list of them, of which the first is shown; an empty list is no error." },
                    { name: "showRejections", type: "boolean", required: false, defaultValue: "true", description: "Says under the drop area why files were turned away; false when the app says it" },
                    { name: "aria-describedby", type: "string | null", required: false, description: "Ids of other elements that describe the input" },
                    { name: "strings", type: "Partial<FileUploadStrings>", required: false, description: "Replaces the default texts" },
                    { name: "files", type: "File[]", required: false, description: "The files the field holds: those of the last choice that passed, while it has a name or is required. Empty after clear() and a form reset. Bindable; set it to [] to empty the field" },
                    { name: "onfiles", type: "(files: File[]) => void", required: false, description: "The files that passed. Called for a choice, never with an empty list" },
                    { name: "onfilereject", type: "(file, reason) => void", required: false, description: "Each file turned away, with type, size or count" },
                ],
                examples: [
                    {
                        title: "SIE import",
                        description: "File chooser and drop area for any file type, with accept, size and count checks.",
                        code: `<FileUpload label="SIE file" accept=".se,.si" maxSize={10485760} onfiles={importFiles} />`,
                    },
                    {
                        title: "In a form",
                        description: "With name, the accepted files are submitted with the form. With required, one must be chosen first.",
                        code: `<FileUpload label="Receipts" name="receipts" accept=".pdf" multiple maxFiles={2} required />`,
                    },
                ],
            },
            {
                name: "ImageUpload",
                category: "molecules",
                description:
                    "File input with an image or video preview, an accept filter, drag and drop and a clear control.",
                props: [
                    {
                        name: "value",
                        type: "string | null",
                        required: false,
                        defaultValue: "null",
                        description:
                            "Preview URL: a stored URL or the object URL of a picked file. Bindable.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description:
                            "Visible label that names the dropzone and its actions.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        description:
                            "Id of the control the label points at. Generated when omitted.",
                    },
                    {
                        name: "variant",
                        type: "'dropzone' | 'button'",
                        required: false,
                        defaultValue: "dropzone",
                        description:
                            "dropzone: the drop area, and the preview with Change and Remove once there is a value. button: only a button that opens the file chooser, for a row of choices; no drop area, no preview and no Remove. The picked file comes through onfileselect and bind:value. The button's text is label, or children.",
                    },
                    {
                        name: "buttonVariant",
                        type: "ButtonVariant",
                        required: false,
                        defaultValue: "secondary",
                        description: "With variant=\"button\": the trigger's Button variant.",
                    },
                    {
                        name: "buttonSize",
                        type: "ButtonSize",
                        required: false,
                        defaultValue: "md",
                        description: "With variant=\"button\": the trigger's Button size. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "accept",
                        type: "string",
                        required: false,
                        defaultValue: "image/*",
                        description:
                            "File types the chooser offers and a drop accepts.",
                    },
                    {
                        name: "maxSize",
                        type: "number",
                        required: false,
                        description:
                            "The largest file taken, in bytes. A larger one, chosen or dropped, is not selected and goes to onfilereject with \"size\".",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: "No image selected",
                        description:
                            "Text shown before a file is chosen.",
                    },
                    {
                        name: "browseText",
                        type: "string",
                        required: false,
                        defaultValue: "Choose a file",
                        description:
                            "Second line of the dropzone.",
                    },
                    {
                        name: "changeText",
                        type: "string",
                        required: false,
                        defaultValue: "Change",
                        description:
                            "Text of the Change action.",
                    },
                    {
                        name: "removeText",
                        type: "string",
                        required: false,
                        defaultValue: "Remove",
                        description:
                            "Text of the Remove action.",
                    },
                    {
                        name: "changeLabel",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name of the Change action. Defaults to changeText followed by label.",
                    },
                    {
                        name: "removeLabel",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name of the Remove action. Defaults to removeText followed by label.",
                    },
                    {
                        name: "alt",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Text alternative for the preview.",
                    },
                    {
                        name: "previewType",
                        type: '"image" | "video"',
                        required: false,
                        description:
                            "Forces the preview kind. By default a video file or a URL with a video extension previews as a video.",
                    },
                    {
                        name: "preview",
                        type: "Snippet<[ImageUploadPreviewDetail]>",
                        required: false,
                        description:
                            "Replaces the built-in preview. Receives the url, type and alt.",
                    },
                    {
                        name: "actionsPlacement",
                        type: '"overlay" | "strip"',
                        required: false,
                        description:
                            "Where Change and Remove sit over the preview. Defaults to strip for a video and on touch, overlay otherwise.",
                    },
                    {
                        name: "selectedText",
                        type: "string",
                        required: false,
                        defaultValue: "Image selected",
                        description:
                            "Announced to screen readers when a file or URL is set.",
                    },
                    {
                        name: "removedText",
                        type: "string",
                        required: false,
                        defaultValue: "Image removed",
                        description:
                            "Announced to screen readers when the value is cleared.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Disable choosing, dropping and clearing.",
                    },
                    {
                        name: "errorMessage",
                        type: "string",
                        required: false,
                        description:
                            "Message shown beneath the preview.",
                    },
                    {
                        name: "errorTitle",
                        type: "string",
                        required: false,
                        defaultValue: "Image upload failed",
                        description:
                            "Heading of the error block.",
                    },
                    {
                        name: "errorRecovery",
                        type: "string | false",
                        required: false,
                        defaultValue: "Choose another file or try again.",
                        description:
                            "Closing line of the error block. Pass false to leave it out.",
                    },
                    {
                        name: "onclick",
                        type: "(event: Event) => void",
                        required: false,
                        description:
                            "Runs before the file chooser opens. Call event.preventDefault() to keep it closed.",
                    },
                    {
                        name: "onbrowse",
                        type: "(event: Event) => void",
                        required: false,
                        description:
                            "Replaces the native file chooser, for a media library or another source.",
                    },
                    {
                        name: "onchange",
                        type: "(event: Event) => void",
                        required: false,
                        description:
                            "Native change event from the file input.",
                    },
                    {
                        name: "onfileselect",
                        type: "(detail: ImageUploadFileDetail) => void",
                        required: false,
                        description:
                            "Runs with the picked or dropped file and its preview URL, and with nulls on remove.",
                    },
                    {
                        name: "onfilereject",
                        type: "(file: File, reason: 'type' | 'size') => void",
                        required: false,
                        description:
                            "Runs with a dropped file that accept does not allow (type), or a chosen or dropped file over maxSize (size).",
                    },
                    {
                        name: "multiple",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The chooser and a drop take several files, handed over together through onfiles in the order they were chosen. The component then keeps none: no preview, value is not set and onfileselect is not called.",
                    },
                    {
                        name: "maxFiles",
                        type: "number",
                        required: false,
                        description:
                            "With multiple: the most files taken in one go. The rest go to onfilereject with count.",
                    },
                    {
                        name: "onfiles",
                        type: "(files: File[]) => void",
                        required: false,
                        description:
                            "With multiple: every file that was taken, in order.",
                    },
                ],

                examples: [
                    {
                        title: "Basic Upload",
                        description: "Labelled upload that reports the chosen file",
                        code: '&lt;ImageUpload label="Logo" bind:value onfileselect={handleFile} /&gt;',
                    },
                    {
                        title: "Media Library",
                        description: "Open your own picker and accept video",
                        code: '&lt;ImageUpload label="Hero" accept="image/*,video/*" bind:value onbrowse={openLibrary} /&gt;',
                    },
                    {
                        title: "Only the trigger",
                        description: "A button in a row of choices; the app shows the picked image itself",
                        code: '&lt;ImageUpload variant="button" buttonVariant="tonal" label="Choose a photo" maxSize={5_000_000} onfileselect={({ file }) =&gt; crop(file)} onfilereject={(file, reason) =&gt; explain(reason)} /&gt;',
                    },
                ],
            },
            {
                name: "MediaGrid",
                category: "molecules",
                description:
                    "Grid of selectable image and video thumbnails with per-item delete, loading placeholders and an empty state.",
                props: [
                    {
                        name: "items",
                        type: "T[]",
                        required: true,
                        description:
                            "The images and videos to show.",
                    },
                    {
                        name: "getKey",
                        type: "(item: T) => string | number",
                        required: true,
                        description:
                            "Stable identity of an item. Selection is stored as keys.",
                    },
                    {
                        name: "getLabel",
                        type: "(item: T) => string",
                        required: true,
                        description:
                            "Name of an item: the image's alt, and part of the delete button's name.",
                    },
                    {
                        name: "getUrl",
                        type: "(item: T) => string",
                        required: true,
                        description:
                            "Address of the image or video.",
                    },
                    {
                        name: "getType",
                        type: "(item: T) => 'image' | 'video' | undefined",
                        required: false,
                        description:
                            "Whether an item is a video. Without it, the URL's extension decides.",
                    },
                    {
                        name: "getPoster",
                        type: "(item: T) => string | undefined",
                        required: false,
                        description:
                            "A still image for a video, shown instead of loading the video's first frame.",
                    },
                    {
                        name: "selected",
                        type: "string | number | null",
                        required: false,
                        defaultValue: "null",
                        description:
                            "Key of the selected item. Bindable. Used unless multiple.",
                    },
                    {
                        name: "multiple",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Lets any number of items be selected; the keys are in selectedKeys.",
                    },
                    {
                        name: "selectedKeys",
                        type: "(string | number)[]",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Keys of the selected items. Bindable. Used when multiple.",
                    },
                    {
                        name: "onselect",
                        type: "(detail: { item: T; selected: boolean; keys: (string | number)[] }) => void",
                        required: false,
                        description:
                            "Runs when an item is selected, or, with multiple, when its selection is cleared. Pressing the one selected item again does nothing.",
                    },
                    {
                        name: "ondelete",
                        type: "(item: T) => void",
                        required: false,
                        description:
                            "Shows a delete button on each item and reports the one activated. The grid neither confirms nor removes: confirm, then take the item out of items.",
                    },
                    {
                        name: "isItemDeletable",
                        type: "(item: T) => boolean",
                        required: false,
                        description:
                            "Leaves the delete button off one item.",
                    },
                    {
                        name: "loading",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Adds placeholder tiles after the items, for a first load or a next page.",
                    },
                    {
                        name: "loadingCount",
                        type: "number",
                        required: false,
                        defaultValue: "8",
                        description:
                            "How many placeholder tiles loading shows.",
                    },
                    {
                        name: "empty",
                        type: "Snippet",
                        required: false,
                        description:
                            "Replaces the built-in empty state.",
                    },
                    {
                        name: "emptyHeadingLevel",
                        type: "2 | 3 | 4 | 5 | 6",
                        required: false,
                        defaultValue: "3",
                        description:
                            "Heading element of the built-in empty state's title, to fit under the Modal or section title above the grid.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Disables selecting and deleting.",
                    },
                    {
                        name: "minTileSize",
                        type: "number | string",
                        required: false,
                        defaultValue: "96",
                        description:
                            "Smallest tile edge, as px or any CSS length. The grid fits as many columns as that allows.",
                    },
                    {
                        name: "strings",
                        type: "Partial<MediaGridStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: deleteLabel, videoLabel, loading, emptyTitle, emptyDescription and keyboardHint.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name of the list. Use this or aria-labelledby.",
                    },
                    {
                        name: "aria-labelledby",
                        type: "string",
                        required: false,
                        description:
                            "Id of the element that names the list.",
                    },
                ],
                variants: [
                    "multiple",
                    "loading",
                    "disabled",
                ],
                examples: [
                    {
                        title: "Library with delete",
                        description:
                            "Pick one item. Delete asks first, and an item in use has no delete button",
                        code: `<script lang="ts">
    import { ConfirmDialog, MediaGrid } from "zabi-components";

    let items = $state(await loadMedia());
    let selected = $state(null);
    let toDelete = $state(null);
    let confirmOpen = $state(false);
</script>

<MediaGrid
    {items}
    getKey={(item) => item.id}
    getLabel={(item) => item.name}
    getUrl={(item) => item.url}
    bind:selected
    ondelete={(item) => {
        toDelete = item;
        confirmOpen = true;
    }}
    isItemDeletable={(item) => !item.inUse}
    aria-label="Media library"
/>

<ConfirmDialog
    bind:open={confirmOpen}
    variant="danger"
    title="Delete this file?"
    confirmLabel="Delete"
    onconfirm={() => (items = items.filter((item) => item.id !== toDelete.id))}
/>`,
                    },
                    {
                        title: "Multiple, loading and empty",
                        description:
                            "Several items selected at once, placeholder tiles for a next page, and the empty state",
                        code: `<MediaGrid
    {items}
    getKey={(item) => item.id}
    getLabel={(item) => item.name}
    getUrl={(item) => item.url}
    multiple
    bind:selectedKeys
    {loading}
    loadingCount={4}
    minTileSize={72}
    aria-label="Attachments"
/>`,
                    },
                    {
                        title: "Picker in a Modal",
                        description:
                            "The grid as the body of a Modal, closing on the first choice",
                        code: `<Modal bind:open={pickerOpen} title="Media library">
    <MediaGrid
        {items}
        getKey={(item) => item.id}
        getLabel={(item) => item.name}
        getUrl={(item) => item.url}
        selected={value}
        onselect={({ item }) => {
            value = item.id;
            pickerOpen = false;
        }}
        aria-label="Media library"
    />
</Modal>`,
                    },
                ],
            },
            {
                name: "Modal",
                category: "molecules",
                description:
                    "Dialog that keeps focus inside while open and returns it to the trigger, in three widths; a sheet on a phone with presentation.",
                props: [
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Open state. Bindable.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        description:
                            "Dialog title. It wraps; with the text enlarged, a long word is hyphenated by the page's lang before it is cut. It grows with the reader's text size up to 1.3 times (31.2px); the gutters and the close button of the header stay as they are.",
                    },
                    {
                        name: "titleContent",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn in place of the title text, for markup of your own such as a name in bdi translate=no. It is still the dialog's name.",
                    },
                    {
                        name: "titleClass",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes on the title heading, merged after the defaults so they win. As a dialog the title is 24px in the normal weight, in a sheet 20px in semibold; classes such as text-xl font-semibold make it the same in both, and the size then grows with the reader's text size without the default's limit of 1.3 times.",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        description:
                            "Text below the title, linked as the dialog's description.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Panel width.",
                    },
                    {
                        name: "showClose",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Show the close button.",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close",
                        description:
                            "Accessible name of the close button, for translation.",
                    },
                    {
                        name: "initialFocus",
                        type: "string",
                        required: false,
                        description:
                            "CSS selector, looked up inside the panel, of the control that takes focus on open. Without it, or with no match, the first control does. A control inside that has already taken focus when the overlay opens (a search field that focuses itself) keeps it.",
                    },
                    {
                        name: "returnFocus",
                        type: "HTMLElement | string | (() => HTMLElement | string | false | null | undefined) | false | null",
                        required: false,
                        description:
                            "Where focus goes when the modal closes, instead of back to what opened it: an element, a CSS selector, or a function returning either, called as it closes, once the page has been updated, so a row that was just added can be found. false leaves focus alone, for you to place. A target that is missing, hidden, disabled or inert falls back to the opener, then to the element with the opener's id, then to the nearest ancestor of the opener that can hold focus (a region with tabindex=-1); while another modal overlay is open, focus stays inside it. The type is ReturnFocusTarget.",
                    },
                    {
                        name: "role",
                        type: "'dialog' | 'alertdialog'",
                        required: false,
                        defaultValue: "dialog",
                        description:
                            "Use alertdialog for a dialog that interrupts to ask for a response, such as a confirmation. Focus handling is the same for both. Other attributes (aria-describedby, aria-busy, data-*, id) are passed to the dialog panel.",
                    },
                    {
                        name: "portal",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Render the overlay in document.body, so an ancestor with a transform, filter or clipped overflow cannot trap it; false renders it in place. On by default from 10.0, as on Drawer, BottomSheet and PhotoViewer. The theme class belongs on html or body; set lower, it does not reach a portalled modal. The sheet presentation uses the same prop and the same default.",
                    },
                    {
                        name: "dismissible",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "When false, Escape, a backdrop click and the close button do not close the modal; the close button stays focusable and is marked aria-disabled. Setting open yourself still closes it.",
                    },
                    {
                        name: "fullScreen",
                        type: "boolean | 'mobile'",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Fills the screen (100dvh, no rounding) for a long form on a phone: true at every width, 'mobile' below 768px with the usual dialog from there up. The title and close button stay at the top and the footer at the bottom, inside the safe areas, and the content scrolls between them.",
                    },
                    {
                        name: "presentation",
                        type: "'auto' | 'dialog' | 'sheet'",
                        required: false,
                        defaultValue: "dialog",
                        description:
                            "How it is shown. dialog: the dialog. sheet: in a BottomSheet as tall as its content, with its grip, swipe down to close (when dismissible), safe areas, keyboard handling and reduced motion. auto: a sheet on a phone (a touch screen narrower than 640px), the dialog everywhere else, the rule Select uses. Decided each time it opens and kept while it is open, so a resize does not swap one for the other. On the server auto is the dialog, and a modal that was open in the server's markup stays a dialog until it is closed. In a sheet size does nothing, fullScreen makes the sheet full height, and onclose may report swipe. The type is ModalPresentation.",
                    },
                    {
                        name: "swipeToClose",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "In the sheet presentation: when false, a swipe down does not close it. Escape, the backdrop and the close button still do.",
                    },
                    {
                        name: "onbeforeclose",
                        type: "(detail: { reason: 'escape' | 'backdrop' | 'close-button' | 'swipe' }) => unknown",
                        required: false,
                        description:
                            "Asked before the modal closes itself. Return false, or a promise that resolves to false, to keep it open; anything else closes it. Not asked when you set open yourself.",
                    },
                    {
                        name: "onclose",
                        type: "(detail: { reason: 'escape' | 'backdrop' | 'close-button' | 'swipe' }) => void",
                        required: false,
                        description:
                            "Called when the modal closes itself, with what the user did. swipe comes only from the sheet presentation. The type of reason is ModalCloseReason.",
                    },
                    {
                        name: "onkeydown",
                        type: "(event: KeyboardEvent) => void",
                        required: false,
                        description:
                            "Hears every keydown in the modal, after the modal has handled Escape. The Tab cycle is kept either way.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                ],
                examples: [
                    {
                        title: "Basic Modal",
                        description: "Simple modal dialog",
                        code: "&lt;Modal bind:open={isOpen}&gt;\n  &lt;p&gt;Modal content&lt;/p&gt;\n&lt;/Modal&gt;",
                    },
                    {
                        title: "With Title",
                        description: "Modal with title and close button",
                        code: '&lt;Modal bind:open={isOpen} title="Confirm Action" onclose={({ reason }) => handleClose(reason)}&gt;\n  &lt;p&gt;Are you sure?&lt;/p&gt;\n&lt;/Modal&gt;',
                    },
                    {
                        title: "Focus on the row that was added",
                        description:
                            "returnFocus is called as the modal closes, once the page has been updated: the new row is there to take focus. If it is not, focus goes back to the opener",
                        code: `<Modal bind:open={isOpen} title="New trip" returnFocus={() => document.querySelector("[data-trip]:last-child a")}>
    <Input label="Name" bind:value={name} />
    {#snippet footer()}
        <Button onclick={addTripAndClose}>Add trip</Button>
    {/snippet}
</Modal>`,
                    },
                    {
                        title: "A sheet on a phone, a dialog on a desktop",
                        description:
                            "One short form for both. On a touch screen narrower than 640px it is a BottomSheet as tall as its content; everywhere else it is the dialog",
                        code: `<Modal bind:open={isOpen} title="Rename trip" presentation="auto" onclose={({ reason }) => track("rename closed", reason)}>
    <Input label="Name" bind:value={name} />
    {#snippet footer()}
        <Button variant="secondary" onclick={() => (isOpen = false)}>Cancel</Button>
        <Button onclick={save}>Save</Button>
    {/snippet}
</Modal>`,
                    },
                ],
            },
            {
                name: "SlideUp",
                category: "molecules",
                description:
                    "Panel that slides up from the bottom edge, with a title and close control.",
                props: [
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Open state. Bindable.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        description:
                            "Panel heading. It wraps; with the text enlarged, a long word is hyphenated by the page's lang before it is cut. It grows with the reader's text size up to 1.3 times (31.2px); the gutters and the close button of the header stay as they are.",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close",
                        description:
                            "Accessible name of the close button, for translation.",
                    },
                    {
                        name: "initialFocus",
                        type: "string",
                        required: false,
                        description:
                            "CSS selector, looked up inside the sheet, of the control that takes focus on open. Without it, or with no match, the first control does. A control inside that has already taken focus when the overlay opens (a search field that focuses itself) keeps it.",
                    },
                    {
                        name: "returnFocus",
                        type: "HTMLElement | string | (() => HTMLElement | string | false | null | undefined) | false | null",
                        required: false,
                        description:
                            "Where focus goes when the sheet closes, instead of back to what opened it: an element, a CSS selector, or a function returning either, called as it closes, once the page has been updated, so a row that was just added can be found. false leaves focus alone, for you to place. A target that is missing, hidden, disabled or inert falls back to the opener, then to the element with the opener's id, then to the nearest ancestor of the opener that can hold focus (a region with tabindex=-1); while another modal overlay is open, focus stays inside it. The type is ReturnFocusTarget.",
                    },
                    {
                        name: "portal",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Render the overlay in document.body, so an ancestor with a transform, filter or clipped overflow cannot trap it; false renders it in place. On by default from 10.0, as on Modal, Drawer, BottomSheet and PhotoViewer; until 10.0 a SlideUp was always rendered in place. The theme class belongs on html or body; set lower, it does not reach a portalled sheet.",
                    },
                    {
                        name: "swipeToClose",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Adds a grip at the top and lets a swipe down close the sheet. A swipe on the content closes only when the content is at its top. Never from a box inside it that scrolls by itself, or from something marked data-sheet-no-drag. The close button, the backdrop and Escape stay.",
                    },
                    {
                        name: "onbeforeclose",
                        type: "(detail: { reason: 'escape' | 'backdrop' | 'close-button' | 'swipe' }) => unknown",
                        required: false,
                        description:
                            "Asked before the sheet closes itself. Return false, or a promise that resolves to false, to keep it open; anything else closes it. Not asked when you set open yourself.",
                    },
                    {
                        name: "onclose",
                        type: "(detail: { reason: 'escape' | 'backdrop' | 'close-button' | 'swipe' }) => void",
                        required: false,
                        description:
                            "Called when the sheet closes itself, with what the user did. swipe needs swipeToClose. The type of reason is SlideUpCloseReason.",
                    },
                    {
                        name: "onkeydown",
                        type: "(event: KeyboardEvent) => void",
                        required: false,
                        description:
                            "Hears every keydown in the sheet, after the sheet has handled Escape. The Tab cycle is kept either way.",
                    },
                    {
                        name: "footer",
                        type: "Snippet",
                        required: false,
                        description:
                            "Pinned to the bottom of the sheet, below the content, which then scrolls on its own: for the buttons of a form. It stays above the on-screen keyboard and toasts keep off it. Without it the sheet is one box that scrolls as a whole.",
                    },
                ],

                examples: [
                    {
                        title: "Basic SlideUp",
                        description: "Simple slide-up panel",
                        code: '&lt;SlideUp bind:open={isOpen} title="Filters"&gt;\n  &lt;p&gt;Panel content&lt;/p&gt;\n&lt;/SlideUp&gt;',
                    },
                    {
                        title: "Translated close button and first focus",
                        description:
                            "A close label in the app's own words, and focus starting on a field",
                        code: '&lt;SlideUp bind:open={isOpen} title="Filter" closeLabel="Dismiss filters" initialFocus="#filter-search"&gt;\n  &lt;Input id="filter-search" label="Search" /&gt;\n&lt;/SlideUp&gt;',
                    },
                    {
                        title: "Swipe down to close",
                        description:
                            "A grip at the top; drag it down, or swipe down on the content while it is at its top. The sheet keeps clear of the home indicator",
                        code: `<SlideUp bind:open={isOpen} title="Release notes" swipeToClose>
    …
</SlideUp>`,
                    },
                    {
                        title: "A form with its buttons in a footer",
                        description:
                            "With a footer the fields scroll and the buttons stay: above the on-screen keyboard, and clear of a toast",
                        code: `<SlideUp bind:open={isOpen} title="Edit note">
    <Input label="Title" />
    <Textarea label="Note" />
    {#snippet footer()}
        <Button variant="secondary" onclick={() => (isOpen = false)}>Cancel</Button>
        <Button onclick={save}>Save note</Button>
    {/snippet}
</SlideUp>`,
                    },
                    {
                        title: "Knowing how it was closed",
                        description:
                            "onclose is called when the sheet closes itself, with the reason and no event",
                        code: `<SlideUp bind:open={isOpen} title="Filters" swipeToClose onclose={({ reason }) => track("filters closed", reason)}>
    …
</SlideUp>`,
                    },
                ],
            },
            {
                name: "Tabs",
                category: "molecules",
                description:
                    "Tab list driven by a tabs array, in default or pills style.",
                props: [
                    {
                        name: "tabs",
                        type: "Array<{ id, label, disabled? }>",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Tab definitions.",
                    },
                    {
                        name: "activeTab",
                        type: "string",
                        required: false,
                        description:
                            "Id of the open tab. Bindable.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'pills'",
                        required: false,
                        defaultValue: "default",
                        description:
                            "Tab styling.",
                    },
                    {
                        name: "fullWidth",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The tabs share the row equally; meant for two or three tabs on a phone. A tab is never narrower than its longest word, so with more tabs or longer labels than fit the row scrolls sideways instead. Without it a tab is as wide as its label, and a row that does not fit scrolls sideways with a fade at the edge that has more.",
                    },
                    {
                        name: "onclick",
                        type: "(event: Event) => void",
                        required: false,
                        description:
                            "Runs when a tab is clicked.",
                    },
                ],
                variants: [
                    "default",
                    "pills",
                ],
                examples: [
                    {
                        title: "Basic Tabs",
                        description: "Simple tabbed interface",
                        code: '&lt;Tabs tabs={[{ id: "overview", label: "Overview" }, { id: "activity", label: "Activity" }]}&gt;\n  {#snippet children({ activeTab })}\n    {#if activeTab === "overview"}&lt;p&gt;The overview panel&lt;/p&gt;{:else}&lt;p&gt;The activity panel&lt;/p&gt;{/if}\n  {/snippet}\n&lt;/Tabs&gt;',
                    },
                    {
                        title: "Bound",
                        description: "bind:activeTab holds the id of the open tab",
                        code: "&lt;Tabs tabs={tabs} bind:activeTab={active} /&gt;",
                    },
                ],
            },
            {
                name: "NavigationMenu",
                category: "molecules",
                description:
                    "Navigation menu component with dropdowns, rich content, and keyboard navigation. Supports both data-driven and compound component APIs.",
                props: [
                    {
                        name: "items",
                        type: "NavigationMenuItemData[]",
                        required: false,
                        defaultValue: "[]",
                        description: "Array of menu items (data-driven API)",
                    },
                    {
                        name: "viewport",
                        type: "boolean | string",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Sets isMobile on the menu context for your own children to read (true under 768px, or always with 'mobile'). It changes nothing by itself: the list wraps and a panel stays on screen at every width.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Extra classes, merged last so they win",
                    },
                    {
                        name: "listClassName",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description: "Additional CSS classes for the menu list",
                    },
                ],

                examples: [
                    {
                        title: "Data-Driven API",
                        description: "Simple navigation menu using items prop",
                        code: '&lt;NavigationMenu items={[\n  { value: "home", label: "Home", content: [{ href: "/docs", label: "Introduction" }] },\n  { value: "docs", label: "Docs", href: "/docs" }\n]} /&gt;',
                    },
                    {
                        title: "Compound Component API",
                        description:
                            "Navigation menu using sub-components for maximum flexibility",
                        code: '&lt;NavigationMenu&gt;\n  &lt;NavigationMenuList&gt;\n    &lt;NavigationMenuItem value="home"&gt;\n      &lt;NavigationMenuTrigger value="home"&gt;Home&lt;/NavigationMenuTrigger&gt;\n      &lt;NavigationMenuContent value="home"&gt;\n        &lt;NavigationMenuLink href="/docs"&gt;Introduction&lt;/NavigationMenuLink&gt;\n      &lt;/NavigationMenuContent&gt;\n    &lt;/NavigationMenuItem&gt;\n  &lt;/NavigationMenuList&gt;\n&lt;/NavigationMenu&gt;',
                    },
                    {
                        title: "With icons",
                        description: "A link takes any content",
                        code: '&lt;NavigationMenuLink href="/done" class="flex flex-row items-center gap-2"&gt;\n  &lt;CircleCheck class="h-4 w-4" /&gt;\n  Done\n&lt;/NavigationMenuLink&gt;',
                    },
                ],
            },
            {
                name: "Toaster",
                category: "molecules",
                description:
                    "Fixed notification region for pushToast; mount once near the app root. On a phone it is a compact snackbar above any docked bar (mode auto).",
                props: [
                    {
                        name: "strings",
                        type: "Partial<ToasterStrings>",
                        required: false,
                        description:
                            "Every word the toaster says by itself, for an app in another language: regionLabel; successTitle, errorTitle, warningTitle and infoTitle (what a toast pushed with neither title nor message says); closesIn(seconds) and pausedClosesIn(seconds); stop; okay; expand; collapse; dismiss; actionAvailable(label). What is left out keeps its English default.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        defaultValue: "Notifications",
                        description:
                            "Accessible name of the region. Wins over strings.regionLabel.",
                    },
                    {
                        name: "showCountdown",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the time a toast has left as a sentence under it, with a button that stops the timer. Without it the bar along the bottom of the toast shows the time, and the sentence is in the toast for a screen reader only, outside the live region, so it is found when the toast is read and not spoken every second.",
                    },
                    {
                        name: "defaultDuration",
                        type: "'short' | 'medium' | 'long' | 'persistent' | number",
                        required: false,
                        defaultValue: "'medium'",
                        description:
                            "How long a toast stays when it was pushed without a duration: short is 3 seconds, medium 7, long 14, persistent until it is dismissed; a number is milliseconds. An error and a toast with an action still stay until dismissed, a toast with 121 to 240 characters of title and message still gets at least long, and a longer one still stays. A duration on the toast itself always wins. The three lengths are exported as TOAST_DURATIONS, the type as ToastDuration.",
                    },
                    {
                        name: "mode",
                        type: "'stack' | 'snackbar' | 'auto'",
                        required: false,
                        defaultValue: "'stack'",
                        description:
                            "stack: the stack in the corner, across the width on a phone. snackbar: the compact form for a phone at every width, one row of 52px, its action beside the text, one at a time, set directly above what is docked at the bottom and coming out from behind that edge. auto: the snackbar below 640px, the stack from there up. The type is ToasterMode.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        description:
                            "How many toasts show at once. The oldest timed toast leaves when a newer one arrives; an error, a toast with an action and one that is persistent are never dropped, so there can be more while they show. No limit by default, and 1 in the snackbar.",
                    },
                    {
                        name: "avoid",
                        type: "string",
                        required: false,
                        description:
                            "A CSS selector for elements the stack must not lie on, such as the button a screen ends in. A BottomTabBar, a StickyActionBar, a FloatingActionButton and an UnsavedChangesBar that lie under the stack are found by themselves; when something named here does too, the stack sits above it.",
                    },
                    {
                        name: "timeLine",
                        type: "boolean",
                        required: false,
                        description:
                            "The thin bar along the bottom of a timed toast that empties over its time. Unset: drawn, except under a confirmation in the snackbar that has nothing to press (timed, no action, closable: false). false leaves it out everywhere, true draws it everywhere; timeLine on a toast wins. The sentence for a screen reader about the time left stays.",
                    },
                    {
                        name: "swipeToDismiss",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "A touch or a pen drags a toast away sideways, and down in the snackbar; past 40% of its width or a flick it goes, otherwise it settles back. A mouse does not drag. The dismiss button stays for a keyboard and a screen reader.",
                    },
                    {
                        name: "onpausechange",
                        type: "(detail: { id: string; paused: boolean }) => void",
                        required: false,
                        description:
                            "Called when a mouse over the toast, a finger on it or keyboard focus inside it starts or stops holding its timer, with the toast's id; each change is reported once. A finger that lifts leaves the toast at least three seconds, so holding a short toast starts it again. The same state is the data-paused attribute on the toast (data-toast-id), which is supported: an app with a timer of its own can read either.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes on the region. Other attributes are passed to it too: set --toaster-bottom-offset in style (or on any ancestor) to the height of a bar of your own that is fixed to the bottom, or to 72px above a FloatingActionButton (56px of button and 16px under it).",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Toaster",
                        description:
                            "Stacked toasts, bottom-right from 640px up and across the width below that. Inside an AppShell the stack sits above the tab bar by itself. For a BottomTabBar on its own, a StickyActionBar or a FloatingActionButton, give its height in --toaster-bottom-offset: 72px for a FloatingActionButton, which it would otherwise cover. That offset is for what is on the page: over a modal overlay the stack keeps off the overlay's header (and its close button) and off a pinned footer by itself, above the panel or between the two, and the offset is not added on top. Over the on-screen keyboard it sits above the keyboard. Tab goes from the overlay into the toasts and back. More toasts than fit scroll. The safe-area insets are zero until the page sets viewport-fit=cover",
                        code: "import { Toaster, pushToast } from 'zabi-components';\n\n<Toaster />\npushToast({ message: 'Saved', type: 'success' });\n\n<!-- Above a BottomTabBar that is not in an AppShell -->\n<Toaster style=\"--toaster-bottom-offset: 64px\" />\n\n<!-- Above a FloatingActionButton: 56px of button and 16px under it -->\n<Toaster style=\"--toaster-bottom-offset: 72px\" />",
                    },
                    {
                        title: "A toast for a phone",
                        description:
                            "mode=\"auto\" makes the toast a snackbar below 640px: one row, one at a time, directly above a BottomTabBar, a StickyActionBar or a FloatingActionButton that lies under it, coming out from behind that edge and going back into it. avoid names the button a screen ends in. A touch swipe dismisses it; the dismiss button stays. closable: false leaves the button out of a short timed confirmation, which then takes no taps and has no time bar (timeLine brings it back) (an error, a toast with an action or details, and one that stays keep the button). Pushing with the id of a toast that is showing replaces it in place.",
                        code: "import { Toaster, pushToast } from 'zabi-components';\n\n<Toaster mode=\"auto\" avoid=\"[data-primary-action]\" />\n\npushToast({ id: 'saved', message: 'Name saved', type: 'success', duration: 'short', closable: false });\npushToast({ message: 'Round archived', action: { label: 'Undo', onclick: restore } });",
                    },
                    {
                        title: "How long a toast stays",
                        description:
                            "Say it in words: short is 3 seconds, medium 7, long 14, persistent until it is dismissed. Short is for a few words that need no reading time (Saved). Anything a person has to read is medium or long. Anything they have to act on, and an error, should stay: persistent. A number is milliseconds, and 0 is persistent. With no duration, an error and a toast with an action stay until dismissed, and the rest go by their title and message together: up to 120 characters gets medium (or the Toaster's defaultDuration), 121 to 240 gets long, more than 240 stays. A mouse over a timed toast, keyboard focus inside it and a finger held on it each stop its timer, which is what keeps a timed toast within WCAG 2.2.1",
                        code: "import { Toaster, pushToast, TOAST_DURATIONS, type ToastDuration } from 'zabi-components';\n\npushToast({ message: 'Saved', type: 'success', duration: 'short' });\npushToast({ title: 'Export ready', message: 'The file is in Downloads, under the name of the report.', duration: 'long' });\npushToast({ message: 'You are offline. Changes are kept on this device.', type: 'warning', duration: 'persistent' });\n\n<!-- Every toast without a duration of its own -->\n<Toaster defaultDuration=\"long\" />\n\nTOAST_DURATIONS; // { short: 3000, medium: 7000, long: 14000 }",
                    },
                    {
                        title: "Toast with an action",
                        description:
                            "pushToast takes an optional action ({ label, onclick, dismissOnClick? }) that renders as a button and closes the toast after it runs. A toast with an action stays until it is dismissed, unless you pass a duration. Call focusToasts() from a shortcut of your own to move keyboard focus to the newest toast; focus returns to where it was when the toast is dismissed. Offer the same action elsewhere in the page as well.",
                        code: "import { pushToast, focusToasts } from 'zabi-components';\n\npushToast({\n  message: 'Project archived',\n  type: 'success',\n  action: { label: 'Undo', onclick: () => restore(project) },\n});\n\n// e.g. on Alt+T\nfocusToasts();",
                    },
                    {
                        title: "In another language",
                        description:
                            "A toast shows what it was pushed with: the message, or the title with the message under it. Nothing English is put over it. The words the toaster adds itself come from strings; details that open are the detail field of a toast",
                        code: `<Toaster
    strings={{
        regionLabel: "Notices",
        dismiss: "Dismiss this message",
        expand: "Show more",
        collapse: "Show less",
        okay: "Got it",
        closesIn: (seconds) => \`Goes away in \${seconds} seconds.\`,
        pausedClosesIn: (seconds) => \`Paused. Goes away in \${seconds} seconds.\`,
        actionAvailable: (label) => \`\${label} is available.\`,
    }}
/>

pushToast({ message: "Draft saved.", type: "success" });
pushToast({
    message: "Could not save. Check your connection and try again.",
    detail: "The server did not answer within ten seconds.",
    type: "error",
    duration: 0,
});`,
                    },
                ],
            },
            {
                name: "RadioGroup",
                category: "molecules",
                description:
                    "Fieldset-based radio group with an optional legend; uses native radios with a shared name.",
                props: [
                    {
                        name: "options",
                        type: "RadioGroupOption[]",
                        required: true,
                        defaultValue: "[]",
                        description:
                            "value, label, optional description/disabled. A description is tied to the radio with aria-describedby and is not part of its name.",
                    },
                    {
                        name: "value",
                        type: "string | undefined",
                        required: false,
                        defaultValue: "undefined",
                        description:
                            "Selected value (bind:value). undefined is no selection, and may be bound.",
                    },
                    {
                        name: "defaultValue",
                        type: "string | undefined",
                        required: false,
                        description:
                            "The selection to start with when value is undefined as the group is created. Applied once, on the server too; it never replaces a choice.",
                    },
                    {
                        name: "legend",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Accessible group label",
                    },
                    {
                        name: "chosenRing",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Draw a ring round the chosen row. false leaves the filled radio to show the choice; keyboard focus keeps its ring either way.",
                    },
                    {
                        name: "appearance",
                        type: '"list" | "tile"',
                        required: false,
                        defaultValue: '"list"',
                        description:
                            'tile lays the options out as a wrapping grid of tiles (5 or more is fine); the chosen tile has a 2px edge, a tinted fill (--zabi-tile-selected-bg) and a check badge. Same radios and keys as the list.',
                    },
                    {
                        name: "columns",
                        type: "number",
                        required: false,
                        description:
                            "Tiles only: a fixed number of equal columns instead of as many as fit at tileMinWidth.",
                    },
                    {
                        name: "tileMinWidth",
                        type: "string",
                        required: false,
                        defaultValue: '"7rem"',
                        description:
                            "Tiles only: the narrowest a tile gets before the grid drops a column (any CSS length).",
                    },
                    {
                        name: "tileLayout",
                        type: '"column" | "row"',
                        required: false,
                        defaultValue: '"column"',
                        description:
                            "Tiles only. column: the picture above the label. row: the picture beside the text, start-aligned.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the options, read out with the group (aria-describedby).",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the options, announced as an alert and tied to the group with aria-describedby. The fieldset is a radiogroup while it has an error or is required, so it can carry aria-invalid. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "One of the options has to be chosen. The group says so (aria-required); with a name the radios are required too, so the form does not submit without a choice. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "optionVisual",
                        type: "Snippet<[RadioGroupOption, { checked: boolean; disabled: boolean }]>",
                        required: false,
                        description:
                            "A picture of the option: above the label in a tile, between the radio and the label in a list. Hidden from assistive technology; the label stays the name.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Radio group",
                        description: "Choose one option; for several, use CheckboxGroup",
                        code: `<RadioGroup
  legend="Plan"
  options={[{ value: 'a', label: 'Basic' }, { value: 'b', label: 'Pro' }]}
  bind:value
/>`,
                    },
                ],
            },
            {
                name: "CheckboxGroup",
                category: "molecules",
                description:
                    "Fieldset of checkboxes with a legend, a hint and an error; the value is an array of the ticked options.",
                props: [
                    {
                        name: "options",
                        type: "CheckboxGroupOption[]",
                        required: true,
                        defaultValue: "[]",
                        description:
                            "value, label, optional description/descriptionSpoken/disabled. A description is tied to the box with aria-describedby and is not part of its name. Each option needs a value of its own; a dev build warns about a repeated one. The types CheckboxGroupOption and CheckboxGroupChangeDetail are exported from the package.",
                    },
                    {
                        name: "value",
                        type: "string[] | undefined",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "The values of the ticked options, in the order they were ticked (bind:value). undefined may be bound and becomes an empty array.",
                    },
                    {
                        name: "defaultValue",
                        type: "string[] | undefined",
                        required: false,
                        description: "What is ticked while value is undefined, on the server too.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Name every box is submitted under in a form: one field per ticked option, as native checkboxes that share a name. Without it the group submits nothing.",
                    },
                    {
                        name: "legend",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "The group name, shown as the legend. label is the same prop under the name the fields use; legend wins.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "The same as legend.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description: "The group name when no legend is shown. aria-labelledby works too.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disables every box in the group.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Help text under the options, read out with the group (aria-describedby).",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            'An error under the options, announced as an alert and tied to the group with aria-describedby. Every box has aria-invalid and the fieldset data-invalid="true". One message, or a list of them, of which the first is shown; an empty list is no error.',
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "At least one option has to be ticked; the same as min 1. A group of boxes cannot say required, so while none is ticked each box that can be ticked does: required with a name (the form does not submit), aria-required without. In the markup of the server it is aria-required for both, since native required would ask for every box: a form posted before the page has run is not held, so the server that receives it checks the count. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "min",
                        type: "number",
                        required: false,
                        description:
                            "The least number of options that have to be ticked, said and held as required is. The words that explain it are yours, in error or hint.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        description: "The most options that can be ticked. At that number the boxes that are not ticked are disabled until one is unticked, and a sentence under the options says why: strings.maxHint, by default You can choose up to 3.",
                    },
                    {
                        name: "strings",
                        type: "Partial<CheckboxGroupStrings>",
                        required: false,
                        description: "The words the group says. maxHint is a function of the limit, (max) => string: the sentence shown, as part of the group's description, while max holds a box back. Return an empty string to say nothing. A ZabiStringsProvider can set it once as checkboxGroup.",
                    },
                    {
                        name: "onchange",
                        type: "(detail: { value: string[] }) => void",
                        required: false,
                        description: "Called with the new value when a person changes it. Not called when the parent sets the value or a form is reset.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Checkbox group",
                        description: "Choose any number. Each box is its own Tab stop and Space ticks it; for one choice only use RadioGroup, and for a row of compact choices use ChipGroup",
                        code: `<CheckboxGroup
  legend="Days"
  name="days"
  options={[
    { value: 'mon', label: 'Monday' },
    { value: 'tue', label: 'Tuesday' },
    { value: 'wed', label: 'Wednesday', description: 'Half day' },
    { value: 'thu', label: 'Thursday', disabled: true },
  ]}
  bind:value
/>`,
                    },
                    {
                        title: "Required, with a hint and an error",
                        description: "At least one has to be ticked. The error is yours to set, here after a first try to save",
                        code: `<CheckboxGroup
  legend="Reach me by"
  name="channels"
  options={channels}
  bind:value
  required
  hint="You can change this later."
  error={tried && value.length === 0 ? "Choose at least one way to reach you." : ""}
/>`,
                    },
                    {
                        title: "At most two",
                        description: "At the limit the other boxes are disabled until one is unticked",
                        code: `<CheckboxGroup
  legend="Toppings"
  options={toppings}
  bind:value
  max={2}
  hint="Included in the price."
/>`,
                    },
                ],
            },
            {
                name: "ChipGroup",
                category: "molecules",
                description:
                    "A named set of chips. Wraps, or is one row that scrolls sideways with an edge fade. Radio and checkbox groups hold the value.",
                props: [
                    {
                        name: "layout",
                        type: '"wrap" | "row" | "grid"',
                        required: false,
                        defaultValue: '"wrap"',
                        description:
                            "wrap breaks onto as many lines as it needs. row is one line that scrolls sideways, with the chosen chip kept in view. grid lays the chips in equal cells, each chip filling its cell; a radio group moves a row with Up and Down.",
                    },
                    {
                        name: "columns",
                        type: "number",
                        required: false,
                        description:
                            "With layout grid: the number of equal columns. Without it as many columns as fit, each at least 7rem wide, so a phone gets fewer than a desktop.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "The group's accessible name. Not shown unless showLabel. aria-label and aria-labelledby also work.",
                    },
                    {
                        name: "showLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Shows label as text above the group (beside it, in a sub-group).",
                    },
                    {
                        name: "type",
                        type: '"radio" | "checkbox"',
                        required: false,
                        description:
                            "The chips are inputs that share this group's name and value. Without it the group only lays out its chips (links, toggle buttons). A radio group has the radiogroup role.",
                    },
                    {
                        name: "clearable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "For type radio: a press on the chosen chip leaves none chosen, and value is then undefined. A radio cannot be cleared by a press, so the chips are checkboxes, of which one at most is ticked: each is a Tab stop, Space ticks and clears it, and the group has the group role. A form gets the one value under name, or nothing. required is ignored.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        description:
                            "Name the inputs submit under. In Safari the input of a chosen radio chip has no name while that chip is disabled, so that Tab reaches the others: [name=x]:checked finds nothing, and the value in form.elements is empty. FormData, validity and a reset are as elsewhere. Read the choice from value.",
                    },
                    {
                        name: "value",
                        type: "string | string[] | undefined",
                        required: false,
                        description:
                            "What is chosen (bind:value): a string, or undefined for none, for radio; an array of strings for checkbox.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disables every chip in the group.",
                    },
                    {
                        name: "edge",
                        type: '"fade" | "none"',
                        required: false,
                        defaultValue: '"fade"',
                        description:
                            "With layout row: fade dims a side that has more chips beyond it (a mask, so it works on any background); none never does.",
                    },
                    {
                        name: "scrollSelectedIntoView",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "With layout row: bring the chosen chip into view when the row appears, and again when another is chosen, by a press, by value or by a chip's own selected. Only the row scrolls, and not while a person is scrolling it.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the chips, read out with the group (aria-describedby). With a shown label it is in the label's column; without one it is the element after the group, so give the group a block or column parent. Not for a group inside a group.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the chips, announced as an alert and tied to the group with aria-describedby. A radio group is also marked aria-invalid; the role of a checkbox or clearable group does not take it. Placed as hint is; not for a group inside a group. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "For type radio: one chip has to be chosen. The group says so (aria-required); with a name the radios are required too. A checkbox group cannot say at least one and ignores it, and so does a clearable one. \"mark\" only says so: no native required, and the app does the checking. Either way the label, with showLabel, has the asterisk.",
                    },
                    {
                        name: "onchange",
                        type: "(value: string | string[] | undefined) => void",
                        required: false,
                        description: "Called with the new value when a person changes it.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Radio group",
                        description: "Choose one; with type checkbox, several. For a list of rows with a legend and an error use CheckboxGroup",
                        code: `<ChipGroup label="Plan" type="radio" name="plan" bind:value>
  <Chip value="basic">Basic</Chip>
  <Chip value="pro">Pro</Chip>
</ChipGroup>`,
                    },
                    {
                        title: "One choice, or none",
                        description: "With clearable a press on the chosen chip clears it, as a filter does. The chips are checkboxes, of which one at most is ticked, and value is a string or undefined. A screen reader does not say that one at most can be ticked, so hint does",
                        code: `<ChipGroup label="Distance" hint="Choose one at most" type="radio" clearable name="distance" bind:value={distance}>
  <Chip value="1">1 km</Chip>
  <Chip value="5">5 km</Chip>
</ChipGroup>`,
                    },
                    {
                        title: "One row of link chips",
                        description: "Scrolls sideways, the chosen one in view",
                        code: `<ChipGroup label="Filter" layout="row">
  <Chip href="/pubs?f=all">All</Chip>
  <Chip href="/pubs?f=open" selected>Open</Chip>
</ChipGroup>`,
                    },
                ],
            },
            {
                name: "FormField",
                category: "molecules",
                description:
                    "Accessible field wrapper: label, description, error, and a control snippet for the input.",
                props: [
                    {
                        name: "requiredLabel",
                        type: "string",
                        required: false,
                        defaultValue: "(required)",
                        description:
                            "Read by a screen reader after the label of a required field, where the asterisk is only seen. Replace it to translate.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Visible label",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description: "Validation message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "control",
                        type: "Snippet",
                        required: true,
                        defaultValue: "",
                        description: "Render prop for the control with id/aria props",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Form field",
                        description: "Compose with Input or Select",
                        code: `<FormField label="Email" error={err}>
  {#snippet control(props)}
    <Input {...props} bind:value />
  {/snippet}
</FormField>`,
                    },
                ],
            },
            {
                name: "Header",
                category: "molecules",
                description:
                    "Documentation-style page header: title, description, category badge, and variant chips.",
                props: [
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Page title",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Lead paragraph",
                    },
                    {
                        name: "category",
                        type: "string",
                        required: true,
                        defaultValue: "atoms",
                        description: "atoms | molecules | organisms",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Header",
                        description: "Use at the top of component docs",
                        code: '<Header title="Button" description="…" category="atoms" />',
                    },
                ],
            },
            {
                name: "SegmentedControl",
                category: "molecules",
                description:
                    "Two to six choices in one row, such as List and Month; a radio group, so one is selected and the arrow keys move between them.",
                props: [
                    {
                        name: "options",
                        type: "SegmentedControlOption[]",
                        required: true,
                        description:
                            "Two to six choices, each with a value, a label and optionally an icon, a lang for a label in another language, and disabled.",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        description:
                            "Selected value. Bindable. Undefined for no selection.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Accessible name of the group. Not shown.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name of the group, the same as label.",
                    },
                    {
                        name: "aria-labelledby",
                        type: "string",
                        required: false,
                        description:
                            "Id of a visible element that names the group, in place of label.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Height, on the scale Input and Button use. At least 44px on a touch screen. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "fullWidth",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Equal-width segments that fill the container, for a form or a card. Off: each segment is as wide as its label; use it beside other items in a flex row or toolbar, where on takes the whole row. Either way the control keeps one row, 3.5rem a segment at the least, and folds into rows only in a container narrower than that, as with zoomed text.",
                    },
                    {
                        name: "wrapLabels",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "false keeps each label on one line, for a number and its unit such as 30 min. A segment is then at least as wide as its label, and the segments that do not fit go to a row below. Only a label wider than the whole control still wraps.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Name the value is submitted under in a form. Without a name the control is not part of the form around it: it submits nothing and a form reset leaves it alone.",
                    },
                    {
                        name: "tone",
                        type: "'neutral' | 'primary' | 'text'",
                        required: false,
                        defaultValue: "neutral",
                        description:
                            "Look of the selected segment. neutral: a card-coloured thumb with the headline colour on a tinted track. primary: the solid brand fill, as in 8.1. text: no track or thumb; the chosen label in the headline colour with a sliding underline, 44px faces. --zabi-segment-thumb-edge (default 1px) sets the neutral thumb's edge width; --zabi-segment-underline (default 2px) the text underline.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Disables every segment.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the control, read out with the group (aria-describedby). With a hint or an error the control and the text share a wrapper; class and other attributes stay on the control.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error under the control, announced as an alert. It marks the group aria-invalid and is tied to it with aria-describedby. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "One of the segments has to be chosen. The group says so (aria-required); with a name the radios are required too, so the form does not submit without a choice. \"mark\" only says so: no native required, and the app does the checking. No asterisk is drawn either way: the control has no label that is shown, so mark the text you put beside it.",
                    },
                    {
                        name: "onchange",
                        type: "(value: string) => void",
                        required: false,
                        description:
                            "Called with the new value when the user picks another segment.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                    "fullWidth",
                    "primary",
                    "disabled",
                ],
                examples: [
                    {
                        title: "View switch",
                        description:
                            "Two segments bound to a value; pressing the selected one again changes nothing",
                        code: `<SegmentedControl
    label="View"
    options={[
        { value: "list", label: "List" },
        { value: "month", label: "Month" },
    ]}
    bind:value={view}
/>`,
                    },
                    {
                        title: "Answer",
                        description:
                            "Starts with nothing selected, is named by the visible question and submits with a form",
                        code: `<p id="answer-label">Are you coming on Thursday?</p>
<SegmentedControl
    aria-labelledby="answer-label"
    name="answer"
    options={[
        { value: "going", label: "Going" },
        { value: "maybe", label: "Maybe" },
        { value: "no", label: "Can't" },
    ]}
    bind:value={answer}
/>`,
                    },
                    {
                        title: "Four options",
                        description:
                            "Four segments still share one row on a phone; an icon sits before its label",
                        code: `<SegmentedControl
    label="Period"
    options={[
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
        { value: "year", label: "This year" },
    ]}
    bind:value={period}
/>
<SegmentedControl
    label="View"
    options={[
        { value: "list", label: "List", icon: List },
        { value: "month", label: "Month", icon: CalendarDays },
    ]}
    bind:value={view}
/>`,
                    },
                    {
                        title: "Sizes",
                        description:
                            "32, 40 and 48px tall, as Input and Button; never under 44px on a touch screen",
                        code: `<SegmentedControl label="Small" size="sm" options={views} bind:value={small} />
<SegmentedControl label="Medium" options={views} bind:value={medium} />
<SegmentedControl label="Large" size="lg" options={views} bind:value={large} />`,
                    },
                    {
                        title: "Content width",
                        description:
                            "Segments as wide as their labels, one disabled option, and a disabled control",
                        code: `<SegmentedControl label="View" fullWidth={false} options={views} bind:value={view} />
<SegmentedControl
    label="Plan"
    options={[
        { value: "free", label: "Free" },
        { value: "team", label: "Team" },
        { value: "enterprise", label: "Enterprise", disabled: true },
    ]}
    bind:value={plan}
/>
<SegmentedControl label="View" options={views} value="month" disabled />`,
                    },
                    {
                        title: "In a toolbar",
                        description:
                            "Beside a heading in a flex row: fullWidth={false}, and a row that wraps so the control gets a line of its own where both do not fit",
                        code: `<div class="flex flex-wrap items-center justify-between gap-3">
    <h3>Bookings</h3>
    <SegmentedControl label="Period" fullWidth={false} options={periods} bind:value={period} />
</div>`,
                    },
                    {
                        title: "Labels on one line",
                        description:
                            "wrapLabels={false} for short labels that should not break, such as a number and its unit: where they do not all fit, the last ones go to a row below",
                        code: `<SegmentedControl
    label="Length"
    wrapLabels={false}
    options={[
        { value: "5", label: "5 min" },
        { value: "10", label: "10 min" },
        { value: "15", label: "15 min" },
        { value: "30", label: "30 min" },
        { value: "60", label: "60 min" },
    ]}
    bind:value={minutes}
/>`,
                    },
                ],
            },
            {
                name: "Combobox",
                category: "molecules",
                description:
                    "A text field that suggests matches from a search you provide; free text stays as typed, and an option is chosen with the arrow keys and Enter or a press.",
                props: [
                    {
                        name: "search",
                        type: "(query: string, signal: AbortSignal) => T[] | Promise<T[]>",
                        required: true,
                        description:
                            "Looks up suggestions for the text. Called debounce ms after the last key, once the text has minLength characters. The signal is aborted when a newer search starts or the field closes; an older answer is dropped either way. A rejected promise shows the empty state.",
                    },
                    {
                        name: "value",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The text in the field. Bindable. Free text is allowed: it stays as typed when nothing is chosen.",
                    },
                    {
                        name: "selected",
                        type: "T | null",
                        required: false,
                        defaultValue: "null",
                        description:
                            "The chosen suggestion. Bindable. Null again once the text is edited.",
                    },
                    {
                        name: "onselect",
                        type: "(item: T) => void",
                        required: false,
                        description:
                            "Called with the suggestion the user chooses.",
                    },
                    {
                        name: "oninput",
                        type: "(text: string) => void",
                        required: false,
                        description:
                            "Called with the new text each time the user types.",
                    },
                    {
                        name: "item",
                        type: "Snippet<[T]>",
                        required: false,
                        description:
                            "Draws the inside of one option. The default is the label, with the description under it.",
                    },
                    {
                        name: "debounce",
                        type: "number",
                        required: false,
                        defaultValue: "250",
                        description:
                            "Milliseconds to wait after the last key before searching.",
                    },
                    {
                        name: "minLength",
                        type: "number",
                        required: false,
                        defaultValue: "1",
                        description:
                            "Fewest characters that start a search.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Label above the field. Also names the list.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Placeholder text.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        description:
                            "Id of the input. Generated when omitted; the list and options derive their ids from it.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        description:
                            "Name the text is submitted under in a form.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Disables the field.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description: "Marks the field as required. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name of the field when there is no visible label.",
                    },
                    {
                        name: "aria-describedby",
                        type: "string | null",
                        required: false,
                        description:
                            "Id of an element that describes the field, in addition to the hint, message and error.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description: "Height, as Input. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'success' | 'warning' | 'error' | 'info'",
                        required: false,
                        defaultValue: "default",
                        description: "Semantic state of the field, as Input.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Message under the field, in the variant colour.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Help text under the field.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Error text under the field. Sets the error state. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "strings",
                        type: "Partial<ComboboxStrings>",
                        required: false,
                        description:
                            "Every word the component says by itself: loading, empty and results(count). Set once for the app with ZabiStringsProvider under the key combobox.",
                    },
                    {
                        name: "topLayer",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The list opens in the browser's top layer, above any transformed, animated or clipping ancestor. False keeps it in the page's flow.",
                    },
                ],
                variants: ["sm", "md", "lg", "error", "disabled"],
                examples: [
                    {
                        title: "Place search",
                        description:
                            "An async search with a short delay, so the searching and no-matches rows show; pick with the arrow keys and Enter",
                        code: `<script lang="ts">
    import { Combobox, type ComboboxItem } from "zabi-components";

    let place = $state("");
    let chosen = $state<ComboboxItem | null>(null);

    async function search(query: string, signal: AbortSignal) {
        const response = await fetch(\`/api/places?q=\${encodeURIComponent(query)}\`, { signal });
        return (await response.json()) as ComboboxItem[];
    }
</script>

<Combobox
    label="Place"
    placeholder="Search a city"
    {search}
    bind:value={place}
    bind:selected={chosen}
/>`,
                    },
                    {
                        title: "Swedish strings",
                        description:
                            "The loading, empty and result-count words in another language",
                        code: `<Combobox
    label="Ort"
    placeholder="Sök ort"
    {search}
    strings={{
        loading: "Söker…",
        empty: "Inga träffar",
        results: (count) => (count === 1 ? "1 träff" : \`\${count} träffar\`),
    }}
/>`,
                    },
                ],
            },
            {
                name: "MultiSelect",
                category: "molecules",
                description:
                    "Choose several options from a list with a search field; chosen options are removable chips, and each value is submitted under one name.",
                props: [
                    {
                        name: "options",
                        type: "MultiSelectOption[]",
                        required: true,
                        description:
                            "The choices: { value, label, disabled? }. A chosen option that is disabled can still be taken off.",
                    },
                    {
                        name: "value",
                        type: "string[]",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "The values of the chosen options, in the order they were chosen. Supports bind:value; there is no fallback on the bindable prop, the empty list is applied inside.",
                    },
                    {
                        name: "name",
                        type: "string",
                        required: false,
                        description:
                            "Name each chosen value is submitted under: one entry per value, so a form sends name=a&name=b.",
                    },
                    {
                        name: "form",
                        type: "string",
                        required: false,
                        description:
                            "Id of the form the field belongs to, when it is not inside it.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "\"\"",
                        description:
                            "Label of the field; it is also the accessible name of the list.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The label is still the field's name but is not drawn.",
                    },
                    {
                        name: "placeholder",
                        type: "string",
                        required: false,
                        defaultValue: "\"\"",
                        description:
                            "Shown in the text field while nothing is chosen.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "At least one choice is needed to send the form. The browser holds the form back and the field says so in strings.required. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Cannot be used and is not submitted.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the choice without letting it be changed; it is still submitted.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        description:
                            "The most options that can be chosen. Choosing one more is refused and says so (strings.maxReached); taking one off is always possible.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "\"md\"",
                        description:
                            "Height of the field, on the scale of Input and Select; 44px tall on a coarse pointer at sm and md. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "variant",
                        type: "'default' | 'success' | 'warning' | 'error'",
                        required: false,
                        defaultValue: "\"default\"",
                        description:
                            "Colour of the edge and the message.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: "\"\"",
                        description:
                            "Message under the field, in the variant colour.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: "\"\"",
                        description:
                            "Help text under the field.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: "\"\"",
                        description:
                            "Error text under the field. Sets the error state. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "onchange",
                        type: "(value: string[]) => void",
                        required: false,
                        description:
                            "After a person changed the choice, with the values now chosen. Not for a change the app makes to value, nor for a form reset.",
                    },
                    {
                        name: "strings",
                        type: "Partial<MultiSelectStrings>",
                        required: false,
                        description:
                            "Every word the component says by itself: selected(count), chosen(label, summary), removed(label, summary), results(count), noResults, remove(label), chosenLabel, required and maxReached(max). Set once for the app with ZabiStringsProvider under the key multiSelect.",
                    },
                    {
                        name: "topLayer",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The list opens in the browser's top layer, above any transformed, animated or clipping ancestor. False keeps it in the page's flow.",
                    },
                ],
                variants: ["sm", "md", "lg", "error", "disabled"],
                examples: [
                    {
                        title: "Cities",
                        description:
                            "Type to filter, Enter or Space to choose, Backspace in the empty field to take off the last one",
                        code: `<script lang="ts">
    import { MultiSelect } from "zabi-components";

    const options = [
        { value: "stockholm", label: "Stockholm" },
        { value: "goteborg", label: "Göteborg" },
        { value: "malmo", label: "Malmö" },
    ];
    let cities = $state<string[]>(["stockholm"]);
</script>

<MultiSelect label="Cities" name="city" placeholder="Search cities" {options} bind:value={cities} />`,
                    },
                    {
                        title: "At most three, required",
                        description:
                            "A form with no choice is held back; a fourth choice is refused with a message",
                        code: `<form>
    <MultiSelect label="Cities" name="city" {options} max={3} required />
    <button type="submit">Send</button>
</form>`,
                    },
                    {
                        title: "Swedish strings",
                        description: "The count, no-results, remove and message words in another language",
                        code: `<MultiSelect
    label="Orter"
    {options}
    strings={{
        selected: (count) => (count === 0 ? "Inget valt" : count === 1 ? "1 vald" : \`\${count} valda\`),
        chosen: (label, summary) => \`\${label} vald, \${summary}\`,
        removed: (label, summary) => \`\${label} borttagen, \${summary}\`,
        results: (count) => (count === 1 ? "1 träff" : \`\${count} träffar\`),
        noResults: "Inga träffar",
        remove: (label) => \`Ta bort \${label}\`,
        required: "Välj minst ett alternativ.",
        maxReached: (max) => \`Maximalt antal nått: du kan välja högst \${max}.\`,
    }}
/>`,
                    },
                ],
            },
            {
                name: "EmptyState",
                category: "molecules",
                description:
                    "Centered empty state with title, description, and optional action/media snippets.",
                props: [
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Heading",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Supporting copy",
                    },
                    {
                        name: "headingLevel",
                        type: "1 | 2 | 3 | 4 | 5 | 6",
                        required: false,
                        defaultValue: "2",
                        description: "Heading element of the title",
                    },
                    {
                        name: "size",
                        type: '"default" | "compact"',
                        required: false,
                        defaultValue: '"default"',
                        description:
                            "compact tightens padding and the title, for use inside a card, and is a plain div where the default is a named region",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Empty state",
                        description: "Zero-results or onboarding",
                        code: '<EmptyState title="No projects" description="Create one to get started." />',
                    },
                    {
                        title: "Compact, inside a card",
                        description: "Tighter spacing and a heading level that fits the card",
                        code: '<EmptyState size="compact" headingLevel={3} title="No comments" description="Comments will show up here." />',
                    },
                ],
            },
            {
                name: "Page",
                category: "molecules",
                description:
                    "Vertical stack for doc-style pages; set the reading width via class (max-w-4xl). Keeps clear of a phone's notch and home indicator.",
                props: [
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes — include max-w-* here; Page does not set a default width. Padding of your own on a side replaces the safe-area padding there: write it as max(), for example pl-[max(1rem,env(safe-area-inset-left))], or put it on a child.",
                    },
                    {
                        name: "safeArea",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Pads the left, right and bottom by the safe-area insets, which are zero on a screen without them and until the page sets viewport-fit=cover. Inside an AppShell the page adds nothing, because the shell has done it. Set it to false when your own layout already keeps clear.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Page",
                        description:
                            'Wrap main doc content. For the safe areas to have a size, the app\'s viewport meta tag needs viewport-fit=cover: content="width=device-width, initial-scale=1, viewport-fit=cover"',
                        code: '<Page class="max-w-4xl">…</Page>',
                    },
                ],
            },
            {
                name: "Section",
                category: "molecules",
                description:
                    "Section with optional title, background, padding, and max-width for marketing layouts.",
                props: [
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Section heading",
                    },
                    {
                        name: "background",
                        type: "string",
                        required: false,
                        defaultValue: "default",
                        description: "default | muted | accent | transparent",
                    },
                    {
                        name: "padding",
                        type: "string",
                        required: false,
                        defaultValue: "lg",
                        description: "none (no vertical padding) | flush (no vertical or horizontal padding) | sm | md | lg | xl",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Section",
                        description: "Landing page band",
                        code: '<Section title="Features" background="muted">…</Section>',
                    },
                ],
            },
            {
                name: "NavigationMenuList",
                category: "molecules",
                description:
                    "The row of links and triggers, a plain list; use it inside NavigationMenu with items and triggers.",
                props: [
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes on the <ul>, merged last so they win",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "NavigationMenuList",
                        description: "Compound NavigationMenu API",
                        code: "<NavigationMenuList>…</NavigationMenuList>",
                    },
                ],
            },
            {
                name: "NavigationMenuItem",
                category: "molecules",
                description: "Wraps a trigger and optional dropdown content for one top-level nav item.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Stable id for open state",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "NavigationMenuItem",
                        description: "Child of NavigationMenuList",
                        code: '<NavigationMenuItem value="docs">…</NavigationMenuItem>',
                    },
                ],
            },
            {
                name: "NavigationMenuTrigger",
                category: "molecules",
                description:
                    "Button that toggles the matching NavigationMenuContent.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Matches parent item value",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "NavigationMenuTrigger",
                        description: "Opens the panel for this item",
                        code: '<NavigationMenuTrigger value="docs">Docs</NavigationMenuTrigger>',
                    },
                ],
            },
            {
                name: "NavigationMenuContent",
                category: "molecules",
                description: "Dropdown panel for a menu item; contains links or custom content.",
                props: [
                    {
                        name: "value",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Matches NavigationMenuItem value",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "NavigationMenuContent",
                        description: "Panel body",
                        code: '<NavigationMenuContent value="docs">…</NavigationMenuContent>',
                    },
                ],
            },
            {
                name: "NavigationMenuLink",
                category: "molecules",
                description: "Link styled for inside navigation menu content.",
                props: [
                    {
                        name: "href",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Destination URL",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "NavigationMenuLink",
                        description: "In-content navigation link",
                        code: '<NavigationMenuLink href="/guide">Guide</NavigationMenuLink>',
                    },
                ],
            },
            {
                name: "SidebarBrandHeader",
                category: "molecules",
                description:
                    "Brand row for sidebars: logo, wordmark, or collapsed monogram.",
                props: [
                    {
                        name: "strings",
                        type: "Partial<SidebarBrandHeaderStrings>",
                        required: false,
                        description:
                            "brandAlt: the logo's alt text when neither logoAlt nor brandName is given.",
                    },
                    {
                        name: "brandName",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Product name",
                    },
                    {
                        name: "logoSrc",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Logo image URL",
                    },
                    {
                        name: "collapsed",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Icon/monogram mode",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Sidebar brand",
                        description: "Top of SidebarNavigation",
                        code: '<SidebarBrandHeader brandName="Zabi" />',
                    },
                ],
            },
            {
                name: "SidebarFooter",
                category: "molecules",
                description:
                    "Sidebar footer with profile chip, theme toggle, and logout; wires optional account panel.",
                props: [
                    {
                        name: "strings",
                        type: "Partial<SidebarFooterStrings>",
                        required: false,
                        description:
                            "The footer's accessible name and the profile button's: accountAndSettings, openAccountPanel, openAccountPanelFor(name).",
                    },
                    {
                        name: "profileName",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Display name",
                    },
                    {
                        name: "collapsed",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Compact layout",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Sidebar footer",
                        description: "Bottom utilities on a rail",
                        code: "<SidebarFooter />",
                    },
                ],
            },
            {
                name: "SidebarNavSection",
                category: "molecules",
                description:
                    "Grouped list section with optional heading and required list aria-label.",
                props: [
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Section heading",
                    },
                    {
                        name: "listAriaLabel",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Accessible name for the <ul>",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Sidebar section",
                        description: "Group primary nav links",
                        code: '<SidebarNavSection title="Workspace" listAriaLabel="Workspace">…</SidebarNavSection>',
                    },
                ],
            },
            {
                name: "ComponentDemo",
                category: "molecules",
                description:
                    "Doc helper: Card with title, preview/code toggle, and syntax-highlighted snippet.",
                props: [
                    {
                        name: "strings",
                        type: "Partial<ComponentDemoStrings>",
                        required: false,
                        description:
                            "The words of the switch between the preview and the code: preview, code, showPreview, showCode.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Example title",
                    },
                    {
                        name: "code",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        description: "Source shown in code view",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Component demo",
                        description: "Used throughout this docs site",
                        code: "<ComponentDemo title=\"…\" code=\"…\">preview</ComponentDemo>",
                    },
                ],
            },
            {
                name: "SortableList",
                category: "molecules",
                description:
                    "Reorderable list with a drag handle, arrow-key and button reordering, and a live announcement of each move.",
                props: [
                    {
                        name: "items",
                        type: "T[]",
                        required: true,
                        description:
                            "The items, in order. Bindable.",
                    },
                    {
                        name: "getKey",
                        type: "(item: T) => string | number",
                        required: true,
                        description:
                            "Stable identity of an item. Rows are keyed by it.",
                    },
                    {
                        name: "getLabel",
                        type: "(item: T) => string",
                        required: true,
                        description:
                            "Name of an item, used in the button names and the announcements.",
                    },
                    {
                        name: "item",
                        type: "Snippet<[T, SortableListRow]>",
                        required: true,
                        description:
                            "Content of one row. The second argument carries index, dragging, disabled, busy, held (true on every row while any move waits; pass it to a button of your own as unavailable), moveTo(index), and the handle and moveButtons snippets.",
                    },
                    {
                        name: "onreorder",
                        type: "(detail: { item: T; from: number; to: number; items: T[] }) => unknown",
                        required: false,
                        description:
                            "Runs once per move, after items has the new order. Return false, or a promise that resolves to false or rejects, to refuse the move: the previous order comes back and the refusal is announced. While a promise is pending the row is busy and the list takes no other move.",
                    },
                    {
                        name: "controls",
                        type: "'auto' | 'manual'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "auto lays out handle, content and move buttons in a row. manual renders only your snippet, which places row.handle and row.moveButtons itself. Put them beside a header toggle, never inside another button or link. Their clicks do not bubble, so a clickable header around them is not toggled.",
                    },
                    {
                        name: "showMoveButtons",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Shows the move up and move down buttons when controls is auto. A second tap at the same spot within half a second is ignored: the neighbour's button is there after a move, and it would undo the move.",
                    },
                    {
                        name: "controlSize",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "sm",
                        description:
                            "Size of the handle and the move buttons, on the scale of Button and IconButton: 32, 40 and 48px. On a touch screen sm and md are 44px. On the narrowest screens with large text, md and lg leave no room for the row's content.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Disables every handle and move button. Focus on one of them is lost: use unavailable for a moment.",
                    },
                    {
                        name: "unavailable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Holds the whole list for a moment, for example while the app saves. No move starts and every row is held, but the handles and move buttons keep focus and stay Tab stops, as aria-disabled. A drag under way is cancelled. The list does this by itself while the promise of onreorder runs. disabled wins over it.",
                    },
                    {
                        name: "isItemDisabled",
                        type: "(item: T) => boolean",
                        required: false,
                        description:
                            "Disables one item's own controls. Other items can still move past it.",
                    },
                    {
                        name: "strings",
                        type: "Partial<SortableListStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: handleLabel, handleDescription, moveUp, moveDown, moved, refused, cancelled, atStart and atEnd.",
                    },
                    {
                        name: "listClass",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the ul, for example a different gap.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name of the list. Use this or aria-labelledby.",
                    },
                    {
                        name: "aria-labelledby",
                        type: "string",
                        required: false,
                        description:
                            "Id of the element that names the list.",
                    },
                ],
                variants: [
                    "auto",
                    "manual",
                    "disabled",
                ],
                examples: [
                    {
                        title: "Basic list",
                        description:
                            "Drag the handle, press the arrow keys on it, or use the move buttons",
                        code: `<script lang="ts">
    import { SortableList } from "zabi-components";

    let steps = $state([
        { id: "details", title: "Your details" },
        { id: "plan", title: "Choose a plan" },
        { id: "payment", title: "Payment" },
    ]);
</script>

<SortableList
    bind:items={steps}
    getKey={(step) => step.id}
    getLabel={(step) => step.title}
    aria-label="Checkout steps"
>
    {#snippet item(step, row)}
        <div class="rounded-control border border-border bg-surface-raised px-3 py-1 text-sm">
            {row.index + 1}. {step.title}
        </div>
    {/snippet}
</SortableList>`,
                    },
                    {
                        title: "Cards with the handle in the header",
                        description:
                            "Manual controls, a disabled item, and the reorder callback",
                        code: `<SortableList
    bind:items={sections}
    getKey={(section) => section.id}
    getLabel={(section) => section.title}
    isItemDisabled={(section) => section.locked}
    onreorder={({ item, from, to }) => save(item.id, from, to)}
    controls="manual"
    listClass="gap-3"
    aria-label="Page sections"
>
    {#snippet item(section, row)}
        <Card fullWidth={true}>
            <div class="flex items-center gap-2">
                {@render row.handle()}
                <p class="flex-1 text-sm font-medium">{section.title}</p>
                {@render row.moveButtons()}
            </div>
            <p class="mt-2 text-sm text-description">{section.summary}</p>
        </Card>
    {/snippet}
</SortableList>`,
                    },
                    {
                        title: "An order the server decides",
                        description:
                            "The move waits for an answer and goes back when it is refused. A button in the row moves it to the first place",
                        code: `<script lang="ts">
    import { Button, SortableList } from "zabi-components";

    let songs = $state([
        { id: "one", title: "Morning train" },
        { id: "two", title: "Paper boats" },
        { id: "three", title: "Long way home" },
    ]);

    async function saveOrder(ids: string[]) {
        const response = await fetch("/api/queue", {
            method: "PUT",
            body: JSON.stringify(ids),
        });
        return response.ok;
    }
</script>

<SortableList
    bind:items={songs}
    getKey={(song) => song.id}
    getLabel={(song) => song.title}
    onreorder={({ items }) => saveOrder(items.map((song) => song.id))}
    aria-label="Queue"
>
    {#snippet item(song, row)}
        <div class="flex flex-wrap items-center gap-x-2">
            <span class="grow py-1 text-sm">{song.title}</span>
            {#if row.busy}<span class="text-sm text-description">Saving</span>{/if}
            <Button
                size="sm"
                variant="ghost"
                disabled={row.index === 0} unavailable={row.held}
                aria-label="Move {song.title} to first"
                onclick={() => row.moveTo(0)}
            >
                To first
            </Button>
        </div>
    {/snippet}
</SortableList>`,
                    },
                    {
                        title: "Held while the app saves",
                        description:
                            "The app saves the whole order at once. unavailable holds the list meanwhile, and focus stays where it is",
                        code: `<script lang="ts">
    import { Button, SortableList } from "zabi-components";

    let chapters = $state([
        { id: "one", title: "The harbour" },
        { id: "two", title: "A letter" },
        { id: "three", title: "Going home" },
    ]);
    let saving = $state(false);

    async function save() {
        saving = true;
        try {
            await fetch("/api/chapters", {
                method: "PUT",
                body: JSON.stringify(chapters.map((chapter) => chapter.id)),
            });
        } finally {
            saving = false;
        }
    }
</script>

<SortableList
    bind:items={chapters}
    getKey={(chapter) => chapter.id}
    getLabel={(chapter) => chapter.title}
    unavailable={saving}
    aria-label="Chapters"
>
    {#snippet item(chapter)}
        <div class="rounded-control border border-border bg-surface-raised px-3 py-1 text-sm">
            {chapter.title}
        </div>
    {/snippet}
</SortableList>
<Button text="Save order" loading={saving} onclick={save} />`,
                    },
                ],
            },
            {
                name: "SwipeableListItem",
                category: "molecules",
                description:
                    "A row with one or two actions behind its end, shown by a swipe on a touch screen or by the row's own button.",
                props: [
                    {
                        name: "actions",
                        type: "{ id: string; label: string; icon?: Component; tone?: 'default' | 'danger'; onselect: () => void }[]",
                        required: true,
                        description:
                            "One or two actions, at the inline end of the row. Each is a button with its label as text; the icon is drawn above it. A press runs onselect and closes the row. A swipe only shows the actions: none runs by swiping.",
                    },
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Whether the actions are shown. Bindable. In a list (ul, ol, List) opening one row closes the others.",
                    },
                    {
                        name: "onopenchange",
                        type: "(open: boolean) => void",
                        required: false,
                        description: "Runs when the row opens or closes, by whatever means.",
                    },
                    {
                        name: "showMoreButton",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The button at the end of the row that opens the actions without a swipe: 40px, 44px on a touch screen. Without it the swipe is the only way the component offers, and the app has to give another route to the same actions (WCAG 2.5.1, 2.5.7).",
                    },
                    {
                        name: "strings",
                        type: "Partial<SwipeableListItemStrings>",
                        required: false,
                        description:
                            "The words the row says by itself: actions, the name of the button and of the group of actions. Default \"Actions\".",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes on the row. Other attributes are passed to it too.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description:
                            "The row's content. The component is not a list item: put it inside your own li or ListItem.",
                    },
                ],
                variants: ["open", "showMoreButton"],
                examples: [
                    {
                        title: "Drafts with Archive and Delete",
                        description:
                            "Swipe a row towards the start of the line (to the left, or to the right in a right-to-left page) to show its actions; a vertical move scrolls the list as usual. The button at the end of the row opens the same actions for a mouse and a keyboard and moves focus to the first one; Escape or a press elsewhere closes the row and focus goes back to the button. With reduced motion the row does not follow the finger",
                        code: `<ul>
    {#each drafts as draft (draft.id)}
        <li>
            <SwipeableListItem
                actions={[
                    { id: "archive", label: "Archive", icon: Archive, onselect: () => archive(draft) },
                    { id: "delete", label: "Delete", icon: Trash2, tone: "danger", onselect: () => remove(draft) },
                ]}
            >
                <div class="px-4 py-3">{draft.title}</div>
            </SwipeableListItem>
        </li>
    {/each}
</ul>`,
                    },
                ],
            },
            {
                name: "PullToRefresh",
                category: "molecules",
                description:
                    "A list that reloads when it is pulled down from its top on a touch screen, with a button that does the same.",
                props: [
                    {
                        name: "onrefresh",
                        type: "() => Promise<void> | void",
                        required: false,
                        description:
                            "Reloads the list. Return the promise: the indicator stays until it settles. A promise that rejects ends the refresh too, and nothing is announced as updated: report the failure yourself, in a toast for example.",
                    },
                    {
                        name: "refreshing",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Whether a refresh is running. Bindable: set it to show the indicator for a refresh the app started. The region is aria-busy meanwhile.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "No pull and no button.",
                    },
                    {
                        name: "threshold",
                        type: "number",
                        required: false,
                        defaultValue: "64",
                        description:
                            "How far the indicator has to come out for letting go to refresh, in px. The indicator moves half as far as the finger.",
                    },
                    {
                        name: "showButton",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "A Refresh button at the top of the region, out of sight until keyboard focus reaches it and named for a screen reader. Without it the pull is the only way the component offers, and the app has to give another (WCAG 2.5.1).",
                    },
                    {
                        name: "strings",
                        type: "Partial<PullToRefreshStrings>",
                        required: false,
                        description:
                            "The words the component says by itself: pull, release, refreshing (shown and announced), done (announced when it has finished, default \"Updated\") and refresh (the button).",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes on the region. Other attributes are passed to it too.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description: "The list.",
                    },
                ],
                variants: ["refreshing", "disabled", "showButton"],
                examples: [
                    {
                        title: "A list that reloads",
                        description:
                            "Pull the list down from its top on a touch screen and let go past the threshold. It acts only while what scrolls the list (the page, or the nearest scrolling ancestor such as the content of an AppShell) is at its top, and sets overscroll-behavior-y: contain on that so the browser's own pull-to-refresh does not fire as well. A mouse does not pull: Tab to the Refresh button. Refreshing and Updated are announced politely. With reduced motion the indicator appears without following the finger",
                        code: `<PullToRefresh onrefresh={() => loadRounds()}>
    <ul>
        {#each rounds as round (round.id)}
            <li>{round.name}</li>
        {/each}
    </ul>
</PullToRefresh>`,
                    },
                ],
            },
            {
                name: "Collapsible",
                category: "molecules",
                description:
                    "A panel with a trigger, alone or as an accordion. The built-in header is a native details and summary, so it opens without scripts.",
                props: [
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Whether the panel is shown. Bindable.",
                    },
                    {
                        name: "onopenchange",
                        type: "(open: boolean) => void",
                        required: false,
                        description:
                            "Runs when the user toggles the panel, or when a group closes it.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        description:
                            "Text of the default trigger, a full-width header with a chevron. It is a native details and summary, so it opens and closes without scripts.",
                    },
                    {
                        name: "trigger",
                        type: "Snippet<[CollapsibleTriggerProps, CollapsibleTriggerState]>",
                        required: false,
                        description:
                            "Your own header in place of the default trigger. Spread the first argument on a button; the second carries open and disabled. Needs scripts: use title for content that must open without them.",
                    },
                    {
                        name: "headingLevel",
                        type: "1 | 2 | 3 | 4 | 5 | 6",
                        required: false,
                        description:
                            "Puts a heading of that level inside the default trigger. No heading when omitted.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "The trigger cannot be activated. The panel keeps its current state, and a group does not close it.",
                    },
                    {
                        name: "unmountOnClose",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Removes the content while closed. By default it stays in the DOM, inside the closed details, so a form inside keeps its values and still submits them.",
                    },
                    {
                        name: "region",
                        type: "boolean",
                        required: false,
                        description:
                            "Makes the panel a landmark region. Defaults to true only inside a single-open CollapsibleGroup; otherwise the panel is a named group.",
                    },
                    {
                        name: "triggerClass",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes for the default trigger (a summary).",
                    },
                    {
                        name: "panelClass",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes for the panel.",
                    },
                ],
                variants: [
                    "open",
                    "disabled",
                    "trigger",
                    "unmountOnClose",
                ],
                examples: [
                    {
                        title: "Default trigger",
                        description:
                            "A title gives a full-width header button with a chevron, here inside an h3",
                        code: `<script lang="ts">
    import { Collapsible } from "zabi-components";

    let open = $state(false);
</script>

<Collapsible bind:open title="Delivery notes" headingLevel={3}>
    <p class="text-sm text-description">
        Leave parcels with the front desk. The loading bay is closed on weekends.
    </p>
</Collapsible>`,
                    },
                    {
                        title: "Your own header",
                        description:
                            "The trigger snippet puts the wiring on your button, next to the other controls of a section card",
                        code: `<Card fullWidth={true}>
    <Collapsible bind:open panelClass="pt-4">
        {#snippet trigger(props, state)}
            <div class="flex items-center gap-2">
                <h3 class="flex-1 text-sm font-medium">Billing details</h3>
                <Badge text="Draft" />
                <Button variant="outline" size="sm" text="Preview" />
                <button {...props} class="focus-ring size-8 pointer-coarse:min-h-11 pointer-coarse:min-w-11 rounded-control" aria-label="Billing details">
                    <ChevronDown size={16} aria-hidden="true" class={state.open ? "rotate-180" : ""} />
                </button>
            </div>
        {/snippet}
        <Input label="Invoice reference" placeholder="PO-2041" />
        <!-- Closing from inside the panel moves focus to the trigger. -->
        <Button size="sm" onclick={() => (open = false)}>Save and close</Button>
    </Collapsible>
</Card>`,
                    },
                    {
                        title: "Error details",
                        description:
                            "A small text trigger for the details of an error, with the content removed while closed",
                        code: `<p class="text-sm font-medium">The import stopped at row 214.</p>
<Collapsible unmountOnClose>
    {#snippet trigger(props, state)}
        <Button {...props} variant="link" size="sm">
            Details
            <ChevronDown size={16} aria-hidden="true" class={state.open ? "rotate-180" : ""} />
        </Button>
    {/snippet}
    <pre class="text-sm text-description">{error.detail}</pre>
</Collapsible>`,
                    },
                ],
            },
            {
                name: "CollapsibleGroup",
                category: "molecules",
                description:
                    "Coordinates the Collapsibles inside it as an accordion: one open at a time, or several, with arrow keys between the headers.",
                props: [
                    {
                        name: "multiple",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Lets several panels be open at once. By default opening one closes the others, except a disabled panel, which keeps its state.",
                    },
                ],
                variants: ["multiple"],
                examples: [
                    {
                        title: "Accordion",
                        description:
                            "Opening one panel closes the others, and the arrow keys move between the headers",
                        code: `<script lang="ts">
    import { Collapsible, CollapsibleGroup } from "zabi-components";
</script>

<CollapsibleGroup class="gap-1">
    {#each questions as question (question.id)}
        <Collapsible title={question.title} headingLevel={3}>
            <p class="text-sm text-description">{question.answer}</p>
        </Collapsible>
    {/each}
</CollapsibleGroup>`,
                    },
                    {
                        title: "Several open at once",
                        description:
                            "With multiple the panels are independent, and two of them start open",
                        code: `<CollapsibleGroup multiple class="gap-1">
    {#each questions as question, index (question.id)}
        <Collapsible title={question.title} headingLevel={3} open={index < 2}>
            <p class="text-sm text-description">{question.answer}</p>
        </Collapsible>
    {/each}
</CollapsibleGroup>`,
                    },
                ],
            },
            {
                name: "CommandPalette",
                category: "molecules",
                description:
                    "A dialog with a search field over a grouped list of commands: type to filter, move with the arrow keys, run with Enter. A sheet on a phone.",
                props: [
                    {
                        name: "items",
                        type: "CommandPaletteItem[]",
                        required: true,
                        description:
                            "The commands, in the order they are listed. The fields of a CommandPaletteItem: id (string, required; each command needs its own). label (string, required; the text of the command, and what the default filter searches). group (string; the heading it is listed under; commands without one come first, under no heading). keywords (string[]; other words the default filter finds it by, not shown). hint (string; a short plain text at the end of the row, such as where the command leads; it is not searched, takes at most two fifths of the row and wraps). icon (a component, as the @lucide/svelte icons are; drawn before the label at 16px, decorative). href (string; makes the command a real link; running it follows the link, and also calls onselect and closes the palette). disabled (boolean; shown, but it cannot be run and the arrow keys pass it). onselect (({ item }) => void; called when the user runs this command, before the palette's own onselect). Fields of your own are kept: onselect gets the object you gave. Arrow Down and Arrow Up move through the list, pass a disabled command and wrap at the ends; Home and End go to the first and the last command that can be run; Enter runs the active one.",
                    },
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Whether the palette is open. Bindable.",
                    },
                    {
                        name: "query",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The text in the search field. Bindable: read it to load commands for what is typed. Escape clears it and keeps the palette open; Escape with no text closes the palette. It is cleared when the palette closes.",
                    },
                    {
                        name: "filter",
                        type: "(item: T, query: string) => boolean",
                        required: false,
                        description:
                            "Decides whether a command is listed for the text in the field, which it is given as typed. The default looks for the text, without the spaces around it, as a part of the label or of a keyword, and ignores case and accents; a minor release may make it match more. Pass a function of your own for matching that has to stay as it is, and () => true when items is already the answer to query.",
                    },
                    {
                        name: "loading",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Set while commands are being loaded. The palette says so under the list, and does not say that nothing was found. While it is set no command is the active one: what is listed is the answer to an earlier text, so Enter and the arrow keys do nothing and the field has no aria-activedescendant; a press on a command still runs it. When it is cleared, the first command that can be run becomes the active one. Its live region speaks once the list has been still for half a second, so a screen reader hears that it is loading only when that lasts.",
                    },
                    {
                        name: "shortcut",
                        type: "string",
                        required: false,
                        description:
                            "A key that opens the palette from anywhere on the page and closes it again: modifiers and one key joined with +, as in mod+k. The modifiers are mod (Command on an Apple device, Control elsewhere), ctrl, meta, alt and shift, and no other name. The key is the character it types, or space; + alone or last, as in ctrl++, is the plus key. A letter or a digit is also matched by its place on the keyboard where the layout types something else there. A shortcut without Control, Command or Alt, such as /, is left alone while focus is in a text field, and none is taken while another modal overlay is open. None by default; undefined takes it away.",
                    },
                    {
                        name: "presentation",
                        type: "'auto' | 'dialog' | 'sheet'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "How it is shown, as on Modal. auto is a sheet on a touch screen narrower than 640px and the dialog everywhere else.",
                    },
                    {
                        name: "portal",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "Render it in document.body, as on Modal.",
                    },
                    {
                        name: "returnFocus",
                        type: "ReturnFocusTarget",
                        required: false,
                        description:
                            "Where focus goes when it closes, as on Modal: an element, a CSS selector, a function returning either, or false to leave focus alone. Without it focus goes back to what had it when the palette opened.",
                    },
                    {
                        name: "strings",
                        type: "Partial<CommandPaletteStrings>",
                        required: false,
                        description:
                            "Every word the palette says by itself: label (the dialog's name), searchLabel, placeholder, listLabel, empty, loading and results(count). empty and loading are plain texts, as the no-matches texts of MultiSelect and Combobox are; results is the one that is given a number. Set once for the app with ZabiStringsProvider under the key commandPalette. The close button says the common word close.",
                    },
                    {
                        name: "onselect",
                        type: "(detail: { item: T }) => void",
                        required: false,
                        description:
                            "Called with the command the user ran, after the command's own onselect. The palette then closes. A command with an href calls it too, and the link is followed.",
                    },
                    {
                        name: "onclose",
                        type: "(detail: { reason: CommandPaletteCloseReason }) => void",
                        required: false,
                        description:
                            "Called when the palette closes itself for another reason than a command: escape, backdrop, close-button, swipe (the sheet) or shortcut.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Commands and pages",
                        description:
                            "Grouped commands with icons, hints and a disabled one, pages as links, and a shortcut to open it: Control K, or Command K on an Apple device",
                        code: `<script lang="ts">
    import { Button, CommandPalette, type CommandPaletteItem } from "zabi-components";
    import FileDown from "@lucide/svelte/icons/file-down";
    import Plus from "@lucide/svelte/icons/plus";
    import UserPlus from "@lucide/svelte/icons/user-plus";

    let open = $state(false);
    let last = $state("Nothing yet.");

    const items: CommandPaletteItem[] = [
        { id: "new-trip", label: "New trip", group: "Trips", icon: Plus, keywords: ["create", "add"], hint: "Starts empty" },
        { id: "invite", label: "Invite a traveller", group: "Trips", icon: UserPlus, keywords: ["share"] },
        { id: "export", label: "Export as PDF", group: "Trips", icon: FileDown, disabled: true, hint: "No trips yet" },
        { id: "theming", label: "Theming", group: "Go to", href: "/theming" },
        { id: "accessibility", label: "Accessibility", group: "Go to", href: "/accessibility" },
        { id: "sign-out", label: "Sign out" },
    ];
</script>

<Button onclick={() => (open = true)}>Open command palette</Button>
<p>Last command: {last}</p>

<CommandPalette
    bind:open
    {items}
    shortcut="mod+k"
    onselect={({ item }) => (last = item.label)}
/>`,
                    },
                    {
                        title: "Commands that are loaded",
                        description:
                            "The app loads the list for the text typed: query is bound, loading is set while the request runs, and the filter keeps what came back",
                        code: `<script lang="ts">
    import { Button, CommandPalette, type CommandPaletteItem } from "zabi-components";

    let open = $state(false);
    let query = $state("");
    let items = $state<CommandPaletteItem[]>([]);
    let loading = $state(false);

    $effect(() => {
        if (!open) return;
        const controller = new AbortController();
        loading = true;
        fetch(\`/api/places?q=\${encodeURIComponent(query)}\`, { signal: controller.signal })
            .then((response) => response.json())
            .then((found: CommandPaletteItem[]) => {
                items = found;
                loading = false;
            })
            .catch(() => {
                // An aborted request was replaced by a newer one, and \`loading\` is that one's now.
                if (!controller.signal.aborted) loading = false;
            });
        return () => controller.abort();
    });
</script>

<Button onclick={() => (open = true)}>Find a place</Button>

<CommandPalette
    bind:open
    bind:query
    {items}
    {loading}
    filter={() => true}
    strings={{
        label: "Find a place",
        searchLabel: "Search places",
        placeholder: "Search places…",
        listLabel: "Places",
        empty: "No places found",
        loading: "Loading places…",
        results: (count) => (count === 1 ? "1 place" : \`\${count} places\`),
    }}
    onselect={({ item }) => goToPlace(item.id)}
/>`,
                    },
                    {
                        title: "Swedish strings",
                        description:
                            "Every word the palette says, in another language, given once with ZabiStringsProvider: its own words under commandPalette, and the close button's under common. The palette is drawn in document.body, so it takes lang itself",
                        code: `<ZabiStringsProvider
    strings={{
        common: { close: "Stäng" },
        commandPalette: {
            label: "Kommandon",
            searchLabel: "Sök kommando",
            placeholder: "Sök kommando…",
            listLabel: "Kommandon",
            empty: "Inga kommandon hittades",
            loading: "Hämtar kommandon…",
            results: (count) => (count === 1 ? "1 kommando" : \`\${count} kommandon\`),
        },
    }}
>
    <CommandPalette bind:open {items} lang="sv" />
</ZabiStringsProvider>`,
                    },
                ],
            },
            {
                name: "ConfirmDialog",
                category: "molecules",
                description:
                    "A modal that asks before an action, with danger, warning and info variants and a loading state that blocks closing.",
                props: [
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Whether the dialog is shown. Bindable.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        description:
                            "The question, as the dialog's heading and accessible name.",
                    },
                    {
                        name: "titleContent",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn in place of the title text, for markup of your own such as a name in bdi translate=no. Give title too.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        description:
                            "What will happen. It is the dialog's accessible description. Use children for richer content below it.",
                    },
                    {
                        name: "messageContent",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn in place of the message text, as titleContent is for the title.",
                    },
                    {
                        name: "variant",
                        type: "'danger' | 'warning' | 'info'",
                        required: false,
                        defaultValue: "info",
                        description:
                            "danger makes the confirm button the danger button. Each variant has its own icon.",
                    },
                    {
                        name: "confirmLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Confirm",
                        description: "Text of the confirm button. Name the action.",
                    },
                    {
                        name: "cancelLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Cancel",
                        description: "Text of the cancel button.",
                    },
                    {
                        name: "cancelVariant",
                        type: "ButtonVariant",
                        required: false,
                        defaultValue: "outline",
                        description:
                            "The cancel button's Button variant: tonal, secondary, ghost or text for an app that has no outline button. Cancel stays the first control and keeps the initial focus.",
                    },
                    {
                        name: "confirmVariant",
                        type: "ButtonVariant",
                        required: false,
                        description:
                            "The confirm button's Button variant, for a question where staying is the prominent choice. Without it, danger when variant is danger, else primary.",
                    },
                    {
                        name: "onconfirm",
                        type: "() => void | boolean | Promise<void | boolean>",
                        required: false,
                        description:
                            "Runs on confirm. The dialog then closes, unless this returns or resolves to false, throws or rejects. A promise shows the loading state until it settles.",
                    },
                    {
                        name: "oncancel",
                        type: "(detail: { reason: 'cancel-button' | 'escape' | 'backdrop' | 'close-button' }) => void",
                        required: false,
                        description:
                            "Runs when the user backs out, with how they did it.",
                    },
                    {
                        name: "onerror",
                        type: "(error: unknown) => void",
                        required: false,
                        description:
                            "Runs when the promise from onconfirm rejects; the dialog stays open. Without it the error goes to the global error handler.",
                    },
                    {
                        name: "loading",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the confirm button's loading state, disables cancel and blocks Escape and the backdrop. Set by the dialog itself while a promise is pending.",
                    },
                    {
                        name: "loadingLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Working…",
                        description:
                            "Announced to assistive technology once when loading starts. It is not shown; the spinner is the visual.",
                    },
                    {
                        name: "portal",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Renders in document.body so a transformed or clipped ancestor cannot trap the dialog. Pass false to render in place. The theme class belongs on html or body; set lower, it does not reach a portalled dialog.",
                    },
                    {
                        name: "returnFocus",
                        type: "HTMLElement | string | (() => HTMLElement | string | false | null | undefined) | false | null",
                        required: false,
                        description:
                            "Where focus goes when the dialog closes, instead of back to what opened it: an element, a CSS selector, or a function returning either, called as it closes, once the page has been updated, so a row that was just added can be found. false leaves focus alone, for you to place. A target that is missing, hidden, disabled or inert falls back to the opener, then to the element with the opener's id, then to the nearest ancestor of the opener that can hold focus (a region with tabindex=-1); while another modal overlay is open, focus stays inside it. The type is ReturnFocusTarget. For a confirmation that removes the row its opener was in.",
                    },
                ],
                variants: ["danger", "warning", "info", "loading"],
                examples: [
                    {
                        title: "Destructive action",
                        description:
                            "The handler returns a promise, so the dialog shows its loading state and closes when the request is done",
                        code: `<script lang="ts">
    import { Button, ConfirmDialog } from "zabi-components";

    let open = $state(false);
</script>

<Button variant="danger" onclick={() => (open = true)}>Delete project</Button>

<ConfirmDialog
    bind:open
    variant="danger"
    title="Delete this project?"
    message="The project and its files are removed for everyone. This cannot be undone."
    confirmLabel="Delete"
    onconfirm={() => api.deleteProject(project.id)}
/>`,
                    },
                    {
                        title: "Plain confirmation",
                        description:
                            "The info variant with its own labels and a line of extra content",
                        code: `<ConfirmDialog
    bind:open
    title="Publish this page?"
    message="It becomes visible to everyone with the link."
    confirmLabel="Publish"
    cancelLabel="Not now"
    onconfirm={() => publish(page)}
>
    <p class="text-description">You can unpublish it again at any time.</p>
</ConfirmDialog>`,
                    },
                    {
                        title: "A request that fails",
                        description:
                            "When the promise rejects the dialog stays open and onerror receives the error to show inside it",
                        code: `<ConfirmDialog
    bind:open
    variant="warning"
    title="Transfer ownership?"
    message="You keep access as a member, and only the new owner can undo this."
    confirmLabel="Transfer"
    onconfirm={transferOwnership}
    onerror={(error) => (failure = error.message)}
    oncancel={() => (failure = "")}
>
    {#if failure}
        <Alert variant="error" message={failure} />
    {/if}
</ConfirmDialog>`,
                    },
                    {
                        title: "Deleting the row the dialog was opened from",
                        description:
                            "The opener is gone when the dialog closes, so returnFocus names where focus goes: the next row, or the list",
                        code: `<ConfirmDialog
    bind:open={isOpen}
    variant="danger"
    title="Delete this trip?"
    confirmLabel="Delete"
    onconfirm={removeTrip}
    returnFocus={() => document.querySelector("[data-trip] a") ?? "#trips"}
/>`,
                    },
                ],
            },
            {
                name: "ConnectionStatus",
                category: "molecules",
                description:
                    "A line at the top of the screen that says the connection is lost, and for a few seconds that it is back.",
                props: [
                    {
                        name: "online",
                        type: "boolean",
                        required: false,
                        description:
                            "Whether there is a connection, as the app knows it: the state of a realtime channel, or whether the last request came through. What is given here is the whole answer, and the browser is not asked. Without it, or with undefined, the browser's own state (navigator.onLine), which knows whether there is a network and not whether it works.",
                    },
                    {
                        name: "delay",
                        type: "number",
                        required: false,
                        defaultValue: "3000",
                        description:
                            "How long the connection has to be gone before it is told, in milliseconds. A shorter drop is not told, and neither is the return from it. Time the page spends in the background does not count, and a return there is told when the page is seen again. Infinity never tells.",
                    },
                    {
                        name: "strings",
                        type: "Partial<ConnectionStatusStrings>",
                        required: false,
                        description:
                            "The two texts: lost (No connection) and restored (Connected again). Each is shown, and read out once. Set once for the app with ZabiStringsProvider under the key connectionStatus.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description:
                            "Extra classes for the line. It lies over the page and lets every press through. Below a sticky bar outside an AppShell, set --connection-status-top-offset to the bar's height without the safe area, on the line or any ancestor, in the bar's own unit: 3.5rem for h-14. While a control under the line has focus, the line is drawn below that control.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "In the root layout",
                        description:
                            "One for the whole app, and only one: two lie on each other and are both read out. It goes by the browser. The words here are Swedish; without strings they are English",
                        code: `<script lang="ts">
    import { ConnectionStatus } from "zabi-components";

    let { children } = $props();
</script>

<ConnectionStatus strings={{ lost: "Ingen anslutning", restored: "Ansluten igen" }} />
{@render children()}`,
                    },
                    {
                        title: "The app says it itself",
                        description:
                            "A realtime channel can be down while the browser has a network. The app passes the channel's state, and the line sits under a sticky bar of 3.5rem",
                        code: `<script lang="ts">
    import { Button, ConnectionStatus } from "zabi-components";

    // In an app: set by the channel when it joins, drops or fails.
    let joined = $state(true);
</script>

<header class="sticky top-0 h-14">Game 4</header>

<ConnectionStatus online={joined} style="--connection-status-top-offset: 3.5rem" />
<Button onclick={() => (joined = !joined)}>{joined ? "Drop the channel" : "Join again"}</Button>`,
                    },
                ],
            },
            {
                name: "Drawer",
                category: "molecules",
                description:
                    "A modal panel that slides in from the left or right edge, with a focus trap and the scroll lock shared with Modal and SlideUp.",
                props: [
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Whether the drawer is shown. Bindable.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        description:
                            "Heading of the drawer, and its accessible name. It wraps; with the text enlarged, a long word is hyphenated by the page's lang before it is cut. It grows with the reader's text size up to 1.3 times (31.2px); the gutters and the close button of the header stay as they are.",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        description:
                            "A line under the title. It is the dialog's accessible description.",
                    },
                    {
                        name: "side",
                        type: "'left' | 'right' | 'start' | 'end'",
                        required: false,
                        defaultValue: "right",
                        description:
                            "The edge the drawer slides in from. left and right are physical; start and end follow the writing direction.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Panel width: 20rem, 28rem or 42rem. Never wider than the screen.",
                    },
                    {
                        name: "footer",
                        type: "Snippet",
                        required: false,
                        description:
                            "Pinned to the bottom of the panel, below the scrolling content.",
                    },
                    {
                        name: "portal",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Renders in document.body so a transformed or clipped ancestor cannot trap the drawer. Pass false to render in place. The theme class belongs on html or body; set lower, it does not reach a portalled drawer.",
                    },
                    {
                        name: "dismissible",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "When false, Escape, a backdrop click and the close button do not close the drawer. Setting open yourself still does.",
                    },
                    {
                        name: "onbeforeclose",
                        type: "(detail: { reason: 'escape' | 'backdrop' | 'close-button' }) => unknown",
                        required: false,
                        description:
                            "Asked before the drawer closes itself. Return false, or a promise that resolves to false, to keep it open; anything else closes it. Not asked when you set open yourself.",
                    },
                    {
                        name: "onclose",
                        type: "(detail: { reason: 'escape' | 'backdrop' | 'close-button' }) => void",
                        required: false,
                        description:
                            "Runs when the drawer closes itself, with what the user did.",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close",
                        description: "Accessible name of the close button.",
                    },
                    {
                        name: "initialFocus",
                        type: "string",
                        required: false,
                        description:
                            "CSS selector, inside the panel, of the control that takes focus on open. Without a match the first control does: the close button. A control inside that has already taken focus when the overlay opens (a search field that focuses itself) keeps it.",
                    },
                    {
                        name: "returnFocus",
                        type: "HTMLElement | string | (() => HTMLElement | string | false | null | undefined) | false | null",
                        required: false,
                        description:
                            "Where focus goes when the drawer closes, instead of back to what opened it: an element, a CSS selector, or a function returning either, called as it closes, once the page has been updated, so a row that was just added can be found. false leaves focus alone, for you to place. A target that is missing, hidden, disabled or inert falls back to the opener, then to the element with the opener's id, then to the nearest ancestor of the opener that can hold focus (a region with tabindex=-1); while another modal overlay is open, focus stays inside it. The type is ReturnFocusTarget.",
                    },
                    {
                        name: "onkeydown",
                        type: "(event: KeyboardEvent) => void",
                        required: false,
                        description:
                            "Hears every keydown in the drawer, after the drawer has handled Escape. The Tab cycle is kept either way.",
                    },
                ],
                variants: ["left", "right", "start", "end", "sm", "md", "lg"],
                examples: [
                    {
                        title: "Project picker",
                        description:
                            "From the right edge, with the search field taking the initial focus through initialFocus",
                        code: `<script lang="ts">
    import { Button, Drawer, Input } from "zabi-components";

    let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Choose project</Button>

<Drawer
    bind:open={open}
    title="Choose a project"
    description="The page moves to the project you pick."
    initialFocus="#project-search"
    onclose={({ reason }) => console.log(reason)}
>
    <Input id="project-search" label="Search projects" bind:value={search} />
    <ProjectList {search} onpick={() => (open = false)} />
    {#snippet footer()}
        <Button variant="outline" onclick={() => (open = false)}>Cancel</Button>
    {/snippet}
</Drawer>`,
                    },
                    {
                        title: "From the start edge",
                        description:
                            "A narrow drawer on the side where reading starts: the left, or the right in a right-to-left page",
                        code: `<Drawer bind:open={open} title="Filters" side="start" size="sm">
    <Checkbox label="Published" checked />
    <Checkbox label="Drafts" />
    <Checkbox label="Archived" />
    {#snippet footer()}
        <Button onclick={() => (open = false)}>Show results</Button>
    {/snippet}
</Drawer>`,
                    },
                    {
                        title: "With other overlays",
                        description:
                            "Opened from a modal, and opening a modal of its own: Escape closes the topmost one and focus goes back a step at a time",
                        code: `<Modal bind:open={editOpen} title="Edit page" portal>
    <Button onclick={() => (pickerOpen = true)}>Move to project</Button>
</Modal>

<Drawer bind:open={pickerOpen} title="Choose a project">
    <ProjectList />
    <Button variant="outline" onclick={() => (newOpen = true)}>New project</Button>
    <Modal bind:open={newOpen} title="New project" portal>
        <Input label="Project name" />
    </Modal>
</Drawer>`,
                    },
                    {
                        title: "Text that scrolls",
                        description:
                            "With nothing to focus in the content, the scrolling area itself takes focus so the arrow keys can scroll it",
                        code: `<Drawer bind:open={open} title="Release notes" size="sm">
    {#each notes as note (note.version)}
        <h3 class="mt-4 text-sm font-medium text-headline">{note.version}</h3>
        <p class="mt-1 text-sm text-description">{note.text}</p>
    {/each}
</Drawer>`,
                    },
                    {
                        title: "Focus somewhere else on close",
                        description:
                            "returnFocus takes an element, a selector or a function; false leaves focus for you to place",
                        code: `<Drawer bind:open={isOpen} title="Narrow the results" returnFocus="#results-heading">
    …
</Drawer>`,
                    },
                ],
            },
            {
                name: "TableBulkBar",
                category: "molecules",
                description:
                    "The bar for acting on the selected rows of a Table: the count, Clear, and the buttons you give it.",
                props: [
                    { name: "count", type: "number", required: true, description: "How many rows are selected; the bar shows while it is above 0" },
                    { name: "onclear", type: "() => void", required: false, description: "Clear was pressed: empty the selection" },
                    { name: "actions", type: "Snippet", required: false, description: "The action buttons, placed before Clear" },
                    { name: "returnFocus", type: "() => HTMLElement | null | undefined", required: false, description: "Where focus goes when the bar goes and the box it came from is gone; default is the table's first control" },
                    { name: "tableId", type: "string", required: false, description: "The id of this bar's table (Table's id), for focus after a delete. Needed with another table in the bar's parent, even an unrelated one, or a bar away from its table. Ids must be unique" },
                    { name: "strings", type: "Partial<TableSelectionStrings>", required: false, description: "Replaces the default texts; selected takes the count, for its plural" },
                    { name: "class", type: "string", required: false, defaultValue: '""', description: "Extra classes for the bar" },
                ],
                variants: [],
                examples: [
                    {
                        title: "Default",
                        description: "Put it before the table. The count is announced politely, and focus returns to the row's box when the bar goes.",
                        code: `<TableBulkBar count={summary.count} onclear={() => (selected = new Set())}>
    {#snippet actions()}
        <Button variant="danger" size="sm" onclick={() => remove(summary.ids)}>Delete</Button>
    {/snippet}
</TableBulkBar>`,
                    },
                    {
                        title: "After the table",
                        description: "For a long table, put the bar after it: whoever picks a row near the end is already there. It works the same in both places.",
                        code: `<Table caption="Invoices">…</Table>
<TableBulkBar count={summary.count} onclear={() => (selected = new Set())}>…</TableBulkBar>`,
                    },
                    {
                        title: "Two tables: tableId",
                        description: "With more than one table in the bar's parent, or a bar away from its table, give the table an id and name it. Ids must be unique on the page.",
                        code: `<TableBulkBar count={invoices.count} tableId="invoices">…</TableBulkBar>
<Table id="invoices" caption="Invoices">…</Table>
<Table id="customers" caption="Customers">…</Table>`,
                    },
                ],
            },
            {
                name: "UnsavedChangesBar",
                category: "molecules",
                description:
                    "Sticky bar shown while a form has unsaved changes, with Save and Discard and a saving state.",
                props: [
                    {
                        name: "dirty",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the bar. Set it while the form differs from what is saved.",
                    },
                    {
                        name: "message",
                        type: "string",
                        required: false,
                        defaultValue: "You have unsaved changes",
                        description:
                            "Shown in the bar, and announced once when it appears.",
                    },
                    {
                        name: "saveLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Save",
                        description:
                            "Text of the save button.",
                    },
                    {
                        name: "discardLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Discard",
                        description:
                            "Text of the discard button.",
                    },
                    {
                        name: "onsave",
                        type: "() => void | Promise<unknown>",
                        required: false,
                        description:
                            "Runs when Save is activated. Return a promise to keep the saving state until it settles. The bar does not hide itself: clear dirty once the save has gone through.",
                    },
                    {
                        name: "ondiscard",
                        type: "() => void",
                        required: false,
                        description:
                            "Runs when Discard is activated.",
                    },
                    {
                        name: "saving",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Save shows its loading state and Discard is disabled. Set by the bar itself while a promise from onsave is pending.",
                    },
                    {
                        name: "onerror",
                        type: "(error: unknown) => void",
                        required: false,
                        description:
                            "Runs when the promise from onsave rejects; the bar stays. Without it the error goes to the global error handler.",
                    },
                    {
                        name: "position",
                        type: "'bottom' | 'top'",
                        required: false,
                        defaultValue: "bottom",
                        description:
                            "Which edge of its scroll container the bar sticks to. It is sticky, not fixed: put it after the last field, or before the first.",
                    },
                    {
                        name: "actions",
                        type: "Snippet",
                        required: false,
                        description:
                            "Extra buttons, placed before Discard.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Unsaved changes",
                        description:
                            "Accessible name of the bar as a landmark.",
                    },
                ],
                variants: [
                    "bottom",
                    "top",
                    "saving",
                ],
                examples: [
                    {
                        title: "After a form",
                        description:
                            "Change a field to bring the bar in. Save waits for the request; Discard restores",
                        code: `<script lang="ts">
    import { Input, UnsavedChangesBar } from "zabi-components";

    let saved = $state({ name: "Ada Lovelace" });
    let draft = $state({ ...saved });
    const dirty = $derived(JSON.stringify(draft) !== JSON.stringify(saved));

    async function save() {
        await api.save(draft);
        saved = { ...draft };
    }
</script>

<form>
    <Input label="Name" bind:value={draft.name} />
    <UnsavedChangesBar
        {dirty}
        onsave={save}
        ondiscard={() => (draft = { ...saved })}
    />
</form>`,
                    },
                    {
                        title: "At the top, with an extra action and a failing save",
                        description:
                            "A rejected save keeps the bar and reports through onerror",
                        code: `<UnsavedChangesBar
    dirty={title !== savedTitle}
    position="top"
    message="This page has changes that are not published"
    saveLabel="Publish"
    onsave={publish}
    ondiscard={() => (title = savedTitle)}
    onerror={(error) => (failure = error.message)}
>
    {#snippet actions()}
        <Button variant="secondary" onclick={saveDraft}>Save as draft</Button>
    {/snippet}
</UnsavedChangesBar>`,
                    },
                ],
            },
            {
                name: "AppBar",
                category: "molecules",
                description:
                    "Top bar for a phone screen: a title that always has room, a back control and up to two actions; can hide while the page scrolls.",
                props: [
                    {
                        name: "scrollEdge",
                        type: "'auto' | 'always' | 'never'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "When the bar shows the glass and the hairline. auto follows the scroll position (flush at the top, glass once content is under it; inside an AppShell the shell says when); always is glass all the time, never is flush all the time. The bar writes the result as data-scrolled-under on itself.",
                    },
                    {
                        name: "largeTitle",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Draws the title large (30px bold, two lines at most) on a second row under the 56px bar. The row scrolls away with the content, nothing is animated, and the bar's own title fades in once it has gone under. The heading is the large title; the small one is hidden from assistive technology. Needs title. collapseOnScroll is ignored with it (a dev-build warning says so). Inside an AppShell, --app-shell-top-inset reports the condensed height. Before measurement, on the server and without scripts, the whole header sticks at full height.",
                    },
                    {
                        name: "tone",
                        type: "'default' | 'transparent' | 'brand' | 'inherit'",
                        required: false,
                        defaultValue: "default",
                        description:
                            "The bar's fill. default is the page colour at rest. transparent has no fill at rest, for a canvas, an image or a colour block behind the bar, and takes the glass once content is under it. brand is the brand colour with on-brand text and controls, opaque at rest and scrolled, with no glass and no hairline, so a brand block directly under it joins it; with largeTitle the large row is part of the block. inherit is for a bar inside a block of another colour: no fill of its own, no glass and no hairline at any scroll position, and the title, back control, actions, links, borders and focus rings take the block's text colour. A sticky bar over scrolling content takes its fill from the app: class=\"[--color-bar:var(--my-block-colour)]\". Written as data-tone.",
                    },
                    {
                        name: "position",
                        type: "'sticky' | 'static'",
                        required: false,
                        defaultValue: "sticky",
                        description:
                            "sticky keeps the bar at the top of what scrolls. static leaves it in the flow of the page, for a bar inside a block of the content: it scrolls away with the block and is never glass. class=\"static\" is read as position=\"static\".",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The name of the screen, rendered as a heading on one line. Too long for the row, it is cut with an ellipsis; the heading keeps its full text for a screen reader, so put what names the screen first. It grows with the reader's text size up to 1.3 times (23.4px). It never has less than 72px: where the back control, leading and the actions leave less, it is drawn on a second row of its own, as wide as the bar, and they stay on the first; the order in the document does not change.",
                    },
                    {
                        name: "titleContent",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn in place of the title text, for markup of your own such as a name in bdi translate=no. With largeTitle it is drawn in both titles.",
                    },
                    {
                        name: "titleLines",
                        type: "1 | 2",
                        required: false,
                        defaultValue: "1",
                        description:
                            "How many lines the title may take before it is cut with an ellipsis. The bar is taller only while a second line is in use and does not fit beside the controls.",
                    },
                    {
                        name: "headingLevel",
                        type: "1 | 2 | 3 | 4 | 5 | 6",
                        required: false,
                        defaultValue: "1",
                        description:
                            "Heading level of the title. 1 when the bar names the page.",
                    },
                    {
                        name: "backHref",
                        type: "string",
                        required: false,
                        description:
                            "Shows the back control as a link to this address.",
                    },
                    {
                        name: "onback",
                        type: "(event: MouseEvent) => void",
                        required: false,
                        description:
                            "Runs when the back control is activated. On its own it makes the control a button; with backHref it runs before the link is followed, and event.preventDefault() stops that.",
                    },
                    {
                        name: "backLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Back",
                        description:
                            "Accessible name of the back control. With backText it is the whole name when it holds those words (Back to Inbox), else it follows it (Inbox, Back).",
                    },
                    {
                        name: "backText",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Words drawn beside the back arrow, for where it leads: Inbox. One line, cut with an ellipsis at 120px, so keep it to a word or two: what it takes, the title loses, and a title left with less than 72px moves to a row of its own. Shown only with backHref or onback.",
                    },
                    {
                        name: "collapseOnScroll",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Hides the bar while the page scrolls down and brings it back when it scrolls up. Follows the nearest scrolling ancestor (the one in AppShell) or the window. Never hides while keyboard focus is inside it, and keyboard focus brings it back; focus left by a tap or click does not hold it. No animation under reduced motion.",
                    },
                    {
                        name: "actions",
                        type: "Snippet",
                        required: false,
                        description:
                            "After the title. At most two icon buttons, at size lg so each is a 48px target; put anything more in a menu. The limit is not enforced. The bar's row is on a fixed pixel scale (--spacing: 4px on the row), so its own controls do not grow with the text size; size what you place here on the same scale (Tailwind numeric classes such as size-9, or calc(var(--spacing) * 9)), not in rem, or it grows at 200% text while the bar's controls do not.",
                    },
                    {
                        name: "leading",
                        type: "Snippet",
                        required: false,
                        description:
                            "Before the title, after the back control: a logo or an avatar. The bar's row is on a fixed pixel scale (--spacing: 4px on the row), so its own controls do not grow with the text size; size what you place here on the same scale (Tailwind numeric classes such as size-9, or calc(var(--spacing) * 9)), not in rem, or it grows at 200% text while the bar's controls do not.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the header element. The bar is sticky at the top; pass static to let it scroll with the page.",
                    },
                ],
                variants: [
                    "collapseOnScroll",
                    "largeTitle",
                    "tone",
                ],
                examples: [
                    {
                        title: "Title, back and two actions",
                        description:
                            "A header landmark with the title as a heading. The back control and each action are 48px targets",
                        code: `<script lang="ts">
    import { AppBar, IconButton } from "zabi-components";
    import EllipsisVertical from "@lucide/svelte/icons/ellipsis-vertical";
    import Share2 from "@lucide/svelte/icons/share-2";
</script>

<AppBar title="Round 3" backHref="/quiz">
    {#snippet actions()}
        <IconButton variant="ghost" size="lg" label="Share" onclick={share}>
            <Share2 size={20} />
        </IconButton>
        <IconButton variant="ghost" size="lg" label="More" onclick={openMenu}>
            <EllipsisVertical size={20} />
        </IconButton>
    {/snippet}
</AppBar>`,
                    },
                    {
                        title: "Collapses on scroll",
                        description:
                            "Scroll down and the bar slides away; scroll up a little and it is back. Tab to the back control and it returns too",
                        code: `<AppBar title="Questions" backHref="/quiz" collapseOnScroll />`,
                    },
                    {
                        title: "Says where back leads",
                        description:
                            "backText is drawn beside the arrow. The control is then named Quizzes, Back, or by backLabel alone when that holds the text",
                        code: `<AppBar title="Round 3" backHref="/quizzes" backText="Quizzes" />`,
                    },
                ],
            },
            {
                name: "BottomTabBar",
                category: "molecules",
                description:
                    "Navigation bar at the bottom of a phone screen: three to five links, each an icon over a short label, with optional counts.",
                props: [
                    {
                        name: "scrollEdge",
                        type: "'auto' | 'always' | 'never'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "When the bar shows the glass and the hairline. auto follows the scroll position (flush at the end of the content, glass while content is under it; inside an AppShell the shell says when); always is glass all the time, never is flush all the time. The bar writes the result as data-scrolled-under on itself.",
                    },
                    {
                        name: "items",
                        type: "BottomTabBarItem[]",
                        required: true,
                        description:
                            "Three to five destinations, each { href, label, icon, activeIcon?, badge? }. icon is a component such as a lucide icon; activeIcon is drawn instead of it on the active tab (typically the filled form; without it icon is drawn with a heavier stroke); badge is a count, drawn in the attention colour. A development build warns outside three to five. The bar is one 64px row at every text size: a label is one line, grows with the reader's text size up to 1.3 times and no further than its tab has room for, and is cut with an ellipsis, never inside a word, when it still does not fit. A tab narrower than 52px (five tabs below 260px) shows its icon only. The link is always named by the full label, so keep labels to one short word.",
                    },
                    {
                        name: "active",
                        type: "string",
                        required: false,
                        defaultValue: "the current page",
                        description:
                            "The href of the active tab, or the path of the current page: the tab for that page or the closest one above it gets aria-current. Left out, the bar reads the address in the browser; in SvelteKit pass page.url.pathname so the server marks it too.",
                    },
                    {
                        name: "pending",
                        type: "string",
                        required: false,
                        description:
                            "The href or path of the tab a person has just pressed while its page is on its way. It takes the mark (pill, heavier icon, semibold label) at once; aria-current stays on the tab for active until active changes, and the pending link has aria-busy. Left out, or matching no tab, the mark and aria-current are on the same tab.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Main",
                        description:
                            "Accessible name of the navigation landmark.",
                    },
                    {
                        name: "badgeLabel",
                        type: "(count: number, item: BottomTabBarItem) => string",
                        required: false,
                        defaultValue: "(count) => `${count} new`",
                        description:
                            "What a badge adds to the tab's accessible name, after the label and a comma: Inbox, 3 new. Replace it to translate or to say what is counted.",
                    },
                    {
                        name: "badgeMax",
                        type: "number",
                        required: false,
                        defaultValue: "99",
                        description:
                            "Counts above this show as 99+. The accessible name keeps the real count.",
                    },
                    {
                        name: "position",
                        type: "'fixed' | 'static'",
                        required: false,
                        defaultValue: "fixed (static inside AppShell)",
                        description:
                            "fixed pins the bar to the bottom of the screen; static leaves it where it is in the page. AppShell places the bar itself. A fixed bar on its own lies over the page: give the page padding-bottom and scroll-padding-bottom of the bar's height, calc(64px + env(safe-area-inset-bottom)) by default, so the last content and a focused field are not under it.",
                    },
                    {
                        name: "floating",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Draws the bar as a rounded capsule of glass inset 12px from the screen edges and from the home indicator, instead of edge to edge. It is always the regular material because content is always under it, so scrollEdge has no effect. The nav keeps its landmark, safe-area padding and position and becomes transparent; the height a shell measures includes the 12px.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the nav element, for example md:hidden to show the bar on phones only.",
                    },
                ],
                variants: [
                    "fixed",
                    "static",
                ],
                examples: [
                    {
                        title: "Marks the current page",
                        description:
                            "With no active tab passed, the bar marks the section this page is in. A page below a tab keeps that tab marked",
                        code: `<script lang="ts">
    import { BottomTabBar } from "zabi-components";
    import BookOpen from "@lucide/svelte/icons/book-open";
    import House from "@lucide/svelte/icons/house";
    import LayoutGrid from "@lucide/svelte/icons/layout-grid";
    import { page } from "$app/state";

    const items = [
        { href: "/", label: "Home", icon: House },
        { href: "/components", label: "Components", icon: LayoutGrid },
        { href: "/docs", label: "Docs", icon: BookOpen },
    ];
</script>

<!-- In SvelteKit, pass the path so the server marks the tab too. -->
<BottomTabBar {items} active={page.url.pathname} />`,
                    },
                    {
                        title: "Five tabs with counts",
                        description:
                            "A count is part of the name of its link, in words you choose. Pressing the active tab changes nothing",
                        code: `<BottomTabBar
    items={[
        { href: "/home", label: "Home", icon: House },
        { href: "/quiz", label: "Quiz", icon: Trophy },
        { href: "/teams", label: "Teams", icon: Users },
        { href: "/inbox", label: "Inbox", icon: Bell, badge: 3 },
        { href: "/me", label: "Me", icon: User, badge: 120 },
    ]}
    active={page.url.pathname}
    badgeLabel={(count) => (count === 1 ? "1 unread" : \`\${count} unread\`)}
/>`,
                    },
                    {
                        title: "Corners and icon colour from the theme",
                        description:
                            "CSS properties, on :root or on any ancestor: one for the corner of the pill behind the active icon, one for that of the tab, which its focus ring and hover fill follow, and one for the colour of the active icon, where it is not the label's. The capsule of a floating bar follows the tab. A square corner is 0px, with the unit. --duration-base: 0s on the bar stops the fade of the active look, and the other colour fades of its tabs",
                        code: `<div style="--zabi-tabbar-pill-radius: 4px; --zabi-tabbar-radius: 8px; --zabi-tabbar-active-icon-color: var(--color-accent-text);">
    <BottomTabBar {items} active={page.url.pathname} />
</div>`,
                    },
                ],
            },
            {
                name: "BottomSheet",
                category: "molecules",
                description:
                    "Modal panel that slides up from the bottom for pickers, filters and short forms, and rests at half or full height.",
                props: [
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Open state. Bindable.",
                    },
                    {
                        name: "title",
                        type: "string",
                        required: true,
                        description:
                            "Heading of the sheet, and its accessible name. It wraps; with the text enlarged, a long word is hyphenated by the page's lang before it is cut. It grows with the reader's text size up to 1.3 times (26px); the gutters and the close button of the header stay as they are.",
                    },
                    {
                        name: "titleContent",
                        type: "Snippet",
                        required: false,
                        description:
                            "Drawn in place of the title text, for markup of your own such as a name in bdi translate=no. It is still the sheet's name. With an empty title and no titleContent there is no heading: name the sheet with aria-label.",
                    },
                    {
                        name: "titlePicture",
                        type: "Snippet",
                        required: false,
                        description:
                            "A picture before the title in the header row, such as a portrait sticker: an inline drawing, up to 40 × 40px, centred on the title's first line, with the title wrapping beside it. It is aria-hidden; the title alone names the sheet.",
                    },
                    {
                        name: "titleClass",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes on the title heading, merged after the defaults so they win: for example a mono face. The heading keeps its id and the dialog stays labelled by it.",
                    },
                    {
                        name: "description",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Shown under the title and read out with the dialog.",
                    },
                    {
                        name: "snapPoints",
                        type: "Array<'half' | 'full'>",
                        required: false,
                        defaultValue: "['half', 'full']",
                        description:
                            "The heights the sheet can rest at: half of the screen, or full, down from the status bar. With one, the grip only drags.",
                    },
                    {
                        name: "snap",
                        type: "'half' | 'full'",
                        required: false,
                        defaultValue: "the lowest snap point",
                        description:
                            "The snap point the sheet is at. Bindable: it follows a drag and the grip, and you can set it.",
                    },
                    {
                        name: "fit",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "As tall as the content, up to half the screen, instead of half whatever it holds. One resting height: snapPoints and snap are ignored and the grip only drags.",
                    },
                    {
                        name: "fitMax",
                        type: "'half' | 'full' | number",
                        required: false,
                        defaultValue: "half",
                        description:
                            "With fit: the tallest the sheet grows before its content scrolls. half is half the screen; full is down from the status bar; a number above 0 and up to 1 is that share of the screen.",
                    },
                    {
                        name: "headerHairline",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "A hairline under the fixed header while the content is scrolled under it.",
                    },
                    {
                        name: "focusOnOpen",
                        type: "'first' | 'panel'",
                        required: false,
                        defaultValue: "first",
                        description:
                            "Where focus goes on open without initialFocus. panel focuses the dialog, so the title is announced and no ring is drawn until the user tabs.",
                    },
                    {
                        name: "dismissible",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "When false, Escape, the backdrop, the close button and a swipe down do not close the sheet. The grip still moves it between snap points, and setting open yourself still closes it.",
                    },
                    {
                        name: "swipeToClose",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "When false, a swipe down does not close the sheet, for a long form. Escape, the backdrop and the close button still do, and the grip still moves it between snap points.",
                    },
                    {
                        name: "onbeforeclose",
                        type: "(detail: { reason: 'escape' | 'backdrop' | 'close-button' | 'swipe' }) => unknown",
                        required: false,
                        description:
                            "Asked before the sheet closes itself. Return false, or a promise that resolves to false, to keep it open; anything else closes it. Not asked when you set open yourself.",
                    },
                    {
                        name: "onclose",
                        type: "({ reason }) => void",
                        required: false,
                        description:
                            "Runs when the sheet closes itself. reason is escape, backdrop, close-button or swipe.",
                    },
                    {
                        name: "portal",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Renders the overlay in document.body, so an ancestor with a transform or clipped overflow cannot trap it. Pass false to render in place.",
                    },
                    {
                        name: "initialFocus",
                        type: "string",
                        required: false,
                        description:
                            "CSS selector, looked up inside the sheet, of the control that takes focus on open. Without it, or with no match, the first control does: the grip, or the close button. For a form or a picker, point it at the first field. A control inside that has already taken focus when the overlay opens (a search field that focuses itself) keeps it.",
                    },
                    {
                        name: "returnFocus",
                        type: "HTMLElement | string | (() => HTMLElement | string | false | null | undefined) | false | null",
                        required: false,
                        description:
                            "Where focus goes when the sheet closes, instead of back to what opened it: an element, a CSS selector, or a function returning either, called as it closes, once the page has been updated, so a row that was just added can be found. false leaves focus alone, for you to place. A target that is missing, hidden, disabled or inert falls back to the opener, then to the element with the opener's id, then to the nearest ancestor of the opener that can hold focus (a region with tabindex=-1); while another modal overlay is open, focus stays inside it. The type is ReturnFocusTarget.",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close",
                        description:
                            "Accessible name of the close button, for translation.",
                    },
                    {
                        name: "showClose",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "false leaves the close button out, for a sheet whose own buttons close it. Escape, the backdrop and the swipe stay.",
                    },
                    {
                        name: "expandLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Expand",
                        description:
                            "Accessible name of the grip while pressing it takes the sheet up a step.",
                    },
                    {
                        name: "collapseLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Collapse",
                        description:
                            "Accessible name of the grip while pressing it takes the sheet down a step.",
                    },
                    {
                        name: "footer",
                        type: "Snippet",
                        required: false,
                        description:
                            "Pinned to the bottom of the sheet, below the scrolling content: the buttons of a form or a picker. The sheet does not follow the on-screen keyboard: at half height a real keyboard may cover the footer (not verified on a device), so open a sheet with fields at full height.",
                    },
                    {
                        name: "onkeydown",
                        type: "(event: KeyboardEvent) => void",
                        required: false,
                        description:
                            "Hears every keydown in the sheet, after the sheet has handled Escape. The Tab cycle is kept either way.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the dialog panel. From the md breakpoint up the panel stays attached to the bottom edge, centred and at most 40rem wide.",
                    },
                ],
                variants: [
                    "snapPoints",
                    "dismissible",
                ],
                examples: [
                    {
                        title: "A picker with two heights",
                        description:
                            "Drag the grip between half and full, or press it. Drag or flick it down past half to close. A swipe on the list scrolls the list, and moves the sheet only from the top of the list",
                        code: `<script lang="ts">
    import { BottomSheet, Button } from "zabi-components";

    let open = $state(false);
    let snap = $state<"half" | "full">("half");
</script>

<Button onclick={() => (open = true)}>Choose a team</Button>

<BottomSheet
    bind:open={open}
    bind:snap
    title="Choose a team"
    onclose={({ reason }) => console.log(reason)}
>
    <ul>…</ul>
    {#snippet footer()}
        <Button onclick={() => (open = false)}>Done</Button>
    {/snippet}
</BottomSheet>`,
                    },
                    {
                        title: "A short form at one height",
                        description:
                            "One snap point, so the grip only drags. Focus starts in the field, and the buttons stay pinned under it",
                        code: `<BottomSheet
    bind:open={open}
    title="Rename team"
    snapPoints={["half"]}
    initialFocus="#team-name"
    closeLabel="Cancel"
>
    <Input id="team-name" label="Team name" bind:value={name} />
    {#snippet footer()}
        <Button variant="ghost" onclick={() => (open = false)}>Cancel</Button>
        <Button onclick={save}>Save</Button>
    {/snippet}
</BottomSheet>`,
                    },
                    {
                        title: "Text to read",
                        description:
                            "As tall as its content, up to 85% of the screen. Focus starts on the panel, so its title is read first, and a line shows under the header while the text is scrolled",
                        code: `<BottomSheet bind:open={open} title="Rules" fit fitMax={0.85} headerHairline focusOnOpen="panel">
    <ol>…</ol>
</BottomSheet>`,
                    },
                    {
                        title: "Ask before it closes",
                        description:
                            "onbeforeclose returns a promise once something is typed, and a ConfirmDialog answers it. Staying is the prominent choice: confirmVariant makes Leave the quieter button",
                        code: `<script lang="ts">
    let answer: (leave: boolean) => void = () => {};

    function mayClose() {
        if (!note) return true;
        asking = true;
        return new Promise<boolean>((resolve) => (answer = resolve));
    }
</script>

<BottomSheet bind:open={open} title="Note" onbeforeclose={mayClose} onclose={() => (note = "")}>
    <Textarea label="Note" bind:value={note} />
</BottomSheet>

<ConfirmDialog
    bind:open={asking}
    title="Leave without saving?"
    message="What you typed is lost."
    confirmLabel="Leave"
    cancelLabel="Keep writing"
    confirmVariant="ghost"
    cancelVariant="primary"
    onconfirm={() => answer(true)}
    oncancel={() => answer(false)}
/>`,
                    },
                ],
            },
            {
                name: "StickyActionBar",
                category: "molecules",
                description:
                    "Bar that keeps a form's main button at the bottom of the screen and above the on-screen keyboard.",
                props: [
                    {
                        name: "scrollEdge",
                        type: "'auto' | 'always' | 'never'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "When the bar shows the glass and the hairline. auto follows the scroll position (flush at the end of the content, glass while content is under it; inside an AppShell the shell says when); always is glass all the time, never is flush all the time. The bar writes the result as data-scrolled-under on itself.",
                    },
                    {
                        name: "shortScreen",
                        type: "'stick' | 'scroll' | { maxHeight: string }",
                        required: false,
                        defaultValue: "stick",
                        description:
                            "What the bar does on a screen that is wider than it is tall and at most 30rem (480px) tall, such as a phone held sideways. stick keeps it on screen. scroll leaves it at the end of the form, where two large buttons do not cover what is left of the screen. { maxHeight: \"30rem\" } is scroll on every screen at most that tall, one held upright too. A page that an on-screen keyboard has shrunk does not count as short: while a text field has focus the bar does what it did before, and sticks where that cannot be told. In a split screen, for example, it can stick until the field loses focus. It also sticks until the page runs in the browser.",
                    },
                    {
                        name: "aboveTabBar",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Stands on top of a BottomTabBar that is fixed over the page without an AppShell, and follows it when it hides, comes back or appears later; at the bottom of the screen while there is none. For a page that has such a tab bar: until the page runs in the browser the bar leaves 64px and the safe area for it. The page still needs padding at its end for the tab bar. In an AppShell the bar is above the footer without it, and in a sheet or dialog over the tab bar it does nothing.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description:
                            "The main action, and at most one or two beside it. They are laid out at the end of the bar and wrap when they do not fit.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name. With it the bar is a group, so a screen reader says what the buttons belong to.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes. The bar is sticky at the bottom of its scrolling ancestor: put it after the last field, and make a short form a full-height column (flex min-h-full flex-col) so the bar is at the bottom of the screen. While mounted it sets scroll-padding-bottom on that ancestor, so a focused field is not left under it. Use one bar per scrolling box.",
                    },
                    {
                        name: "style",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Added after the bottom offset and margin the bar sets while the keyboard is up. Where the keyboard covers the page (iOS Safari, Chrome on Android) the bar rises by the part of its scrolling box that the keyboard covers, read from window.visualViewport, never out of that box, and the content of a scrolling box gains room to scroll, as much for as long as the keyboard is up.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "After a form",
                        description:
                            "The button stays in view while the form scrolls, and the last field can be scrolled clear of it. On a phone it rides above the keyboard",
                        code: `<script lang="ts">
    import { Button, Input, StickyActionBar } from "zabi-components";
</script>

<!-- A column as tall as the screen: the bar is at the bottom of it even
     when the fields end sooner. -->
<form class="flex min-h-full flex-col" onsubmit={save}>
    <div class="space-y-4 p-4">
        <Input label="Place" bind:value={visit.place} />
        <Input label="Team" bind:value={visit.team} />
        …
    </div>
    <StickyActionBar>
        <Button type="submit" size="lg" fullWidth>Save visit</Button>
    </StickyActionBar>
</form>`,
                    },
                    {
                        title: "A form screen in AppShell",
                        description:
                            "A form is a task of its own: leave the tab bar out and let the action bar be the bottom of the screen. UnsavedChangesBar is the bar to use when Save should appear only once something has changed",
                        code: `<AppShell>
    {#snippet header()}
        <AppBar title="New visit" backHref="/visits" />
    {/snippet}

    <form class="flex min-h-full flex-col" onsubmit={save}>
        <div class="space-y-4 p-4">…</div>
        <StickyActionBar label="Visit">
            <Button variant="ghost" size="lg" onclick={saveDraft}>Save draft</Button>
            <Button type="submit" size="lg">Save visit</Button>
        </StickyActionBar>
    </form>
</AppShell>`,
                    },
                    {
                        title: "In a scrolling box of its own",
                        description:
                            "The bar belongs to the nearest box that scrolls, here the content of a sheet, and stays inside it: with the keyboard up it rises only by the part of that box the keyboard covers. Use one bar per scrolling box. For a sheet's own buttons its footer is simpler",
                        code: `<BottomSheet bind:open={open} title="Add a visit" snapPoints={["half"]}>
    <form class="flex min-h-full flex-col" onsubmit={save}>
        <div class="space-y-4 pb-4">…</div>
        <!-- The negative side margins undo the sheet's padding. -->
        <StickyActionBar class="-mx-4">
            <Button type="submit" size="lg" fullWidth>Save visit</Button>
        </StickyActionBar>
    </form>
</BottomSheet>`,
                    },
                    {
                        title: "Above a tab bar without AppShell",
                        description:
                            "A BottomTabBar on its own is fixed over the page. With aboveTabBar the bar sticks to its top edge and follows it when it hides. The page keeps the padding a fixed tab bar asks for",
                        code: `<main class="pb-[calc(64px+env(safe-area-inset-bottom))]">
    <form onsubmit={save}>
        <div class="space-y-4 p-4">…</div>
        <StickyActionBar aboveTabBar>
            <Button type="submit" size="lg" fullWidth>Save visit</Button>
        </StickyActionBar>
    </form>
</main>

<BottomTabBar {items} active={page.url.pathname} />`,
                    },
                    {
                        title: "On a short screen",
                        description:
                            "On a screen at most 32rem tall, upright or sideways, the bar lets go and is the end of the form. Make the window that short to see it",
                        code: `<form onsubmit={save}>
    <div class="space-y-4 p-4">…</div>
    <StickyActionBar label="Visit" shortScreen={{ maxHeight: "32rem" }}>
        <Button variant="ghost" size="lg" onclick={saveDraft}>Save draft</Button>
        <Button type="submit" size="lg">Save visit</Button>
    </StickyActionBar>
</form>`,
                    },
                ],
            },
            {
                name: "DateRangeField",
                category: "molecules",
                description:
                    "A from date and a to date in one labelled group, for reports and filters. Either may be left empty; an end before the start is reported, never changed.",
                props: [
                    {
                        name: "label",
                        type: "string",
                        required: true,
                        description:
                            "The group's name, drawn as its legend: Report period. Each date has its own label, Start date and End date.",
                    },
                    {
                        name: "start",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The first date as YYYY-MM-DD, or an empty string while it is not chosen. Bindable.",
                    },
                    {
                        name: "end",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "The last date as YYYY-MM-DD, or an empty string while it is not chosen. Bindable.",
                    },
                    {
                        name: "startName",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Name the first date is submitted under in a form.",
                    },
                    {
                        name: "endName",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Name the last date is submitted under in a form. The two dates are two form values.",
                    },
                    {
                        name: "min",
                        type: "string",
                        required: false,
                        description:
                            "Earliest date either field can be, as YYYY-MM-DD. The two fields are not limited by each other.",
                    },
                    {
                        name: "max",
                        type: "string",
                        required: false,
                        description:
                            "Latest date either field can be, as YYYY-MM-DD.",
                    },
                    {
                        name: "required",
                        type: 'boolean | "mark"',
                        required: false,
                        defaultValue: "false",
                        description:
                            "Both dates are needed to send the form; there is no requiring just one. Without it, one date is a range with an open end. \"mark\" only says so, with aria-required and the asterisk on the label: no native required, and the app does the checking.",
                    },
                    {
                        name: "disabled",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Neither date can be changed, and neither is submitted.",
                    },
                    {
                        name: "readonly",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the dates without letting them be changed; they are still submitted.",
                    },
                    {
                        name: "hint",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Help text under the fields, read out once, with the group.",
                    },
                    {
                        name: "error",
                        type: "string | string[]",
                        required: false,
                        defaultValue: '""',
                        description:
                            "An error for the range, from the app. It marks both fields invalid and is announced once; it wins over the end-before-start message. One message, or a list of them, of which the first is shown; an empty list is no error.",
                    },
                    {
                        name: "hideLabel",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Hides the legend from view. It stays the group's name.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description: "Height of both fields, on the scale Input and Button use. Without it, that of the nearest ZabiSizeProvider, or md.",
                    },
                    {
                        name: "locale",
                        type: "string | string[]",
                        required: false,
                        description:
                            "Language of both fields, as for DateField: with it each shows its date in that language and opens the library's Calendar in a sheet.",
                    },
                    {
                        name: "format",
                        type: "Intl.DateTimeFormatOptions",
                        required: false,
                        description:
                            "With locale: how the dates are shown. The values stay YYYY-MM-DD.",
                    },
                    {
                        name: "picker",
                        type: "'library' | 'native'",
                        required: false,
                        defaultValue: "library",
                        description:
                            "With locale: the library's Calendar in a sheet, or the platform's own picker.",
                    },
                    {
                        name: "form",
                        type: "string",
                        required: false,
                        description:
                            "Id of the form the two fields belong to, when they are not inside it.",
                    },
                    {
                        name: "strings",
                        type: "Partial<DateRangeFieldStrings>",
                        required: false,
                        description:
                            "The words the group says: start, end, endBeforeStart, bothRequired, startRequired, endRequired. A ZabiStringsProvider can set them once as dateRangeField.",
                    },
                    {
                        name: "onrangechange",
                        type: "(range: { start: string; end: string }) => void",
                        required: false,
                        description:
                            "Runs once for each change a person makes to either date, after start and end are updated, with both. Not for the app's own changes, a form reset or mount.",
                    },
                    {
                        name: "id",
                        type: "string",
                        required: false,
                        defaultValue: "generated",
                        description:
                            "Id of the fieldset. The two fields, the hint and the message get ids made from it.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the fieldset. Other attributes land on it too.",
                    },
                ],
                variants: ["sm", "md", "lg", "required", "disabled", "readonly"],
                examples: [
                    {
                        title: "Two dates in a form",
                        description:
                            "start and end are bound separately and submitted under two names. The same day twice is one day, and leaving a date empty is an open range. An end before the start is said under the fields and stops the form being sent; neither date is changed. Only the browser with scripts checks the order, so the server must check it too",
                        code: `<script lang="ts">
    import { DateRangeField } from "zabi-components";

    let start = $state("2026-10-01");
    let end = $state("2026-10-31");
</script>

<form method="GET">
    <DateRangeField label="Report period" startName="from" endName="to" bind:start bind:end />
    <button type="submit">Show report</button>
</form>`,
                    },
                    {
                        title: "A locale and the words in Swedish",
                        description:
                            "locale, format and picker go to both fields as DateField takes them. The labels and messages are replaced with strings, or once for the app with a ZabiStringsProvider entry named dateRangeField",
                        code: `<DateRangeField
    label="Rapportperiod"
    locale="sv"
    bind:start
    bind:end
    strings={{
        start: "Startdatum",
        end: "Slutdatum",
        endBeforeStart: "Slutdatumet ligger före startdatumet. Välj ett slutdatum samma dag eller senare, eller ett tidigare startdatum.",
    }}
/>`,
                    },
                    {
                        title: "Limits, required, a hint and a callback",
                        description:
                            "min and max apply to both dates, and neither date limits the other, so a period can be moved later or earlier in either order. required needs both. onrangechange runs after each change a person makes",
                        code: `<DateRangeField
    label="Booking"
    hint="Bookings run from the first day to the last, both included."
    min="2026-01-01"
    max="2026-12-31"
    required
    bind:start
    bind:end
    onrangechange={({ start, end }) => load(start, end)}
/>`,
                    },
                    {
                        title: "Sizes and states",
                        description:
                            "The three sizes of Input, read only and disabled. The fields sit side by side where the group is wide enough for two, and one above the other where it is not",
                        code: `<DateRangeField label="Small" size="sm" bind:start bind:end />
<DateRangeField label="Large" size="lg" bind:start bind:end />
<DateRangeField label="Read only" readonly bind:start bind:end />
<DateRangeField label="Disabled" disabled bind:start bind:end />`,
                    },
                ],
            },
            {
                name: "Calendar",
                category: "molecules",
                description:
                    "Month grid that marks today and the days with events, for picking a day and listing what happens on it.",
                props: [
                    {
                        name: "month",
                        type: "string",
                        required: false,
                        defaultValue: "the month of selected, or of today",
                        description:
                            "The month shown, as YYYY-MM. Bindable. On the server, with neither month nor selected, it is the current month in UTC: pass month to decide it yourself.",
                    },
                    {
                        name: "selected",
                        type: "string | null",
                        required: false,
                        defaultValue: "null",
                        description:
                            "The selected day, as YYYY-MM-DD, or null. Bindable. Pressing the selected day again changes nothing.",
                    },
                    {
                        name: "events",
                        type: "Array<{ date, label, tone? }>",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "What happens on which day: date as YYYY-MM-DD, a label, and a tone of default, success, warning, danger or accent for the dot. A day shows a dot per event, three at most; its name counts and lists them all.",
                    },
                    {
                        name: "weekStartsOn",
                        type: "number",
                        required: false,
                        defaultValue: "1",
                        description:
                            "First day of the week: 0 for Sunday to 6 for Saturday.",
                    },
                    {
                        name: "locale",
                        type: "string",
                        required: false,
                        defaultValue: "the page's language",
                        description:
                            "Language of the month and day names, as a BCP 47 tag such as sv or en-GB. Left out, it is the lang of the html element, then the browser's; on the server it is English, so pass it when you render on the server. It does not translate the words the component adds (Previous month, today, selected, the events part): translate those in strings as well.",
                    },
                    {
                        name: "min",
                        type: "string",
                        required: false,
                        description:
                            "Earliest day that can be selected, as YYYY-MM-DD. Earlier days are unavailable and earlier months cannot be reached.",
                    },
                    {
                        name: "max",
                        type: "string",
                        required: false,
                        description:
                            "Latest day that can be selected, as YYYY-MM-DD.",
                    },
                    {
                        name: "isDateDisabled",
                        type: "(date: string) => boolean",
                        required: false,
                        description:
                            "Return true for a day that cannot be selected. It can still be focused and read.",
                    },
                    {
                        name: "strings",
                        type: "Partial<CalendarStrings>",
                        required: false,
                        description:
                            "The words the calendar says: previousMonth, nextMonth, today, selected, unavailable, and events, a function from a day's events to the text read out for them.",
                    },
                    {
                        name: "onselect",
                        type: "(date: string) => void",
                        required: false,
                        description:
                            "Runs with the day when the user selects another one.",
                    },
                    {
                        name: "onmonthchange",
                        type: "(month: string) => void",
                        required: false,
                        description:
                            "Runs with the month when the user moves to another one, with the buttons or the keyboard.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the host element. The calendar is as wide as its container: give it a width where the container is wide.",
                    },
                ],
                variants: [
                    "selected",
                    "events",
                    "min",
                    "max",
                ],
                examples: [
                    {
                        title: "Days with events, and the selected day's list",
                        description:
                            "Weeks from Monday, with the words the app gives the calendar through strings. A day shows a dot per event, three at most. Press a day and its events are listed below; press it again and nothing changes. The arrow keys move between days and on into the next month",
                        code: `<script lang="ts">
    import { Calendar, type CalendarEvent } from "zabi-components";

    const events: CalendarEvent[] = [
        { date: "2026-10-06", label: "Quiz at The Crown" },
        { date: "2026-10-06", label: "Music quiz", tone: "accent" },
        { date: "2026-10-10", label: "Team meetup", tone: "success" },
    ];

    let month = $state("2026-10");
    let selected = $state<string | null>("2026-10-06");
    const dayEvents = $derived(events.filter((event) => event.date === selected));
</script>

<Calendar
    bind:month
    bind:selected
    {events}
    locale="en-GB"
    strings={{
        previousMonth: "Go to previous month",
        nextMonth: "Go to next month",
        today: "this is today",
        selected: "picked",
        events: (list) => \`\${list.length} on the list: \${list.map((event) => event.label).join(", ")}\`,
    }}
/>

<ul>
    {#each dayEvents as event}
        <li>{event.label}</li>
    {/each}
</ul>`,
                    },
                    {
                        title: "Limits, closed days and weeks from Sunday",
                        description:
                            "Days before min and after max are unavailable and the months beyond them cannot be reached; isDateDisabled closes single days, here every Monday. Unavailable days can still be focused and read",
                        code: `<Calendar
    bind:selected
    locale="en-GB"
    weekStartsOn={0}
    min="2026-10-05"
    max="2026-11-20"
    isDateDisabled={(date) => new Date(\`\${date}T00:00:00Z\`).getUTCDay() === 1}
    onselect={(date) => book(date)}
/>`,
                    },
                ],
            },
            {
                name: "PhotoGrid",
                category: "molecules",
                description:
                    "Grid of square photo thumbnails that opens a viewer, with an add tile, a count of the photos not shown, and optional selection.",
                props: [
                    {
                        name: "photos",
                        type: "Photo[]",
                        required: true,
                        description:
                            "The photos: src, thumbSrc (optional), alt, width, height, and optionally caption and id. The grid shows thumbSrc, or src without one. id is the photo's identity where src may repeat or change.",
                    },
                    {
                        name: "columns",
                        type: "number",
                        required: false,
                        defaultValue: "3, 4 or 5 by width",
                        description:
                            "How many columns. Left out, it follows the width of the grid itself: 3 under 480px, 4 from there and 5 from 768px.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        description:
                            "Shows no more than this many photos. The last tile then shows how many more there are, as +12, and opens the viewer at its photo.",
                    },
                    {
                        name: "onopen",
                        type: "(index: number) => void",
                        required: false,
                        description:
                            "Runs with the photo's place in photos when one is opened. Set the viewer's index and open it from here.",
                    },
                    {
                        name: "onadd",
                        type: "() => void",
                        required: false,
                        description:
                            "Puts an Add photo tile first and runs when it is pressed. Open your own file picker or an ImageUpload from it; the grid does not pick files itself.",
                    },
                    {
                        name: "selectable",
                        type: "'single' | 'multiple'",
                        required: false,
                        description:
                            "Makes a press select instead of open: single for one photo (a cover), multiple for any number (to delete). Each tile then has a small button of its own that opens it. In single, pressing the selected photo again changes nothing.",
                    },
                    {
                        name: "selected",
                        type: "string | number | null",
                        required: false,
                        defaultValue: "null",
                        description:
                            "Key of the selected photo (its id, or its src). Bindable. Used with selectable single.",
                    },
                    {
                        name: "selectedKeys",
                        type: "Array<string | number>",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Keys of the selected photos. Bindable. Used with selectable multiple.",
                    },
                    {
                        name: "onselect",
                        type: "({ photo, index, selected, keys }) => void",
                        required: false,
                        description:
                            "Runs when a photo is selected or, in multiple, its selection is cleared.",
                    },
                    {
                        name: "marked",
                        type: "string | number | null",
                        required: false,
                        defaultValue: "null",
                        description:
                            "Key of one photo to mark, such as the cover: its tile shows strings.marked (\"Cover\") on a plate in the top corner and its name ends with it. A press still opens or selects.",
                    },
                    {
                        name: "strings",
                        type: "Partial<PhotoGridStrings>",
                        required: false,
                        description:
                            "The built-in words: addPhoto, photoName (for a photo without alt), morePhotos, openPhoto, keyboardHint, uploading, uploadFailed, retryUpload and marked.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the host element. aria-label and aria-labelledby name the list.",
                    },
                    {
                        name: "onloaderror",
                        type: "(photo: Photo, index: number) => void",
                        required: false,
                        description:
                            "Called once when a thumbnail cannot be loaded, so the page can answer with a new address. A new thumbSrc or src for the same photo is tried at once.",
                    },
                    {
                        name: "onretry",
                        type: "(photo: Photo, index: number) => void",
                        required: false,
                        description:
                            "Puts a Try again button on each photo whose status is error and is called when it is pressed. A photo's status (uploading, with an optional progress from 0 to 1, or error) is drawn on its tile and said in its name.",
                    },
                ],
                variants: [
                    "single",
                    "multiple",
                    "max",
                    "columns",
                ],
                examples: [
                    {
                        title: "A gallery: add, a count of the rest, and a viewer",
                        description:
                            "Square thumbnails, loaded as they come into view. Add photo opens the app's own file picker. With max, the last tile says how many more there are. Press a photo to open it; when the viewer closes, focus is back on the tile of the photo that was showing",
                        code: `<script lang="ts">
    import { PhotoGrid, PhotoViewer, type Photo } from "zabi-components";

    let photos = $state<Photo[]>(data.photos);
    let index = $state(0);
    let open = $state(false);
    let picker: HTMLInputElement;
</script>

<input bind:this={picker} type="file" accept="image/*" multiple class="sr-only" onchange={upload} />

<PhotoGrid
    {photos}
    max={8}
    aria-label="Quiz night photos"
    onopen={(at) => {
        index = at;
        open = true;
    }}
    onadd={() => picker.click()}
/>

<PhotoViewer {photos} bind:index bind:open={open} />`,
                    },
                    {
                        title: "Choosing photos to delete",
                        description:
                            "selectable multiple: a press ticks a photo and another press unticks it, like a checkbox. The small button in the corner of a tile opens that photo",
                        code: `<PhotoGrid
    {photos}
    selectable="multiple"
    bind:selectedKeys
    aria-label="Photos to delete"
    onopen={show}
/>

<Button variant="danger" disabled={selectedKeys.length === 0} onclick={deleteSelected}>
    Delete selected
</Button>`,
                    },
                    {
                        title: "Choosing a cover photo",
                        description:
                            "selectable single: one photo is selected, and pressing it again leaves it selected. Three columns whatever the width",
                        code: `<PhotoGrid {photos} columns={3} selectable="single" bind:selected={cover} aria-label="Cover photo" />`,
                    },
                ],
            },
            {
                name: "PhotoViewer",
                category: "molecules",
                description:
                    "Full-screen photo viewer: swipe or arrow between photos, pinch or double tap to zoom, swipe down or Escape to close.",
                props: [
                    {
                        name: "photos",
                        type: "Photo[]",
                        required: true,
                        description:
                            "The same array PhotoGrid takes. width and height give each photo its box before it has loaded; thumbSrc is shown blurred until the full image is there; alt is read out; caption is shown under the photo.",
                    },
                    {
                        name: "index",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description:
                            "Place in photos of the photo that is showing. Bindable. If photos gets shorter while the viewer is open, it stays on a photo that exists, and the viewer closes when none is left.",
                    },
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Open state. Bindable.",
                    },
                    {
                        name: "actions",
                        type: "PhotoViewerAction[]",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Things to do with the photo showing: id, label, icon, tone (danger), disabled and onclick(photo, index). Up to three are buttons under the photo; with more, two are and the rest are in a menu. The viewer shares, downloads and deletes nothing by itself.",
                    },
                    {
                        name: "onclose",
                        type: "({ reason }) => void",
                        required: false,
                        description:
                            "Runs when the viewer closes itself. reason is escape, close-button or swipe.",
                    },
                    {
                        name: "returnFocus",
                        type: "HTMLElement | string | (() => HTMLElement | string | false | null | undefined) | false | null",
                        required: false,
                        description:
                            "Where focus goes when the viewer closes, instead of back to the tile of the photo that was showing: an element, a CSS selector, or a function returning either, called as it closes, once the page has been updated, so a row that was just added can be found. false leaves focus alone, for you to place. A target that is missing, hidden, disabled or inert falls back to the opener, then to the element with the opener's id, then to the nearest ancestor of the opener that can hold focus (a region with tabindex=-1); while another modal overlay is open, focus stays inside it. The type is ReturnFocusTarget.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Photo viewer",
                        description: "Accessible name of the dialog.",
                    },
                    {
                        name: "strings",
                        type: "Partial<PhotoViewerStrings>",
                        required: false,
                        description:
                            "The built-in words: close, previous, next, counter (shown) and position (read out), loading, loadError, retry, moreActions, showMore, showLess and photoName.",
                    },
                    {
                        name: "portal",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Renders the overlay in document.body, so an ancestor with a transform or clipped overflow cannot trap it. Pass false to render in place.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the dialog panel. The viewer is black behind the photo in both themes; its controls sit on plates in the theme's own surface colour.",
                    },
                    {
                        name: "onloaderror",
                        type: "(photo: Photo, index: number) => void",
                        required: false,
                        description:
                            "Called once when a full image cannot be loaded, so the page can answer with a new address. A new src for the same photo is tried at once.",
                    },
                    {
                        name: "onretry",
                        type: "(photo: Photo, index: number) => void | Promise<void>",
                        required: false,
                        description:
                            "Called when Try again is pressed, before the image is asked for again. Return a promise and the button waits for it, busy: time to fetch a fresh address.",
                    },
                ],
                variants: [
                    "actions",
                ],
                examples: [
                    {
                        title: "Opened from a grid, with actions",
                        description:
                            "Swipe sideways or use the arrow keys to change photo, pinch or double tap to zoom and drag to pan, swipe down or press Escape to close. Share uses the browser's share sheet where there is one; Delete asks first, and the viewer moves to the photo that takes its place",
                        code: `<script lang="ts">
    import { ConfirmDialog, PhotoGrid, PhotoViewer, type PhotoViewerAction } from "zabi-components";
    import Share2 from "@lucide/svelte/icons/share-2";
    import Trash2 from "@lucide/svelte/icons/trash-2";

    let index = $state(0);
    let open = $state(false);
    let toDelete = $state<Photo | null>(null);

    const actions: PhotoViewerAction[] = [
        {
            id: "share",
            label: "Share",
            icon: Share2,
            onclick: (photo) => navigator.share?.({ title: photo.alt, url: photo.src }),
        },
        {
            id: "delete",
            label: "Delete",
            icon: Trash2,
            tone: "danger",
            onclick: (photo) => (toDelete = photo),
        },
    ];
</script>

<PhotoGrid {photos} onopen={(at) => { index = at; open = true; }} />
<PhotoViewer {photos} bind:index bind:open={open} {actions} />

<ConfirmDialog
    open={toDelete !== null}
    variant="danger"
    title="Delete this photo?"
    confirmLabel="Delete"
    onconfirm={() => {
        photos = photos.filter((photo) => photo !== toDelete);
        toDelete = null;
    }}
    oncancel={() => (toDelete = null)}
/>`,
                    },
                    {
                        title: "Captions, and no actions",
                        description:
                            "A caption sits on a plate under the photo, two lines at most; a longer one gets a More button that unfolds it. The second photo here has a long one",
                        code: `<PhotoViewer {photos} bind:index bind:open={open} label="Photos with captions" />`,
                    },
                ],
            },
            {
                name: "Stepper",
                category: "molecules",
                description:
                    "Progress through a multi-step form: each step with a marker and label where there is room, one line of text under a segmented bar where there is not.",
                props: [
                    {
                        name: "steps",
                        type: "(string | { label: string; description?: string; href?: string })[]",
                        required: true,
                        description:
                            "The steps, in order: labels, or objects with a label, a description and an href. A step with an href is a link while it is completed or current, and plain text while it is upcoming; on the current step the link has aria-current=\"step\". A link only goes to its address: it does not change current or call onstepchange. Nothing is rendered without steps.",
                    },
                    {
                        name: "current",
                        type: "number",
                        required: false,
                        defaultValue: "0",
                        description:
                            "Index of the current step, counted from 0. Bindable. A value outside the steps is shown as the nearest step (below the first: the first; past the last: the last); the bound value is left as it was given.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Size of the markers (24, 32 and 40px at the default text size) and the text. A step that can be pressed is a 44px target on a touch screen at every size in the full layout. In the compact layout the segments share the width: with interactive they are narrower than 44px from seven steps on a 320px screen and from eight at 375px, so keep to six there. With long labels, layout auto turns compact sooner.",
                    },
                    {
                        name: "layout",
                        type: "'auto' | 'full' | 'compact'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "full draws every step with its marker and label; compact draws one line of text under a segmented bar. auto is compact while the Stepper itself is narrower than 30rem, or than its labels need to keep every word whole when that is more, and full from there, whatever the width of the screen.",
                    },
                    {
                        name: "orientation",
                        type: "'horizontal' | 'vertical'",
                        required: false,
                        defaultValue: "horizontal",
                        description:
                            "vertical puts the steps under each other, each with its description under its label and a line down to the next. It is the full drawing at every width, down to a 320px screen, so layout is not read. Right-to-left mirrors it.",
                    },
                    {
                        name: "interactive",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Makes the completed steps buttons that go back to that step. The current step and the ones after it are never buttons. A step with an href is a link instead. Without it the Stepper only shows progress.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Progress",
                        description:
                            "Accessible name of the navigation landmark. Translate it with strings.",
                    },
                    {
                        name: "strings",
                        type: "Partial<StepperStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: position (\"Step 2 of 3\"), stepLabel (what a screen reader reads for a step) and announcement (read out when the step changes). All three are functions.",
                    },
                    {
                        name: "onstepchange",
                        type: "(index: number) => void",
                        required: false,
                        description:
                            "Called with the index of the step a press went back to. Only with interactive.",
                    },
                ],
                variants: [
                    "sm",
                    "md",
                    "lg",
                    "auto",
                    "full",
                    "compact",
                    "horizontal",
                    "vertical",
                    "interactive",
                ],
                examples: [
                    {
                        title: "Basic stepper",
                        description:
                            "Three steps and the app's own Back and Next buttons. As wide as its container: full here on a wide screen, compact on a phone",
                        code: `<Stepper steps={["Details", "Ratings", "Result + notes"]} bind:current />

<Button variant="outline" disabled={current === 0} onclick={() => (current -= 1)}>Back</Button>
<Button disabled={current === 2} onclick={() => (current += 1)}>Next</Button>`,
                    },
                    {
                        title: "A three-step form",
                        description:
                            "A form on a phone with a StickyActionBar. The Stepper reads the new step out by itself; moving focus to the step's heading is the app's job, done here after each change",
                        code: `<script lang="ts">
    import { tick } from "svelte";

    const steps = ["Details", "Ratings", "Result + notes"];
    let current = $state(0);
    let heading: HTMLElement | undefined = $state();

    async function go(to: number) {
        current = to;
        await tick();
        heading?.focus();
    }
</script>

<form onsubmit={save}>
    <Stepper {steps} {current} />
    <h2 bind:this={heading} tabindex="-1">{steps[current]}</h2>

    {#if current === 0}
        <Input id="place" label="Place" bind:value={visit.place} />
    {:else if current === 1}
        <Rating label="Quiz" bind:value={visit.quiz} />
    {:else}
        <Textarea id="notes" label="Notes" bind:value={visit.notes} />
    {/if}

    <StickyActionBar label="Log visit">
        {#if current > 0}
            <Button variant="ghost" size="lg" onclick={() => go(current - 1)}>Back</Button>
        {/if}
        {#if current < steps.length - 1}
            <Button size="lg" onclick={() => go(current + 1)}>Next</Button>
        {:else}
            <Button type="submit" size="lg">Save visit</Button>
        {/if}
    </StickyActionBar>
</form>`,
                    },
                    {
                        title: "Going back to a completed step",
                        description:
                            "With interactive, the steps before the current one are buttons. The current step and the ones after it are not, so nothing can be skipped",
                        code: `<Stepper
    steps={["Details", "Ratings", "Result + notes"]}
    bind:current
    interactive
    onstepchange={(index) => console.log("back to", index)}
/>`,
                    },
                    {
                        title: "Layouts, sizes and descriptions",
                        description:
                            "The two layouts side by side, forced with layout; the three sizes; and steps with a line under the label",
                        code: `<Stepper {steps} current={1} layout="full" />
<Stepper {steps} current={1} layout="compact" />

<Stepper {steps} current={1} size="sm" />
<Stepper {steps} current={1} size="lg" />

<Stepper
    steps={[
        { label: "Details", description: "Place and date" },
        { label: "Ratings", description: "Quiz, food and mood" },
        { label: "Result + notes", description: "Score and what happened" },
    ]}
    current={1}
/>`,
                    },
                    {
                        title: "Translated",
                        description:
                            "Every built-in string is replaceable. The state words are part of stepLabel, so a language can order the sentence its own way",
                        code: `<Stepper
    steps={["Details", "Ratings", "Result + notes"]}
    bind:current
    label="Review progress"
    strings={{
        position: (step, total) => \`Part \${step} of \${total}\`,
        stepLabel: (step, total, label, state) =>
            \`Part \${step} of \${total}: \${label}, \${
                { completed: "done", current: "you are here", upcoming: "still to do" }[state]
            }\`,
        announcement: (step, total, label) => \`Now on part \${step} of \${total}: \${label}\`,
    }}
/>`,
                    },
                    {
                        title: "Vertical",
                        description:
                            "The steps under each other, each with its description under its label: for a side column, or steps that need a sentence each. The same on a phone as on a wide screen",
                        code: `<Stepper
    steps={[
        { label: "Details", description: "Place and date of the visit" },
        { label: "Ratings", description: "Quiz, food and mood, one to five" },
        { label: "Result + notes", description: "The score, and what happened" },
    ]}
    current={1}
    orientation="vertical"
/>`,
                    },
                    {
                        title: "Steps that are pages",
                        description:
                            "A step with an href is a link while it is completed or current; an upcoming one is plain text. Each page of the flow renders the Stepper with its own current",
                        code: `<Stepper
    steps={[
        { label: "Cart", href: "/checkout/cart" },
        { label: "Delivery", href: "/checkout/delivery" },
        { label: "Payment", href: "/checkout/payment" },
    ]}
    current={1}
    orientation="vertical"
/>`,
                    },
                ],
            },
            {
                name: "Pagination",
                category: "molecules",
                description:
                    "Page navigation for tables and lists: numbered pages with Previous and Next, as buttons or as real links. The app owns the data and the page.",
                props: [
                    {
                        name: "pageCount",
                        type: "number",
                        required: true,
                        description:
                            "How many pages there are. Nothing is rendered for fewer than 2; if the row goes away while focus is in it, the app has to move focus. A fraction is dropped (4.9 is 4 pages). A total that is not a finite number is 0 pages. Any large total is fine. Page numbers are plain digits, not formatted for a locale, so they match on the server and in the browser.",
                    },
                    {
                        name: "page",
                        type: "number",
                        required: false,
                        defaultValue: "1",
                        description:
                            "The current page, counted from 1. Bindable. A value outside the pages is shown as the nearest page (below the first: the first; past the last: the last); the bound value is left as given. With href a press never changes it: the address, or the data loaded for it, decides, so pass the page from there. A bind:page that is not connected to the address does not change on a click.",
                    },
                    {
                        name: "onpagechange",
                        type: "(page: number) => void",
                        required: false,
                        description:
                            "Called with the page a press asked for. As buttons it is called after page has changed. With href it is called for a plain click and page is not changed: the person asked for that page, and the navigation may still be cancelled, fail or end elsewhere. Not called for a press on the current page, or for a link opened with a modifier key.",
                    },
                    {
                        name: "href",
                        type: "(page: number) => string",
                        required: false,
                        description:
                            "Gives the address of a page. Every page, Previous and Next is then a real link: Cmd-click works, and so does the row without JavaScript. Left out, they are buttons. A plain click follows the link and calls onpagechange, but leaves page to the app, so a cancelled, refused or failed navigation leaves the row on the page that is really shown. Keep filters and sorting in the address too. With href, bind:page does not change page on a press: the address decides. Focus stays on the pressed link after a navigation: the nav carries data-sveltekit-keepfocus, which SvelteKit 2 reads, and when a router has moved focus to the body after a press (SvelteKit 3 does) the component puts it back without scrolling. Pass data-sveltekit-keepfocus=\"off\" to opt out of both. Loading: once navigating.to has been set for about 300 ms, put aria-busy and a skeleton on the list and show your own status text such as Loading page 3; Pagination announces Page 3 of 10 when the page has changed. A page title that includes the page number may be announced as well as our status: set strings.status to return an empty string (a title with the page number is good practice), or else leave the number out of the title.",
                    },
                    {
                        name: "siblings",
                        type: "number",
                        required: false,
                        defaultValue: "1",
                        description:
                            "Pages shown either side of the current one, from 0 to 5. With more than 2 * siblings + 5 pages the row is always that long, so it does not change length as someone steps through it. A gap never hides a single page: that page is shown.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Pagination",
                        description:
                            "Accessible name of the navigation landmark. Give each one on a page its own name, such as Orders pages. Translate the default with strings.",
                    },
                    {
                        name: "strings",
                        type: "Partial<PaginationStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: label, previous, next, pageLabel (the name of a page's control, a function) and status (read out when the page changes, a function). Two paginations for one table each read the page out.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description: "Extra classes for the nav element. Other attributes land on it as well.",
                    },
                ],
                examples: [
                    {
                        title: "Basic pagination",
                        description:
                            "Buttons, with the page bound and the rows the app shows worked out from it. Previous and Next are unavailable at the two ends",
                        code: `<script lang="ts">
    const perPage = 10;
    let page = $state(1);
    const rows = $derived(orders.slice((page - 1) * perPage, page * perPage));
</script>

<Table {rows} />
<Pagination bind:page pageCount={Math.ceil(orders.length / perPage)} label="Orders pages" />`,
                    },
                    {
                        title: "Links",
                        description:
                            "With href every control is a real link, so Cmd-click and the row without JavaScript both work. The page comes from the address and the app loads the data for it; a click does not change page by itself, so a cancelled or failed navigation cannot leave the row on the wrong page. Filters and sorting stay in the address by copying it",
                        code: `<script lang="ts">
    import { page as route } from "$app/state";

    let { data } = $props();

    /** The address of a page: this one, with only the page number changed, so ?status=open&sort=date stay. */
    function addressOf(n: number) {
        const query = new URLSearchParams(route.url.searchParams);
        query.set("page", String(n));
        return \`\${route.url.pathname}?\${query}\`;
    }
</script>

<!-- page comes from the load for the address, not from a binding. data-sveltekit-keepfocus keeps focus on the
     control after the navigation, and the control moves it to the current page if Next or Previous went away. -->
<Pagination
    page={data.page}
    pageCount={data.pageCount}
    href={addressOf}
    label="Orders pages"
    data-sveltekit-keepfocus
/>`,
                    },
                    {
                        title: "Large totals and siblings",
                        description:
                            "A thousand pages is the same short row: the first and last page, the current one and its siblings, and a gap where pages are left out. A gap that would hide one page shows that page",
                        code: `<Pagination bind:page pageCount={1000} />
<Pagination bind:page pageCount={1000} siblings={2} />
<Pagination bind:page pageCount={1000} siblings={0} />`,
                    },
                    {
                        title: "Translated",
                        description:
                            "Every built-in string is replaceable. The visible text of a page is its number, so pageLabel only changes what a screen reader says",
                        code: `<Pagination
    bind:page
    pageCount={12}
    strings={{
        label: "Sidnumrering",
        previous: "Föregående",
        next: "Nästa",
        pageLabel: (page) => \`Sida \${page}\`,
        status: (page, total) => \`Sida \${page} av \${total}\`,
    }}
/>`,
                    },
                ],
            },
            {
                name: "Breadcrumbs",
                category: "molecules",
                description:
                    "The trail from the top of a site to the current page, as links. A long trail collapses its middle behind a button that shows it all.",
                props: [
                    {
                        name: "items",
                        type: "{ label: string; href?: string }[]",
                        required: true,
                        description:
                            "The trail, from the top level to the current page, which is the last one. Nothing is rendered for an empty list. A level with an href is a plain link, so SvelteKit's own link handling and Cmd-click work; one without is text. The last level has aria-current=\"page\" and is not a link, whatever its href, unless linkCurrent is set.",
                    },
                    {
                        name: "maxItems",
                        type: "number",
                        required: false,
                        description:
                            "The most levels drawn at once, from 3. A longer trail shows the first level, a button naming how many are hidden, and the last maxItems - 2 levels. Pressing the button shows them all and moves focus to the first one that was hidden. The button always stands for at least two levels, so a trail one over the limit is shown whole. Left out, or 0: never collapsed.",
                    },
                    {
                        name: "linkCurrent",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Make the last level a link too, when it has an href. It keeps aria-current=\"page\".",
                    },
                    {
                        name: "item",
                        type: "Snippet<[BreadcrumbItem, { index: number; current: boolean }]>",
                        required: false,
                        description:
                            "Draws the inside of a level in place of its label, for an icon beside the text. It is drawn inside the link or the text, so the level keeps its focus ring, its touch target and its title.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Breadcrumb",
                        description:
                            "Accessible name of the navigation landmark. Give each trail on a page its own name when there is more than one. Translate the default with strings.",
                    },
                    {
                        name: "strings",
                        type: "Partial<BreadcrumbsStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: label, and showAll (the name of the button for the hidden levels, a function of how many are hidden).",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        description: "Extra classes for the nav element. Other attributes land on it as well.",
                    },
                ],
                examples: [
                    {
                        title: "Basic breadcrumbs",
                        description:
                            "Links down the trail and the current page last, as text. The separators are decoration: they are not read, and they turn over in a right-to-left page",
                        code: `<Breadcrumbs
    label="Product path"
    items={[
        { label: "Home", href: "/" },
        { label: "Shop", href: "/shop" },
        { label: "Clothes", href: "/shop/clothes" },
        { label: "Jackets" },
    ]}
/>`,
                    },
                    {
                        title: "Collapsed",
                        description:
                            "With maxItems the middle of a long trail is behind a button. Pressing it shows every level, and focus goes to the first one that was hidden so a keyboard or a screen reader carries on from there",
                        code: `<Breadcrumbs items={trail} maxItems={4} />`,
                    },
                    {
                        title: "Long labels",
                        description:
                            "The trail wraps onto more lines on a narrow screen and never scrolls sideways. A label longer than the line wraps within it, so all of it can be read at any zoom",
                        code: `<Breadcrumbs
    items={[
        { label: "Home", href: "/" },
        { label: "A category with a name so long that it cannot fit on a phone in one line", href: "/category" },
        { label: "An even longer page title that is the current page" },
    ]}
/>`,
                    },
                    {
                        title: "Translated",
                        description:
                            "Every built-in string is replaceable, one component at a time or for the whole app with ZabiStringsProvider",
                        code: `<Breadcrumbs
    items={trail}
    maxItems={4}
    strings={{
        label: "Sökväg",
        showAll: (hidden) => \`Visa alla nivåer, \${hidden} dolda\`,
    }}
/>`,
                    },
                ],
            },
            {
                name: "AvatarGroup",
                category: "molecules",
                description:
                    "Row of overlapping avatars for the people in something, with the rest counted as +3.",
                props: [
                    {
                        name: "people",
                        type: "{ name: string; src?: string; picture?: Snippet }[]",
                        required: true,
                        description:
                            "The people, in the order they are shown. A person's picture is an inline drawing in place of src and the initials.",
                    },
                    {
                        name: "max",
                        type: "number",
                        required: false,
                        defaultValue: "4",
                        description:
                            "How many are shown before the rest become +N. Below 1 is 1. One person too many is shown and not counted, so there is never a +1. Fewer are shown when the row has no room for this many.",
                    },
                    {
                        name: "size",
                        type: "'sm' | 'md' | 'lg'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Diameter of each avatar: 24, 32 and 48px.",
                    },
                    {
                        name: "scale",
                        type: "'fixed' | 'text'",
                        required: false,
                        defaultValue: "fixed",
                        description:
                            "fixed keeps the avatars, their overlap and the +N in px; text sets them in rem, so the row grows with the text.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        description:
                            "Accessible name of the list.",
                    },
                    {
                        name: "strings",
                        type: "Partial<AvatarGroupStrings>",
                        required: false,
                        description:
                            "Overrides for the built-in strings: more(count, names), the accessible name of the +N.",
                    },
                    {
                        name: "locale",
                        type: "string",
                        required: false,
                        defaultValue: "—",
                        description:
                            "The language the initials are worked out in; passed to each Avatar. Without it, the page's.",
                    },
                ],
                variants: ["sm", "md", "lg"],
                examples: [
                    {
                        title: "Who's going",
                        description:
                            "Seven people with the default max of 4: four avatars and a +3 that is read as \"and 3 more\"",
                        code: `<AvatarGroup {people} label="Who's going" />`,
                    },
                    {
                        title: "Sizes, max, and one too many",
                        description:
                            "Small with max 3; five people with max 4, where the fifth is shown and not counted; large with max 5",
                        code: `<AvatarGroup {people} size="sm" max={3} label="Members, small" />
<AvatarGroup people={people.slice(0, 5)} label="Members: five, all shown" />
<AvatarGroup {people} size="lg" max={5} label="Members, large" />`,
                    },
                    {
                        title: "Translated, on another surface",
                        description:
                            "strings.more in the app's own words, and the ring between avatars told which surface is under the group",
                        code: `<AvatarGroup
    {people}
    label="Who is coming"
    strings={{ more: (count) => \`plus \${count} others\` }}
    style="--zabi-avatar-ring: var(--color-surface-base)"
/>`,
                    },
                ],
            },
            {
                name: "LineChart",
                category: "molecules",
                description:
                    "A line chart for one or a few series over shared x labels, drawn as plain SVG with a data table behind it. No chart library.",
                props: [
                    {
                        name: "series",
                        type: "{ name: string; points: (number | null)[]; color?: ChartColor; dashed?: boolean }[]",
                        required: true,
                        description:
                            "The lines: a name and one value per x label; null leaves a gap. Up to six keep a colour of their own. dashed draws a line dashed, in the plot and in the key, so a second scenario is told from the first without colour.",
                    },
                    {
                        name: "references",
                        type: "{ value: number; label: string }[]",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Level lines across the plot, for a floor or a target: thin and short-dashed, with the label and the value written at the end of the line. The y axis grows to hold them; one that a given yMin or yMax leaves off the axis is not drawn. Each is also a sentence next to the data table (\"Floor: 50,000\"), so it is said to assistive technology.",
                    },
                    {
                        name: "annotations",
                        type: "{ series?: string; index: number; label: string }[]",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Texts on single points, for a lowest or a highest value: index is the point counted from 0, series the name of its line (the first line without it). The point gets a ring and keeps its marker, and the text stands over it, moved inwards at the sides of the plot so it is not cut. Each text is in the data table too, on the row of its point.",
                    },
                    {
                        name: "noteTitle",
                        type: "string",
                        required: false,
                        defaultValue: "\"Note\"",
                        description:
                            "The heading of the table column that holds the texts of annotations. Without it, the common word chartNote from ZabiStringsProvider.",
                    },
                    {
                        name: "xLabels",
                        type: "string[]",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "The labels along the x axis, one per point. Labels that do not fit are thinned out.",
                    },
                    {
                        name: "yMin",
                        type: "number",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The bottom of the y axis. Without it, the lowest value rounded down to a tick.",
                    },
                    {
                        name: "yMax",
                        type: "number",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The top of the y axis. Without it, the highest value rounded up to a tick.",
                    },
                    {
                        name: "yFormat",
                        type: "'number' | 'percent' | ((value: number) => string)",
                        required: false,
                        defaultValue: "number",
                        description:
                            "How a value is written: number, percent (72 is \"72 %\"), or a function of your own.",
                    },
                    {
                        name: "height",
                        type: "number",
                        required: false,
                        defaultValue: "240",
                        description:
                            "Height of the drawing in px. The width is the container's.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: true,
                        description:
                            "The caption, and what the chart is called.",
                    },
                    {
                        name: "labelHidden",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Keeps the caption for assistive technology and takes it off the screen.",
                    },
                    {
                        name: "legend",
                        type: "boolean",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The key under the plot. Without it, shown when there is more than one series.",
                    },
                    {
                        name: "markers",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "A marker on every point, a different shape per series, so two lines differ by more than colour.",
                    },
                    {
                        name: "showTable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the data table under the chart; otherwise it is there for assistive technology only.",
                    },
                    {
                        name: "xTitle",
                        type: "string",
                        required: false,
                        defaultValue: "",
                        description:
                            "The heading of the table's first column: what the x labels are.",
                    },
                    {
                        name: "valueTitle",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "What the number is, for a chart of one series: the heading of the table's value column and the label in the pane of values. Without it, the series name; unused with more than one series.",
                    },
                    {
                        name: "visible",
                        type: "number",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "Draws only the last this many points; the table still holds every one. Without it, all are drawn.",
                    },
                    {
                        name: "glass",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Stands the chart on a panel of the thick material (frosted glass), for a chart over a wash, a tint or a picture. It is the panel only: the slices and bars are glass with or without it. On a plain card it shows nothing; over a solid brand or accent fill some series colours fall under 3:1.",
                    },
                    {
                        name: "locale",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The language of the built-in number formats. Without it, the runtime's; pass one on a server-rendered page.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Results over time",
                        description: "Two series in percent on a fixed 0 to 100 axis; point at or tap the plot and the values come up in a pane beside the guide",
                        code: "<LineChart\n    label=\"Rätt svar per vecka\"\n    xTitle=\"Vecka\"\n    xLabels={['v. 36', 'v. 37', 'v. 38', 'v. 39', 'v. 40']}\n    series={[\n        { name: 'Vårt lag', points: [62, 68, 71, 66, 78] },\n        { name: 'Snitt', points: [58, 60, 59, 63, 64] },\n    ]}\n    yMin={0}\n    yMax={100}\n    yFormat=\"percent\"\n/>",
                    },
                    {
                        title: "Colours of your own",
                        description: "The six series colours are custom properties on any ancestor; a series may also name a theme colour, here neutral for the line it is measured against",
                        code: "<div style=\"--zabi-chart-1: var(--color-accent)\">\n    <LineChart label=\"Poäng\" xTitle=\"Vecka\" {xLabels} series={[{ name: 'Poäng', points }, { name: 'Mål', points: goal, color: 'neutral' }]} showTable />\n</div>",
                    },
                    {
                        title: "On glass",
                        description: "The same chart on a tint card, without and with glass. Point at either: the values come up in a pane of the same material, which is there with or without glass",
                        code: "<Card tone=\"tint\">\n    <div class=\"grid gap-6 md:grid-cols-2\">\n        <LineChart label=\"Utan glas\" {xLabels} {series} yMin={0} yMax={100} yFormat=\"percent\" height={200} />\n        <LineChart glass label=\"Med glas\" {xLabels} {series} yMin={0} yMax={100} yFormat=\"percent\" height={200} />\n    </div>\n</Card>",
                    },
                    {
                        title: "A floor, a second scenario and the lowest point",
                        description: "A cash forecast: references draws the floor, dashed tells the worse scenario from the expected one without colour, and annotations names the lowest point. All three are in the data table as well: the floor as a sentence, the text on the row of its point",
                        code: "<LineChart\n    label=\"Kassa per månad\"\n    xTitle=\"Månad\"\n    xLabels={['Mar', 'Apr', 'Maj', 'Jun', 'Jul']}\n    series={[\n        { name: 'Väntat', points: [82000, 61000, 14200, 38000, 70000] },\n        { name: 'Sämsta fall', points: [82000, 52000, 30000, 21000, 44000], dashed: true },\n    ]}\n    references={[{ value: 50000, label: 'Golv' }]}\n    annotations={[{ series: 'Väntat', index: 2, label: 'Lägst, 25 maj' }]}\n    noteTitle=\"Anmärkning\"\n    showTable\n/>",
                    },
                ],
            },
            {
                name: "BarChart",
                category: "molecules",
                description:
                    "A bar chart of one set of values in plain SVG: upright or lying bars from zero or a baseline, a mark for a second value, and a data table behind it.",
                props: [
                    {
                        name: "data",
                        type: "{ label: string; value: number; color?: ChartColor; compare?: number; estimated?: number }[]",
                        required: true,
                        description:
                            "The bars, in order. compare is a second value for the same bar (a budget, a target, last period): a mark across the bar, a key that says what the mark is, and a column of the data table. estimated is how much of value is an estimate, a part of it and not on top: 18 with 5 estimated is 13 measured in a bar to 18. The end of the bar is striped for that length, the key names the stripes, and the number is in the tooltip and a column of the data table. A value below zero takes an estimate below zero. With a baseline, a bar that only its estimate brought past the baseline is striped whole, and so is one that would be longer without it.",
                    },
                    {
                        name: "orientation",
                        type: "\"vertical\" | \"horizontal\"",
                        required: false,
                        defaultValue: "\"vertical\"",
                        description:
                            "Which way the bars go. horizontal lays them in rows, each under its own label, so a long label has the width of the chart; the value is at the end of the row and the value axis along the bottom. The drawing is then as tall as its rows unless a height is given. Lying bars follow the reading direction: in a right-to-left page a higher value is further left.",
                    },
                    {
                        name: "baseline",
                        type: "{ value: number; label: string }",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The value the bars start at instead of zero, and what it is called. A bar goes one way from it for more and the other for less, in either orientation, and the axis grows to hold it. Its label and value are written over its line where the bars lie and in the key where they stand, and as a sentence next to the data table.",
                    },
                    {
                        name: "compareTitle",
                        type: "string",
                        required: false,
                        defaultValue: "\"Comparison\"",
                        description:
                            "What the second value of a bar is (\"Budget\", \"Last month\"): the heading of its table column and the word in the key. Without it, the common word chartCompare from ZabiStringsProvider.",
                    },
                    {
                        name: "estimatedTitle",
                        type: "string",
                        required: false,
                        defaultValue: "\"Estimated part\"",
                        description:
                            "What the estimated part of a bar is called (\"Forecast\"): the heading of its table column and the words in the key. Without it, the common word chartEstimated from ZabiStringsProvider.",
                    },
                    {
                        name: "color",
                        type: "ChartColor",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The colour of the bars: primary, accent, success, warning, error, info, neutral, or any CSS colour. Without it, the first series colour.",
                    },
                    {
                        name: "yMax",
                        type: "number",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The top of the value axis, and the ceiling each bar is measured against: with it every bar stands in a track that reaches it, as a Progress does. Without it, the highest value rounded up to a tick and no tracks. Zero is always on the axis, unless a baseline takes its place: then the baseline is, and there are no tracks.",
                    },
                    {
                        name: "yFormat",
                        type: "'number' | 'percent' | ((value: number) => string)",
                        required: false,
                        defaultValue: "number",
                        description:
                            "How a value is written: number, percent (72 is \"72 %\"), or a function of your own.",
                    },
                    {
                        name: "height",
                        type: "number",
                        required: false,
                        defaultValue: "240",
                        description:
                            "Height of the drawing in px. The width is the container's. With orientation=\"horizontal\" and no height given, the drawing is as tall as its rows, and 240 does not apply.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: true,
                        description:
                            "The caption, and what the chart is called.",
                    },
                    {
                        name: "labelHidden",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Keeps the caption for assistive technology and takes it off the screen.",
                    },
                    {
                        name: "showValues",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Writes each value over its bar, while the bars are wide enough for it.",
                    },
                    {
                        name: "showTable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the data table under the chart; otherwise it is there for assistive technology only.",
                    },
                    {
                        name: "categoryTitle",
                        type: "string",
                        required: false,
                        defaultValue: "Category",
                        description:
                            "The heading of the table's first column.",
                    },
                    {
                        name: "valueTitle",
                        type: "string",
                        required: false,
                        defaultValue: "Value",
                        description:
                            "The heading of the table's value column.",
                    },
                    {
                        name: "glass",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Stands the chart on a panel of the thick material (frosted glass), for a chart over a wash, a tint or a picture. It is the panel only: the slices and bars are glass with or without it. On a plain card it shows nothing; over a solid brand or accent fill some series colours fall under 3:1.",
                    },
                    {
                        name: "locale",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The language of the built-in number formats. Without it, the runtime's; pass one on a server-rendered page.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Points per round",
                        description: "Out of ten: yMax is the ceiling, so each bar stands in a track up to it, the way a Progress does",
                        code: "<BarChart\n    label=\"Poäng per runda\"\n    categoryTitle=\"Runda\"\n    valueTitle=\"Poäng\"\n    data={[\n        { label: 'R1', value: 7 },\n        { label: 'R2', value: 9 },\n        { label: 'R3', value: 4 },\n        { label: 'R4', value: 8 },\n    ]}\n    yMax={10}\n/>",
                    },
                    {
                        title: "Games per day",
                        description: "No ceiling, so no tracks: the axis ends at the first round number above the highest bar",
                        code: "<BarChart\n    label=\"Spelade per dag\"\n    categoryTitle=\"Dag\"\n    valueTitle=\"Spelade\"\n    data={[\n        { label: 'Mån', value: 12 },\n        { label: 'Tis', value: 18 },\n        { label: 'Ons', value: 9 },\n        { label: 'Tors', value: 22 },\n        { label: 'Fre', value: 15 },\n    ]}\n/>",
                    },
                    {
                        title: "On glass",
                        description: "The same chart on a tint card, without and with the glass panel under it; the bars are glass in both, and the tracks stay the Progress track",
                        code: "<Card tone=\"tint\">\n    <div class=\"grid gap-6 md:grid-cols-2\">\n        <BarChart label=\"Utan glas\" data={rounds} yMax={10} height={200} />\n        <BarChart glass label=\"Med glas\" data={rounds} yMax={10} height={200} />\n    </div>\n</Card>",
                    },
                    {
                        title: "Glass and flat",
                        description: "The bars are glass by default, as the slices of a PieChart are. Inside data-materials=\"opaque\", as with reduced transparency, more contrast or forced colours, they are the flat fill of a Progress",
                        code: "<div class=\"grid gap-6 md:grid-cols-2\">\n    <BarChart label=\"Glas\" data={rounds} yMax={10} height={200} />\n    <div data-materials=\"opaque\">\n        <BarChart label=\"Platt\" data={rounds} yMax={10} height={200} />\n    </div>\n</div>",
                    },
                    {
                        title: "Against a budget",
                        description: "Each post as a share of its budget: the bars lie under their labels, start at the budget and go either way from it, and the mark is last month. The baseline and the second value are in the data table too",
                        code: "<BarChart\n    orientation=\"horizontal\"\n    label=\"Utfall mot budget\"\n    categoryTitle=\"Post\"\n    valueTitle=\"Utfall\"\n    compareTitle=\"Förra månaden\"\n    yFormat=\"percent\"\n    baseline={{ value: 100, label: 'Budget' }}\n    data={[\n        { label: 'Mat och hushåll', value: 112, compare: 104 },\n        { label: 'Resor till och från jobbet', value: 86, compare: 95 },\n        { label: 'Nöjen', value: 100, compare: 120 },\n        { label: 'El och värme', value: 93, compare: 90 },\n    ]}\n    showTable\n/>",
                    },
                    {
                        title: "Up and down from a baseline",
                        description: "The same props on upright bars: a bar stands on the baseline for more and hangs from it for less, the baseline is named in the key, and the mark is the goal",
                        code: "<BarChart\n    label=\"Poäng mot snittet\"\n    categoryTitle=\"Runda\"\n    valueTitle=\"Poäng\"\n    compareTitle=\"Mål\"\n    baseline={{ value: 6, label: 'Snitt' }}\n    data={[\n        { label: 'R1', value: 7, compare: 8 },\n        { label: 'R2', value: 9, compare: 8 },\n        { label: 'R3', value: 4, compare: 6 },\n        { label: 'R4', value: 8, compare: 7 },\n    ]}\n/>",
                    },
                    {
                        title: "With an estimated part",
                        description: "Wednesday is half over and the days after it are a forecast: estimated is how much of the value is not measured yet, and that part of the bar is striped. The key names it and the data table has a column for it",
                        code: "<BarChart\n    label=\"Sålda biljetter per dag\"\n    categoryTitle=\"Dag\"\n    valueTitle=\"Biljetter\"\n    estimatedTitle=\"Varav prognos\"\n    data={[\n        { label: 'Mån', value: 12 },\n        { label: 'Tis', value: 18 },\n        { label: 'Ons', value: 15, estimated: 6 },\n        { label: 'Tors', value: 22, estimated: 22 },\n        { label: 'Fre', value: 19, estimated: 19 },\n    ]}\n    showTable\n/>",
                    },
                ],
            },
            {
                name: "PieChart",
                category: "molecules",
                description:
                    "A pie chart, or a ring with donut, in plain SVG: parts of a whole, a key with each slice's label, value and share, and a data table behind it.",
                props: [
                    {
                        name: "data",
                        type: "{ label: string; value: number; color?: ChartColor }[]",
                        required: true,
                        description:
                            "The slices, in order, clockwise from twelve o'clock. Keep it to six or fewer; after six the colours repeat.",
                    },
                    {
                        name: "donut",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "A ring, not a full disc.",
                    },
                    {
                        name: "center",
                        type: "Snippet",
                        required: false,
                        description:
                            "What stands in the middle of the ring: the total, or the one share that matters; a Stat fits. Only with donut. Assistive technology reads it.",
                    },
                    {
                        name: "format",
                        type: "'number' | 'percent' | ((value: number) => string)",
                        required: false,
                        defaultValue: "number",
                        description:
                            "How a value is written: number, percent (72 is \"72 %\"), or a function of your own.",
                    },
                    {
                        name: "size",
                        type: "number",
                        required: false,
                        defaultValue: "192",
                        description:
                            "The widest the drawing gets, in px. It shrinks with its container.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: true,
                        description:
                            "The caption, and what the chart is called.",
                    },
                    {
                        name: "labelHidden",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Keeps the caption for assistive technology and takes it off the screen.",
                    },
                    {
                        name: "legend",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "The key beside the drawing: each slice's label, value and share. Without it, show the table.",
                    },
                    {
                        name: "showTable",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Shows the data table under the chart; otherwise it is there for assistive technology only.",
                    },
                    {
                        name: "categoryTitle",
                        type: "string",
                        required: false,
                        defaultValue: "Category",
                        description:
                            "The heading of the table's first column.",
                    },
                    {
                        name: "valueTitle",
                        type: "string",
                        required: false,
                        defaultValue: "Value",
                        description:
                            "The heading of the table's value column.",
                    },
                    {
                        name: "shareTitle",
                        type: "string",
                        required: false,
                        defaultValue: "Share",
                        description:
                            "The heading of the table's share column.",
                    },
                    {
                        name: "glass",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Stands the chart on a panel of the thick material (frosted glass), for a chart over a wash, a tint or a picture. It is the panel only: the slices and bars are glass with or without it. On a plain card it shows nothing; over a solid brand or accent fill some series colours fall under 3:1.",
                    },
                    {
                        name: "locale",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description:
                            "The language of the built-in number formats. Without it, the runtime's; pass one on a server-rendered page.",
                    },
                ],
                variants: ["donut"],
                examples: [
                    {
                        title: "Answers",
                        description: "Right and wrong are states, so they take the theme's status colours by name, and neutral for the rest",
                        code: "<PieChart\n    label=\"Svar\"\n    data={[\n        { label: 'Rätt', value: 14, color: 'success' },\n        { label: 'Fel', value: 4, color: 'error' },\n        { label: 'Överhoppade', value: 2, color: 'neutral' },\n    ]}\n/>",
                    },
                    {
                        title: "Donut",
                        description: "Six categories in the six series colours, with a Stat for the total in the middle of the ring",
                        code: "<PieChart donut label=\"Frågor per kategori\" categoryTitle=\"Kategori\" valueTitle=\"Frågor\" data={categories}>\n    {#snippet center()}\n        <Stat value={40} label=\"frågor\" size=\"sm\" align=\"center\" />\n    {/snippet}\n</PieChart>",
                    },
                    {
                        title: "On glass",
                        description: "The same ring on a tint card, without and with the glass panel under it; the slices are glass in both",
                        code: "<Card tone=\"tint\">\n    <div class=\"grid gap-6 md:grid-cols-2\">\n        <PieChart donut label=\"Utan glas\" data={categories} size={144} />\n        <PieChart glass donut label=\"Med glas\" data={categories} size={144} />\n    </div>\n</Card>",
                    },
                    {
                        title: "Glass and flat",
                        description: "The slices are glass by default: their own colour under a soft veil, with a hairline of light on the rim. Inside data-materials=\"opaque\", as with reduced transparency, more contrast or forced colours, they are the flat fills",
                        code: "<div class=\"grid gap-6 md:grid-cols-2\">\n    <PieChart donut label=\"Glas\" data={categories} size={144} />\n    <div data-materials=\"opaque\">\n        <PieChart donut label=\"Platt\" data={categories} size={144} />\n    </div>\n</div>",
                    },
                ],
            },
        ],
        organisms: [
            {
                name: "TopNavbar",
                category: "organisms",
                description:
                    "Top bar with brand, links, theme toggle and a phone menu that opens as a sheet. Use embedded for a link-only strip inside your own header.",
                props: [
                    {
                        name: "scrollEdge",
                        type: "'auto' | 'always' | 'never'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "When the bar shows the glass and the hairline. auto follows the scroll position (flush at the top, glass once content is under it, and while the inline phone menu is open); always is glass all the time, never is flush all the time. The bar writes the result as data-scrolled-under on itself.",
                    },
                    {
                        name: "strings",
                        type: "Partial<TopNavbarStrings>",
                        required: false,
                        description:
                            "The words the bar says by itself: openMenu and closeMenu (the phone menu's button), menuTitle (the name of the menu sheet) and opensInNewTab (read after a link that opens a new tab).",
                    },
                    {
                        name: "themeModes",
                        type: "'two' | 'three'",
                        required: false,
                        defaultValue: "two",
                        description:
                            "How the theme toggle steps: two flips light and dark, three goes through system, light and dark. As modes of ThemeToggle.",
                    },
                    {
                        name: "themeStorageKey",
                        type: "string | null",
                        required: false,
                        description:
                            "The localStorage key the theme choice is kept under; null keeps nothing. As storageKey of ThemeToggle, whose default applies when left out.",
                    },
                    {
                        name: "themeLabels",
                        type: "Partial<ThemeToggleLabels>",
                        required: false,
                        description:
                            "The texts of the theme toggle's accessible name, for another language. As labels of ThemeToggle.",
                    },
                    {
                        name: "brand",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "The app's name, drawn as text. With a logo it is what a screen reader says",
                    },
                    {
                        name: "logo",
                        type: "Snippet",
                        required: false,
                        defaultValue: "undefined",
                        description: "A drawing in place of the name. Set brand as well: it is the accessible name",
                    },
                    {
                        name: "brandHref",
                        type: "string",
                        required: false,
                        defaultValue: "undefined",
                        description: "When set, the brand is a link",
                    },
                    {
                        name: "items",
                        type: "TopNavbarNavItem[]",
                        required: false,
                        defaultValue: "[]",
                        description:
                            "Built-in nav links (ignored when a nav snippet is provided). Absolute URLs open in a new tab and are marked; set external on an item to force or prevent that.",
                    },
                    {
                        name: "navVariant",
                        type: '"header" | "sidebar"',
                        required: false,
                        defaultValue: '"header"',
                        description: "Layout for built-in link list",
                    },
                    {
                        name: "embedded",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Render only the link list (or nav snippet) inside a nav landmark",
                    },
                    {
                        name: "currentPath",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Active route for built-in links. The phone menu closes when it changes.",
                    },
                    {
                        name: "collapseAt",
                        type: "'sm' | 'md' | 'lg' | 'xl'",
                        required: false,
                        defaultValue: "md",
                        description:
                            "Breakpoint at which the links move from the phone menu into the bar. Raise it when the row has more items than fit at 768px.",
                    },
                    {
                        name: "menu",
                        type: "'sheet' | 'inline'",
                        required: false,
                        defaultValue: "sheet",
                        description:
                            "How the links open below collapseAt. sheet is a modal bottom sheet, as tall as its content up to the full screen; inline is the panel under the bar of 8.1, a disclosure that pushes the page down. In the sheet the actions and a segmented theme choice have a section of their own; getTopNavbarPlace() tells an action whether it is in the bar or the menu.",
                    },
                ],
                variants: [
                    "header",
                    "sidebar",
                    "embedded",
                ],
                examples: [
                    {
                        title: "TopNavbar with inline links",
                        description: "Full bar with items prop",
                        code: '&lt;TopNavbar brand="App" brandHref="/" items={navItems} navVariant="header" currentPath="/" /&gt;',
                    },
                    {
                        title: "Phone menu under the bar",
                        description: "Keep the 8.1 inline panel instead of the sheet",
                        code: '&lt;TopNavbar brand="App" items={navItems} menu="inline" /&gt;',
                    },
                    {
                        title: "Embedded link list",
                        description: "Link row inside your own header layout",
                        code: '&lt;TopNavbar embedded aria-label="Primary" navVariant="header" items={navItems} /&gt;',
                    },
                ],
            },
            {
                name: "SidebarNavigation",
                category: "organisms",
                description:
                    "Sidebar rail with brand row, grouped links, section labels, badges, collapsed and expanded modes, and an optional card layout.",
                props: [
                    {
                        name: "strings",
                        type: "Partial<SidebarNavigationStrings>",
                        required: false,
                        description:
                            "The words the sidebar says by itself: primaryNavigation, secondaryNavigation, sectionNavigation(section), noMatchesTitle, noMatchesDescription(term), and those of the footer (accountAndSettings, openAccountPanel, openAccountPanelFor(name)) and the brand header (brandAlt), which it hands on. The account panel is rendered by the app and takes its own strings.",
                    },
                    {
                        name: "mode",
                        type: "'expanded' | 'collapsed'",
                        required: false,
                        defaultValue: "expanded",
                        description: "Sidebar display mode",
                    },
                    {
                        name: "layout",
                        type: "'rail' | 'card'",
                        required: false,
                        defaultValue: "rail",
                        description: "Rail attaches to the viewport edge; card is a rounded floating panel on a soft surface",
                    },
                    {
                        name: "items",
                        type: "SidebarNavigationItem[]",
                        required: false,
                        defaultValue: "[]",
                        description: "Primary and secondary rows; section groups rows under headings; badge ('New') marks a row, shown as a dot when collapsed, and is part of the link's name",
                    },
                    {
                        name: "currentPath",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Active route path used for selected styling",
                    },
                    {
                        name: "activePrimaryHref",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Parent nav href to highlight when currentPath is a deeper leaf",
                    },
                    {
                        name: "mobile",
                        type: "'none' | 'drawer'",
                        required: false,
                        defaultValue: "none",
                        description:
                            "What the sidebar is below the lg breakpoint (1024px). drawer: the rail is hidden there and the sidebar opens in a Drawer from the start edge, closing when a link in it is followed. This and the next six are passed to SidebarShell.",
                    },
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Whether the drawer is open. Bindable.",
                    },
                    {
                        name: "trigger",
                        type: "Snippet<[{ open, toggle, props }]>",
                        required: false,
                        defaultValue: "—",
                        description:
                            "The button that opens the drawer, rendered in the place of the rail below lg. It gets open (whether the drawer is open), toggle and props; isOpen is the same value as open under its older name. Spread props on it for aria-haspopup and aria-expanded. Optional: a button of your own that sets open does the same.",
                    },
                    {
                        name: "drawerTitle",
                        type: "string",
                        required: false,
                        defaultValue: "aria-label",
                        description:
                            "Heading of the drawer, and its accessible name.",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close",
                        description:
                            "Accessible name of the drawer's close button.",
                    },
                    {
                        name: "onclose",
                        type: "(detail: { reason }) => void",
                        required: false,
                        defaultValue: "—",
                        description:
                            "Fired when the drawer closes itself: escape, backdrop, close-button, navigate or resize.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Navigation links",
                        description:
                            "Accessible name of the scrolling region between header and footer.",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        defaultValue: "Sidebar navigation",
                        description: "Accessible name for the nav landmark",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Extra classes, merged last so they win",
                    },
                    {
                        name: "logoSrc",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Optional logo image URL",
                    },
                    {
                        name: "logoAlt",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Accessible label for the logo image",
                    },
                    {
                        name: "brandName",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Optional product name beside the logo",
                    },
                    {
                        name: "showProfile",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "Render the account row in the footer",
                    },
                    {
                        name: "profileName",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Account display name",
                    },
                    {
                        name: "profileEmail",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Account secondary line",
                    },
                    {
                        name: "profileInitials",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Avatar initials; taken from the name when empty, and a person icon when there is no name",
                    },
                    {
                        name: "showSearch",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description: "Render the search affordance",
                    },
                    {
                        name: "searchMode",
                        type: "'input' | 'button'",
                        required: false,
                        defaultValue: "input",
                        description: "Inline input, or a button that opens your own panel",
                    },
                    {
                        name: "searchPlaceholder",
                        type: "string",
                        required: false,
                        defaultValue: "Search…",
                        description: "Placeholder, and the button label in trigger mode",
                    },
                    {
                        name: "searchValue",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Bindable search term; filters items in input mode",
                    },
                    {
                        name: "searchTriggerIcon",
                        type: "Component",
                        required: false,
                        defaultValue: "Command",
                        description: "Trigger icon in button mode or when collapsed",
                    },
                    {
                        name: "searchTriggerVariant",
                        type: "ButtonVariant",
                        required: false,
                        defaultValue: "outline",
                        description: "Button variant for the search trigger",
                    },
                    {
                        name: "searchTriggerSize",
                        type: "SizeVariant",
                        required: false,
                        defaultValue: "sm",
                        description: "Button size for the search trigger",
                    },
                    {
                        name: "emptyStateTitle",
                        type: "string",
                        required: false,
                        defaultValue: "Create your first navigation item",
                        description: "Heading when there are no items",
                    },
                    {
                        name: "emptyStateDescription",
                        type: "string",
                        required: false,
                        defaultValue: "Add your first sidebar item so users can start navigating your product.",
                        description: "Body copy when there are no items",
                    },
                    {
                        name: "emptyStateActionLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Add navigation item",
                        description: "Call to action when there are no items",
                    },
                    {
                        name: "onnavigate",
                        type: "(item, event) => void",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Fires on item click; call preventDefault for client routing",
                    },
                    {
                        name: "onsearchclick",
                        type: "() => void",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Fires when the search trigger is pressed (button mode)",
                    },
                    {
                        name: "onemptystateaction",
                        type: "() => void",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Fires when the empty-state action is pressed",
                    },
                    {
                        name: "onprofileclick",
                        type: "(event?) => void",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Fires when the account row is pressed",
                    },
                    {
                        name: "profilePanelOpen",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description: "Whether your account panel is open (drives aria-expanded)",
                    },
                    {
                        name: "profilePanelControlsId",
                        type: "string",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Id of your account panel, for aria-controls",
                    },
                    {
                        name: "profilePanel",
                        type: "Snippet",
                        required: false,
                        defaultValue: "\u2014",
                        description: "Snippet rendered as the account panel",
                    },
                ],
                variants: ["expanded", "collapsed"],
                examples: [
                    {
                        title: "Searchable Input Mode",
                        description:
                            "Search input filters visible navigation items while preserving grouped structure.",
                        code: "&lt;SidebarNavigation mode=&quot;expanded&quot; searchMode=&quot;input&quot; items={sidebarNavItems} currentPath=&quot;/revenue&quot; /&gt;",
                    },
                    {
                        title: "Trigger Button Mode",
                        description:
                            "Use a search trigger button to open an adjacent picker panel.",
                        code: "&lt;SidebarNavigation mode=&quot;expanded&quot; searchMode=&quot;button&quot; onsearchclick={() =&gt; (panelOpen = true)} /&gt;",
                    },
                    {
                        title: "A menu button for the drawer",
                        description:
                            "The trigger snippet gets open, toggle and props, as SidebarShell's does",
                        code: `<SidebarNavigation {items} mobile="drawer" bind:open={menuOpen} drawerTitle="Menu">
    {#snippet trigger({ open, toggle, props })}
        <IconButton label={open ? "Close menu" : "Menu"} onclick={toggle} {...props}>
            <Menu size={20} />
        </IconButton>
    {/snippet}
</SidebarNavigation>`,
                    },
                ],
            },
            {
                name: "SidebarShell",
                category: "organisms",
                description:
                    "The chrome of a sidebar with the regions left open: width, surface, collapse behaviour and a scrolling middle. Compose the sidebar molecules into it.",
                props: [
                    {
                        name: "mode",
                        type: "'expanded' | 'collapsed'",
                        required: false,
                        defaultValue: "expanded",
                        description: "Sidebar display mode; passed to every region as collapsed",
                    },
                    {
                        name: "layout",
                        type: "'rail' | 'card'",
                        required: false,
                        defaultValue: "rail",
                        description: "Rail attaches to the viewport edge; card is a rounded floating panel",
                    },
                    {
                        name: "aria-label",
                        type: "string",
                        required: false,
                        defaultValue: "Sidebar navigation",
                        description: "Accessible name for the nav landmark",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Navigation links",
                        description:
                            "Accessible name of the scrolling region between header and footer.",
                    },
                    {
                        name: "mobile",
                        type: "'none' | 'drawer'",
                        required: false,
                        defaultValue: "none",
                        description:
                            "What the sidebar is below the lg breakpoint (1024px). none: the rail, as everywhere. drawer: the rail is hidden there and the same regions open in a Drawer from the start edge, always expanded, with the Drawer's focus trap, Escape and backdrop. It closes when a link in it is followed and when the screen reaches lg. From lg up nothing changes.",
                    },
                    {
                        name: "open",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Whether the drawer is open. Bindable. Only used with mobile drawer.",
                    },
                    {
                        name: "trigger",
                        type: "Snippet<[{ open, toggle, props }]>",
                        required: false,
                        defaultValue: "—",
                        description:
                            "The button that opens the drawer, rendered in the place of the rail below lg. It gets open (whether the drawer is open), toggle and props; isOpen is the same value as open under its older name. Spread props on it for aria-haspopup and aria-expanded. Optional: a button of your own that sets open does the same.",
                    },
                    {
                        name: "drawerTitle",
                        type: "string",
                        required: false,
                        defaultValue: "aria-label",
                        description:
                            "Heading of the drawer, and its accessible name.",
                    },
                    {
                        name: "closeLabel",
                        type: "string",
                        required: false,
                        defaultValue: "Close",
                        description:
                            "Accessible name of the drawer's close button.",
                    },
                    {
                        name: "onclose",
                        type: "(detail: { reason }) => void",
                        required: false,
                        defaultValue: "—",
                        description:
                            "Fired when the drawer closes itself. reason is escape, backdrop, close-button, navigate (a link in it was followed) or resize (the screen reached lg).",
                    },
                    {
                        name: "header",
                        type: "Snippet<[{ collapsed, insetX }]>",
                        required: false,
                        defaultValue: "—",
                        description: "Brand row, search — anything above the scrolling nav area",
                    },
                    {
                        name: "children",
                        type: "Snippet<[{ collapsed, insetX }]>",
                        required: false,
                        defaultValue: "—",
                        description: "The scrolling middle",
                    },
                    {
                        name: "footer",
                        type: "Snippet<[{ collapsed, insetX }]>",
                        required: false,
                        defaultValue: "—",
                        description: "Account row, logout, theme toggle — outside the scroll container",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: "—",
                        description: "Extra classes, merged last so they win",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Composed sidebar",
                        description:
                            "Each region is a snippet handed { collapsed, insetX }, so it matches the shell without re-deriving them.",
                        code: `<SidebarShell mode="collapsed">
  {#snippet header({ collapsed })}
    <SidebarBrandHeader {collapsed} brandName="Zabi" />
  {/snippet}

  <SidebarNavSection title="Main" listAriaLabel="Main" sectionKey="main" {collapsed}>
    <li><a href="/">Dashboard</a></li>
  </SidebarNavSection>

  {#snippet footer({ collapsed, insetX })}
    <SidebarFooter {collapsed} class={insetX} />
  {/snippet}
</SidebarShell>`,
                    },
                    {
                        title: "A menu button that knows whether the drawer is open",
                        description:
                            "The trigger snippet gets open, toggle and props. open is the drawer's state, for the label or the icon; props carries aria-haspopup and aria-expanded",
                        code: `<SidebarShell mobile="drawer" bind:open={menuOpen} drawerTitle="Menu" aria-label="Main">
    {#snippet trigger({ open, toggle, props })}
        <IconButton label={open ? "Close menu" : "Menu"} onclick={toggle} {...props}>
            <Menu size={20} />
        </IconButton>
    {/snippet}
    …
</SidebarShell>`,
                    },
                ],
            },
            {
                name: "SidebarPanel",
                category: "organisms",
                description:
                    "Companion panel for sidebar search-trigger flows: searchable list, selection, badges, and close control; elevated variant matches card sidebars.",
                props: [
                    {
                        name: "variant",
                        type: '"plain" | "elevated"',
                        required: false,
                        defaultValue: '"elevated"',
                        description: "Visual weight of the panel shell",
                    },
                    {
                        name: "items",
                        type: "SidebarPanelItem[]",
                        required: false,
                        defaultValue: "[]",
                        description: "Selectable panel items with optional descriptions and badges",
                    },
                    {
                        name: "searchValue",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Controlled search value for filtering panel items",
                    },
                    {
                        name: "selectedItemId",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Currently selected item id",
                    },
                ],
                variants: [
                    "plain",
                    "elevated",
                ],
                examples: [
                    {
                        title: "Picker panel",
                        description:
                            "Search and select from a dedicated side panel.",
                        code: "&lt;SidebarPanel items={panelItems} bind:selectedItemId bind:searchValue /&gt;",
                    },
                ],
            },
            {
                name: "SidebarAccountPanel",
                category: "organisms",
                description:
                    "Account picker panel: profile, theme row, and logout; composes SidebarPanel with fixed actions.",
                props: [
                    {
                        name: "strings",
                        type: "Partial<SidebarAccountPanelStrings>",
                        required: false,
                        description:
                            "Every word the panel says by itself: panelLabel, title, closeLabel, account, theme, lightMode, darkMode, systemMode, light, dark, system, signOut. listLabel names the list of rows. The log-out row's first line is logoutLabel.",
                    },
                    {
                        name: "themeModes",
                        type: "'two' | 'three'",
                        required: false,
                        defaultValue: "two",
                        description:
                            "two: the theme row flips isLightMode and calls onthemetoggle, and the app switches the page. three: the row steps through system, light and dark, switches the page itself (data-theme on html, as ThemeToggle does) and calls onthememodechange.",
                    },
                    {
                        name: "onthememodechange",
                        type: "(mode: ThemeMode) => void",
                        required: false,
                        description:
                            "With themeModes three: called with the mode the row has switched to.",
                    },
                    {
                        name: "themeStorageKey",
                        type: "string | null",
                        required: false,
                        description:
                            "With themeModes three: the localStorage key the choice is kept under. Default theme, as ThemeToggle; null keeps nothing.",
                    },
                    {
                        name: "profileName",
                        type: "string",
                        required: false,
                        defaultValue: "Account",
                        description: "Primary line in profile row",
                    },
                    {
                        name: "profileEmail",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Subtitle / email",
                    },
                    {
                        name: "panelId",
                        type: "string",
                        required: false,
                        defaultValue: "generated",
                        description: "Stable id for aria-controls from the sidebar",
                    },
                    {
                        name: "variant",
                        type: "'plain' | 'elevated'",
                        required: false,
                        defaultValue: "plain",
                        description: "Panel chrome",
                    },
                ],
                variants: ["plain", "elevated"],
                examples: [
                    {
                        title: "Account panel",
                        description:
                            "Opens from SidebarNavigation profile control",
                        code: "<SidebarAccountPanel profileName=\"Alex\" profileEmail=\"alex@example.com\" />",
                    },
                ],
            },
            {
                name: "AppShell",
                category: "organisms",
                description:
                    "App layout: top bar, scrolling content and a bottom bar, as tall as the screen. An optional navigation is tabs, a rail or a sidebar by width.",
                props: [
                    {
                        name: "canvas",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Paints the shell with the page colour and the brand wash (bg-canvas) instead of the plain page colour, and lets the wash show through the header bar at rest.",
                    },
                    {
                        name: "header",
                        type: "Snippet",
                        required: false,
                        description:
                            "The top bar, an AppBar. It stays at the top of the scrolling area and handles the safe area above it. Or several AppShellHeaderPart blocks, each of which sticks or scrolls away with the content.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description:
                            "The scrolling content, rendered in the element contentElement names. It scrolls its own element, not the window, so SvelteKit does not bring back the scroll position on Back: see AppShell and the browser's Back in THEMING.md.",
                    },
                    {
                        name: "contentElement",
                        type: "'main' | 'div'",
                        required: false,
                        defaultValue: "main",
                        description:
                            "The element around the content. main when the shell is the page. A page has one main element: use div for a shell that sits inside another one.",
                    },
                    {
                        name: "footer",
                        type: "Snippet",
                        required: false,
                        description:
                            "The bottom bar, a BottomTabBar. It lies over the bottom of the scrolling area, so content passes beneath it, and handles the safe area below it.",
                    },
                    {
                        name: "navigation",
                        type: "Snippet<[{ placement: 'tabs' | 'rail' | 'sidebar' }]>",
                        required: false,
                        description:
                            "One navigation, drawn as tabs over the bottom of the screen, a rail or a sidebar by navigationPlacement. Rendered once and placed by CSS, so the server's markup is right at every width. It comes first in the DOM (Tab goes navigation, header, content). As tabs it lies over the bottom like footer, and the footer sits directly above it; as a rail or sidebar it is a full-height column at the inline start and the header, content and footer take the rest. --app-shell-bottom-inset counts the tabs, so a sticky action bar or a floating button clears them; --app-shell-start-inset is the column's width. placement is the forced value, or in auto what the viewport says once mounted (tabs on the server and before mount). AppNavigation is the ready-made content. Without it the shell is exactly what it was.",
                    },
                    {
                        name: "navigationPlacement",
                        type: "'auto' | 'tabs' | 'rail' | 'sidebar'",
                        required: false,
                        defaultValue: "auto",
                        description:
                            "Where the navigation goes. auto follows the viewport in CSS: tabs below 48rem (768px), a rail from 48rem, a sidebar from 64rem (1024px, the breakpoint SidebarShell uses). The others apply at every width. The host carries it as data-navigation-placement.",
                    },
                    {
                        name: "flushTop",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Without a header, leaves out the content's padding for the status bar and the notch, so it starts at the top of the screen and a block of colour can run under the status bar. The content then handles the safe area itself: pad by --app-shell-top-inset, or put an AppBar position=\"static\" in the block. --app-shell-top-inset keeps its value. With a header it does nothing.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes for the host. It is 100dvh tall; pass a height class to put the shell in a frame.",
                    },
                    {
                        name: "style",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Added after the custom properties the host sets: --app-shell-top-inset and --app-shell-bottom-inset, the heights of the header and of what lies over the bottom (the footer, and navigation placed as tabs) with their safe areas, and with a navigation --app-shell-start-inset, the width of the rail or sidebar (0px as tabs). The scroller also sets --app-shell-footer-overlay (the bottom inset with a footer, 0px without), and the host data-scrolled-top and data-scrolled-bottom. While the shell is mounted both are also set on the html element, so an overlay moved to the body can read them.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "Phone layout",
                        description:
                            "Only the middle scrolls. Scroll down and the top bar slides away; the tab bar and the floating button stay. Open it full screen on a phone to try it at size. The safe areas have a size only when the page's viewport meta tag has viewport-fit=cover",
                        code: `<script lang="ts">
    import {
        AppBar,
        AppShell,
        BottomTabBar,
        FloatingActionButton,
        IconButton,
    } from "zabi-components";
    import Bell from "@lucide/svelte/icons/bell";
    import House from "@lucide/svelte/icons/house";
    import Search from "@lucide/svelte/icons/search";
    import Trophy from "@lucide/svelte/icons/trophy";
    import { page } from "$app/state";

    const items = [
        { href: "/", label: "Home", icon: House },
        { href: "/quiz", label: "Quiz", icon: Trophy },
        { href: "/inbox", label: "Inbox", icon: Bell, badge: 3 },
    ];
</script>

<AppShell>
    {#snippet header()}
        <AppBar title="Quiz" collapseOnScroll>
            {#snippet actions()}
                <IconButton variant="ghost" size="lg" label="Search" onclick={search}>
                    <Search size={20} />
                </IconButton>
            {/snippet}
        </AppBar>
    {/snippet}

    <!-- pb-24: room for the last row to scroll clear of the floating button. -->
    <div class="p-4 pb-24">…</div>

    <!-- Places itself against the shell, 16px above the tab bar. -->
    <FloatingActionButton label="New quiz" onclick={newQuiz} />

    {#snippet footer()}
        <BottomTabBar {items} active={page.url.pathname} />
    {/snippet}
</AppShell>`,
                    },
                ],
            },
            {
                name: "AppShellHeaderPart",
                category: "organisms",
                description:
                    "One part of an AppShell header: it sticks to the top of the scrolling area or scrolls away with the content, so a filter row can stay while the bar leaves.",
                props: [
                    {
                        name: "sticky",
                        type: "boolean",
                        required: false,
                        defaultValue: "true",
                        description:
                            "Stays at the top under the parts that stick above it (true), or scrolls away with the content (false). The parts that stick stack in document order with no gap and no overlap, however many parts that scroll away are between them. The shell reports only what is stuck as --app-shell-top-inset and scroll-padding-top. The glass and one hairline sit under the lowest stuck part once content is under it; the status bar is covered by whatever is topmost. When the stuck parts would cover more than 40% of the scroller (landscape, 200% text) the lower ones stop sticking and carry data-released. The part writes data-sticky; data-scrolled-under is on the sticky ones.",
                    },
                    {
                        name: "children",
                        type: "Snippet",
                        required: false,
                        description:
                            "The part's content: an AppBar, a search field, a row of filter chips, tabs. An AppBar with largeTitle condenses inside its part; collapseOnScroll is for a header without parts.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description:
                            "Extra classes on the part. Pad with padding, not margin: the shell measures the part's box.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "The bar scrolls away, the filter row stays",
                        description:
                            "Parts go side by side in the header snippet, in the order they are drawn. Nothing but the parts' heights is measured. A header without parts is one block that sticks, as before.",
                        code: `<AppShell>
    {#snippet header()}
        <AppShellHeaderPart sticky={false}>
            <AppBar title="Quizzes" />
        </AppShellHeaderPart>
        <AppShellHeaderPart class="px-4 py-2">
            <FilterChips />
        </AppShellHeaderPart>
    {/snippet}
    <div class="p-4">…</div>
</AppShell>`,
                    },
                    {
                        title: "A large title that leaves, a bar and tabs that stay",
                        description:
                            "The AppBar condenses to its 56px row as it does alone; the tabs stick directly under it.",
                        code: `{#snippet header()}
    <AppShellHeaderPart><AppBar title="Quizzes" largeTitle /></AppShellHeaderPart>
    <AppShellHeaderPart><Tabs {tabs} bind:activeTab fullWidth /></AppShellHeaderPart>
{/snippet}`,
                    },
                ],
            },
            {
                name: "AppNavigation",
                category: "organisms",
                description:
                    "Content for AppShell's navigation slot: one list drawn as a tab bar, a rail or a sidebar by the shell's placement, in CSS alone.",
                props: [
                    {
                        name: "items",
                        type: "BottomTabBarItem[]",
                        required: true,
                        description:
                            "The destinations, as for BottomTabBar: { href, label, icon, activeIcon?, badge? }. activeIcon is drawn instead of icon on the active one (without it icon is drawn with a heavier stroke); badge is a count in the attention colour.",
                    },
                    {
                        name: "active",
                        type: "string",
                        required: false,
                        defaultValue: "the current page",
                        description:
                            "The href of the active destination, or the path of the current page: the one for that page or the closest one above it gets aria-current. Left out, the address is read in the browser; in SvelteKit pass page.url.pathname so the server marks it too.",
                    },
                    {
                        name: "label",
                        type: "string",
                        required: false,
                        defaultValue: "Main",
                        description:
                            "Accessible name of the navigation landmark. Only one of the two forms is shown, so only one landmark is exposed.",
                    },
                    {
                        name: "badgeLabel",
                        type: "(count: number, item: BottomTabBarItem) => string",
                        required: false,
                        defaultValue: "(count) => `${count} new`",
                        description:
                            "What a count adds to the link's accessible name, after the label and a comma: Inbox, 3 new.",
                    },
                    {
                        name: "badgeMax",
                        type: "number",
                        required: false,
                        defaultValue: "99",
                        description:
                            "Counts above this show as 99+. The accessible name keeps the real count.",
                    },
                    {
                        name: "floating",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Draws the tab bar form as a floating capsule of glass (see BottomTabBar). The rail and the sidebar are unaffected.",
                    },
                    {
                        name: "maxTabs",
                        type: "number",
                        required: false,
                        defaultValue: "5",
                        description:
                            "The most tabs the tab bar shows, More included. With more items it shows the first maxTabs - 1 and a More button that opens the rest as links in a bottom sheet. The rail and the sidebar list every item.",
                    },
                    {
                        name: "collapsed",
                        type: "boolean",
                        required: false,
                        defaultValue: "false",
                        description:
                            "Bindable. Draws the desktop sidebar as the rail; no effect in the tab bar or a rail shell. The app owns the toggle button (aria-expanded, aria-controls).",
                    },
                    {
                        name: "strings",
                        type: "Partial<AppNavigationStrings>",
                        required: false,
                        description: "Overrides for the built-in words: more, the overflow tab's label and the sheet's title.",
                    },
                    {
                        name: "header",
                        type: "Snippet<[{ placement: 'rail' | 'sidebar' }]>",
                        required: false,
                        description:
                            "Above the list in the rail and the sidebar: a logo or a workspace switcher. Not shown as tabs. placement is the shell's; before the shell knows the viewport (the server, before mount) it is sidebar.",
                    },
                    {
                        name: "footer",
                        type: "Snippet<[{ placement: 'rail' | 'sidebar' }]>",
                        required: false,
                        description:
                            "Below the list in the rail and the sidebar: an account row. Not shown as tabs.",
                    },
                    {
                        name: "class",
                        type: "string",
                        required: false,
                        defaultValue: '""',
                        description: "Extra classes for the root element.",
                    },
                ],
                variants: [],
                examples: [
                    {
                        title: "One navigation for every width",
                        description:
                            "Tabs below 768px, a rail from 768px, a sidebar from 1024px, in the markup the server sends. Resize the window to see it move; nothing is mounted again",
                        code: `<script lang="ts">
    import { AppBar, AppNavigation, AppShell } from "zabi-components";
    import Bell from "@lucide/svelte/icons/bell";
    import House from "@lucide/svelte/icons/house";
    import Trophy from "@lucide/svelte/icons/trophy";
    import { page } from "$app/state";

    const items = [
        { href: "/", label: "Home", icon: House },
        { href: "/quiz", label: "Quiz", icon: Trophy },
        { href: "/inbox", label: "Inbox", icon: Bell, badge: 3 },
    ];
</script>

<AppShell>
    {#snippet navigation()}
        <AppNavigation {items} active={page.url.pathname} />
    {/snippet}
    {#snippet header()}
        <AppBar title="Quiz" largeTitle />
    {/snippet}
    <div class="p-4">…</div>
</AppShell>`,
                    },
                ],
            },
        ],
};
