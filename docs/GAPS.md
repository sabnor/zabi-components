# Gaps to fix

Tasks for what apps built on the library needed and did not find. Tick a task in the pull request that fixes it, and keep its number: the changelog and the tests refer to it. The API in a task is a suggestion.

This repository is public: name the component and the need, not the app, its customers or its figures.

## To do

G48, G63 and G64 need an iPhone or a screen reader to try them on. G42 to G65 were reported from 2026-12-24 on, by apps on 9.1.0; G66 to G78 on 2026-12-25, G79 and G80 on 2026-12-26, and G81 to G83 on 2026-12-29. G84 and G85 were found on 2027-01-02, looking through the site at the width of a phone.

- [ ] **G48 StickyActionBar:** with the keyboard up on a page, the scroll padding counts the keyboard twice where the browser already measures from the visible part, so a field can end with its top 4 to 8px cut off. Same as on 9.1.0. Check on an iPhone before changing it.
- [ ] **G63 Modal and BottomSheet:** try on an iPhone whether the keyboard comes up when a dialog opens with focus in a text field (`initialFocus`). Focus moves in a `setTimeout(…, 0)`, and Safari on iOS may open the keyboard only when focus moves within the tap itself; the person would then have to tap the field again. If so, move focus directly in the effect that opens the dialog, and try that on the phone too
- [ ] **G64 Toast:** try with a screen reader whether a toast is read out while a dialog is open. Its region lies outside the dialog, which is `aria-modal`; from the code, not tested. `announce` puts its region inside the dialog.
- [ ] **G85 The smallest phones with text at 200%:** at 320px the examples of SortableList, NavigationMenu, SidebarNavigation and Calendar are wider than the screen when the text is twice the size. At 375px and up they fit, SortableList by 390px.

