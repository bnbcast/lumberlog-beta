# AGENT29 — Block 09: shots 96–107

**Source:** `studio/data/episode.json` (read-only; small Python pass,
2026-12-13). Shots selected by `i` in `96..107` inclusive (12 shots).
"Plates" = `anchorCount` (traced anchors) per shot, as in
`studio/ANALYSIS_DEEP.md` / `analysis.js`. MAE = the per-shot `mae`
object in `episode.json`:

- `mae.mean` — mean of the shot's frame MAEs; `mae.max` — its worst frame.
- **Unweighted** aggregates average the 12 per-shot values equally.
- **Frame-weighted** aggregates weight each shot by `frames`.
  The two differ because shot 102 is by far the longest shot in the block.

## Headline stats

| Measure | Value |
|---|---|
| Shots | 96–107 (12 shots), scenes 11 (×8), 12 (×2), 13 (×1), 14 (×1) |
| Time range | **159.833–175.533 s** (span 15.700 s; no gaps/overlaps between shots) |
| Frames | 4795–5265 inclusive (**471 frames**; `endFrame` of shot 107 is 5266, exclusive) |
| Duration | sum of shot durations = 15.700 s; per-shot 0.566 s (99) to 3.367 s (102) |
| MAE mean (`mae.mean`) | **7.77 unweighted** (median of shots 7.65); **8.26 frame-weighted** |
| MAE mean range | 5.30 (shot 99) to **10.80 (shot 102)** |
| MAE max (`mae.max`) | **overall max 11.98 (shot 102)**; per-shot-max mean 10.47, median 11.03, lowest 8.53 (shot 106) |
| Plates (`anchorCount`) | **379 total**; 31.58/shot unweighted mean, median 24/shot; range 8 (shot 97) to 103 (shot 102) |
| Plates/sec | 24.14 overall (379 ÷ 15.700 s); per-shot `anchorsPerSec` mean 22.23, range 8.95 (98) to 29.98 (105) |

Episode context (same file, for scale): all 111 shots have unweighted
`mae.mean` 7.89 and 3,798 plates (34.22/shot); the episode gate in
`meta` is v6 mean 7.68 / max 14.86. This block is therefore near the
episode mean unweighted, above it frame-weighted, and its worst frame
(11.98) stays well under the episode max.

## Vis means (per-shot `vis` values)

| Vis key | Unweighted mean | Frame-weighted mean | Median | Min (shot) | Max (shot) |
|---|---:|---:|---:|---:|---:|
| brightness | 91.00 | 83.44 | 73.25 | 42.0 (97) | 153.2 (105) |
| contrast | 4.35 | 4.46 | 3.85 | 1.2 (97) | 9.4 (105) |
| saturation | 64.12 | 66.50 | 76.25 | 16.4 (105) | 89.8 (99) |
| colorfulness | 33.07 | 31.94 | 32.30 | 12.1 (105) | 60.7 (99) |
| edge | 13.37 | 14.91 | 13.64 | 5.27 (99) | 22.23 (102) |
| motion | 7.82 | 8.38 | 7.14 | 1.76 (97) | 15.64 (101) |

Episode all-111 unweighted vis means for comparison: brightness 78.76,
contrast 7.45, saturation 54.56, colorfulness 32.76, edge 13.09,
motion 8.01. This block is brighter and much more saturated, lower in
contrast, and similar in edge/motion — driven by a split inside the
block (see Notes).

## Per-shot table

Times in seconds; frames inclusive (`startFrame`–`endFrame−1`);
`gap` = `maxGap` (largest frames between plates).

