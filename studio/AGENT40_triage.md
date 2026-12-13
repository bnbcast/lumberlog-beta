# AGENT40 — Triage of AGENT04 findings against current `engine.js`

Scope: static re-read only (no runtime testing, no code edits). Re-read
`studio/engine.js` (690 lines) and, for the cross-file findings (#6, #14,
#15, #17, #18, #24, #25), `studio/timeline.js` (248 lines) at current state.
Status vocabulary: **FIXED** = every sub-claim closed; **PARTIAL** = main
mechanism mitigated but a residual sub-claim remains open; **OPEN** = no
material change to the finding.

Verified extra fix not numbered in AGENT04: `aria-pressed`/`aria-label` on the
play button now set in `updatePlayIcon` (`engine.js:427-428`), called on
play/pause transitions (L344, L374, L411). Not counted in the 25 below.

## Counts

- **Total: FIXED 1 · PARTIAL 2 · OPEN 22** (of 25)
- By severity — High (4): FIXED 1 · PARTIAL 2 · OPEN 1
- Medium (10): OPEN 10 · Low (11): OPEN 11

## High

1. **`play()` sets `state.playing` only after `await seekVid…`** — **FIXED**.
   `engine.js:340` rejects re-entry while `_playStarting`; L364-366 capture a
   `playGen` token + mode snapshot and set the starting flag before the await;
   L372 aborts if gen/mode changed; `pause()` bumps `playGen` *before* its
   `!playing` return (L407-409), `togglePlay()` routes through `pause()` while
   starting (L421), and `setMode()` pauses while starting (L436). Second Space
   and mid-seek mode switch can no longer spawn a second RAF loop or play the
   old video list. (Plate branch was already synchronous, L342-343.)
2. **Concurrent `seekVid` races; `seekToken` guard is a no-op** — **PARTIAL**.
   `seekVid` now accuracy-gates resolution: stale `seeked` events are ignored
   unless `|currentTime − t| < 0.04` (L90) and the 2400 ms timeout resolves
   with the same accuracy test (L91), so a seek no longer resolves `true` on
   the *first* `seeked` for a far-away target. Residuals: `seekToken` is still
   compared after `Promise.all` with nothing after it (L101-109) and nothing
   re-validates a superseded target after `await ensureMeta` (L81-82);
   targets within 0.04 s (~1 frame at 30 fps) still cross-resolve; and callers
   ignore a `false` result (play L368, export L508/511/514/524), so a stale
   seek still proceeds after a 2.4 s timeout rather than being corrected.
3. **`renderVector` guard omits `state.vector`; no fetch token** — **PARTIAL**.
   Success path fixed: after the fetch, L292 returns unless anchor, mode
   *and* `state.vector` all still match, so toggling vector off mid-fetch no
   longer draws or forces the canvas visible (L311-314 unreachable). Residual:
   the catch at L317-320 still has no mode check and no fetch/vectorId token —
   it only tests anchor + `vector`, so a stale failure for the *same* anchor
   can still set `vector=false` + `updatePlate()` and clobber a newer
   successful render (L311's `vectorId` is never consulted in the catch).
4. **Failed/unloaded video: 6 s timeout per seek, results ignored, no negative cache** — **OPEN**.
   `ensureMeta` unchanged (L74-76: full 6000 ms wait, no `video.error`/
   `networkState` check anywhere in L74-95); `seekCurrent` discards results
   (L108-109), `play()` discards them and plays anyway (L368, L373-376),
   `exportPNG` discards them (L508/511/514/524); no failed-metadata cache in
   `state` (L20-24), so every scrub against a missing MP4 still stacks a fresh
   6 s listener/timer.

## Medium

5. **Video `error` listeners attached too late** — **OPEN**. Listeners still
   added at L652-654 only after the three JSON fetches resolve (L629-634);
   `diffVid` is captured earlier (L617) but its listener is still L654, and no
   listener retroactively checks `v.error`, so a fast 404 at parse/preload
   time is still lost for all three videos.
6. **`updateUI`/`Timeline.update` throw leaves a zombie player** — **OPEN**.
   Unvalidated derefs remain (`state.frames.mae[f]` L160, `.toFixed` L168/174,
   `s.mae.*`/`s.vis.*` L176-181) and `Timeline.update` is still called from
   `updateUI` (L201) before `Timeline.init` (L677). Video tick still reschedules
   only at L401 after `updateUI()` at L389, and plate tick at L353 after
   `setFrame` at L350/352 — a throw still strands `state.playing=true` with the
   videos playing and no RAF. (`pause()` does pre-set `playing=false` and pause
   the videos before its `setFrame` at L410-418, but that `setFrame` still
   rethrows through the same unguarded `updateUI`.)
7. **No-anchor stale plate UI; anchor delta one frame stale** — **OPEN**.
   `setFrame` still calls `updateUI()` before `updatePlate()` (L118-119), so
   the Δ at L193-198 uses the previous frame's anchor; the no-anchor return
   (L268-272) still clears only `plateImg.src`/`plateTag`/`anchorName` and
   never hides `plateCanvas`/`vectorBadge` nor clears thumb/kind/MAE/gap
   (L276-284, anchor branch only) nor rewrites `curAnchorDelta`.
8. **Previous anchor's vector visible during next fetch** — **OPEN**.
   `updatePlate` still shows `plateCanvas` for the old vector while the new
   fetch is pending (L276-277) and only replaces it after the JSON resolves
   and draws (L291-315); nothing clears/hides the old canvas on anchor change.
9. **`pause()` resync + `setMode` pre-switch double-seek** — **OPEN**.
   `pause()` still recomputes `f` from the driver and `setFrame(f,{seek:true})`
   in the still-old mode (L415-418; plate branch L413 aside), and `setMode`
   still calls it before assigning the new mode (L436-437). The gen bump
   (L407) does not remove the wasted seek/snap-back.
10. **`exportPNG` ignores seek failure, re-entrant, content ≠ filename** — **OPEN**.
    `seekVid` results still ignored (L508, L511, L514, L524); no re-entrancy
    guard or button-disable (direct binding L571, keydown L590); `mode` is
    captured (L492) but `state.cur` is re-read for seeks (L508-524), filename
    (L539) and toast (L543), so scrubbing mid-export still desyncs content and
    filename; vector export still draws `plateCanvas` unchecked against
    anchor/`vectorId` freshness (L527-528).
11. **`toggleVector` double-fetches the same JSON** — **OPEN**. Turning on
    still fires `renderVector` via `setMode('plate')` → `updatePlate()` (L327,
    L442, L286) and again directly at L328, with no in-flight dedupe; the
    `vectorId` guard (L286) only helps after a render completes (L311).
12. **Stale `?frame=` shadows updated `?t=`** — **OPEN**. `scheduleURL` still
    sets `t`/`mode` and deletes only `still` (L454-457), preserving `frame`;
    init precedence is still `frame` > `t` > `shot` (L662-664).
13. **Keydown ignores `e.repeat` and the help overlay** — **OPEN**. Handler
    (L583-596) has no `e.repeat` check and no help-open check; Space (L586),
    `E` (L590) and mode keys act while the overlay is open (only `Escape`,
    L589, is special-cased, after Space/arrows have already returned).
14. **Unguarded data schema → half-initialised UI** — **OPEN**. Engine still
    dereferences `meta.gate.*` unchecked at L669-671 (before `setFrame` L675
    and `Timeline.init` L677); timeline still dereferences
    `s.start/end.toFixed`, `s.mae.*`, `s.duration` (L60-72), `data.scenes`/
    `data.worst` (L136, L141) and `frames.mae[f]` (L119) unchecked; a
    `buildList` throw (L226) still precedes all listener binding (L227+). No
    schema validation added (init only assigns/maps anchors, L635-640).

## Low

15. **`init`/`bind`/`Timeline.init` not idempotent** — **OPEN**. No ready/
    in-progress guard (`state.ready` written L674, never read); a second
    `init()` appends another `plateCanvas` (L619-622), duplicates error
    listeners (L652-654) and all `bind()` listeners (L656/L565+); timeline
    `init` (L222-241) likewise re-adds its delegated click listener (L77).
16. **Per-frame churn during playback** — **OPEN**. `drawShotChart` still
    resets canvas size (L209) and rebuilds `vals` (L214-215) every frame;
    `updatePlate` still reassigns `plateImg.src` (L274) and
    `anchorThumb.src` (L283) unconditionally every frame.
17. **Hover tooltip anchored to playhead, not cursor** — **OPEN** (timeline).
    Hover `x` is block-scoped and discarded (L170-174); L176 redeclares `x` as
    the playhead, and tooltip placement/clamping uses it (L188-189).
18. **`scrollIntoView` on every shot change during playback** — **OPEN**
    (timeline L208-215): unconditional on shot change (only `lastShot >= 0`
    guarded), with no check for manual scrolling/filtering (L83-94).
19. **`ensureMeta`/seek timeouts don't cancel the browser seek** — **OPEN**.
    `isFinite(v.duration)` gate unchanged (L75), so `Infinity` duration still
    burns the full `loadedmetadata` wait (L76); the 2400 ms timeout (L91) now
    accuracy-tests its result but a late browser seek still lands afterwards —
    nothing cancels/resets it in L84-94.
20. **Export error messages `undefined`/uncaught** — **OPEN**. `loadImage`
    still rejects with an `Event` (L485); catch still prints `e.message`
    (L546 → "undefined"); `toBlob` callback (L536-544) still runs outside the
    try/catch, so `createObjectURL(null)` at L538 still throws uncaught.
21. **Uninitialised/dead state; public API crashes pre-init** — **OPEN**.
    `state` (L20-24) still lacks `vectorId` (dynamic at L311) and `ready` is
    write-only (L23, L674); exported `setFrame`/`play`/`showToast` (L683-687)
    still dereference `state.data` (L115, L341) / `el.toast` (L553-554) with
    no pre-init guard.
22. **`shotAtFrame` gap fallback misattributes gap frames** — **OPEN**.
    Binary-search clamp unchanged (L36-46); empty `shots` still yields
    `shots[0] === undefined` (clamp to 0 at L46), crashing callers at `s.i`
    (e.g. L53, L165).
23. **Split mode: `finVid` sole driver for frame/`ended`** — **OPEN**. Driver
    selection (L377) and frame/`ended` derivation (L381-384) still use only
    `finVid` in split; the non-driver gets only drift thump/rate-nudge
    (L393-400) with no `ended`/stall handling.
24. **Hardcoded geometry constants** — **OPEN** (timeline): 180 s labels over
    179.67 (L150-151), `/30` (L185, L206), block size 12 duplicated at
    timeline L36/L63 and engine L183 — all still assumptions, unguarded.
25. **`toFrame` divides by canvas width without zero guard** — **OPEN**
    (timeline L230-233): zero width still yields `NaN`, which still propagates
    through engine `clamp`/`Math.round` to `state.cur = NaN` (L115-116).

## Remaining highs

- #2 (PARTIAL) — seek races: accuracy gate landed, token/supersession and
  ignored-`false` residuals remain.
- #3 (PARTIAL) — `renderVector`: success-path flag guard landed, catch-path
  mode/token guard still missing.
- #4 (OPEN) — failed-video 6 s timeouts, ignored results, no negative cache.
