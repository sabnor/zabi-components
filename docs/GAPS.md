# Gaps to fix

Tasks for what apps built on the library needed and did not find. Tick a task in the pull request that fixes it, and keep its number: the changelog and the tests refer to it. The API in a task is a suggestion.

This repository is public: name the component and the need, not the app, its customers or its figures.

## To do

Reported 2026-12-22 by an app on 9.1.0, checked against `main` at `292ed8b6`.

### First

- [ ] **G4 LineChart:** add a reference line, a dashed series and one labelled point ([#7](https://github.com/sabnor/zabi-components/issues/7))
- [ ] **G5 BarChart:** add horizontal bars that start at a value the app sets and go either way, and a mark for a second value per bar
- [ ] **G6 Modal and the other overlays:** add a way to say where focus goes on close, for when the opener is gone or something new was added
- [ ] **G8 Theme CSS:** let an app leave out the classes of components it does not use ([#5](https://github.com/sabnor/zabi-components/issues/5))
- [ ] **G9 `zabi-theme`:** keep the pinned brand colour in light when a role is set for dark only, or print a warning ([#9](https://github.com/sabnor/zabi-components/issues/9))

### Then

- [ ] **G11 Modal:** add a presentation that is a bottom sheet on a phone and a dialog on a desktop
- [ ] **G12 Textarea:** add a `size` that works as on `Input`. The one that did nothing is removed in 10.0.0
- [ ] **G13 DateField:** add a way to pick a month and a year, without a day
- [ ] **G15 Stepper:** add a vertical layout with the description under each step, and steps that are links

## Done

- [x] **G1 Button:** a flat theme keeps its focus ring (9.2.0)
- [x] **G2 DateField and TimeField:** a form can find an invalid field (9.2.0, `data-invalid`)
- [x] **G3 RadioGroup:** `error`, `hint` and `required` (9.2.0)
- [x] **G14 `THEMING.md`:** the dark gradient strengths are right (9.2.0, [#6](https://github.com/sabnor/zabi-components/issues/6))
- [x] **G2 DateField and TimeField:** the control is a select-only `combobox` and carries `aria-invalid` and `aria-required` (10.0.0)
- [x] **G7 ListItem:** `actions` beside a row that opens, never inside its link or button (10.0.0)
- [x] **G10 Modal:** its header and footer are not page landmarks (10.0.0, [#8](https://github.com/sabnor/zabi-components/issues/8))
- [x] **G12 Textarea:** the `size` that did nothing is removed, and `zabi-codemod v10` reports each one still passed (10.0.0)

## Details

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
