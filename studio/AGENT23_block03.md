# AGENT23 — Block 03: shots 24–35

Source (read-only): `studio/data/episode.json` (`shots[]`, selected by stored `i` field, 24 ≤ i ≤ 35).
Method: one small Python pass filtering `shots[]`; no files modified except this report.
`episode.json` mtime (recorded before and after the pass, unchanged): epoch `1797153479.7164006`
= `2026-12-13T16:17:59.716401` local, size `54878` bytes. Contiguity: each shot's `end` = next shot's `start`.
In this file "plates" = stored plate/anchor fields (`anchorCount`, `anchorMAE`, `anchorMax`, `maxGap`, `anchorsPerSec`).

## Block aggregate (12 shots)

| Item | Value |
|---|---|
| Time range | 41.600–63.100 s (21.500 s total; frames 1248–1893 boundary, 645 frames summed) |
| Scene | All 12 shots scene 3 (block scene 3 spans shots 14–56, 22.000–92.667 s) |
| MAE mean (unweighted mean of `mae.mean`) | 7.908 (7.91) |
| MAE mean (frame-weighted) | 7.651 (7.65) |
| MAE max (max of `mae.max`) | 14.25 (shot 24) |
| Mean of per-shot `mae.max` | 12.205 (12.21) |
| Mean of per-shot `mae.median` / `mae.p90` | 7.833 / 9.981 |
| Brightness mean (`vis.brightness`) | 64.167 unweighted; 57.710 frame-weighted (range 27.8–94.8) |
| Motion mean (`vis.motion`) | 6.679 unweighted; 6.449 frame-weighted (range 3.86–11.40) |
| Edge mean (`vis.edge`) | 11.668 unweighted; 11.424 frame-weighted (range 6.03–15.69) |
| Plates (`anchorCount`) | 430 total; 35.83/shot; per-shot [14, 20, 49, 48, 27, 32, 42, 18, 62, 13, 81, 24] |
| Plate MAE (`anchorMAE`) | 8.792 unweighted; 8.924 plate-weighted; 8.235 frame-weighted |
| Plate MAE max (`anchorMax`) | 15.80 overall (shot 32); mean of per-shot `anchorMax` 10.116 |
| Plate density | Stored `anchorsPerSec` mean 20.196; recomputed 430 plates / 21.500 s = 20.000/s |
| `maxGap` | Max 7 frames (shots 25, 31); mean 4.0 |

## Per-shot stats

| Shot `i` | Time (s) | Dur (s) / frames | MAE mean/max | Bright | Motion | Edge | Plates | anchorMAE/Max | maxGap | anchors/s (stored) |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 24 | 41.600–42.433 | 0.833 / 25 | 8.01 / 14.25 | 94.8 | 3.92 | 11.46 | 14 | 8.00 / 9.12 | 4 | 16.81 |
| 25 | 42.433–43.600 | 1.167 / 35 | 5.21 / 11.12 | 45.1 | 5.82 | 6.03 | 20 | 5.31 / 7.03 | 7 | 16.28 |
| 26 | 43.600–45.567 | 1.967 / 59 | 6.33 / 11.97 | 56.5 | 9.54 | 8.96 | 49 | 5.58 / 7.68 | 2 | 22.37 |
| 27 | 45.567–48.500 | 2.933 / 88 | 7.18 / 11.72 | 60.2 | 6.74 | 12.11 | 48 | 7.26 / 8.12 | 4 | 16.37 |
| 28 | 48.500–49.400 | 0.900 / 27 | 7.95 / 11.91 | 57.1 | 11.40 | 12.59 | 27 | 9.22 / 10.59 | 2 | 28.89 |
| 29 | 49.400–50.767 | 1.367 / 41 | 8.60 / 12.39 | 81.4 | 7.57 | 14.20 | 32 | 9.04 / 10.78 | 4 | 23.41 |
| 30 | 50.767–52.167 | 1.400 / 42 | 10.21 / 11.99 | 93.1 | 10.10 | 15.69 | 42 | 13.01 / 14.18 | 2 | 28.57 |
| 31 | 52.167–53.633 | 1.466 / 44 | 6.41 / 11.09 | 71.2 | 4.09 | 8.86 | 18 | 7.36 / 8.70 | 7 | 11.60 |
| 32 | 53.633–55.700 | 2.067 / 62 | 11.35 / 14.11 | 84.1 | 8.03 | 15.23 | 62 | 14.96 / 15.80 | 3 | 28.06 |
| 33 | 55.700–56.600 | 0.900 / 27 | 8.62 / 11.72 | 36.5 | 3.86 | 11.94 | 13 | 8.77 / 9.55 | 6 | 14.44 |
| 34 | 56.600–62.033 | 5.433 / 163 | 6.50 / 12.36 | 27.8 | 4.48 | 9.96 | 81 | 5.80 / 8.18 | 4 | 13.99 |
| 35 | 62.033–63.100 | 1.067 / 32 | 8.53 / 11.83 | 62.2 | 4.60 | 12.99 | 24 | 11.19 / 11.66 | 3 | 21.56 |

## Highlights

- Worst shot in block by mean MAE: shot 32 (11.35), also worst plate MAE (anchorMAE 14.96, anchorMax 15.80) despite 62 plates. Shot 30 is second (mean 10.21, anchorMAE 13.01). These are the only two shots with mean MAE > 10.
- Highest single-frame `mae.max` is shot 24 (14.25) even though its mean is moderate (8.01) and its plates are comparatively good (anchorMAE 8.00) — the max is not carried by its plate-MAE maximum (9.12).
- Best mean MAE: shot 25 (5.21, also lowest edge 6.03). Longest shot: 34 (5.433 s, 163/645 frames = 25.3% of the block), darkest (brightness 27.8) with good plate MAE (5.80) on 81 plates.
- Brightest: shot 24 (94.8), then shot 30 (93.1). Highest motion: shot 28 (11.40), then shot 30 (10.10). Highest edge: shot 30 (15.69), then shot 32 (15.23).
- Only `maxGap` outliers are shots 25 and 31 (7 frames); all other shots in the block are ≤ 6.