G1 to G16 were reported 2026-12-22 and G17 to G41 and G47 2026-12-24 and G62 2026-12-25, by apps on 9.1.0. All are under Done.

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
- [x] **G33 SortableList:** a double tap on a move button does not undo the move (10.0.0)
- [x] **G34 SortableList:** `unavailable` holds the list and keeps focus, `controlSize` sets the size of its controls (10.0.0)
- [x] **G35 StickyActionBar:** `shortScreen={{ maxHeight }}`, upright too (10.0.0)
- [x] **G36 Button and IconButton:** `unavailableLook="delayed"` (10.0.0)
- [x] **G37 CopyButton:** `onresult` (10.0.0)
- [x] **G38 `announce(message)`:** read out and not drawn (10.0.0)
- [x] **G39 Heading and Text:** `fit={{ keepLineHeight: true }}` (10.0.0)
- [x] **G40 ConfirmDialog:** `confirmVariant` (10.0.0)
- [x] **G41 StickyActionBar:** a scroll with the keyboard up does not change the page's height (10.0.0)
- [x] **G47 ConfirmDialog:** the second tap of a double tap does not confirm (10.0.0)
- [x] **G42 Button:** documented: `:disabled`, `[aria-disabled=true]` and `[aria-busy=true]` to select on, and an edge in `--color-action-disabled-border` (10.0.0)
- [x] **G43 Button:** documented: an edge in `--color-action-outline-border` for a filled button on a colour block (10.0.0)
- [x] **G44 Toggle:** measured: 40 and 40px with a mouse. By touch it is 42 and 40, from the 44px touch layer, and the row around it does not overflow. Left so, with a test (10.0.0)
- [x] **G45 Chip:** `progress`, a line along the edge while something loads (10.0.0)
- [x] **G46 Chip:** `wrapLabel` (10.0.0)
- [x] **G49 ListItem:** the focus ring of a `flush` row is over its picture (10.0.0)
- [x] **G50 Pickers in an overlay:** `createBackToClose({ pickersFirst: true })` lets Back close only the picker (10.0.0)
- [x] **G51 ConnectionStatus:** a component, not a recipe: a toast is outside an open dialog, and a second drop left the recipe's line standing (10.0.0)
- [x] **G52 MapView:** the guide `map-worker` (10.0.0)
- [x] **G53 Heading and Text:** `fit={{ min, lines }}` (10.0.0)
- [x] **G54 Button:** 44px with a mouse too: documented, `class="min-h-11"` (10.0.0)
- [x] **G55 ListItem and RadioGroup:** `unavailable` on an item and on an option (10.0.0)
- [x] **G56 SegmentedControl:** `wrapLabels={false}` (10.0.0)
- [x] **G57 Dropdown:** rows that share one `openId`, when they read it directly (10.0.0)
- [x] **G58 ConfirmDialog:** the buttons stack when they do not fit (10.0.0)
- [x] **G59 PhotoGrid:** the word on a `marked` tile fits with enlarged text (10.0.0)
- [x] **G62 Select:** the app's own option with an empty value replaces the placeholder (10.0.0)
- [x] **G60 Form fields:** `data-required-marks="none"` (10.0.0)
- [x] **G61 Theme files:** `theme-core` with `theme-dark-core` and `source/*`, without `theme-scope` (10.0.0)
- [x] **G65 Theme:** `data-touch-targets="always"`, controls of at least 44px with a mouse too (10.0.0)
- [x] **G66 Card:** a press or a key on a control inside a card with `onclick` is that control's alone (10.0.0)
- [x] **G67 MapView:** the opening view and `fit()` count the lines, not only the markers (10.0.0)
- [x] **G68 ChipGroup:** a row brings the chosen chip into view when the choice changes, not only on load (10.0.0)
- [x] **G69 ListItem:** its type takes the `data-*`, `aria-*` and other attributes it passes on (10.0.0)
- [x] **G70 Button and IconButton:** `--color-action-tonal-border` and `--action-tonal-border-width`, an edge for `tonal` (10.0.0)
- [x] **G71 Form fields:** `data-field-label`, `data-field-choice` and `data-field-hint`, to set the type of every label and hint in CSS (10.0.0)
- [x] **G72 BottomTabBar:** `--zabi-tabbar-active-icon-color`; documented: `--duration-base: 0s` on the bar stops the fade (10.0.0)
- [x] **G73 ChipGroup:** `clearable`: a press on the chosen chip leaves none chosen (10.0.0)
- [x] **G74 Button:** `flush`: the label of `text` and `ghost` in line with the column (10.0.0)
- [x] **G75 ListItem:** `labelContent` and `descriptionContent` (10.0.0)
- [x] **G76 `ZabiSizeProvider`:** one default size for the controls of an app (10.0.0)
- [x] **G77 BarChart:** `estimated`, a striped part of a bar (10.0.0)
- [x] **G78 Modal and the other overlays:** one that is open in the server's HTML loses focus, and what is typed after it, when it moves to `document.body`; documented, with `portal={false}` as the way out (10.0.0)
- [x] **G79 Drawer:** the title and the close button lie below the status bar, and what is inside clears the notch on a phone on its side (10.0.0)
- [x] **G80 TopNavbar:** on its own at the top of an app that draws under the status bar, it keeps clear of it and of the notch (10.0.0)
- [x] **G81 Modal, BottomSheet, SlideUp and Drawer:** the field that has focus stays above the footer when the part that scrolls gets lower (10.0.0, [#25](https://github.com/sabnor/zabi-components/issues/25))
- [x] **G82 Modal:** `titleClass`, as BottomSheet has (10.0.0, [#26](https://github.com/sabnor/zabi-components/issues/26))
- [x] **G83 A log of what has happened:** an example on the List page, not a component: it has no behaviour of its own (10.0.0, [#27](https://github.com/sabnor/zabi-components/issues/27))
- [x] **G84 The component pages:** every title has an example of its own on the 16 pages that repeated one (docs site, 10.0.0)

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
