# AGENT19 — Accessibility / UX static review

Scope (read-only, no browser runs): `studio/index.html`, `studio/analysis.html`,
focus rules in `studio/studio.css` (analysis inline CSS included). Where content
is JS-generated (shot rows, worst cards, key handlers), the referenced lines in
`studio/engine.js` / `studio/timeline.js` / `studio/analysis.js` were read only
to verify alt text, names, and keyboard handling. No fixes applied.

**Total: 20 findings — 4 High, 10 Medium, 6 Low.** Passes are listed separately
and are not counted.

---

## High

### F01 — Focus is invisible in both filter/search inputs
- `studio/studio.css:46` sets `input:focus-visible{outline:2px solid var(--acc)}`, but
  `studio/studio.css:117` (`.filterWrap input{outline:none}`) has equal specificity
  (class+type vs type+pseudo-class) and comes later, so it wins. No `:focus-within`
  style on `.filterWrap` (`studio/studio.css:111-114`).
- Same pattern on analysis: `studio/analysis.html:73-75` vs `:358-361`
  (`.searchBox input{outline:none}`), wrapper at `:353-356` has no `:focus-within`.
- Effect: Tab focus in the main filter fields (index `studio/index.html:51`,
  analysis `studio/analysis.html:856`) shows only the text caret; the subtle
  `.5px` border does not change. Fails WCAG 2.4.7 (Focus Visible).
- Fix: drop `outline:none` or add `.filterWrap input:focus-visible{outline:2px solid…}`
  and/or `.filterWrap:focus-within,.searchBox:focus-within{border-color:var(--acc);outline:2px solid var(--acc)}`.

### F02 — Shortcuts help is not an accessible dialog
- `studio/index.html:178-180`: overlay has no `role="dialog"`, `aria-modal`, or
  `aria-labelledby`; the title is a `<b>`, not a heading.
- `studio/engine.js:539-541` only toggles `hidden` — focus is not moved into the
  dialog on open, not trapped while open (background stays tabbable), and not
  returned to the Shortcuts button on close. Esc-to-close does work (`engine.js:568`),
  as does backdrop click (`engine.js:554`).
- Close button `studio/index.html:180` is icon-only text `✕` with no `aria-label`/`title`.
- Fix: `role="dialog" aria-modal="true" aria-labelledby="helpTitle"` (make title an
  `<h2 id="helpTitle">`), focus the close button on open, trap Tab, restore focus to
  `#helpBtn` on close, `aria-label="Close shortcuts"` on the ✕ button.

### F03 — Transport buttons rely on `title` only; play state is not exposed
- `studio/index.html:79-94`: the five icon-only buttons (prev/next shot/frame, play)
  have `title` but no `aria-label`. Title is not a reliable accessible name
  (ignored by touch, inconsistently announced), and the inline SVGs lack
  `aria-hidden="true"`, so they can surface as unnamed images inside the buttons.
- Play/pause state is conveyed only by swapping icons and rewriting `title`
  (`studio/engine.js:405-407`); no `aria-label` change, no `aria-pressed`.
  A screen-reader user cannot tell whether playback is running.
- Fix: `aria-label="Previous shot"` / `"Previous frame"` / `"Next frame"` /
  `"Next shot"`; play button gets dynamic `aria-label="Play"`/`"Pause"` (or
  `aria-pressed`) synced in `togglePlay`; add `aria-hidden="true"` to the SVGs.
  Keep `title` for the mouse shortcut hint. Same minor issue: Export icon SVG at
  `studio/index.html:37` is not `aria-hidden` (text label exists, so Low impact).

### F04 — View-mode "tabs" expose no selected state
- `studio/index.html:24-30`: `role="tablist"`/`role="tab"` with no `aria-selected`,
  no `aria-controls`/`role="tabpanel"`, no roving `tabindex`. Selected mode is
  shown only by the `.on` class (`studio/studio.css:78-81`, toggled at
  `studio/engine.js:419`). The visual `modeLbl` text at `studio/index.html:101`
  is not a live region, so mode changes (buttons or keys 1–5) are silent to AT.
  Arrow keys also step frames globally instead of moving between tabs, so the
  tablist pattern is doubly broken.
- Fix (simplest, avoids arrow-key conflict): drop tab roles, use a labelled group
  of toggle buttons with `aria-pressed` synced in `setMode`. Or implement full tabs
  (selected state, panels, roving tabindex) and exempt arrows within the tablist.

## Medium

### F05 — Analysis timeline canvas: interactive widget announced as a static image
- `studio/analysis.html:785`: `tabindex="0" role="img"` with instructions in the
  label; keyboard support is real (←/→, Shift=±10, Home/End, Enter/Space —
  `analysis.js:1266-1285`) and hinted at `:789`, but `role="img"` tells AT the
  element is a picture. The inspected-frame tooltip (`:786`) is `aria-hidden="true"`,
  and no `aria-valuetext`/live readout ever announces frame, time, shot, or MAE.
  Keyboard users can move but cannot hear where they are.