| i | Time | Frames | n | dur | mae mean | mae max | plates | gap | scene | brightness | contrast | saturation | colorfulness | edge | motion |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 96 | 159.833–160.967 | 4795–4828 | 34 | 1.134 | 7.57 | 9.07 | 38 | 2 | 11 | 62.9 | 5.5 | 78.6 | 33.4 | 17.31 | 14.87 |
| 97 | 160.967–161.767 | 4829–4852 | 24 | 0.800 | 5.64 | 8.87 | 8 | 9 | 11 | 42.0 | 1.2 | 85.0 | 43.8 | 8.89 | 1.76 |
| 98 | 161.767–163.667 | 4853–4909 | 57 | 1.900 | 6.12 | 9.37 | 17 | 11 | 11 | 60.4 | 3.3 | 68.5 | 31.2 | 8.26 | 2.10 |
| 99 | 163.667–164.233 | 4910–4926 | 17 | 0.566 | 5.30 | 10.86 | 13 | 5 | 11 | 107.7 | 7.6 | 89.8 | 60.7 | 5.27 | 4.41 |
| 100 | 164.233–165.067 | 4927–4951 | 25 | 0.834 | 7.73 | 11.83 | 24 | 2 | 11 | 75.3 | 4.4 | 75.6 | 31.2 | 12.88 | 11.42 |
| 101 | 165.067–166.533 | 4952–4995 | 44 | 1.466 | 7.01 | 8.88 | 48 | 2 | 11 | 54.1 | 1.8 | 87.1 | 37.1 | 14.21 | 15.64 |
| 102 | 166.533–169.900 | 4996–5096 | 101 | 3.367 | 10.80 | 11.98 | 103 | 3 | 11 | 71.2 | 6.7 | 76.9 | 29.4 | 22.23 | 10.41 |
| 103 | 169.900–171.567 | 5097–5146 | 50 | 1.667 | 8.83 | 11.91 | 36 | 5 | 11 | 49.5 | 2.5 | 77.6 | 38.7 | 17.04 | 9.02 |
| 104 | 171.567–172.633 | 5147–5178 | 32 | 1.066 | 9.25 | 11.64 | 24 | 3 | 12 | 149.0 | 2.1 | 32.7 | 34.7 | 11.65 | 5.25 |
| 105 | 172.633–173.667 | 5179–5209 | 31 | 1.034 | 9.42 | 11.19 | 32 | 1 | 12 | 153.2 | 9.4 | 16.4 | 12.1 | 14.68 | 9.92 |
| 106 | 173.667–174.633 | 5210–5238 | 29 | 0.966 | 6.59 | 8.53 | 23 | 4 | 13 | 117.0 | 6.1 | 31.8 | 20.5 | 14.98 | 4.77 |
| 107 | 174.633–175.533 | 5239–5265 | 27 | 0.900 | 9.02 | 11.49 | 13 | 5 | 14 | 149.7 | 1.6 | 49.4 | 24.0 | 13.07 | 4.29 |

Plate palettes (`colors`, 4 hex/shot) and thumbnails are in
`episode.json` per shot (`thumbs/shot_096.jpg` … `shot_107.jpg`);
e.g. shots 96–103 are dark red/brown-dominant
(`#2e0302/#713a28/#df1804…`, shot 102 `#321207/#642d0f/#b96b31/#b8b5b1`),
shots 104–105 turn pale/blue-grey (`#7a96a5/#d0cfcb…`,
`#aeb0a2/#e7e7dc…`), shot 107 is pale warm (`#f5ddbf/#7a220c…`).

## Notes

- **Shot 102 dominates the block:** longest (3.367 s, 101/471 frames =
  21.4%), most plates (103/379 = 27.2%), highest `mae.mean` (10.80,
  min frame already 8.99), highest `mae.max` (11.98) and by far the
  highest edge (22.23). It alone explains why the frame-weighted MAE
  mean (8.26) sits above the unweighted mean (7.77), and the same
  weighting pulls brightness down and edge up in the weighted vis means.
- **Two visual regimes:** shots 96–103 (scene 11) are dark
  (brightness 42.0–107.7) and highly saturated (68.5–89.8); shots
  104–107 (scenes 12–14) are bright (117.0–153.2) and desaturated
  (16.4–49.4). That is why unweighted saturation (64.12) is bimodal —
  its median (76.25) is far above its mean.
- **Sparse-but-easy shots:** 97 (8 plates, gap 9, 10.0/s) and 98
  (17 plates, gap 11, 8.95/s) have the fewest plates/sec yet low MAE
  (5.64 / 6.12) with the lowest motion (1.76 / 2.10) in the block —
  plate density follows difficulty, not the other way round.
- **Shot 99 is the outlier the other way:** lowest `mae.mean` (5.30)
  but a high `mae.max` (10.86) for its 17 frames, with the block's
  highest saturation/colorfulness (89.8 / 60.7) and lowest edge (5.27).
- **Late-block error stays elevated:** shots 103–105 and 107 all have
  `mae.mean` ≥ 8.83 despite moderate edge/motion; only 106 (6.59, the
  lowest `mae.max` at 8.53) breaks the run. No shot in 96–107 exceeds
  12 MAE on any frame (`mae.max` ≤ 11.98), so none contributes to the
  episode's >12 count.

## Reproduction

Filter `episode.json` → `shots` where `96 <= i <= 107`; aggregate
`mae.mean`, `mae.max`, each `vis.*` key and `anchorCount` as defined
above. All figures in this file were recomputed that way; nothing else
was modified.
