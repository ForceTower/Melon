# UNES app prototype

The UNES app, iOS and Android side by side, as something you can click through. Every screen is
drawn from the SwiftUI and Compose source with HTML and CSS; there are no screenshots in it.

Open [`index.html`](index.html) in a browser. There is nothing to install, build or serve.

- **Play** shows both phones. Tap, type, drag to scroll, press and hold, pull down to refresh: each phone
  navigates on its own.
- The **navigator** on the left lists every state, grouped by area and screen. `/` searches, `←` and
  `→` step through them, `R` starts the state again.
- **Map** (`M`) lays out every state of a screen, a group or the whole app at once. Click one to play it.
- **Simulate** goes offline, makes the next request fail, and turns feature flags on or off.
- `D` switches light and dark. The pause button stops all motion.

Every state has its own address, such as `index.html#both/messages.empty`,
`#ios/messages.populated` or `#map/both/messages`. Add `?dark`, `?paused` or `?frame` (phones only)
before the `#`.

All people, disciplines, grades and messages are made up (`core/sample.js`).

It shows the apps on `main` as of iOS 1.12.1 and Android 12.13.0, with the Apple Watch and Wear OS apps.

## Trying a new design

New designs are tried here before they are built in the app. On `main` the prototype shows the app as it is, so
work on a branch:

1. Change the screen in its `features/` file, for both platforms, or add a new file for a new feature and load
   it in `index.html`.
2. Give every new situation a state in the `catalog`: empty, loading, error, long text, and the last step of the
   flow. The Map then shows the whole design at once, and each state has a link to review.
3. Compare with the current design by opening `main` in a second window at the same address.
4. Build it in SwiftUI and Compose from the prototype, and merge the prototype change with the app change.

When an app change starts in code instead, update its feature file in the same change, so the next design starts
from the truth.

## How it is built

Plain scripts and styles, loaded by `index.html` in order:

| File | What it holds |
| --- | --- |
| `core/tokens.css` | The colors of `UNESColor` and `MaterialTheme`, light and dark |
| `core/ui.js`, `core/ui.css` | The phones and the shared components, as functions returning HTML |
| `core/runtime.js` | Navigation, sheets, actions, timers and rendering |
| `core/sample.js` | The sample student and the default feature flags |
| `core/system.js`, `core/system.css` | Share sheet, browser, Face ID, passkeys, pickers, lock and home screens |
| `core/shell.js`, `core/shell.css` | The page around the phones |
| `features/<name>.js`, `.css` | One app feature: its screens on both platforms, its behaviour, its states |

When a screen changes in the app, change its feature file here. To add a state, add an entry to that
feature's `catalog`. `features/messages.js` is the file to copy from.

## Writing a feature

```js
(() => {
  const { feature, ui } = window.UNES;
  feature("library", {
    data: (app) => ({ query: "", phase: "ready" }),   // fresh on every launch: app.data.library
    screens: { library: { ios: (app, arg) => html, android: (app, arg) => html } },
    sheets: { "library.advanced": { ios, android, detent: "large" } },
    menus: { "library.sort": (app, arg) => [{ label, icon: { ios, android }, act, checked, danger }] },
    dialogs: { "library.confirm": (app, arg) => ({ title, message, buttons: [{ label, act, role }] }) },
    actions: { search(app, arg, { value, el, dir, x, y }) {} },
    outcomes: [["library.search-error", "Library: the search fails"]],
    catalog: [{ group: "Study", id: "library", title: "Biblioteca", icon: "library", states: [
      { heading: "Search" },
      { id: "library.idle", label: "Before searching", run: (app) => app.tab("me", ["library"]) },
    ] }],
  });
})();
```

A view is a function of `app` that returns an HTML string. After every action the string is patched
into the live page, so scroll positions, focus and CSS transitions survive. Put `data-key` on
repeated rows that can be reordered or removed. Escape every piece of text with `ui.esc`.

Screen options: `statusBar: "light" | "dark"` (content color; or a function), `tabBar: false` (or a
function) to hide the tab bar, `island: (app, arg) => ({ html, expanded })` for a Live Activity.
Sheet options: `detent: "fit" | "medium" | "large" | "full"`, `grabber: false`, `locked: true` (the
backdrop does not dismiss it), `onClose(app, arg)`, `statusBar`. Any option can be a function of `app`.

State options: `only: "ios" | "android"` when the other app has no such state, `note` (one plain
sentence shown under the phones), `device: "watch"` for an Apple Watch or
`device: "wear"` for a Wear OS watch.

### Actions

Elements carry the action to run:

| Attribute | Runs |
| --- | --- |
| `data-act` | On tap |
| `data-hold` | On press and hold |
| `data-input` | While typing or changing a control; the handler gets `{ value }` |
| `data-bind="library.query"` | Writes the value into `app.data.library.query` while typing |
| `data-submit` | On Enter |
| `data-swipe` | On a horizontal swipe; the handler gets `{ dir: "left" \| "right" }` |
| `data-scrub` | While dragging across; the handler gets `{ x, y, phase }`, 0 to 1 |
| `data-at-end` | When the scroll nears the end (`page({ atEnd })`) |

`data-keyboard="number"` on an input picks the keyboard (`text`, `email`, `number`, `decimal`).

Built-in actions: `go:<screen>:<arg>`, `replace:<screen>`, `back`, `tab:<id>`, `root:<screen>`,
`sheet:<name>:<arg>`, `close`, `dialog:<name>:<arg>`, `dismiss`, `menu:<name>:<arg>`, `toast:<text>`,
`state:<state id>`, `refresh`, `none`. Anything else is `<feature>.<action>:<arg>`; the argument is always a string.

