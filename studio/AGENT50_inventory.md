# AGENT50 — Final inventory snapshot (read-only, light ls)

- **Workspace:** `C:\Users\User\Documents\OpenCode\RobloxShorts`
- **Snapshot time:** 2026-12-13 ~18:04 local (during ls; `studio/build_data_v7_log.txt` was growing — 224 B at 18:02:14 → 292 B at 18:04:32)
- **Method:** light `ls`/`stat` only (file size + mtime + per-directory counts). No file contents hashed/played; bulk frame dirs summarised as one row each.
- **⚠️ v7 promotion just happened:** `traced/captain_traced.mp4` = **v7, 444,944,964 B, 2026-12-13 17:17:36** (verified by ls, matches brief).
- **⚠️ v7 rebuilds RUNNING:** `studio/data/*` on disk are still the **v6 build** (16:17–16:19) while `build_data_v7_log.txt` is actively writing. **All `studio/data` rows below are marked "v7 rebuild in flight, rechecking needed" — do not trust their sizes/mtimes as final v7 values. Recheck after rebuild finishes.** `studio/thumbs/` and `studio/worst/` were also mid-rebuild (newest files 18:00–18:03, older files still 16:11).

Role legend: `reference` = original input video · `source` = extracted/intermediate source material feeding renders · `traced-final` = versioned traced render · `raster` = lossless raster intermediate · `diff` = studio diff video · `tool` = script/report/page.
Status legend: `current` · `backup` · `tool` · (special v7-rebuild marker for `studio/data`).

## 1. MP4 deliverables — root / traced / studio/data / originals (complete list, 7 files)

| Path | Size (bytes) | mtime (local) | Role | Status |
|---|---:|---|---|---|
| `videoplayback.mp4` (root) | 72,270,330 | 2026-12-10 22:11:48 | reference | current |
| `originals/captain_instant_original.mp4` | 30,507,585 | 2026-12-12 08:42:26 | reference | current |
| `traced/captain_traced.mp4` | **444,944,964** | 2026-12-13 17:17:36 | traced-final (**v7**) | **current (just promoted)** |
| `traced/captain_traced_v6_backup.mp4` | 444,316,662 | 2026-12-13 16:04:52 | traced-final (v6) | backup |
| `traced/captain_traced_v5_backup.mp4` | 429,293,845 | 2026-12-13 14:55:41 | traced-final (v5) | backup |
| `traced/captain_lossless_raster.mp4` | 3,247,393,277 | 2026-12-13 17:36:01 | raster | tool (lossless intermediate; huge — cleanup candidate) |
| `studio/data/diff.mp4` | 288,376,185 | 2026-12-13 16:19:20 | diff | **v7 rebuild in flight, rechecking needed** (on-disk copy = v6 diff build) |

## 2. `studio/data/` JSONs (+ diff) — complete directory listing (4 files)

| Path | Size (bytes) | mtime (local) | Role | Status |
|---|---:|---|---|---|
| `studio/data/anchors.json` | 775,913 | 2026-12-13 16:17:59 | source | **v7 rebuild in flight, rechecking needed** |
| `studio/data/episode.json` | 54,878 | 2026-12-13 16:17:59 | source | **v7 rebuild in flight, rechecking needed** |
| `studio/data/frames.json` | 27,400 | 2026-12-13 16:17:57 | source | **v7 rebuild in flight, rechecking needed** |
| `studio/data/diff.mp4` | 288,376,185 | 2026-12-13 16:19:20 | diff | **v7 rebuild in flight, rechecking needed** |

Evidence for in-flight state: `studio/build_data_v7_log.txt` (started 18:00:54, growing during snapshot) vs `studio/build_data_v6_log.txt` / `build_diff_v6_log.txt` matching the 16:17–16:19 mtimes above. No v7-dated file exists in `studio/data/` yet at snapshot time.

## 3. Bulk frame/image directories (summarised — per-file rows omitted, 5k–7k files each)

