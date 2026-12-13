# Traced Studio — QA Report

- **Date:** 2026-12-13 (main-session testing; delegated QA agent hit free-quota limits twice, work completed directly)
- **Server:** `python studio/server.py 8321` → http://127.0.0.1:8321/studio/index.html
- **Browser:** in-app Chromium via OpenCode browser tools. Results below are from live runs in this session.

## Pass / fail

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Page load, 111 shot rows, no console errors | PASS | `rows: 111`, active shot 0, console `[]` after fixes |
| 2 | Initial frame 0 MAE 6.18, gate 7.86 / 15.53 | PASS | inspector values match v5 gate |
| 3 | Modes Ref / Final / Plate / Split / Diff | PASS | pane visibility verified per mode; screenshots viewed |
| 4 | Seek frame 2139 (worst) in Diff | PASS | cur 2139, `DIFF ×3 · MAE 15.53`, videos readyState 4 |
| 5 | Seek frame 3165; plate loads nearest anchor | PASS | `a066__t105500`, 720×1280, plate MAE 8.05 @ f3165 |
| 6 | Vector render (plate JSON → canvas) | PASS | badge `VECTOR · 910 polys`, canvas 720×1280, img hidden |
| 7 | Play/pause Final MP4 | PASS | cur 3000 → 3035 (playing) → 3048 (paused, snapped) |
| 8 | Play/pause Diff (precomputed `data/diff.mp4`) | PASS | cur 2100 → 2152 → 2174, tag follows official MAE, paused=true |
| 9 | Shot-row click seeks | PASS (after fix) | click `data-shot=39` navigated; see Bug 1 |
| 10 | Scrubber input | PASS | scrub to 4000 → cur 4000, active shot 84, `02:13.333` |
| 11 | Filter shot list | PASS | filter `67` narrowed rows; reset restores |
| 12 | Still deep link `?frame=2139&mode=diff&still=1` | PASS | topbar/timeline `display:none`, diff video 540×960 @71.3s, title `Still · Captain Instant · 71.30s` |
| 13 | Export PNG (Diff) | PASS | downloaded `captain_diff_f02139.png` (~2.1–2.3 MB; exact bytes vary by decoded frame captured — see Verified section), visually correct; toast `PNG exported · diff · frame 2139` |
| 14 | Analysis page load | PASS | `analysis.html`: 111 table rows, 24 worst images (680px), 5 charts, no console errors |

## Bugs found and fixed during QA

1. **Timeline clicks threw** — `timeline.js` called `S.seekShot/S.seekTo` on state instead of the Studio API (`TypeError` class bug). Fixed: `API = studio` in `Timeline.init`, all call sites use `API.*`. Verified by tests 9–11.
2. **Live two-video Diff drifted** — during Diff playback `refVid`/`finVid` diverged (Δ up to ~0.9 s) and a garbage frame showed `live MAE 87.98`. Fixed structurally: Diff is now the single precomputed `studio/data/diff.mp4` (540×960, 30 fps, 5,390 frames, 288 MB) built by `studio/build_diff.py`; tag shows official MAE. Verified by test 8 + still test 12.
3. **Split-mode drift** — hardened: driver-synced playback with playbackRate correction (0.93–1.07) and seek resync beyond 0.45 s drift.
4. **`el.specChip`/`fmtTime` crashes on load** — missing element ref and missing helpers in `timeline.js`; both fixed (specChip wired; local `fmtTime/fmtShort` added).

## Known limitations (by design)

- Diff stream is a visual aid (×3 amplified, half-res); the authoritative number is always the official gate MAE in `frames.json`.
- `episode.json` `analysis.correlations.saturation`: **corrected in v6** — now −0.15 stored, matching `build_data_v6_log.txt` (see v6 re-verification below; supersedes the stale −0.17/+0.03 note that stood here under v5).
- 17 "scenes" are HSV colour-similarity runs, not editorial scenes; UI labels now say colour runs / 12-shot blocks.

## Verdict

**PASS** for all tested interactions after the fixes above. The v6 gate rebuild has since landed (see v6 re-verification below: tests 1, 2, 4, 5 PASS; test 3 plate-MAE metadata FAIL pending a data rebuild after the 17:01 K128 plate replacements and the in-progress render) — remaining work is data-side, not a UI-code change.