### `app`

- Where it runs: `app.ios`, `app.android`, `app.dark`, `app.now` (a `Date`), `app.flags`,
  `app.offline`, `app.outcome` (the outcome picked in Simulate), `app.sample`, `app.data.<feature>`.
- Navigation: `app.push(screen, arg)`, `pop()`, `popToRoot()`, `popTo(screen)`, `replace(screen, arg)`,
  `tab(id, ["a", ["b", arg]])` (tab with that stack), `root(screen, arg)` (outside the tabs).
- Overlays: `sheet(name, arg)`, `closeSheet()`, `closeSheets()`, `dialog(name, arg)`, `closeDialog()`,
  `menu(name, arg, elementOrSelector)`, `toast(text, { icon, action, actionLabel, sticky, ms })`,
  `showKeyboard(kind)` (for a state that shows a focused field).
- Time: `refresh(apply)` shows the pull-to-refresh spinner, then runs `apply`. `after(ms, fn)` runs and re-renders; it never fires in the Map, so a state must look right
  without it. `setNow("2026-10-01T09:41")`.

A state's `run` starts from a clean sample account every time and only has to change what differs.

### `ui`

- Text and icons: `esc`, `when(condition, html)`, `each(list, render)`, `sf(name, size, { weight, color })`
  (SF Symbol names), `md("Filled.Home", size, { color })` (Compose names), `alpha(color, 0.12)`.
- Frame: `page(app, { title, large, back, leading, trailing, header, backdrop, body, footer, scroll, atEnd,
  refresh })`. `refresh` is `true` or an action that calls `app.refresh(apply)`.
  iOS draws a navigation bar (`large` gives the large title). Android draws a Material top bar from
  `title`, or your own pinned `header`. With none of them the page is bare and starts at the very top:
  add `var(--safe-top)` yourself. `trailing` takes `{ icon | text, act, label, color, filled }`.
  In a sheet use `sheetBar(app, { title, leading, trailing })` followed by `<div class="scroll">…</div>`.
- Controls: `button(app, label, { tone: "dark" | "light" | "accent" | "glass" | "neutral", arrow, loading,
  disabled, icon, action })`, `toggle`, `segmented`, `searchField`, `banner`, `eyebrow`, `liveDot`.
- States: `spinner(size, { color, track })`, `activity(app, size)` (the system spinner), `skeleton(w, h)`,
  `placeholder({ art, title, text, action, actionLabel })`.
- Drawing: `mesh("warm" | "cool" | "sun" | "rose" | "fresh" | "hero" | "dusk" | [colors])`, `ring(value, size)`,
  `polyline(values, w, h)`, `disciplineColor(app, discipline)`.
- Outside the app: `lockScreen`, `homeScreen`, `notification`.
- `format`: `grade` (truncates, as the apps do), `decimal`, `day`, `time`, `daysUntil`, `initials`.

Entrance animations are the classes `fade-up`, `slide-in`, `scale-in` and `pop-in`, with
`style="--delay:.1s"`. `press` shrinks a control while it is held. `hscroll` is a horizontal scroller.
`t-title-m` and friends are the Material type scale.

### Styles

Prefix every class with a short feature prefix (`msg-`) and scope what differs with `.ios` and
`.android`. Read colors from the tokens; both themes then work by themselves. Lengths are the source's
points or dp, written as `px`.

### Screens other features open

`home`, `schedule`, `disciplines`, `messages`, `me` (tabs) · `discipline` (id) · `messages.detail` (id) ·
`calendar` · `countdown` (discipline id or none) · `materials`, `materials.discipline` (id),
`materials.detail` (id), `materials.saved`, sheet `materials.upload` (discipline id) · `library`,
`library.results`, `library.work` (id) · `paradoxo`, `paradoxo.discipline` (id), `paradoxo.teacher` (id),
`paradoxo.explore` · `progress`, `progress.flow` · `enrollment`, `enrollment.offers`,
`enrollment.discipline` (id), `enrollment.timetable`, `enrollment.review`, `enrollment.success` ·
`campus`, `campus.activity` (id), `campus.speakers`, `campus.workshops`, `campus.venues`,
`campus.organizations` · `commute`, `commute.follow`, `commute.setup.direction`, `commute.setup.stop`,
`commute.setup.lines` · `assistants`, `connect` (request id) · `settings`, `settings.passkeys`, `licenses` · sheets `me.profile`, `me.logout`,
`me.about`, `me.document` (`certificate` or `history`), `session.reauth` · outside the tabs: `splash`,
`welcome`, `intro`, `login`, `sync`, `ready`, `farewell`.

`window.UNES.parts` holds the pieces one feature draws inside another's screen:
`parts.commuteHero(app, { card })`, `parts.campusEventCard(app)` and `parts.retrospectiveCard(app)` on Hoje,
`parts.materialsEntry(app, disciplineId)` on a discipline.

## Icons

`core/icons.js` maps SF Symbol and Compose icon names to SVG paths. The console names any icon that is
missing. To add one, paste the inside of its SVG under the name: Framework7 (56 × 56) or Lucide (24 × 24,
with a leading `~`) for iOS, Material (24 × 24) for Android.

## Licences

Icons: [Framework7 Icons](core/icons-framework7-LICENSE.txt) (MIT) under SF Symbol names,
[Lucide](core/icons-lucide-LICENSE.txt) (ISC) and Google's Material Icons (Apache 2.0). Android text is
set in [Manrope](fonts/manrope-LICENSE.txt) (SIL OFL 1.1). iOS text uses the system font, so it looks
exactly right on an Apple device. No Apple fonts or symbols are included.
