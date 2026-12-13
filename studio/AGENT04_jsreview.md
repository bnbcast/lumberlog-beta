# AGENT04 — Static JS review: `engine.js` + `timeline.js`

Scope: static read only (no runtime testing, no code edits). Line refs are to the
files as reviewed (`engine.js` 669 lines, `timeline.js` 248 lines).
Excluded as already-fixed per brief: Timeline API bug, diff precomputed video,
vector plate-mode guard (`engine.js:278`), `diffVid` error toast — the report
only lists *residual/distinct* issues in those areas (e.g. toast listener timing).

Counts: **High 4 · Medium 10 · Low 11 · Total 25**

## High

1. **`engine.js:330-359` [High] `play()` sets `state.playing` only after `await Promise.all(seekVid…)` (L355-356).**
   During that window `pause()` early-returns (L390), a second `play()` passes the L331 guard,
   and `setMode()`'s pause is a no-op — so double-Space spawns two RAF loops (only the latest
   id in `raf` is ever cancelled, L393) and a mid-seek mode switch still plays the *old* video list.
   Repro: load slow/unloaded MP4, press Space twice (or Space then `5`) before metadata arrives.

2. **`engine.js:79-102` [High] Concurrent `seekVid` races; `seekToken` guard is a no-op.**
   `seekCurrent` checks the token at L101 *after* `Promise.all`, but nothing runs after that check,
   and `seekVid` itself never re-validates target/time after its `await ensureMeta` (L81).
   Two seeks to the same element each resolve on the *first* `seeked` event (L84), so callers
   (`play` L355, `exportPNG` L487+) can proceed believing the video is at t1 while it is at/seeking to t2.
   Repro: rapid arrow-step/scrub, then immediately export or play — wrong frame drawn/played.

3. **`engine.js:281-312` [High] `renderVector` guard omits `state.vector` and has no fetch token.**
   L284 checks only `state.anchor`/`state.mode`: toggle vector **off** during the JSON fetch and the
   stale fetch still draws, forces `plateCanvas` visible and hides the raster (L304-306).
   The catch (L308-312) likewise unconditionally sets `vector=false` + `updatePlate()`, clobbering a
   newer successful render with a stale failure toast.
   Repro: plate mode + slow JSON, click "Render vector" twice quickly (on→off) before fetch resolves.

4. **`engine.js:64-102` [High] Failed/unloaded video: 6s timeout per seek, results ignored, no negative cache.**
   `ensureMeta` waits the full 6000ms when metadata never fires; nothing checks `video.error`/`networkState`,
   and `seekCurrent` (L100), `play` (L355) and `exportPNG` ignore the `false` result.
   Every scrub tick against a missing MP4 stacks another `waitEvent` listener+timer (up to ~8.4s each).
   Repro: break/rename an MP4 URL, drag the scrubber — seeks hang silently and pile up.

## Medium

