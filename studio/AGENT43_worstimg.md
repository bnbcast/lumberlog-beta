# AGENT43 — Worst-frame images (`worst_00..23.jpg`)

Date: 2026-12-13. Read-only audit (this file is the only write).
Method: `cv2` 5.1.0 light pass — existence/size/`imread` shape for all 24
plates, plus cross-checks of `studio/data/episode.json` `worst[]` against
`studio/data/frames.json`, `shots[]`, and the per-frame
`studio/worst/ref_*.jpg` / `traced_*.jpg` sources.

## Verdict: PASS for the on-disk v6 snapshot — re-run required after v7 lands

All 24 plates exist, are readable, are exactly 680×424, and are >20 KB.
Every `worst[]` label (rank / frame / t / shot / MAE / image path) matches
its plate's panels. Caveat: the on-disk data is still v6; a v7 rebuild is
in progress but had not reached the plate-writing stage at last check
(see Mtimes), so this verdict must be re-confirmed once v7 overwrites
`episode.json` and `worst_*`.

## Image checks (all 24)

- Existence: `worst_00.jpg` … `worst_23.jpg` — 24/24 present, no gaps.
- Readable: `cv2.imread` succeeds on 24/24 (3-channel BGR).
- Dimensions: 680×424 on 24/24 (expected; matches plate layout in
  `build_data.py:342-346` — 424 = 384 + 40 header, 680 = 3×216 + 2×8 gap + 16).
- Size: 53,707 B (`worst_08`) … 115,344 B (`worst_13`) — all >20 KB,
  in fact all >52 KB.

| File | Bytes | Rank→frame (MAE) |
|---|---:|---|
| worst_00.jpg | 106,813 | 1→2331 (14.86) |
| worst_01.jpg | 106,345 | 2→2330 (14.81) |
| worst_02.jpg | 90,013 | 3→737 (14.29) |
| worst_03.jpg | 65,319 | 4→1258 (14.25) |
| worst_04.jpg | 74,090 | 5→1662 (14.11) |
| worst_05.jpg | 73,809 | 6→1614 (13.23) |
| worst_06.jpg | 74,480 | 7→3450 (13.01) |
| worst_07.jpg | 90,655 | 8→1245 (12.95) |
| worst_08.jpg | 53,707 | 9→4520 (12.79) |
| worst_09.jpg | 67,784 | 10→555 (12.49) |
| worst_10.jpg | 90,477 | 11→159 (12.43) |
| worst_11.jpg | 79,178 | 12→1485 (12.39) |
| worst_12.jpg | 58,131 | 13→1766 (12.36) |
| worst_13.jpg | 115,344 | 14→187 (12.32) |
| worst_14.jpg | 102,789 | 15→655 (12.26) |
| worst_15.jpg | 104,403 | 16→656 (12.26) |
| worst_16.jpg | 92,368 | 17→161 (12.23) |
| worst_17.jpg | 72,994 | 18→504 (12.13) |
| worst_18.jpg | 90,164 | 19→3083 (12.01) |
| worst_19.jpg | 67,924 | 20→56 (12.00) |
| worst_20.jpg | 61,068 | 21→3295 (12.00) |
| worst_21.jpg | 58,312 | 22→3299 (12.00) |
| worst_22.jpg | 84,807 | 23→3384 (12.00) |
| worst_23.jpg | 114,994 | 24→189 (11.99) |

## Do `worst[]` labels match the frames? Yes — 24/24

1. **Path/rank:** `worst[i].image == worst/worst_{rank-1:02d}.jpg` for all
   24, sequential, no duplicates; MAE strictly non-increasing with rank
   (14.86 → 11.99).
2. **Time:** `t == frame/30` at 3-dp rounding for all 24 (fps 30 in meta).
3. **Shot:** `shots[i]` interval `startFrame <= frame < endFrame` contains
   the frame and `i == worst[].shot` for all 24.
4. **MAE:** `worst[].mae == frames.json mae[frame]` exactly for all 24.
   (Recomputing MAE from the decoded ref/traced JPEGs gives a close but
   not identical value — expected, since the gate MAE is computed from
   video frames, not the q90 JPEG round-trip.)
5. **Panel identity (strongest check):** for each plate, the left panel
   (REFERENCE, x 8:224) was compared against every `ref_*.jpg` in the pool
   and the middle panel (TRACED FINAL, x 232:448) against every
   `traced_*.jpg`. The labelled frame is the nearest match in **48/48**
   panels (panel MAE 1.56–5.16 left, 1.82–4.45 middle — non-zero due to
   JPEG q86 plate recompression vs the q90 source files). Margins are
   decisive except for adjacent-frame pairs (2330/2331, 655/656,
   3295/3299, 159/161, 187/189), where the correct frame still wins.
6. **Burned-in header spot-check (visual):** `worst_00.jpg` header reads
   `DIFF x3 MAE 14.86` and `worst_23.jpg` reads `DIFF x3 MAE 11.99`,
   matching rank 1 / rank 24 labels. Headers are generated from the same
   record (`build_data.py:348`), so this is consistent by construction.

No swapped, mislabelled, or stale plates found in the v6 set.

## Mtimes / v6-vs-v7 caveat

- `worst_00.jpg` … `worst_23.jpg`: 2026-12-13 16:17:34–16:17:57.
- `data/episode.json`: 16:17:59; `data/frames.json`: 16:17:57 —
  same run, seconds after the plates. `meta.gate.version == "v6"`,
  and `build_data_v6_log.txt` ends "worst plates done 24 / WROTE …"
  at 16:17:59. So plates and labels are mutually consistent v6 output.
- `build_data_v7_log.txt` (UTF-16) was still being written during this
  audit: last observed 18:08:31, ending mid-reference-pass
  ("ref frames 4000") — no "worst plates done"/"WROTE" yet. The
  `ref_*.jpg` pool grew during the audit (33 files at last check,
  as the v7 pass writes refs for its new worst set), while
  `worst_*`, `traced_*`, and `episode.json` were unchanged.
- **Action:** when the v7 rebuild finishes and overwrites
  `episode.json` + `worst_*`, re-run this check — the v7 worst set
  may differ from v6 (the extra `ref_*` files already hint at that),
  and this PASS applies only to the v6 snapshot audited here.
