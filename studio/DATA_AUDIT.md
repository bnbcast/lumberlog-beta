# RobloxShorts - Studio Data Audit

- **Date:** 2026-12-13
- **Scope:** `studio/data/{episode,frames,anchors}.json`, `traced/anchors/verify_all_v5.csv`, `traced/cuts.txt`, `traced/cuts_frames.txt`, `traced/anchors/a*.json` + `r*.jpg`, `studio/thumbs/`, `studio/worst/`, `videoplayback.mp4`, `traced/captain_traced.mp4`.
- **Tooling:** Python 3.11.9, OpenCV 5.1.0, NumPy 2.4.6; ffmpeg 9.0.2 (imageio-ffmpeg) for container metadata.
- **Read-only:** no project file was edited. This report is the only file created by the audit.

## Verdict

**CONDITIONAL PASS** - core data is intact and matches the official gate, but there are **3 minor discrepancies**, none of which corrupt the archival data.

- Mandated sections: **7 PASS / 1 FAIL** (Section 2, minor boundary/rounding checks).
- Supplementary analysis check: **FAIL** (1 stale correlation value in `episode.analysis.correlations`).
- Failures: **3 findings**, **0 critical**.

| # | Section | Result | Key result |
|---|---------|--------|------------|
| 1 | `frames.json` vs `verify_all_v5.csv` + gate | **PASS** | 5390/5390 exact; max delta 0.000 |
| 2 | Shot table integrity | **FAIL (minor)** | 2 findings: terminal 3.33 ms time delta; 1 anchor at 1-frame boundary |
| 3 | Anchor table integrity | **PASS** | 3633/3633 valid; recompute max dt 0.0005 s, frame delta 0 |
| 4 | Independent MAE sample | **PASS** | 31 samples; max delta 0.005; 0 flagged >0.75 |
| 5 | Worst-frame list | **PASS** | 24/24 exact rank/frame/MAE; all images >20 KB |
| 6 | Thumbnails | **PASS** | 111/111, 150x267, non-zero |
| 7 | Final video | **PASS** | 1 stream, 1080x1920, 30 fps, 5390 frames, 179.67 s |
| 8 | Colors / visibility metrics | **PASS** | 444/444 colors valid; all vis values plausible |
| S | Supplementary: `episode.analysis` | **FAIL (minor)** | saturation correlation -0.17 vs recomputed +0.03 |

---

## 1. `frames.json` vs official CSV and gate - PASS

- `frames.json`: `fps = 30.0`, `frames = 5390`, `mae` length **5390**.
- CSV: **5390** data rows, frame IDs **0-5389**, no gaps, no duplicates.
- Per-frame comparison: **max |frames.json - CSV mae_half| = 0.000**; values >0.01: **0**; values differing at all: **0** (both are 2-dp).
- Recomputed statistics from the CSV match both the CSV-derived and JSON-derived values and `episode.meta.gate` exactly:

| Metric | Recomputed | `meta.gate` | Delta |
|--------|-----------:|------------:|------:|
| mean | 7.86 (7.856035) | 7.86 | 0.00 |
| median | 7.74 | 7.74 | 0.00 |
| p90 | 11.13 | 11.13 | 0.00 |
| p99 | 13.46 (13.4644) | 13.46 | 0.00 |
| max | 15.53 | 15.53 | 0.00 |
| over 20 | 0 | 0 | 0 |
| over 15 | 2 | 2 | 0 |
| over 12 | 168 | 168 | 0 |

Minimum value is 2.05; the 15-20 bucket contains 3 frames (15.53, 15.12, 15.00), consistent with `over15 = 2`.

---

## 2. Shot table integrity - FAIL (minor)

Passing checks:

- **111 shots** (matches `meta.shots`).
- `startFrame`/`endFrame`: first **0**, last **5390**; monotonic; contiguous at all **110/110** joins.
- `frames == endFrame - startFrame`: **111/111**.
- Shot `start`/`end` match `cuts.txt` boundaries exactly at 3 dp.
- `startFrame/30` and `endFrame/30`: **221/222 boundary times within 0.002 s**; max residual elsewhere is **0.00033 s**.
- Duration sum: **179.67 s**; matches `meta.duration` and `analysis.duration.total`.
- `anchorCount` per shot matches `anchors.json`: **111/111** shots.

