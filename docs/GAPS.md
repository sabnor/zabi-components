# Gaps to fix

Tasks for what apps built on the library needed and did not find. Tick a task in the pull request that fixes it, and keep its number: the changelog and the tests refer to it. The API in a task is a suggestion.

This repository is public: name the component and the need, not the app, its customers or its figures.

## To do

Reported 2026-12-22 by an app on 9.1.0, checked against `main` at `087af75a`.

### First

- [ ] **G4 LineChart:** add a reference line, a dashed series and one labelled point ([#7](https://github.com/sabnor/zabi-components/issues/7))
- [ ] **G5 BarChart:** add horizontal bars that start at a value the app sets and go either way, and a mark for a second value per bar
- [ ] **G6 Modal and the other overlays:** add a way to say where focus goes on close, for when the opener is gone or something new was added
- [ ] **G7 ListItem:** add a place for a switch or a second button beside a row that opens. `trailing` is drawn inside the row's button
- [ ] **G8 Theme CSS:** let an app leave out the classes of components it does not use ([#5](https://github.com/sabnor/zabi-components/issues/5))
- [ ] **G9 `zabi-theme`:** keep the pinned brand colour in light when a role is set for dark only, or print a warning ([#9](https://github.com/sabnor/zabi-components/issues/9))

### Then

- [ ] **G2 DateField and TimeField:** decide whether the button becomes a `combobox`, so it can have `aria-invalid`. `data-invalid` is there from 9.2.0
- [ ] **G10 Modal:** stop its header and footer from becoming page landmarks ([#8](https://github.com/sabnor/zabi-components/issues/8))
- [ ] **G11 Modal:** add a presentation that is a bottom sheet on a phone and a dialog on a desktop
- [ ] **G12 Textarea:** make `size` work as on `Input`, or deprecate it. It is accepted and does nothing
- [ ] **G13 DateField:** add a way to pick a month and a year, without a day
- [ ] **G15 Stepper:** add a vertical layout with the description under each step, and steps that are links
- [ ] **G16 Checkbox:** add a group with a legend, `hint` and `error`, as `RadioGroup` has. A list of checkboxes needs a `<fieldset>` of the app's own

## Done

- [x] **G1 Button:** a flat theme keeps its focus ring (9.2.0)
- [x] **G2 DateField and TimeField:** a form can find an invalid field (9.2.0, `data-invalid`)
- [x] **G3 RadioGroup:** `error`, `hint` and `required` (9.2.0)
- [x] **G14 `THEMING.md`:** the dark gradient strengths are right (9.2.0, [#6](https://github.com/sabnor/zabi-components/issues/6))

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
