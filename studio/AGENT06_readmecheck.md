# AGENT06 — README consistency audit (read-only)

Scope: `studio/README.md` (whole file) and the Studio section of
`traced/README_PIPELINE.md` (lines 449–562) only. Neither README was edited.
Light IO: existence/size checks, counts, sampled image/video metadata,
and recomputation of the gate CSVs + `episode.json` summary numbers.
No renders, builds, or frame-by-frame decoding were run.

Severity key: **High** = broken/unusable ref or wrong gate/deliverable numbers ·
**Medium** = stale number that misleads review · **Low** = cosmetic/rounded-number
drift · **Info** = timing/state observation, not a defect under the brief.

## Issue count

**2 counted defects (0 High, 0 Medium, 2 Low). 0 broken in-scope references.**
Plus 2 Info timing observations (below) that the brief directs be treated as OK
while labelled.

| # | Severity | Location | Finding |
|---|---|---|---|
| 1 | Low (stale number) | `studio/README.md:207` | `studio/data/diff.mp4` quoted as `288,268,557 bytes (~288 MB)`; actual on disk **288,376,185 bytes** (+107,628, +0.04%). The rounded "~288 MB" uses at `studio/README.md:395` and `:508` remain correct. `diff.mp4` exists and probes as 540×960, 30 fps, 5,390 frames — only the exact byte count is stale (file mtime 2026-12-13 16:19, i.e. rebuilt after the quoted figure). |
| 2 | Low (stale example) | `studio/README.md:306` | `frames.json` schema example shows `mae: [6.18, 9.58, ...]`; actual `studio/data/frames.json` starts `[6.2, 9.6, 11.69]`. Harmless if read as illustrative; literally inaccurate as a sample of the shipped file. |

No other in-scope stale numbers or broken references were found.

## Info observations (not counted as defects)

- **Info — v7 candidate present but unpromoted; "v6 current, v7 pending" OK as labelled.**
  `studio/README.md:460` and `traced/README_PIPELINE.md:480-482, 556-558` say the
  v7 render + verify is in progress / "v7 pending verification" with no v7 numbers quoted,
  and the deliverable is v6. At audit time a v7 *candidate* exists on disk:
  `traced/captain_traced_v7.mp4` (444,944,964 bytes, `render_v7_log.txt` ends `DONE`),
  `traced/anchors/verify_all_v7.csv` (5,390 rows), and `traced/verify_v7_log.txt`.
  Recomputed v7 stats (not quoted in either README): mean 7.68, median 7.57,
  p90 10.81, p99 11.87, max 14.83 (frame 187), 0 >20, 0 >15, **10 >12**.
  However `traced/captain_traced.mp4` still matches the quoted v6 size exactly
  (444,316,662 bytes, mtime 16:04 vs v7 candidate 17:17), and
  `studio/data/episode.json`/`frames.json` still carry the v6 gate (mtime 16:17).
  So the "v6 current" statements are internally consistent for the *promoted*
  deliverable/data, and per the brief the labelled "v7 pending" wording is OK.
  Timing caveat for whoever promotes v7: the word "pending verification" now lags
  the candidate's completed verify, and promotion will simultaneously stale-date
  every v6 number, the worst-frame list (max frame 2331 → 187; >12 count 19 → 10),
  and `diff.mp4` (built 16:19, before the v7 candidate).
- **Info — lossless raster deliverable present, completeness not verified.**
  `studio/README.md:460` and `traced/README_PIPELINE.md:483-485, 559-561` describe
  `traced/captain_lossless_raster.mp4` as "being encoded … in-progress … no MAE numbers yet".
  The file exists (3,247,393,277 bytes, mtime 2026-12-13 17:36). Light IO could not
  confirm it is finished/valid vs still being written, so the in-progress label is
  not counted as broken; no MAE numbers are quoted for it in either README.

## Verified consistent (no issue)