5. **`engine.js:608-633` [Medium] Video `error` listeners attached too late to catch the initial failure.**
   Listeners are added at L631-633 only after three JSON fetches (L609-613), while `<video preload="auto">`
   starts loading at parse time — a fast 404 `error` fires before any listener exists and is lost (all three videos).
   Repro: serve a 404 MP4; reload and switch to that mode — no toast, single silent `seekVid` timeouts (see #4).

6. **`engine.js:150-193,337-346,361-384` + `timeline.js:96-155,202-220` [Medium] Any `updateUI`/`Timeline.update` throw leaves a zombie player.**
   Unvalidated reads (`state.frames.mae[f].toFixed` L152/160, `s.mae/vis…` L168-175) and `Timeline.update`
   (called at L193, *before* `Timeline.init` at L656) throw inside the RAF tick before L384 reschedules —
   `state.playing` stays true, videos keep playing, UI freezes, and `pause()` re-enters the same throwing `setFrame`.
   Repro: `frames.json` shorter than `meta.frames` by one entry; press play near the end.

7. **`engine.js:105-114,185-190,257-278` [Medium] No-anchor path leaves stale plate UI; anchor delta is one frame stale.**
   `setFrame` calls `updateUI()` before `updatePlate()`, so L185 uses the previous frame's anchor; the no-anchor
   early return (L260-264) never hides `plateCanvas`/`vectorBadge` nor clears thumb/kind/MAE/gap, and never rewrites
   `curAnchorDelta` — the previous plate's vector/thumbnail/delta stay on screen labelled "NO PLATE".
   Repro: vector plate mode, then seek to a shot with zero anchors.

8. **`engine.js:267-278,281-307` [Medium] Previous anchor's vector stays visible during the next anchor's fetch.**
   On anchor change `updatePlate` hides the raster (L267) and updates labels, but never clears/hides the old
   `plateCanvas` until the new JSON draws — indefinitely if the fetch is slow/fails.
   Repro: plate+vector mode, throttle JSON in devtools, step across an anchor boundary — old plate shown as new.

9. **`engine.js:389-400,413-424` [Medium] `pause()` resyncs position from the driver and `setMode` invokes it pre-switch.**
   `pause()` recomputes `f` from `driver.currentTime` (0 if unloaded, ±frames vs displayed frame, snap-back at end
   when L366-367 then re-`setFrame`s) and seeks the *old* mode's videos; `setMode` calls it before assigning the new
   mode (L415-416), guaranteeing a wasted double-seek per switch.
   Repro: play `split` near the end and press `2` — frame jumps back before settling.

10. **`engine.js:469-526` [Medium] `exportPNG` ignores seek failure and is re-entrant; content ≠ filename.**
    `seekVid()==false` is ignored (draws stale/blank frame, still toasts success L522); the button/`E` key is never
    disabled during the awaits, and `state.cur`/mode can change mid-export while `mode` is captured (L471) but
    `state.cur` is re-read for the filename (L518). Vector export (L506-507) can capture a canvas from the previous
    anchor or mid-fetch.
    Repro: slow video, click Export then scrub/mode-switch during the seek — PNG and filename disagree.

11. **`engine.js:315-324` [Medium] `toggleVector` double-fetches the same vector JSON.**
    Turning on sets `vector=true`, then `setMode('plate')`→`updatePlate()` fires `renderVector` (L278), and L319
    fires a second `renderVector(state.anchor)` for the identical anchor.
    Repro: plate-adjacent shot, toggle vector on with network monitor open — two identical JSON requests.

12. **`engine.js:429-439,640-644` [Medium] Stale `?frame=` shadows the updated `?t=` on reload.**
    `scheduleURL` rewrites `t` but preserves an existing `frame` param; init precedence is `frame` > `t` (L641-642),
    so a shared/reloaded URL jumps back to the stale frame.
    Repro: open `?frame=100`, scrub to frame 200 (URL gains `t=6.667`), reload — lands on 100.

13. **`engine.js:562-574` [Medium] Keydown handler ignores `e.repeat` and the help overlay.**
    Held Space machine-guns `togglePlay`, held `E` spams concurrent `exportPNG` runs, and all shortcuts act while
    the help overlay is open (only `Escape` is special-cased).
    Repro: hold Space or `E` for ~1s.

14. **`engine.js:647-651` + `timeline.js:31-76,128-145` [Medium] Unguarded data schema → half-initialised UI on rebuild drift.**
    `meta.gate.*` (L648-650), `shots[].mae/vis/scene/duration/thumb`, `data.scenes/worst`, and `frames.mae` length are
    all dereferenced unchecked; a throw in `buildList` (timeline L226) precedes all timeline listener binding (L227+),
    and a throw at engine L648 precedes `Timeline.init` (L656) — page looks alive but scrubber/list are dead.
    Repro: regenerate `episode.json` without `scenes` (or with a shot lacking `vis`) and reload.

## Low

15. **`engine.js:579-602,635` + `timeline.js:77,222-244` [Low] `init`/`bind`/`Timeline.init` are not idempotent (listener leak).**
    No in-progress/ready guard (`state.ready` L653 is never read): a second `init()` duplicates every listener,
    appends a second `plateCanvas` (L601), doubles error toasts, and `buildList` adds another delegated click listener (timeline L77).
    Repro: call `Studio.init()` twice from console.

16. **`engine.js:196-208,266,275` [Low] Per-frame churn during playback.**
    `drawShotChart` resets canvas size and rebuilds the `vals` array every frame; `updatePlate` reassigns
    `plateImg.src`/`anchorThumb.src` every frame even when the anchor is unchanged (re-decode/flicker risk at 30fps ticks).
    Repro: play in plate mode and watch `plateImg` network/decode activity per frame.

17. **`timeline.js:170-199` [Low] Hover tooltip is anchored to the playhead, not the cursor.**
    The hover `x` at L171 is block-scoped and discarded; L176 redeclares `x` as the playhead position, which the
    tooltip block (L188) then uses for placement/overflow clamping.
    Repro: playhead at end, hover the far-left of the heatmap — tooltip appears at the playhead.

18. **`timeline.js:208-216` [Low] `scrollIntoView({block:'nearest'})` on every shot change during playback.**
    Fires even while the user is manually scrolling/filtering the shot list (and on hidden rows), stealing list position.
    Repro: play through a shot boundary while scrolling the shot list yourself.

19. **`engine.js:74-87` [Low] `ensureMeta`/seek timeouts don't cancel the underlying browser seek.**
    A duration of `Infinity` never satisfies L75 so every seek burns the full timeout for an already-fired
    `loadedmetadata`; a `seeked` wait expiring at 2400ms (L84) does not stop a late browser seek, which then
    lands mid-playback/export.
    Repro: slow-seek MP4, seek to far timestamp, play immediately — frame jumps at seek completion.

20. **`engine.js:460-466,515-525` [Low] Export error messages are `undefined` or uncaught.**
    `loadImage` rejects with an `Event` (no `.message` → toast "Export failed: undefined", L525); a `null` `toBlob`
    result throws inside the async callback at `createObjectURL` (L517), outside the try/catch.
    Repro: plate mode with a 404 plate JPG, export.

21. **`engine.js:20-27,105-119,278,303,531,653` [Low] Uninitialised/dead state; public API crashes pre-init.**
    `state.vectorId` is never declared (created dynamically L303), `state.ready` is written but never read, and
    exported `setFrame/play/pause/showToast` dereference null `state.data`/empty `el` instead of no-oping before data loads.
    Repro: call `Studio.setFrame(10)` immediately after DOMContentLoaded, before JSON resolves.

22. **`engine.js:36-47` [Low] `shotAtFrame` gap fallback attributes gap frames to the neighbouring shot.**
    Frames before the first shot or in inter-shot gaps return the next/first shot (binary-search clamp at L46),
    so labels/chart use a shot the frame isn't in; empty `shots` returns `undefined` and crashes callers at `s.i`.
    Repro: data whose first shot starts at frame >0; seek to frame 0.

23. **`engine.js:360-382` [Low] Split mode: `finVid` is the sole driver for frame/`ended`.**
    The ref pane can stall/end frozen while UI/playback advance on `finVid`; correction is only a thump-seek or
    rate-nudge of `refVid` (L376-382) with no `ended` handling for the non-driver.
    Repro: split mode with `refVid` truncated/stalled — UI time advances over a frozen left pane.

24. **`timeline.js:150-152,185,206` + `engine.js:175`/`timeline.js:36,63` [Low] Hardcoded geometry constants.**
    Heatmap second labels assume a 179.67s episode (L151), hover/update assume 30fps (L185/206), and block size 12 is
    duplicated in three places — all currently match the data, all misalign silently after a re-cut/fps change.
    Repro: rebuild data at a different duration, reload — tick labels drift from true positions.

25. **`timeline.js:230-234` [Low] `toFrame` divides by canvas width without a zero guard.**
    Zero-width rect → `NaN` frame → `seekTo(NaN)` → `state.cur=NaN` (engine clamp at L107 propagates NaN) →
    `mae[NaN].toFixed` throws. Practically unreachable (zero-width canvas is unclickable), but unguarded.
    Repro: call the heat click handler path with the timeline collapsed to 0px wide.

## Notes (no leak in normal flow)

- No classic listener/RAF leak under single-init use: `waitEvent` (engine L64-72) cleans up its
  listener+timer on settle, `pause()` cancels the current RAF, and page-lifetime window listeners
  are never removed (acceptable for this singleton page). The real leaks are #1 (orphan RAF), #4 (timer/listener pile-up) and #15 (re-init duplication).
- All `el.*`/`$()` ids referenced in both files exist in `index.html` — no missing-element nulls found there.
- `Timeline.update` is invoked before `Timeline.init` (engine L193 via first `setFrame` L654, init at L656);
  currently harmless because `init` resets `lastShot/lastCur`, but it makes #6/#14 fatal-before-wiring.
