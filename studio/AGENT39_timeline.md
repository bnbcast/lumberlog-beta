# AGENT39 — Static review: `studio/timeline.js`

Scope: static only (read `timeline.js` in full; cross-checked `index.html`,
`engine.js`, `studio.css`, and the actual `episode.json` / `frames.json` /
`anchors.json` shapes). No browser run. Syntax verified with `node --check`
(exit 0).

**Headline: no active crash / undefined-ref with the shipped data.**
All findings below are one visual-logic bug (F1) plus latent/fragility and
polish items. Nothing here blocks the current single-episode build.

---

## F1 (P2, active visual bug) — Hover tooltip is anchored to the playhead, not the hover position

- `timeline.js:170-174` draws the hover line at `hoverX = hoverFrame / nframes() * w`
  (block-scoped `x`).
- `timeline.js:176` then declares the playhead `const x = S.cur / nframes() * w`.
- `timeline.js:185-189` builds the tooltip label from **hover**Frame/MAE but
  positions the box from the playhead `x` (`let bx = x + 8; if (bx + tw + 14 > w) bx = x - tw - 22;`).

Whenever the pointer hovers anywhere other than the current frame (the normal
case), the box describing the hovered frame appears next to the playhead,
disconnected from the hover line the user is aiming at, and the right-edge
flip test is also computed against the wrong x. Fix: reuse the hover x in the
tooltip block (hoist it out of the `if (hoverFrame >= 0)` at `:170`).

Edge case in the same block (`:188-189`): on a narrow canvas the flip can push
`bx` negative (`x - tw - 22`), clipping the label off the left edge —
`Math.max(6, …)` clamp would prevent it.

## F2 (P2, latent crash) — `buildHeatBase` indexes data with no guards

- `timeline.js:136-139`: `S.data.shots[sc.shotStart].startFrame` for every scene.
- `timeline.js:141-145`: `S.data.worst` iterated unconditionally.
- `timeline.js:119`: `S.frames.mae[f]` summed unguarded (bad values give NaN →
  `tierColor(NaN)` → invalid `hsl(NaN,…)` fill silently ignored, no crash).

`maeAt()` (`:21`) clamps, but these paths don't. Any missing/out-of-range
`scenes`/`worst` throws inside `drawHeat()` ← `update()` (`:219`) ← engine
`updateUI()` (`engine.js:201`), which runs **before** `updatePlate()`/`seekCurrent()`
in `setFrame()` (`engine.js:118-120`) — i.e. a data-shape change would break
seeking, not just the heatmap. Verified against current data: 17 scenes,
all `shotStart` in range; 24 worst frames all in `[0,5390)`; `frames.mae`
length 5390 == `meta.frames`. So latent only.

## F3 (P3, latent) — Re-`init()` double-binds every listener

`buildList()` adds a delegated click listener (`:77-80`) and `init()` adds
filter/scrub/heat/resize listeners (`:227-241`) with no once-guard and no
removal; `buildList()` clears the DOM (`:33`) but the listener lives on the
persistent `#shotList` element. Engine calls `Timeline.init(Studio)` exactly
once (`engine.js:677`), so unreachable today; a second init would double-seek
(idempotent) and double-draw on resize.

## F4 (P3) — Resize handling: window-only, un-debounced, no re-show redraw

- `timeline.js:241`: `window resize → heatBase = null; drawHeat()` — rebuild
  is synchronous O(N+w) (5390-frame bucket loop, `:116-125`) per event; a
  drag-resize fires many events. No debounce/rAF throttle, no
  `ResizeObserver` on `#heat` (width changes that don't fire window resize —
  e.g. layout-driven — leave a stretched bitmap, since CSS is `width:100%`
  `studio.css:259` but the bitmap is fixed at build width).