Referenced files checked present in scope, including the requested sample:
`studio/data/diff.mp4` (above), `studio/data/{episode,frames,anchors}.json`,
`studio/{index.html,engine.js,timeline.js,studio.css,server.py,build_data.py,build_diff.py}`,
`studio/analysis.html`, `studio/analysis.js`, `studio/QA_REPORT.md`,
`studio/DATA_AUDIT.md`, `studio/ANALYSIS_DEEP.md`, `studio/CLEANUP_*.md` (5 files),
`studio/thumbs/` (111 JPGs; sample 150×267 as claimed at `studio/README.md:208`),
`studio/worst/worst_*.jpg` (24; sample 680×424 as claimed at :209, plus the 48
`worst/{ref,traced}_*.jpg` intermediates whose possible cleanup is noted at :214 —
present, consistent),
`traced/captain_traced.mp4`, `traced/captain_traced_v5_backup.mp4`,
`traced/captain_lossless_raster.mp4`, `videoplayback.mp4` (72,270,330 bytes ≈ "~72 MB"
at `studio/README.md:492,508`), `originals/captain_instant_original.mp4`,
`traced/cuts.txt` (110 lines), `traced/cuts_frames.txt` (112 values, 0…5390),
`traced/anchors/{verify_all_v6.csv,verify_all_v5.csv}`,
`traced/anchors/a*.json` + `r*.jpg` (3,798 each),
`traced/{densify_gate.py,verify_all.py,render_video.py,extract_frames.py}`,
`traced/frames_all/` (5,390 JPGs),
and the four `traced/*_log.txt` files named at `traced/README_PIPELINE.md:478-479`.
Intentional absences are correctly described as such, not broken refs:
`studio/patch_scenes.py` and `studio/build_log.txt` "not part of the current tree"
(`studio/README.md:214,405`; also `traced/README_PIPELINE.md:519-520`), and
`traced/out_frames/` "not retained" (`traced/README_PIPELINE.md:471`).

Summary numbers vs `studio/data/episode.json`: all match in both READMEs —
metagate v6 mean 7.68 / median 7.58 / p90 10.82 / p99 11.91 / max 14.86 /
0 >20 / 0 >15 / 19 >12 (`studio/README.md:12-13,250,387,415-433`;
`traced/README_PIPELINE.md:537-544`); shots 111, scenes 17, worst 24, palette 8,
anchors 3,798 = 333 batch + 3,465 per-frame covering 3,600 distinct depicted frames
(`studio/README.md:204-206,328,546-549`); top-5 worst frames
2331/2330/737/1258/1662 with MAEs 14.86/14.81/14.29/14.25/14.11
(`studio/README.md:294`) match `episode.json:worst[0..4]`; zero-based shot 39
start frame 2041 behind `?shot=40` (`studio/README.md:159`) matches.
`frames.json` has fps 30.0, frames 5390, `mae` length 5,390, `mae[2331]=14.86`.
`captain_traced.mp4` exact byte size 444,316,662 matches
`studio/README.md:9` and `traced/README_PIPELINE.md:461-462`.

Gate CSV recomputation: `verify_all_v6.csv` (5,390 rows) reproduces exactly
5390 / 7.68 / 7.58 / 10.82 / 11.91 / 14.86 (argmax frame 2331) / 0 / 0 / 19,
matching both READMEs. The v5 "baseline recheck" figures (mean 7.87, 170 >12 at
`studio/README.md:443`, `traced/README_PIPELINE.md:554-555`) match
`traced/verify_baseline_log.txt` exactly and are labelled as a recheck, distinct
from `verify_all_v5.csv` itself (7.86 / 168 >12) — not a discrepancy.
Build claims spot-checked in code: `GATE_CSV` defaults to `verify_all_v5.csv`
with env override (`studio/build_data.py:50-51`, as stated at
`studio/README.md:372,399,503`) and scene threshold `TH = 0.75`
(`studio/build_data.py:244`, as stated at `studio/README.md:283`).

## Out of scope (not counted)

`traced/README_PIPELINE.md:436` cites `anchors/verify_all_v4.csv`, which is absent
(only `verify_all_v5/v6/v7.csv` exist under `traced/anchors/`). That line predates
the Studio section (starts :449) and was excluded per the brief; flagged here only
so it is not silently lost.
