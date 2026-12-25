# Gaps to fix

Tasks for what apps built on the library needed and did not find. Tick a task in the pull request that fixes it, and keep its number: the changelog and the tests refer to it. The API in a task is a suggestion.

This repository is public: name the component and the need, not the app, its customers or its figures.

## To do

G2 to G16: reported 2026-12-22 by an app on 9.1.0, checked against `main` at `087af75a`.

G17 to G25: reported 2026-12-24 by another app on 9.1.0, checked against `main` at `c1714c8d` and the held 10.0.0 branch at `1513aad2`. All nine are open in both.

G26 to G32: reported 2026-12-24 by an app on 9.1.0 that is used mostly on a phone, read in `main` at `85b512e5` and the held 10.0.0 branch at `1a44793e`. All seven are open in both.

G62: reported 2026-12-25 by an app on 9.1.0, checked by rendering it from `main` at `8b0933bc` and the 10.0.0 phone branch at `f1f7a518`. Open in both. G33 to G61 are used on other branches.

G63: reported 2026-12-25 by the same app from reading the code, in `main` at `8b0933bc` and the 10.0.0 branch at `5a521224`. The code is the same in both. Not tried on an iPhone, so it may turn out not to be a fault.

### First

- [ ] **G4 LineChart:** add a reference line, a dashed series and one labelled point ([#7](https://github.com/sabnor/zabi-components/issues/7))
- [ ] **G5 BarChart:** add horizontal bars that start at a value the app sets and go either way, and a mark for a second value per bar
- [ ] **G6 Modal and the other overlays:** add a way to say where focus goes on close, for when the opener is gone or something new was added
- [ ] **G7 ListItem:** add a place for a switch or a second button beside a row that opens. `trailing` is drawn inside the row's button
- [ ] **G8 Theme CSS:** let an app leave out the classes of components it does not use ([#5](https://github.com/sabnor/zabi-components/issues/5))
- [ ] **G9 `zabi-theme`:** keep the pinned brand colour in light when a role is set for dark only, or print a warning ([#9](https://github.com/sabnor/zabi-components/issues/9))
- [ ] **G17 Button:** let `--color-action-secondary-text` colour the label of `secondary`. `THEMING.md` lists it, but the button uses `text-headline`, so a light secondary fill in a dark theme gets a light label
- [ ] **G18 FileUpload:** draw the edge of the drop area in `--color-input-border`, as ImageUpload does. It uses `--color-border`, which is 1.48:1 on white in the default light theme; `--color-input-border` is 4.83:1
- [ ] **G19 SortableList:** let the app refuse a move or wait for a server's answer, and let a row's own button move it to any place, such as first
- [ ] **G20 Button and IconButton:** add a way to be unavailable for a moment and keep focus, without the spinner. `disabled` drops focus, and with `aria-disabled` alone the button looks the same and a press still runs `onclick`
- [ ] **G21 Alert:** add a way to keep its live region in the page while there is nothing to say. With `open={false}` the whole element is gone, and a region added with its text is often not read
- [ ] **G26 BottomSheet and Modal:** let the app stop a close, such as `onbeforeclose` that may return `false`. `onclose` runs when it has closed, so what was typed in a form is lost before the app can ask or keep it
- [ ] **G27 BottomSheet and Modal:** add a way for the browser's Back to close the overlay. On a phone Back is the usual way out, and now it leaves the page with the sheet still open
- [ ] **G28 StickyActionBar:** let it stand above a `BottomTabBar` that is fixed without an `AppShell`. It sticks to the bottom of the screen, under the tab bar

### Then

- [ ] **G2 DateField and TimeField:** decide whether the button becomes a `combobox`, so it can have `aria-invalid`. `data-invalid` is there from 9.2.0
- [ ] **G10 Modal:** stop its header and footer from becoming page landmarks ([#8](https://github.com/sabnor/zabi-components/issues/8))
- [ ] **G11 Modal:** add a presentation that is a bottom sheet on a phone and a dialog on a desktop
- [ ] **G12 Textarea:** make `size` work as on `Input`, or deprecate it. It is accepted and does nothing
- [ ] **G13 DateField:** add a way to pick a month and a year, without a day
- [ ] **G15 Stepper:** add a vertical layout with the description under each step, and steps that are links
- [ ] **G16 Checkbox:** add a group with a legend, `hint` and `error`, as `RadioGroup` has. A list of checkboxes needs a `<fieldset>` of the app's own
- [ ] **G22 Heading and Text:** add a way to step the text down until it fits on one line, for a name that must not wrap or be cut. It has to follow the container's width, new text and late fonts
- [ ] **G23 QR code:** add a component that draws one as an SVG with an accessible name, the empty margin scanners need, and dark on light in every theme and in forced colours. Decide whether the encoder is a dependency, an optional peer or passed in
- [ ] **G24 Copy button:** make the one inside CodeBlock a component of its own, for a link or a code. It should also say when copying failed; CodeBlock only logs that to the console
- [ ] **G25 StickyActionBar:** let it stop sticking when the screen is short. Two large buttons cover much of a phone held sideways
- [ ] **G29 BottomTabBar:** let the theme's radius reach the pill of the active tab and the tab itself (`rounded-pill`, `rounded-[20px]`). A theme with square corners gets two round shapes in the bar
- [ ] **G30 BottomSheet:** add a way to turn off only the swipe down, for a long form. `dismissible={false}` turns off Escape, the backdrop and the close button too
- [ ] **G31 AppBar:** add a visible label for the back control. `backLabel` is only its accessible name, so the arrow does not show where it leads
- [ ] **G32 ListItem:** add a flush variant with no side padding, for a list that lines up with the text of the page
- [ ] **G62 Select:** when the app's own options include one with the value `""`, such as "None", treat it as a real choice and leave the placeholder out, in every `presentation`. Now an empty value always adds the placeholder as a first `<option>`, so the native list has two empty choices, and with the library's own list the closed field shows the placeholder instead of the option's label
- [ ] **G63 Modal and BottomSheet:** try on an iPhone whether the keyboard comes up when a dialog opens with focus in a text field (`initialFocus`). Focus moves in a `setTimeout(…, 0)`, and Safari on iOS may open the keyboard only when focus moves within the tap itself; the person would then have to tap the field again. If so, move focus directly in the effect that opens the dialog, and try that on the phone too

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

### G19: a SortableList whose order the server owns

`move()` sets `items` to the new order, announces the move and then calls `onreorder`, whose return value is not used. When the server says no, because someone else changed the list first, the row has already moved and a screen reader has already heard that it did. The app has to put the old order back itself, and nothing says that the move failed.

The `item` snippet gets `handle` and `moveButtons`, which move by dragging or one step at a time. A "Move to first" button in the row has to reorder `items` in the app, and so goes without the announcement, the animation and the focus that a move in the component has.

One way: `onreorder` may return a promise or `false`, with the row marked busy until it settles, and the row state gets a `moveTo(index)`.