- Fix: `role="slider"` (or application) with `aria-valuemin/max/now` plus a
  throttled `aria-valuetext` ("frame 2331, 01:17.700, shot 83, MAE 12.4"), or a
  visually-hidden polite readout updated on keyup. Mention Space alongside Enter.

### F06 — Global Space/arrow handler hijacks focused controls (studio page)
- `studio/engine.js:562-575` (loaded by `studio/index.html:194`): Space/arrows are
  intercepted window-wide; only `input`/`textarea` and modifier keys are excluded.
  With focus on a mode button, shot row, or any `<button>`, Space toggles playback
  instead of (or in addition to) activating that button, and ←/→ step frames
  instead of listbox/tab navigation (see F04/F09). Typing keys in the filter are
  safe (input exclusion) — that part is correct.
- Fix: skip handling when the target is/inside `button, a, select, [role=slider],
  [role=tablist], [role=listbox], [tabindex]` — or only handle Space/arrows when
  focus is on `body`/stage — then retest that focused-button activation is clean.

### F07 — `H` (and Esc) open/close help but are not documented anywhere
- Implemented: `studio/engine.js:570` (`h` or `?` opens help), `:568` (Esc closes).
- The help grid `studio/index.html:182-188` documents Space, ←/→, Shift+←/→, 1–5,
  E, J/L — but no row for `H`/`?` or Esc. Since `H` only opens the very dialog that
  fails to mention it, it is undiscoverable. Related: Export button
  (`studio/index.html:36`) has no `title`/hint for `E`, Shortcuts button (`:161`)
  none for `H`, mode buttons (`:25-29`) none for 1–5. Viewer buttons do document
  theirs in `title` (`:79-93`) — good pattern, just inconsistent coverage.
- Fix: add help rows `Toggle this help — H / ?` and `Close — Esc`; add
  `title="Export PNG (E)"`, `title="Shortcuts (H)"`, and 1–5 hints, or
  `aria-keyshortcuts` on those buttons.

### F08 — Studio page: no skip link, no headings, unnamed landmarks
- `studio/index.html` has no skip link (analysis has one: `analysis.html:656`).
  DOM order puts the left panel (111 shot buttons, `:44-54`) before the stage
  (`:56`), so keyboard users must tab through the whole shot list to reach playback.
- No `<h1>`–`<h6>` anywhere: brand is `<b>` (`:18`), panel heads are `<span>`
  (`:45-48`, `:108-111`), section titles are `<div class="sectionTitle">` (`:129` etc.).
  Top bar is a `<div>` (`:12`), and both `<aside>` panels (`:44`, `:107`) are unnamed
  complementary landmarks. Heading navigation and landmark identification are unavailable.
- Fix: skip link to `#viewerBar` (or `#playBtn`); `<h1 class="srOnly">` for the
  studio title; panel heads as `<h2>`; `aria-label="Shots"` / `aria-label="Inspector"`
  on the asides (or label them by their headings).

### F09 — Shot list claims `listbox` but behaves as 111 tab stops
- `studio/index.html:53` (`role="listbox"`) with rows as `<button role="option">`
  (`timeline.js:55-57`). `aria-selected` is maintained (`timeline.js:210-214`) but
  there is no arrow-key/Home/End/typeahead navigation and no roving tabindex —
  every one of the 111 rows is a Tab stop, and rows are natively `<button>`s whose
  Enter/Space activation works regardless of the listbox claim.
- Fix (simplest): remove `listbox`/`option` roles and ship it as a plain button
  list (it already works that way). Or implement the full listbox pattern with
  roving tabindex + arrow navigation.

### F10 — Studio filter input has placeholder-only labelling
- `studio/index.html:51`: `<input id="filter" placeholder="Filter shot, time or block…">`
  — no `<label>`, no `aria-label`. Placeholder is not a persistent name and vanishes
  on typing. (Analysis does this correctly: `studio/analysis.html:856` has
  `aria-label="Filter shots"` inside a `<label>`.)
- Fix: add `aria-label="Filter shots"` (or a visually-hidden `<label for="filter">`).

### F11 — Dynamic state is silent: scrub value, readouts, filter counts
- Scrub slider `studio/index.html:170` is a native range (keyboard-operable — good),
  but `studio/timeline.js:205` only sets `.value`; AT hears a bare number 0–5389,
  not time/shot/MAE. No `aria-valuetext` is ever set.
