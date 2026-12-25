# Gaps to fix

Tasks for what apps built on the library needed and did not find. Tick a task in the pull request that fixes it, and keep its number: the changelog and the tests refer to it. The API in a task is a suggestion.

This repository is public: name the component and the need, not the app, its customers or its figures.

## To do

G33 to G39: found 2026-12-24 when an app on 9.1.0 was tried on the 10.0.0 branch at `1a44793`. None is a fault that has to be fixed before 10.0.0.

- [ ] **G33 SortableList:** ignore a press on a move button for a moment after the order has changed. The rows change places at once, so a second tap in the same spot moves the neighbour and undoes the first move
- [ ] **G34 SortableList:** let the app hold the whole list from outside and keep focus (`disabled` drops it), and choose the size of the handle and the move buttons, which are 32px with a mouse
- [ ] **G35 StickyActionBar:** let the app say how short a screen has to be for `shortScreen="scroll"`, and include one held upright. On 320 by 480 upright the bar still covers what is above it. The orientation is there because a keyboard can shrink the page, so decide how to tell the two apart
- [ ] **G36 Button and IconButton:** let `unavailable` keep the ordinary look for a wait shorter than about a second. A button held after every press now flashes grey each time
- [ ] **G37 CopyButton:** tell the app how the copying went, so it can show a message that stays when it failed
- [ ] **G38 Alert:** add a way to have a message read out and not drawn. `live="always"` with `class="sr-only"` works, and still takes a gap in a flex column while it is open. As the last child in a `space-y-*` or `divide-y` box, an empty region adds the space or the line of one more item
- [ ] **G39 Heading and Text:** keep a fixed line height with `fit`. It shrinks with the text, so a name in a tall row sits at the top of it. Refit as well when a loaded `FontFace` is added by script; a stylesheet's `@font-face` is followed already

G42 to G46: reported 2026-12-24 by two apps on 9.1.0 and read in the 10.0.0 branch at `0acb72d`. G62 and G63: reported 2026-12-25 by an app on 9.1.0; G63 is from reading the code and may turn out not to be a fault. For a later release.

- [ ] **G42 Button:** draw an edge on a button that cannot be used when the app sets a width for it, and give the disabled and the loading state an attribute to select on. `--color-action-disabled-border` has a value in both themes and no component reads it
- [ ] **G43 Button:** let the app put an edge on the filled button inside `on-fill`, off by default. A button in one brand colour on a block in another can lack contrast to the block
- [ ] **G44 Toggle:** check whether the switch is still wider inside than out. On 9.1.0 its `scrollWidth` was 42 and its `clientWidth` 40 at 360 and 390px, which trips a test for sideways overflow
- [ ] **G45 Chip:** a way to show progress along the edge while something loads for that chip. A wrapper does it today
- [ ] **G46 Chip:** let a long label wrap to a second line, with a height that grows. It is cut with an ellipsis, and the whole label is only in its `title`, which a touch screen does not show: at 200% text a person who sees loses the end of it
- [ ] **G48 StickyActionBar:** with the keyboard up on a page, the scroll padding counts the keyboard twice where the browser already measures from the visible part, so a field can end with its top 4 to 8px cut off. Same as on 9.1.0. Check on an iPhone before changing it.
- [ ] **G49 ListItem:** on a `flush` row, a picture first in the row covers the left side of the focus ring. The other three sides show.
- [ ] **G50 Select, DateField, TimeField and the other pickers:** an `open` that an app can bind, so `createBackToClose` can close only the picker. Until then Back closes the dialog the picker lies in. Decide first whether the helper could do it for every picker by itself.
- [ ] **G51 New:** a line that says the connection is lost and when it is back. Five apps built their own. Decide between a component and a recipe.
- [ ] **G52 MapView:** a guide to setting up the MapLibre worker. Three apps worked it out on their own.
- [ ] **G53 Heading and Text:** let the app choose how small `fit` may go, and allow more than one line. Today it fits one line down to a fixed size. `fit` can take an object besides `true`, so this breaks nothing.
- [ ] **G54 Button:** a height of 44px with a mouse too, without the larger text of `lg`.
- [ ] **G55 ListItem and the options of RadioGroup:** unavailable but still focusable, so that the reason can be read, as `unavailable` does on Button.
- [ ] **G56 SegmentedControl:** keep a short label, such as a number and its unit, on one line.
- [ ] **G57 Dropdown:** rows that share one `openId` through `bind:open={() => openId === id, (v) => (openId = v ? id : null)}`. Removing the open row and setting `openId` to another row in the same update leaves both menus closed. Since 10.0.0; until then set the other row after a `tick()`.
- [ ] **G58 ConfirmDialog:** stack the two buttons when they do not fit side by side. At 360px with the text at 200% a longer label takes three lines and the button is nearly round. Measured on 9.1.0.
- [ ] **G59 PhotoGrid:** with the text at 200% the plate on a `marked` tile is cut to its first letter and covers half the tile. Measured on 9.1.0.
- [ ] **G60 Form fields:** a way to leave out the asterisk on required fields, for apps that mark the optional ones instead.
- [ ] **G61 Theme files:** let an app that never uses `.zabi-theme-scope` leave its rules out. One app's client CSS grew by 7.9 KB gzip, 17%, from 9.1.0-alpha.0 to 9.1.0.
- [ ] **G62 Select:** when the app's own options include one with the value `""`, such as "None", treat it as a real choice and leave the placeholder out, in every `presentation`. Now an empty value always adds the placeholder as a first `<option>`, so the native list has two empty choices, and with the library's own list the closed field shows the placeholder instead of the option's label
- [ ] **G63 Modal and BottomSheet:** try on an iPhone whether the keyboard comes up when a dialog opens with focus in a text field (`initialFocus`). Focus moves in a `setTimeout(…, 0)`, and Safari on iOS may open the keyboard only when focus moves within the tap itself; the person would then have to tap the field again. If so, move focus directly in the effect that opens the dialog, and try that on the phone too