- If resized while `#heat` has zero width (still mode hides `.timelineBar`,
  `studio.css:302`), `drawHeat()` returns early at `:159` leaving
  `heatBase = null`; recovery works because the cache check at `:102`
  requires `heatBase` truthy — but only when something calls `drawHeat()`
  again, and `update()` only calls it on frame change (`:219`). No
  visibility/observer hook. Practically unreachable in still mode (hidden
  for the whole session), noted for completeness.
- Cache itself is otherwise sound: keyed on w/h/dpr (`:102`), resize nulls the
  base, DPR changes ride along with resize, and `init`'s rAF (`:243`)
  re-draws after layout settles.

## F5 (P3) — Heatmap color scale disagrees with badge/legend thresholds

- `tierColor` (`:24-29`): linear hue 140°→0° over values 6→14 (clamped).
  So MAE 8 ≈ 105° (green-chartreuse), MAE 12 ≈ 35° (orange).
- `badgeClass` (`:23`) + legend (`index.html:172`, `.lg` `studio.css:278`):
  <8 good, 8–12 warn (yellow), 12+ bad (red).

A 12.5 column renders orange but is classified "bad" red in the very same
bar, and a 7.5 column renders yellowish but is "good". A continuous gradient
is defensible, but endpoints (6/14) vs thresholds (8/12) invite misreading.
Related: bar height saturates at `maxV=18` (`:115,121`) while color saturates
at 14 — two different scales for the same value (max real MAE is 14.86).

## F6 (P3) — Filter is single-substring over an over-stuffed search string

- `timeline.js:88`: `row.dataset.search.includes(q)` — one substring only;
  multi-term queries (`block 3 bad`, `shot 12 6.70`) fail unless they appear
  verbatim contiguous in the haystack.
- Haystack (`:58-65`) mixes shot #, 5 time precisions, `fmtShort`/`fmtTime`,
  `block N`, `run N` (= scene+1), `shot N`, `mae.mean` (2dp), and **all anchor
  ids** (`a000_12 …`, ~34/shot). Consequences: numeric queries over-match
  (`12` hits shot 12, times, MAE 12.xx, and anchor ids ending `_12`);
  badge words (`bad`/`mid`/`good`) are *not* in the haystack and can't be
  filtered; `mae.max` and `duration` aren't searchable either (placeholder
  promises only "shot, time or block", `index.html:51`, so partial).
- No result count: `applyFilter()` (`:83-94`) never updates `#shotCount`
  (`index.html:47`, set once to total at `engine.js:668`) — count stays "111"
  regardless of matches.
- `update()` still calls `row.scrollIntoView()` (`:215`) for shots hidden by
  the active filter — at best a no-op on `display:none` rows.

## F7 (P3) — Shot-list grouping assumes sorted, contiguous `s.i`; "scene" naming is misleading

- `timeline.js:38-42`: block = `floor(s.i/12)`; group header range computed
  arithmetically (`pad(block*12+1)–pad(min(len,(block+1)*12))`), not from the
  actual last shot in the block. Correct for shipped data (111 shots,
  `i` = 0…110 monotonic — verified), wrong if `i` were ever sparse/unsorted.
- Groups are 12-shot blocks (classed `sceneGroup`/`sceneDiv`, `:44-47`) but
  they cross real scenes (data has 17 scenes; scene 3 alone spans shots
  15–57). The grouping concept is "block" (as engine's `BLOCK` label,
  `engine.js:183`, also uses it); the class names lie. Cosmetic only.
- Magic `12` duplicated: `BLOCK` const (`:36`) vs literal `s.i / 12` in the
  search string (`:63`). Change one, they drift.
- `.sceneGroup` (`:44`) has **no CSS rule** anywhere (`studio.css` grep: only
  `.sceneDiv` at `:124`). Harmless — the unstyled wrapper div is what
  `applyFilter()` toggles (`:92`) — but the class is dead.

## F8 (P3, minors in heatmap interaction/geometry)