- Time/shot/frame/mode readouts (`studio/index.html:97-103`) update continuously
  with no live semantics — correctly not `aria-live` per frame, but shot/mode
  changes (the meaningful events) are never announced (see F04).
- Filter counts update as plain text with no live region:
  `studio/analysis.html:858` (set at `analysis.js:525`) and the studio
  `#shotCount` (`studio/index.html:47`, not even updated by `applyFilter`).
- Fix: `aria-valuetext` on `#scrub` (throttled: "00:12.300 · shot 009 · frame 369 ·
  MAE 7.4"); debounced `aria-live="polite"` on shot/mode change only; give filter
  counts `aria-live="polite"`.

### F12 — `--dim2` text fails contrast at small sizes (both pages)
- `--dim2: rgba(235,235,245,.38)` (`studio/studio.css:13`, `studio/analysis.html:26`)
  composited on `#18181c` ≈ rgb(104,104,110) → **≈3.2:1** (computed statically),
  below WCAG AA 4.5:1 for normal text. It is used for 8–11px text throughout:
  panel subs, readouts, captions, table-adjacent labels, chart notes
  (e.g. `studio/studio.css:108,204,217,231`; `studio/analysis.html:145,176,196,314`).
  (`--dim` at .64 ≈ 6.7:1 passes; accent `#0a84ff` ≈ 4.9:1 passes for UI outlines.)
- Fix: raise `--dim2` alpha to ~.55 for text (verify ≥4.5:1 on both panel and
  stage backgrounds), or reserve .38 for borders/decoration only.

### F13 — Plate/anchor alt text is generic and goes stale; stage videos unnamed
- `studio/index.html:67` `alt="nearest traced plate"` and `:134`
  `alt="nearest plate render"` are static strings; the JS only swaps `src`
  (`studio/engine.js:266,275`), so every shot announces the same phrase for
  different images, with no plate id/frame. Adjacent text (`#anchorName`, `:136`)
  partially compensates for the thumb but not for the main plate pane.
- Stage videos (`studio/index.html:59,63,72`) have no `title`/`aria-label`.
  They are muted with no audio track (per `#specChip`, `:34`), so captions are
  N/A — but AT users get three unnamed media elements with no indication of
  which is reference/final/diff.
- Fix: update alt on swap (e.g. `"Traced plate <id>, frame <n>, MAE <x>"`) or use
  `alt=""` for the thumb where adjacent text suffices; add
  `aria-label="Reference video (muted)"` etc. to the three `<video>` elements.

### F14 — Inspector graphics have no text alternative (palette swatches, shot chart)
- Palette: `studio/index.html:148` is an empty `<div id="swatches">`; each swatch
  is a non-focusable `<i>` whose only label is `title="<hex>"`
  (`studio/engine.js:177-182`) — unreachable by keyboard, touch, and most AT.
- Shot chart: `<canvas id="shotChart">` (`studio/index.html:130`) has no
  `role`/`aria-label`/description; the error-profile shape is visual-only
  (the numeric grid at `:120-127` covers only mean/max, not the profile).
- Fix: container `role="img"`/`aria-label` summarising the palette hexes (or a
  visually-hidden list), and `role="img"` + `aria-label` on the chart (aria-describedby
  to a text summary of min/peak frame). Analysis palette does this well
  (hex + share as text, `analysis.js:186-208`) — mirror it.

## Low

### F15 — `studio.css` has no `prefers-reduced-motion` handling
- No such media query exists in `studio/studio.css` (320 lines total). Animations
  affected: button press scale (`:42,45`), toast slide (`:284-286`), scrub thumb
  scale (`:266`). All short/subtle, hence Low. Analysis handles this correctly
  (`studio/analysis.html:648-651`, also neutralises `scroll-behavior:smooth` at `:40`).
- Fix: copy the analysis `:648-651` block into `studio.css`.

### F16 — Analysis shot table: 111 tab stops, mouse-only hint, row `aria-label`
- Hint `studio/analysis.html:859` says "Click any row…" with no keyboard wording,
  though Enter/Space activation works (`analysis.js:556-562`). Every row gets
  `tabIndex=0` (`analysis.js:503`) — 111 extra Tab stops — and an `aria-label`
  on the `<tr>` (`analysis.js:505`) which may override cell contents in some SRs.
  Good parts: `<caption class="srOnly">` (`:863`), `scope="col"`, `aria-sort`
  management (`analysis.js:461-471`), sort glyph `aria-hidden`.
- Fix: roving tabindex (one tabbable row, arrows move) or put a real link/button
  in the first cell; update hint to "Tab to a row, press Enter to open"; drop the
  row `aria-label` so cells read naturally (or keep cells and label only via caption).

### F17 — Studio heat-strip canvas is mouse-only; its legend is hidden from AT
- `<canvas id="heat">` (`studio/index.html:168`) is not focusable and only has
  click/mousemove handlers (`timeline.js:235-239`). The threshold legend is
  `aria-hidden="true"` (`:172`), so the <8 / 8–12 / 12+ colour key is unavailable
  to AT. Mitigation exists: the `#scrub` range (`:170`) is the keyboard path.
- Fix: mark the canvas `aria-hidden="true"` (decorative duplicate of the slider)
  and move the legend text out of the hidden subtree (visually-hidden text version).

### F18 — Small touch targets on studio transport/segmented controls
- Icon buttons 31×30px (`studio/studio.css:196-201`), play 34×30, mode-segment
  buttons `min-height:25px` (`:73-76`), anchor buttons 27px (`:240`); analysis
  `.btn` min-height 30px (`analysis.html:103-108`). These pass WCAG 2.5.8 AA
  (24px) but fall short of 44px platform guidance. Low.
- Fix: bump transport/segment heights toward 36–40px where layout allows.

### F19 — Analysis chart labels are generic; notes are not programmatically linked
- Canvases at `studio/analysis.html:810,816,822,828` have static `role="img"`
  labels ("Histogram of frame MAE…") that convey no values. The adjacent
  `.chartNote` paragraphs (`:811,817,823,829`) carry the actual findings — good
  mitigation — but have no `id`s, so nothing associates note ↔ chart.
  (One chart does set a dynamic label: `analysis.js:367`.)
- Fix: add ids to the notes and `aria-describedby` on each canvas; fold the key
  numbers into the labels where practical.

### F20 — Analysis boot-error box has no alert semantics or focus handling
- `studio/analysis.html:1012-1015`: `#bootError` is unhidden by JS
  (`analysis.js:1306-1309`) with no `role="alert"`/`alertdialog"` and no focus
  move; it renders centred over the (empty) page, discoverable only by browsing.
- Fix: `role="alertdialog" aria-labelledby` → its `<h2>`, and move focus to it
  (or the heading) when shown.

---

## Passes (verified statically, not counted above)

- Documents: `lang="en"` and viewport meta on both pages
  (`index.html:2,5`, `analysis.html:2,5`).
- Analysis page structure is strong: skip link (`analysis.html:656,68-72`),
  `<header>/<main>/<footer>`, `aria-labelledby` sections (`:682,762,795,841,885,899,947`),
  single `<h1>` and ordered `<h2>/<h3>`s, table `<caption class="srOnly">` (`:863`).
- Focus visibility is generally good where not overridden by F01:
  `studio.css:46` (button/input/a), `analysis.html:73-76` (adds canvas, tr),
  row inset outline `analysis.html:391`, skip-link reveal `:72`.
- Reduced motion: analysis `:648-651` is a correct, complete block (F15 is studio-only).
- Colour is never the sole carrier of meaning for tiers: studio tier badge has
  text (`index.html:117`, e.g. "excellent"; class defs `studio.css:219-222`),
  shot badges carry the numeric MAE (`timeline.js:72`), analysis gate tier reads
  "excellent · half-res" (`analysis.html:731`), tail cells are labelled
  `>20/>15/>12` (`:747-749`), MAE table cells are numeric (`analysis.js:513`),
  legend pairs swatches with text (`analysis.html:772-776`), correlation bars
  pair colour/direction with numeric r values (`:834-836`, `analysis.js:281`).
- Thumbnail alt text: analysis worst-frame cards have descriptive alts plus a
  full link `aria-label` (`analysis.js:303-308`); studio shot-list thumbs use
  `alt=""` inside a text-bearing button (`timeline.js:68`) — correct decorative use.
- Keyboard shortcuts that ARE documented: Space, ←/→, Shift+←/→, 1–5, E, J/L
  (`index.html:182-187`) and in viewer-button titles (`:79-93`); implementation
  matches (`engine.js:565-574`), and shortcuts correctly suspend while typing in
  inputs (`engine.js:564`). Only H/? and Esc are undocumented (F07).
- Analysis timeline keyboard operation exists and is hinted
  (`analysis.html:785,789`; arrows/Home/End/Enter in `analysis.js:1266-1285`) —
  the gap is AT announcement, not operability (F05).
- `#toast` uses `role="status"` (`index.html:176`) for copy/export feedback.
- Decorative SVGs are handled in most spots: brand marks `aria-hidden`
  (`index.html:14`, `analysis.html:662`), filter/search icons (`index.html:50`,
  `analysis.html:855`), caveat icon (`analysis.html:992`), sort glyph
  (`analysis.js:469`).
- Analysis palette: bar gets a full text `aria-label` of shares and each swatch
  has hex + share text (`analysis.js:186-208`); coverage bar is backed by visible
  percentage text (`analysis.html:939-941`).