G1 to G16 were reported 2026-12-22 and G17 to G32, G40, G41 and G47 2026-12-24, by apps on 9.1.0. All are under Done.

## Done

- [x] **G1 Button:** a flat theme keeps its focus ring (9.2.0)
- [x] **G2 DateField and TimeField:** a form can find an invalid field (9.2.0, `data-invalid`); the control is a select-only `combobox` and carries `aria-invalid` and `aria-required` (10.0.0)
- [x] **G3 RadioGroup:** `error`, `hint` and `required` (9.2.0)
- [x] **G4 LineChart:** `references` for a level line, `dashed` on a series and `annotations` for a labelled point (10.0.0, [#7](https://github.com/sabnor/zabi-components/issues/7))
- [x] **G5 BarChart:** `orientation="horizontal"`, a `baseline` the bars start at and go either way from, and `compare` for a mark at a second value (10.0.0)
- [x] **G6 Modal and the other overlays:** `returnFocus` says where focus goes on close: an element, a selector, a function or `false` (10.0.0)
- [x] **G7 ListItem:** `actions` beside a row that opens, never inside its link or button (10.0.0)
- [x] **G8 Theme CSS:** `theme-core` and one `source/*` import for each component, so an app's build holds the classes of the components it lists; the hand-written class rules still ship whole in `theme-core` (10.0.0, [#5](https://github.com/sabnor/zabi-components/issues/5))
- [x] **G9 `zabi-theme`:** a role set for one mode keeps the pinned colour in the other (10.0.0, [#9](https://github.com/sabnor/zabi-components/issues/9))
- [x] **G10 Modal:** its header and footer are not page landmarks (10.0.0, [#8](https://github.com/sabnor/zabi-components/issues/8))
- [x] **G11 Modal:** `presentation="auto"` is a bottom sheet on a touch screen narrower than 640px and a dialog everywhere else (10.0.0)
- [x] **G12 Textarea:** `size` works as on `Input`: `sm`, `md` and `lg` set the padding and the text size (10.0.0)
- [x] **G13 MonthField:** a field of its own for a month and a year (10.0.0)
- [x] **G14 `THEMING.md`:** the dark gradient strengths are right (9.2.0, [#6](https://github.com/sabnor/zabi-components/issues/6))
- [x] **G15 Stepper:** `orientation="vertical"` with the description under each step, and steps with an `href` are links (10.0.0)
- [x] **G16 CheckboxGroup:** a group of checkboxes with a legend, hint and error (10.0.0)
- [x] **G17 Button:** `--color-action-secondary-text` colours what is written on the secondary fill, in every component that draws one (10.0.0)
- [x] **G18 FileUpload:** the drop area has the edge of a field, `--color-input-border` (10.0.0)
- [x] **G19 SortableList:** `onreorder` refuses a move with `false` or a promise, and a row has `busy` and `moveTo(index)` (10.0.0)
- [x] **G20 Button and IconButton:** `unavailable` keeps focus and ignores presses (10.0.0)
- [x] **G21 Alert:** `live="always"` keeps the live region while the alert is closed (10.0.0)
- [x] **G22 Heading and Text:** `fit` steps the text down until it is on one line (10.0.0)
- [x] **G23 QrCode:** a component of its own, with the encoder in the package (10.0.0)
- [x] **G24 CopyButton:** a component of its own, which also says when copying failed (10.0.0)
- [x] **G25 StickyActionBar:** `shortScreen="scroll"` lets go on a short, wide screen (10.0.0)
- [x] **G26 BottomSheet, Modal, SlideUp and Drawer:** `onbeforeclose` can stop a close, at once or with a promise (10.0.0)
- [x] **G27 `createBackToClose`:** the browser's Back closes an overlay (10.0.0)
- [x] **G28 StickyActionBar:** `aboveTabBar` stands on a tab bar that is fixed without an AppShell (10.0.0)
- [x] **G29 BottomTabBar:** two CSS properties for the corners of the pill and the tab (10.0.0)
- [x] **G30 BottomSheet and Modal:** `swipeToClose={false}` turns off only the swipe down (10.0.0)
- [x] **G31 AppBar:** `backText` beside the back arrow (10.0.0)
- [x] **G32 List and ListItem:** `flush`, in line with the text of the page (10.0.0)
- [x] **G40 ConfirmDialog:** `confirmVariant` (10.0.0)
- [x] **G41 StickyActionBar:** a scroll with the keyboard up does not change the page's height (10.0.0)
- [x] **G47 ConfirmDialog:** the second tap of a double tap does not confirm (10.0.0)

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

### G19: a SortableList whose order the server owns

`move()` sets `items` to the new order, announces the move and then calls `onreorder`, whose return value is not used. When the server says no, because someone else changed the list first, the row has already moved and a screen reader has already heard that it did. The app has to put the old order back itself, and nothing says that the move failed.

The `item` snippet gets `handle` and `moveButtons`, which move by dragging or one step at a time. A "Move to first" button in the row has to reorder `items` in the app, and so goes without the announcement, the animation and the focus that a move in the component has.

One way: `onreorder` may return a promise or `false`, with the row marked busy until it settles, and the row state gets a `moveTo(index)`.
