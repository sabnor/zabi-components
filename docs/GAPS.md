# Gaps reported by apps

What an app built on the library needed and did not find, or found broken. One row per gap.

- **Workaround** is what the app does today. It goes when the fix ships.
- **Suggestion** is a proposal. The design is decided here.
- **Priority** is what the gap costs the app. High: something a user needs is lost, or the workaround is fragile.
- **Status** is Open, Accepted, Later, Declined or Fixed in a version. A gap with an issue is discussed there.

This repository is public: name the component and the need, not the app, its customers or its figures.

## Reported 2026-12-22, from a budgeting app on 9.1.0

SvelteKit, Svelte 5 and Tailwind 4, with its own theme from `zabi-theme`. Each row was checked again on `main` at `13c00fd`.

| ID | Component | Gap | Workaround | Suggestion | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | Button, `bg-control-gradient` | `--shadow-control-highlight: none` removes the keyboard focus ring from every filled button. `Button`'s own `gradient` comment recommends that value for a flat app. [Details](#g1-a-flat-theme-loses-the-focus-ring) | Set it to `0 0 #0000` | Correct the comment, say it in `THEMING.md`, and draw the ring so that `none` cannot remove it | High | Fixed in 9.2.0 where the browser has style queries (Chromium, Safari); the comment and `THEMING.md` give `0 0 #0000` for everywhere |
| G2 | DateField with `locale` | With an `error`, nothing in the field has `aria-invalid`. The message is announced and tied to the button, but a form cannot find the field to move focus to it. `Input`, `Select` and the native `DateField` have the attribute. [Details](#g2-a-datefield-with-an-error-cannot-be-found) | The form passes the date field's `id` by hand | The `combobox` role that `Select`'s trigger has, which allows `aria-invalid`, or a documented `data-invalid` on every field | High | Fixed in 9.2.0 with `data-invalid="true"` on the button. Fixed in 10.0.0: the button is a select-only `combobox`, named by its label, with `aria-invalid="true"` when it has an error and `aria-required` when required |
| G3 | RadioGroup | No `error` or `hint`. An `error` passed to it lands on the `<fieldset>` as an unknown attribute and shows nothing. `Radio`, `Checkbox`, `Input`, `Select` and `Textarea` have both | A message of the app's own under the group, tied to it with `aria-describedby` | `error` and `hint` as on the other fields | Medium | Fixed in 9.2.0: `error`, `hint` and `required` |
| G4 | LineChart | No reference line, no dashed series and no labelled point | A chart of the app's own | See the issue | Medium | Open, [#7](https://github.com/sabnor/zabi-components/issues/7) |
| G5 | BarChart | Bars are vertical and start at zero. A budget against a limit needs horizontal bars that start at the limit and go either way, with a long label per row and a mark for a second value | A chart of the app's own, about 190 lines | `orientation="horizontal"`, `baseline={{ value, label }}`, and an optional second value per bar, all in the data table too | Medium | Open |
| G6 | Modal | No way to say where focus goes on close. It returns to the opener, which is wrong when the dialog removed that row or added a new one | A 300 ms timeout, then `focus()` | A `returnFocus` prop that takes a selector or a function, on the other overlays as well | Medium | Open |
| G7 | ListItem | A row with `onclick` is one `<button>`, and `trailing` is drawn inside it. A row that opens and also has a switch or a second button becomes a button in a button, which is invalid HTML | Rows built by hand in the budget, the tasks and the lists | An `actions` snippet drawn beside the row's button | Medium | Fixed in 10.0.0: `actions` is drawn beside the row's link or button, never inside it |
| G8 | Theme CSS | Ships the classes of every component, used or not | None | See the issue | Medium | Open, [#5](https://github.com/sabnor/zabi-components/issues/5) |
| G9 | `zabi-theme` | Setting a role for dark only drops the pinned brand colour in light, with no message | Always give both modes | See the issue | Medium | Open, [#9](https://github.com/sabnor/zabi-components/issues/9) |
| G10 | Modal | Its header and footer become page landmarks | None | See the issue | Low | Fixed in 10.0.0: `CardHeader` and `CardFooter`, which Modal is built from, have `role="none"`, [#8](https://github.com/sabnor/zabi-components/issues/8) |
| G11 | Modal, BottomSheet | A short form that is a sheet on a phone and a dialog on a desktop needs both components and a width check in script. `Modal` can only fill the phone's screen | Both are rendered from one snippet, chosen by `innerWidth` | `Modal presentation="auto"`, as `Select` has | Low | Open |
| G12 | Textarea | `size` is accepted and does nothing: `sm` and `lg` give the same classes. Next to `Input size="lg"` the text is smaller (14px against 16px on a desktop) and the inset is 12px against 16px. The prop was once removed on purpose, but the type still has it | None | Make it work as on `Input`, or take it out of the type in the next major | Low | Fixed in 10.0.0 by taking `size` out of the props and the type; `zabi-codemod v10` reports each one still passed. A `size` that works is open |
| G13 | DateField | No field for a month and a year | A `Select` with one option per month, 24 or more | `precision="month"` on `DateField`, with the value as `YYYY-MM` | Low | Open |
| G14 | `THEMING.md` | Gives the old dark gradient strengths | None needed | See the issue | Low | Fixed in 9.2.0, [#6](https://github.com/sabnor/zabi-components/issues/6) |

### G1: a flat theme loses the focus ring

`.bg-control-gradient` puts the highlight first in a list of shadows, and the focus ring is a later item in the same list. `none` is not allowed inside a list, so the whole `box-shadow` becomes invalid. The ring has no `outline` to fall back on.

Measured in Chromium with the published 9.1.0 CSS on a filled button reached with Tab:

| `--shadow-control-highlight` | Computed `box-shadow` | Pixels change on focus |
| --- | --- | --- |
| Not set | highlight and ring | yes |
| `none` | `none` | **no** |
| `0 0 #0000` | ring | yes |

### G2: a DateField with an error cannot be found

A common way to handle a failed save is to focus the first `[aria-invalid="true"]`. With `locale="sv"` and an `error`, the rendered field is a `<button aria-haspopup="dialog">` with `aria-describedby` and a hidden native input, and neither has the attribute. The search goes past the date to the next field, or finds nothing. ARIA does not support `aria-invalid` on the button role, so adding the attribute alone is not enough.

In 10.0.0 the control is a select-only combobox, the pattern the ARIA Authoring Practices give for a control that shows a value and opens a popup to choose another from, and the one `Select`'s trigger already uses. `aria-haspopup="dialog"` is allowed on a combobox, so the calendar and the time picker stay dialogs. The role supports `aria-invalid` and `aria-required`, so both are now set, and a search for `[aria-invalid="true"]` finds the field. `data-invalid` stays. The control is named by its label alone and its value is the text it shows, where the button's name was the label and the value together. A `PickerField` that opens a menu, or that has no name of its own, stays a button.