| Path | Files | Total bytes | Newest mtime | Role | Status |
|---|---:|---:|---|---|---|
| `traced/anchors/` | 7,615 | 1,294,102,255 | 2026-12-13 17:41:42 | source (traced anchors) | tool |
| `traced/frames_all/` | 5,390 | 505,856,063 | 2026-12-13 15:57:11 | source (extracted reference frames) | tool |
| `traced/out_frames_v7/` | 5,390 | 1,238,656,548 | 2026-12-13 17:04:41 | source (v7 render frames → `captain_traced.mp4`) | current |
| `traced/out_frames_v6/` | 5,390 | 1,237,813,465 | 2026-12-13 15:52:25 | source (v6 render frames) | backup |
| `traced/eval/` | 8 | 11,467 | 2026-12-12 23:22:14 | tool | tool |
| `studio/thumbs/` | 111 | 1,131,403 | 2026-12-13 18:03:51 | source (shot thumbnails) | current — **partially regenerated 18:00–18:03, rest still 16:11; recheck** |
| `studio/worst/` | 78 | 19,959,570 | 2026-12-13 18:02:47 | source (worst-frame stills) | current — **mid-rebuild, recheck** |
| `studio/_k128_backup_v6/` | 38 | 8,409,872 | 2026-12-13 15:47:34 | backup (v6 k128 anchors+stills) | backup |
| `studio/_k128_test2/` | 2 | 644,418 | 2026-12-13 16:18:44 | tool (single-frame test) | backup |

## 4. Key reports — `studio/*.md` + build logs (complete top-level listing)

| Path | Size (bytes) | mtime | Role | Status |
|---|---:|---|---|---|
| `studio/README.md` | 38,046 | 2026-12-13 17:19:49 | tool (report) | current |
| `studio/QA_REPORT.md` | 15,068 | 2026-12-13 17:19:44 | tool (report) | current |
| `studio/ANALYSIS_DEEP.md` | 14,268 | 2026-12-13 16:00:44 | tool (report) | current |
| `studio/DATA_AUDIT.md` | 13,247 | 2026-12-13 15:31:17 | tool (report) | current |
| `studio/CLEANUP_AUDIT.md` | 11,566 | 2026-12-13 16:03:18 | tool (report) | current |
| `studio/CLEANUP_studio.md` | 3,152 | 2026-12-13 15:12:39 | tool (report) | tool |
| `studio/CLEANUP_traced.md` | 4,344 | 2026-12-13 15:14:46 | tool (report) | tool |
| `studio/CLEANUP_blockrig.md` | 6,543 | 2026-12-13 15:16:53 | tool (report) | tool |
| `studio/CLEANUP_engine2.md` | 5,287 | 2026-12-13 15:21:23 | tool (report) | tool |
| `studio/build_data_v6_log.txt` | 2,036 | 2026-12-13 16:17:59 | tool (build log, v6) | backup |
| `studio/build_data_v7_log.txt` | 224 → 292 | 2026-12-13 18:02:14→18:04:32 | tool (build log, v7 **running**) | tool |
| `studio/build_diff_log.txt` | 362 | 2026-12-13 15:29:45 | tool (build log) | tool |
| `studio/build_diff_v6_log.txt` | 362 | 2026-12-13 16:19:20 | tool (build log, v6) | backup |

Agent reports in `studio/` (all role=`tool`/report, status=`tool`, mtimes 2026-12-13 17:51–18:04 unless noted):
`AGENT01_codecs.md` 7,086 · `AGENT02_audio.md` 3,096 · `AGENT03_colorrange.md` 10,162 · `AGENT04_jsreview.md` 12,519 · `AGENT05_analysischeck.md` 15,244 · `AGENT06_readmecheck.md` 7,048 · `AGENT07_repro.md` 17,565 · `AGENT08_anchors.md` 1,788 · `AGENT09_worst.md` 3,261 · `AGENT10_rhythm.md` 3,398 · `AGENT11_palette.md` 1,199 · `AGENT12_corr.md` 2,158 · `AGENT13_gatecsv.md` 2,793 · `AGENT14_cuts.md` 3,414 · `AGENT15_specs.md` 4,153 (17:54:06) · `AGENT16_disk.md` 4,707 · `AGENT17_cleanup.md` 11,041 (17:53:31) · `AGENT18_nextepisode.md` 15,704 · `AGENT19_a11y.md` 17,788 · `AGENT20_finaldraft.md` 17,965 (17:53:04) · `AGENT21_block01.md` 1,040 (18:03:54) · `AGENT25_block05.md` 5,061 (18:03:52) · `AGENT27_block07.md` 5,734 (18:04:46) · `AGENT36_rangefix.md` 3,814 (18:02:38) · `AGENT38_builddata.md` 9,602 (18:03:29) · `AGENT40_triage.md` 10,753 (18:03:03) · `AGENT41_keys.md` 6,357 (18:03:06) · `AGENT42_thumbs.md` 2,690 (18:03:34) · `AGENT44_rasterref.md` 2,273 (18:03:38) · `AGENT49_corrstory.md` 7,534 (18:02:17). (This file, `AGENT50_inventory.md`, is being created at snapshot time and is intentionally not sized above.)