## Verified independently 2026-12-13

- **Method:** in-app browser tools were **not** attached (`execute` search for browser returned 0 items), so verification used standalone headless Chromium via Python Playwright (shell) against `http://127.0.0.1:8321`, plus `urllib` HTTP checks and static source review. Read-only only: no project file edited except this report; no traced media touched (browser range GETs only); no processes killed. Diff mode re-tested against the current precomputed build (`studio/data/diff.mp4`, 540×960, tag = official gate MAE).
- **Result:** every re-run subset claim reproduces. One evidence correction (test 13 byte count, fixed above) and three new low-severity findings below. No functional regressions found.

| # | Re-run test | Result | Evidence (this run) |
|---|---|---|---|
| V1 | Page load console + 111 rows | PASS | rows `111`, MAE `6.18`, `frame 0 / 5389`, gate `7.86 / 15.53`; console errors `[]`, pageerrors `[]` |
| V2 | Shot-row click (`data-shot`) seeks (report test 9) | PASS | click `data-shot=39` → `cur 2041`, shot `39`, active row `39` (matches `shots[39].startFrame`); code fix present at `timeline.js:76,220,225` (`API.seekShot/seekTo`) |
| V3 | Mode switches Ref/Final/Plate/Split/Diff | PASS | visible panes `[ref]` / `[final]` / `[plate]` / `[final,ref]` / `[diff]`; labels REFERENCE/FINAL MP4/TRACED PLATE/SPLIT/DIFF; body class matches each mode |
| V4 | Seek 2139 in Diff, tag MAE | PASS | `cur 2139`, tag `DIFF ×3 · MAE 15.53`, time `01:11.300`, diff video `ct 71.3`, 540×960, readyState 4, duration 179.667 |
| V5 | Plate nearest anchor @3165 | PASS | `plateImg /traced/anchors/r066__t105500.jpg`, 720×1280; inspector `a066__t105500`, `plate MAE 8.05 @ f3165`, tag `Δ0f` |
| V6 | Vector render @3165 | PASS | badge `VECTOR · 910 polys`, canvas 720×1280 `display:block`, plate img `display:none` (count is per-plate: 2,007 polys measured at f2139/`a040_50` in the earlier full-matrix run) |
| V7 | Play/pause Diff advancing (2 s) | PASS | seek 2100 → playing `cur 2149` (`ct 71.778`) → pause `cur 2155`, `ct 71.833`, `paused=true`, snap delta `0` frames. Exact frame numbers vary with wall-clock/headless load; report's `2100 → 2152 → 2174` is consistent in behaviour (advance + pause snap) |
| V8 | Still link `?frame=2139&mode=diff&still=1` | PASS | title `Still · Captain Instant · 71.30s`, body `still mode-diff`, `cur 2139`; `.topbar/.leftPanel/.rightPanel/#viewerBar/.timelineBar` all `display:none`; diff video `ct 71.3`, 540×960, readyState 4 |
| V9 | `analysis.html` | PASS | HTTP 200 (HEAD, 53,042 B); DOM: 1 table, 112 `<tr>` (111 data rows + header), 24 images, 5 canvases; console errors `[]` |
| V10 | Export PNG Diff @2139 (re-check of test 13) | PASS with correction | downloaded `captain_diff_f02139.png`, toast `PNG exported · diff · frame 2139`, no console/page errors. **Byte size is not stable:** 2,218,862 B this run (2,349,045 B in an earlier capture; report's 2,130,228 B likewise a single-run capture). Filename/behaviour reproduce; do not pin exact bytes |
| V11 | Asset scan | PASS | no HTTP ≥400 responses in session; `/api/health` GET 200 `{"ok":true,...}`; 9 × `net::ERR_ABORTED` range-preload cancellations on seek/mode-switch (benign browser behaviour, no missing assets) |

### New findings (not in main-session tests; none block the PASS verdict)

1. **Vector render keeps working in background modes (low, perf).** `studio/engine.js:278` — `updatePlate()` calls `renderVector(a)` whenever `state.vector` is on, regardless of active mode, and `setMode` (`studio/engine.js:413`) never clears `state.vector`. Repro: Traced Plate → **Render vector** → switch to Final/Diff → play/scrub; the hidden plate pane keeps fetching `traced/anchors/*.json` and repainting (14 JSON fetches in 2 s measured in the earlier full-matrix run; playback itself was not measurably slowed on this machine). Fix direction: gate the `renderVector` call on `state.mode === 'plate'` or reset vector state in `setMode`.
2. **Filter misses natural queries (low, UX).** `studio/timeline.js:58-63` search tokens are shot number, start/end at 3 dp, `block N`, `shot N`, mean MAE — no `plate(s)` token and no `scene` token, despite the placeholder `Filter shot, time or scene…` (`studio/index.html:51`). Repro: filter `71.3` → 0 rows (frame 2139 is `t=71.300`; `71.100` works), `plate` → 0 rows, `scene 2` → 0 rows (`block 4`, `shot 41`, `6.56` all work). Report test 11 (`67` narrows, reset restores) remains true.
3. **Diff video failures are silent (low, robustness).** `studio/engine.js:596-597` only sets `diffVid.muted`; error toasts exist only for ref/fin (`studio/engine.js:631-632`). If `studio/data/diff.mp4` is missing/partial the Diff pane stays black with no toast (asset currently serves HTTP 200, 288,268,557 B). README troubleshooting already documents the manual rebuild (`python studio/build_diff.py`).

## v6 re-verification — 2026-12-13 (`GATE_CSV=verify_all_v6.csv` rebuild)

- **Method:** short headless-Chromium Playwright run + `urllib` against the already-running server at `http://127.0.0.1:8321/` (a heavy render is in progress, so no screenshot loop and no playback loops). Read-only except this report: no `traced/*` media touched (browser GET/range only), no processes killed, no deletions. `studio/data/*` rebuilt by `build_data.py` (`build_data_v6_log.txt`: `anchors parsed=3798`, `WROTE studio/data episode.json frames.json anchors.json`) and `studio/data/diff.mp4` rebuilt by `build_diff.py` (`build_diff_v6_log.txt`: 5,390 frames, 288.4 MB).
- **Gate cross-check (data files):** `episode.json` `meta.gate` = v6, mean 7.68, median 7.58, p90 10.82, p99 11.91, max 14.86, over12 19, over15 0, over20 0; `meta.anchors` 3,798; independent recompute from `frames.json` `mae` (5,390 values): mean 7.683, median 7.58, p90 10.82, p99 11.91, max 14.86 at frame 2331, 19 values > 12. Bucket reconciliation: 5,367 frames < 12 + 4 at exactly 12.00 + 19 > 12 = 5,390, so the `12-15` histogram bucket count of 23 (inclusive lower bound) is not a discrepancy with over12 = 19 (strict >).
- **Superseded v5 claims above:** frame 0 MAE is now **6.20** (not 6.18), gate **7.68 / 14.86** (not 7.86 / 15.53), frame 2139 is no longer worst at **5.53** (not 15.53), `correlations.saturation` is now **−0.15** (see correction in Known limitations), and the rebuilt `diff.mp4` is 288,376,185 B (not 288,268,557 B cited in finding 3 above). The dated v5 tables are kept as history; this section is the current truth.

| # | v6 test | Result | Evidence (this run) |
|---|---|---|---|
| 1 | `/studio/index.html` load: no console errors, inspector gate, 111 rows, anchors = 3,798 | **PASS** | HTTP 200; console errors `[]`, pageerrors `[]`, no HTTP ≥400 in session; `.shotRow` count `111`; `gateVer` `v6`, `gateStats` `7.68 / 14.86`, `gateOver` `0 / 5390`; frame 0 `curMae 6.20`; `Studio.state.anchors.length` **3798** and `meta.anchors` 3798 (also HTTP-fetched `anchors.json` length 3798) |
| 2 | Seek 2331 Diff (MAE 14.86); seek 2139 Diff (now < 12) | **PASS** | f2331: `cur 2331`, mode `diff`, tag `DIFF ×3 · MAE 14.86`, `diffVid` readyState 4 at ct 77.7. f2139 (was 15.53 in v5): `cur 2139`, tag `DIFF ×3 · MAE 5.53`, `curMae 5.53` (< 12), readyState 4 at ct 71.3 |
| 3 | Plate at K128 anchor `a045__t77700` (f2331): loads, plate MAE ~10.95 | **FAIL (MAE metadata; load PASS)** | Plate loads: `anchorName a045__t77700`, tag `PLATE a045__t77700 · f2331 · Δ0f`, `plateImg /traced/anchors/r045__t77700.jpg` complete, natural size 720×1280. **But UI shows `plate MAE 15.86 @ f2331`, not ~10.95** (inspector `anchorKind` also shows stale `302 KB`). Cause is data staleness, not display code: `studio/data/anchors.json:1` stores `{"id":"a045__t77700",…,"mae":15.86,"jsonKB":302.0}` from the 16:17:59 build, while the on-disk plate JSON is now 440,511 B (430.2 KB, mtime 17:01:09) — i.e. the K128 replacement landed after the build (and after the 16:19 `diff.mp4`). Neighbour `a045__t77667` (f2330) shows the same pattern: stored mae 15.6 / 291.2 KB vs on-disk 432,149 B (422.0 KB, 17:00:56). `build_data.py:176-184` computes per-anchor MAE from `r*.jpg` during its reference pass and `studio/engine.js:274` merely displays stored `a.mae`, so a post-render `build_data.py` rebuild (and `build_diff.py` if the new final changes) is needed before this plate MAE can read ~10.95. [*] |
| 4 | `/studio/analysis.html`: HTTP 200, headline mean 7.68, findings “at or below 12” = 99.6%, worst grid first card f2331 | **PASS** (all specified checks; see low-severity statics below) | HTTP 200, console/pageerrors `[]`, no HTTP ≥400; `heroMean 7.68`, `sumGateMean 7.68`, `sumGateMax 14.86`, `sumGateSub` “…gate v6…”; findings body (dynamically rendered, `analysis.js:393`) “…**99.6% of frames sit at or below 12 MAE**… mean is **7.68** with a **7.58** median… **19 frames above 12**”; worst grid 24 cards, first card `f02331`, `#01`, `14.86`, href `index.html?frame=2331&mode=diff`; `anchorTotal`/`heroPlates` `3,798`, `leverCount` `19`, lever link updated to frame 2331 (`analysis.js:324-325`) |
| 5 | `episode.json` correlations recomputed (saturation −0.15) | **PASS** | File parses (HTTP 200 + browser load). `analysis.correlations` exactly matches `build_data_v6_log.txt`: edge density 0.83, anchors/sec 0.57, max anchor gap −0.43, brightness 0.37, motion 0.35, colorfulness −0.22, shot duration −0.20, contrast −0.19, **saturation −0.15** (also rendered in analysis corr list as `saturation −0.15`) |

[*] Test 3 note: the ~10.95 figure was not independently recomputed here (heavy render in progress; a ref-vs-plate MAE pass was deliberately not run). The FAIL is strictly “UI/stored plate MAE does not show ~10.95” — actual UI value **15.86**.

### New low-severity findings (rendered static text still v5 on analysis page; none affect tests 1–5 above)

1. **Lever rows still show v5 tail counts** — `studio/analysis.html:980-982`: rendered lever rows read `>20 0  >15 2  >12 168`, contradicting the dynamically-set `leverCount 19` (`analysis.js:168`) and gate over15 = 0. These rows have no element ids and are never hydrated.
2. **Footer still says Gate v5** — `studio/analysis.html:1005` rendered footer text `Gate v5 · 5,390 frames…`, even though the hydrated summary correctly reads gate v6 (`analysis.js:162`).
3. **Caveat still says gate v5** — `studio/analysis.html:997` rendered “…official exhaustive gate v5, measured on all 5,390 frames at 360×640.”
4. **Footer “Worst frame” link still points at f2139** — `studio/analysis.html:1007` (`index.html?frame=2139&mode=diff`), whereas the hydrated lever link correctly points at frame 2331.

### v6 verdict

**4 of 5 PASS; test 3 FAIL on plate-MAE metadata only** (plate image itself loads correctly at f2331). No console errors on either page. Remaining failures are data-refresh issues, not new UI-code regressions: (a) rebuild `studio/data/*` (and `diff.mp4` if the in-progress final render picks up the 17:01 K128 plates) so `a045__t77700`/`a045__t77667` plate MAE + `jsonKB` match disk; (b) hydrate or update the four static v5 strings above in `analysis.html`.