**Finding 2.1 - terminal shot end time (rounding-level).**
- File: `studio/data/episode.json`, `shots[110].end`.
- Expected `5390 / 30 = 179.6667`; actual **179.67**; delta **+0.00333 s**, which exceeds the 0.002 s tolerance.
- `meta.duration` is also 179.67, i.e. the true duration rounded to 2 dp. This is cosmetic; all interior boundaries pass easily.

**Finding 2.2 - one anchor at a shot boundary.**
- File: `studio/data/anchors.json`, id **`a012_88`**.
- `shot = 12`, `frame = 653`, `t = 21.759`.
- Shot 12 covers frames `[651, 653)` (a 2-frame shot, 21.700-21.767 s), so frame 653 belongs to shot 13 under the end-exclusive rule used everywhere else.
- Overflow: **1 frame** (not >1 frame). The anchor's nominal time 21.759 s is still inside shot 12; this is frame-index quantization at a very short shot, not a missing/wrong plate.
- Containment: **3632/3633** anchors pass; **1/3633** fails.

---

## 3. Anchor table integrity - PASS

- Exactly **3633** anchors; `meta.anchors = 3633`.
- IDs: **3633 unique**, **0 duplicates**.
- All **3633** `r` paths and all **3633** `json` paths exist; **0 zero-byte** JPG/JSON files.
- `jsonKB` matches actual file size (rounded to 1 dp) for **3633/3633**.
- Kind distribution: **3300 `frame`**, **333 `batch`** (the dataset's name for pct-coded anchors; no literal `pct` kind exists).
  - All `batch` anchors have `pct` set, all in **0-100**; all `frame` anchors have `pct = null`.
  - All `frame` anchors satisfy `|t - frame/30| <= 0.0005 s` (tolerance 0.001 s).
  - All `batch` anchors satisfy `frame = round(t x 30)` after bounds capping.
- Recomputed from cuts/ID suffix: **max |dt| = 0.0005 s**, **max |frame delta| = 0**, **0 violations** at 0.01 s / 1 frame tolerance.
- Filename shot number matches JSON `shot` for **3633/3633**.
- `nearestGap` recomputed from shot-local anchor frames: **3633/3633** match.
- No anchor exceeds its shot bounds by **>1 frame**; the only boundary case is `a012_88` (1-frame overflow, see 2.2).

---

## 4. Independent MAE sample - PASS

Sampling `anchors[::120]` produced **31** samples (the 3633-anchor list yields one more than the nominal 30), covering **31 distinct shots**. Each reference frame was decoded sequentially from `videoplayback.mp4`; plate and reference were resized to 360x640 with `INTER_AREA` and compared in BGR.

- **Max delta: 0.005** (`a011__t21200`, frame 636).
- **Mean delta: 0.0028**.
- Samples over 0.75: **0**; over 0.5: **0**.
- All recomputed values round to the stored `anchors.json` MAE.

| index | id | shot | frame | stored MAE | recomputed | delta |
|------:|----|-----:|------:|-----------:|-----------:|---:|
| 0 | a000_12 | 0 | 5 | 7.23 | 7.23 | 0.003 |
| 120 | a003__t5573 | 3 | 167 | 10.24 | 10.24 | 0.004 |
| 240 | a007__t11367 | 7 | 341 | 10.57 | 10.57 | 0.003 |
| 360 | a009__t17367 | 9 | 521 | 8.64 | 8.64 | 0.000 |
| 480 | a011__t21200 | 11 | 636 | 9.60 | 9.60 | 0.005 |
| 600 | a015__t25067 | 15 | 752 | 11.19 | 11.19 | 0.001 |
| 720 | a018_88 | 18 | 997 | 6.73 | 6.73 | 0.003 |
| 840 | a020__t36600 | 20 | 1098 | 10.96 | 10.96 | 0.004 |
| 960 | a024__t42200 | 24 | 1266 | 8.28 | 8.28 | 0.004 |
| 1080 | a028__t48633 | 28 | 1459 | 9.64 | 9.64 | 0.001 |
| 1200 | a032__t54333 | 32 | 1630 | 15.16 | 15.16 | 0.003 |
| 1320 | a034__t61640 | 34 | 1849 | 6.31 | 6.31 | 0.001 |
| 1440 | a039_12 | 39 | 2052 | 6.21 | 6.21 | 0.005 |
| 1560 | a043__t74367 | 43 | 2231 | 8.15 | 8.15 | 0.004 |
| 1680 | a046__t79067 | 46 | 2372 | 5.09 | 5.09 | 0.002 |
| 1800 | a052__t87667 | 52 | 2630 | 8.81 | 8.81 | 0.002 |
| 1920 | a057__t94167 | 57 | 2825 | 10.54 | 10.54 | 0.003 |
| 2040 | a063__t101167 | 63 | 3035 | 12.47 | 12.47 | 0.003 |
| 2160 | a066__t106367 | 66 | 3191 | 7.06 | 7.06 | 0.005 |
| 2280 | a072__t110173 | 72 | 3305 | 9.46 | 9.46 | 0.002 |
| 2400 | a074__t114567 | 74 | 3437 | 9.24 | 9.24 | 0.001 |
| 2520 | a077__t122473 | 77 | 3674 | 11.78 | 11.78 | 0.004 |
| 2640 | a081__t128067 | 81 | 3842 | 9.54 | 9.54 | 0.001 |
| 2760 | a084__t133000 | 84 | 3990 | 10.51 | 10.51 | 0.001 |
| 2880 | a088__t140267 | 88 | 4208 | 6.85 | 6.85 | 0.004 |
| 3000 | a091__t149200 | 91 | 4476 | 6.73 | 6.73 | 0.001 |
| 3120 | a094__t157457 | 94 | 4724 | 7.04 | 7.04 | 0.004 |
| 3240 | a100__t164500 | 100 | 4935 | 8.03 | 8.03 | 0.003 |
| 3360 | a102__t168367 | 102 | 5051 | 11.54 | 11.54 | 0.002 |
| 3480 | a105__t173173 | 105 | 5195 | 9.53 | 9.53 | 0.004 |
| 3600 | a110__t178167 | 110 | 5345 | 8.56 | 8.56 | 0.003 |

---

## 5. Worst-frame list - PASS

Top 24 recomputed from `verify_all_v5.csv` with the same stable sort (`-mae`, then frame ascending) match `episode.worst` on **rank, frame, t, shot, and MAE: 24/24**, with **0 field mismatches**. All 24 frames are unique.

| # | frame | t | shot | MAE | image bytes |
|--:|------:|--:|-----:|----:|------------:|
| 1 | 2139 | 71.300 | 40 | 15.53 | 57,156 |
| 2 | 1353 | 45.100 | 26 | 15.12 | 40,645 |
| 3 | 4892 | 163.067 | 98 | 15.00 | 58,554 |
| 4 | 4372 | 145.733 | 90 | 14.88 | 51,239 |
| 5 | 1419 | 47.300 | 27 | 14.85 | 69,587 |
| 6 | 3333 | 111.100 | 72 | 14.69 | 55,054 |
| 7 | 1467 | 48.900 | 28 | 14.68 | 67,662 |
| 8 | 5284 | 176.133 | 108 | 14.64 | 63,294 |
| 9 | 1256 | 41.867 | 24 | 14.50 | 66,179 |
| 10 | 1765 | 58.833 | 34 | 14.49 | 58,084 |
| 11 | 2580 | 86.000 | 51 | 14.49 | 56,637 |
| 12 | 142 | 4.733 | 2 | 14.46 | 66,309 |
| 13 | 3105 | 103.500 | 64 | 14.46 | 74,447 |
| 14 | 3361 | 112.033 | 72 | 14.46 | 60,379 |
| 15 | 4509 | 150.300 | 91 | 14.46 | 59,510 |
| 16 | 4740 | 158.000 | 94 | 14.46 | 79,702 |
| 17 | 1680 | 56.000 | 33 | 14.45 | 61,806 |
| 18 | 2663 | 88.767 | 53 | 14.45 | 46,521 |
| 19 | 3481 | 116.033 | 75 | 14.41 | 41,917 |
| 20 | 3475 | 115.833 | 74 | 14.37 | 75,368 |
| 21 | 3446 | 114.867 | 74 | 14.31 | 78,111 |
| 22 | 3418 | 113.933 | 74 | 14.29 | 77,346 |
| 23 | 322 | 10.733 | 6 | 14.24 | 62,817 |
| 24 | 2032 | 67.733 | 38 | 14.21 | 72,475 |

All 24 composite images `worst/worst_00.jpg` ... `worst/worst_23.jpg` exist, decode to 680x424, are non-zero, and are **40,645-79,702 bytes** (all >20 KB).

---

## 6. Thumbnails - PASS

- Files: **111**, matching 111 shots; **0 extras**.
- Every `studio/thumbs/shot_000.jpg` ... `shot_110.jpg` exists, decodes as **150x267** (widthxheight, BGR 267x150x3).
- Every thumbnail is non-zero and has non-zero variance.
- File sizes: **5,763-16,832 bytes**.
- Every `shot.thumb` path matches its actual filename.

---

## 7. Final video - PASS

`ffmpeg` probe of `traced/captain_traced.mp4`:

- **Exactly 1 stream**, and it is video:
  `Stream #0:0: Video: h264 (High) (avc1), yuvj420p, 1080x1920, 30 fps, 19112 kb/s`
- Audio streams: **0**; subtitle/data streams: **0** (consistent with `meta.audio = false`).
- Container duration: **179.67 s**.
- OpenCV: **1080x1920**, **30.0 fps**, **5390 frames**.
- `5390 / 30 = 179.6667 s`, displayed as 179.67.
- Frame **2139** seeks to position 2139.0 and decodes successfully: **1920x1080x3**, mean pixel 83.50, non-zero.
- Last frame **5389** decodes successfully (mean 104.24); frame 5390 correctly fails to decode.

---

## 8. Colors and visibility metrics - PASS

- All **111** shots have exactly **4** colors: **444/444** strings match `^#[0-9a-f]{6}$` (lowercase `#rrggbb`). No invalid format, no wrong count.
- All `vis` fields are finite numerics inside plausible ranges:

| Field | Observed min | Observed max | Mean | Plausible bound |
|-------|-------------:|-------------:|-----:|-----------------|
| brightness | 27.8 | 172.1 | 78.76 | 0-255 |
| contrast | 0.0 | 27.8 | 7.45 | 0-128 |
| saturation | 37.7 | 99.7 | 64.09 | 0-100 |
| colorfulness | 9.8 | 60.7 | 32.76 | 0-200 |
| edge | 5.27 | 27.47 | 13.10 | 0-100 |
| motion | 0.0 | 34.97 | 8.01 | 0-255 |

`contrast = 0.0` and `motion = 0.0` occur only on shot 12, the 2-frame shot (21.700-21.767 s); with two luma samples and one motion comparison this is mathematically plausible. All 111 shots have a valid scene index.

---

## 9. Supplementary: `episode.analysis` consistency - FAIL (minor)

Most analytics aggregates reproduce exactly:

- `maeHistogram`: **8/8** bins match (`0-6:1361, 6-7:780, 7-8:709, 8-10:1381, 10-12:990, 12-15:166, 15-20:3, 20+:0`).
- `durationHistogram`: **6/6** bins match.
- `duration` stats: mean 1.62, median 1.43, min 0.07, max 5.53, total 179.67 - exact.
- Scenes: **17** scenes, starts/ends/shot counts/mean MAE all match the shot table.
- Palette: 8 entries, all valid hex; shares sum to 100.1 (rounding).

**Finding 9.1 - stale saturation correlation.**
- File: `studio/data/episode.json`, `analysis.correlations` entry `{label: "saturation"}`.
- Stored: **-0.17**.
- Recomputed from `episode.shots[].vis.saturation` vs `episode.shots[].mae.mean`: **+0.03** (raw +0.0253).
- Absolute delta: **0.20**. The other **8/9** correlations match their stored values to 2 dp, so this is an isolated stale value, not a different correlation definition.

---

## Failure log

| # | File | Field | Expected | Actual | Delta | Severity |
|--:|------|-------|----------|--------|-------|----------|
| 1 | `studio/data/episode.json` | `analysis.correlations` saturation | +0.03 | -0.17 | 0.20 | Minor (analytics display) |
| 2 | `studio/data/episode.json` | `shots[110].end` | 179.6667 s (`5390/30`) | 179.67 s | +0.00333 s | Minor (2-dp rounding; exceeds 0.002 s check) |
| 3 | `studio/data/anchors.json` | `a012_88` shot/frame | shot 13 or frame <=652 for shot 12 | shot 12, frame 653 | 1 frame | Minor (boundary quantization, not >1 frame) |

No mismatches were found in `frames.json`, the official gate, any of the 3633 anchor files, any sampled plate MAE, any of the 24 worst images, any of the 111 thumbnails, or the final video container/frame rate/frame count/stream layout.

**Final verdict: CONDITIONAL PASS.** The archival data and the exhaustive gate are sound; the three findings are cosmetic/analytics-level and can be corrected independently without re-tracing any frames.