## 5. Key reports/logs — `traced/` top level

| Path | Size (bytes) | mtime | Role | Status |
|---|---:|---|---|---|
| `traced/README_PIPELINE.md` | 30,940 | 2026-12-13 17:20:50 | tool (report) | current |
| `traced/render_v7_log.txt` | 355,272 | 2026-12-13 17:17:36 | tool (render log, v7) | current |
| `traced/render_v6_log.txt` | 339,024 | 2026-12-13 16:04:52 | tool (render log, v6) | backup |
| `traced/verify_v7_log.txt` | 1,642 | 2026-12-13 17:22:09 | tool (verify) | current |
| `traced/verify_v6_log.txt` | 1,644 | 2026-12-13 16:08:55 | tool (verify) | backup |
| `traced/verify_baseline_log.txt` | 1,656 | 2026-12-13 15:51:11 | tool (verify) | tool |
| `traced/verify_raster_gate_log.txt` | 1,590 | 2026-12-13 17:41:42 | tool (verify) | current |
| `traced/verify_raster_ref_log.txt` | 910 | 2026-12-13 17:58:20 | tool (verify) | current |
| `traced/densify_gate_log.txt` | 362 | 2026-12-13 15:48:33 | tool (log) | tool |
| `traced/extract_frames_log.txt` | 234 | 2026-12-13 15:37:44 | tool (log) | tool |
| `traced/cuts.txt` | 921 | 2026-12-12 15:21:21 | source (cut list) | tool |
| `traced/cuts_frames.txt` | 648 | 2026-12-12 19:03:45 | source (cut list) | tool |

## 6. Tools (scripts/pages, summarised)

| Path(s) | Role | Status | Notes |
|---|---|---|---|
| `traced/*.py` (15 files: `batch_trace.py`, `hq_trace.py`, `trace_one.py`, `densify*.py`, `densify_gate.py`, `extract_frames.py`, `render_video.py`, `measure_sim*.py`, `parse_cuts.py`, `run_hq.py`, `verify_all.py`) | tool | tool | pipeline scripts, mtimes 2026-12-12 15:21 → 2026-12-13 15:36 |
| `studio/*.py + *.js + *.html + *.css` (`build_data.py` 17,276, `build_diff.py` 2,195, `engine.js` 27,009, `analysis.js` 47,638, `timeline.js` 9,226, `index.html` 9,455, `analysis.html` 53,035, `studio.css` 17,706, `server.py` 3,034, `verify_vs_ref.py` 1,375, `_k128_plan*.py`, `_lossless_probe.py`) | tool | tool (some current: `engine.js` touched 18:03:40) | studio app + builders; sizes/mtimes per ls at snapshot |

## 7. Root / other

| Path | Size (bytes) | mtime | Role | Status |
|---|---:|---|---|---|
| `opencode.jsonc` (root) | 95 | 2026-12-11 15:25:06 | tool (config) | current |
| `blockrig/` tree | — | — | tool (vendored engine/examples) | tool — **excluded from per-file rows** (template/vendored tree; see `studio/CLEANUP_blockrig.md`) |

## Bottom line

- **Current traced-final: `traced/captain_traced.mp4` = v7 (444,944,964 B).** v6/v5 retained as `*_backup.mp4`.
- **Reference originals intact:** `videoplayback.mp4` (root, 72,270,330 B) + `originals/captain_instant_original.mp4` (30,507,585 B).
- **Raster intermediate is the disk hog:** `traced/captain_lossless_raster.mp4` (3,247,393,277 B) + frame dirs (~3.85 GB across `anchors`/`frames_all`/`out_frames_v6`/`out_frames_v7`).
- **`studio/data/` NOT final:** v7 rebuild in flight (v7 log growing at snapshot; on-disk JSONs/diff still v6 16:17–16:19) — **rechecking needed** before citing any `studio/data` size/mtime. Same caution, lesser, for `studio/thumbs/` + `studio/worst/`.