- **Mapping inconsistency (sub-pixel):** playhead/hover drawn with `f/N*w`
  (`:171,176`), buckets/cuts with `N` (`:113,131`), but click-to-frame uses
  `(N-1)` (`:233`). Max divergence ≈0.2px at typical widths — invisible, just
  not exact.
- **Hardcoded clock:** 30s labels use literal `179.67` and stop at 180s
  (`:150-153`); the `180s` label is placed at `min(w-2, …)+2` so it clips off
  the right edge. Matches `meta.duration` today; breaks silently for any
  other episode length. FPS `30` is likewise hardcoded at `:185,206`
  (matches `meta.fps=30.0`; engine does the same, so system-consistent).
- **No drag on heat:** click seeks (`:235`), mousemove only hovers (`:236-239`);
  dragging across the canvas doesn't scrub (the `#scrub` input below it does).
  No touch/pointer handlers on the canvas; the canvas itself (`index.html:168`)
  has an aria-label but no tabindex/role — mitigated by the keyboard-operable
  scrub input.
- Playhead triangle (`:179-181`) clips at x≈0 / x≈w. Cosmetic.

## F9 (P3, a11y/UX nits in shot list + update)

- Rows get `role="option"` (`:57`) but `aria-selected` is only ever set
  during transitions (`:210,214`); never initialised to `"false"` on the
  other 110 rows. Listbox options should carry it.
- `scrollIntoView({block:'nearest'})` on every shot change during playback
  (`:215`, only when `lastShot>=0` — initial shot correctly not scrolled)
  will fight a user manually scrolling the list while playing.
- Rows are real `<button>`s (Enter/Space work); `type` unset but there's no
  enclosing form, so no submit behaviour. `thumbs` are `loading="lazy"`.

---

## Verified OK (no undefined refs)

| Reference in `timeline.js` | Checked against | Result |
|---|---|---|
| `$('shotList'/'filter'/'heat'/'scrub'/'tlTime'/'tlFrame')` `:32,84,97,205-7,227-8` | `index.html:51,53,168,170,171` | all exist |
| `API.seekShot / API.seekTo / studio.state` `:79,228,235,224` | `engine.js:124,129,683-687`, passed at `engine.js:677` | exported and wired |
| `S.data.meta.frames`, `S.frames.mae` `:20-21` | `frames.json` len 5390 = meta 5390 | exact |
| shot fields `i,start,end,startFrame,duration,mae.mean,thumb,anchorCount,scene` `:38-72` | `episode.json` 111/111 shots | all present |
| `S.anchorsByShot.get(s.i)` → `x.id` `:58` | Map built `engine.js:636-640`, anchors carry `id` | present |
| `S.data.scenes[].shotStart`, `S.data.worst[].frame` `:136-145` | episode.json | in range (see F2 fragility) |
| classes `sceneDiv,shotRow,thumb,shotInfo,shotTop,shotBottom,shotDur,badge.{good,mid,bad},active` | `studio.css:124-154,136` | defined (`.sceneGroup` excepted, F7) |
| `#heat` 52px CSS `:101` `h=52` | `studio.css:259`, `index.html:168` | consistent |
| `ctx.roundRect` fallback `:194` | guarded ternary | safe on older engines |

Ordering note (works, but fragile): engine `setFrame()` (`engine.js:675`)
runs **before** `Timeline.init()` (`:677`), so `Timeline.update()` (`engine.js:201`)
fires pre-init. That's safe only because `update()` needs just the shared
state object, the empty `rows` Map, and DOM ids — all present post-fetch.
`init()` then resets `lastShot/lastCur` (`:225`), rebuilds the list (`:226`),
and re-applies the active row (`:242`). `update()` called with a
null-data state would throw at `nframes()` (`:20`) — engine ordering prevents it.

Performance: no concerns at this scale — base build is O(N), cached across
frames (`:102`), per-frame work is one `drawImage` + overlays; filter scans
111 rows per keystroke (`:87`).
