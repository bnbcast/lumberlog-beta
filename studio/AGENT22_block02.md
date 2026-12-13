# AGENT22 — Block 02 stats: shots 12–23

Read-only pass over `studio/data/episode.json` (`shots` where `12 <= i <= 23`, inclusive; 12 shots). No other data file was modified.

## Provenance / rebuild warning

- Data mtime read: **2026-12-13T16:17:59.716401 local** (epoch `1797153479.716401`, size `54878` bytes).
- Size/mtime were unchanged before vs. after the read within the computing pass.
- At read time `meta.gate.version` was still **`v6`** (episode mean 7.68, max 14.86; 111 shots; generated 2026-12-13). A **v7 rebuild is in flight** per task brief, so this snapshot may be superseded — re-read the mtime before reusing these numbers.
- "Plates" = `anchorCount` (traced anchors per shot).

## Block summary

| Metric | Value |
|---|---|
| Shots | 12 (`i` 12–23) |
| Time range | **21.700–41.600 s** (span 19.900 s) |
| Frames | 651–1248 (597 frames, end-exclusive) |
| Scenes | 2 (shots 12–13), 3 (shots 14–23) |
| MAE mean (unweighted, mean of per-shot `mae.mean`) | **8.68** |
| MAE mean (frame-weighted) | **8.39** |
| MAE median of per-shot means | 8.51 |
| MAE max (highest per-shot `mae.max`) | **14.29 at shot 15** (that shot's mean 10.14) |
| MAE highest shot-mean | **11.09 at shot 13** (its max 12.26) |
| MAE lowest shot-mean | 6.75 at shot 16 |
| Brightness mean | **96.62** unweighted / 98.89 frame-weighted (range 59.0–125.6) |
| Motion mean | **9.74** unweighted / 8.61 frame-weighted (range 0.00–34.97) |
| Edge mean | **14.74** unweighted / 13.84 frame-weighted (range 7.12–22.04) |
| Plates total | **470** |
| Plates per shot (mean) | 39.17 |
| Plates per second of span | 23.62 |
| Anchor MAE (unweighted mean of `anchorMAE`) | 9.40 |

Unweighted means treat each shot equally (the two micro-shots 12–13 count as much as 93-frame shot 16); frame-weighted values are given alongside for the frame-population view. Block MAE sits above the episode gate mean (8.39–8.68 vs. 7.68).

## Hard shot in this block: shot 13

Shot 13 is the block's hardest shot on every error/activity axis despite being only 7 frames:

- 21.767–22.000 s, 7 frames, 0.233 s, scene 2.
- `mae.mean` **11.09 — rank 1/12** in block (median 11.64, max 12.26, min 8.96); `anchorMAE` 13.04, `anchorMax` 14.78 — the worst anchor error in the block.
- `vis.motion` **34.97 — rank 1/12**, roughly 2× the next shot (shot 14, 17.35).
- `vis.edge` **22.04 — rank 1/12** (next: shot 20, 20.49).
- `vis.brightness` 94.3 (rank 8/12; block range 59.0–125.6) — brightness is not its problem.
- Plates: 7 (`anchorsPerSec` 30.04, `maxGap` 1) — dense coverage on paper, but the per-second figure is inflated by the 0.233 s duration; the error is motion/edge-driven, not a coverage gap.

Neighbour shot 12 is also a micro-shot (2 frames, 0.067 s, 3 plates, MAE mean 10.11, motion 0.00) — together shots 12–13 are a 9-frame, 21.700–22.000 s burst that inflates the unweighted block means (brightness/motion/edge and MAE) relative to the frame-weighted ones.

## Per-shot table

| i | Start | End | Dur (s) | Frames | MAE mean | MAE max | Bright. | Motion | Edge | Plates | Anchor MAE | Scene |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 12 | 21.700 | 21.767 | 0.067 | 2 | 10.11 | 10.16 | 87.4 | 0.00 | 19.59 | 3 | 10.88 | 2 |
| **13** | **21.767** | **22.000** | **0.233** | **7** | **11.09** | **12.26** | **94.3** | **34.97** | **22.04** | **7** | **13.04** | **2** |
| 14 | 22.000 | 24.233 | 2.233 | 67 | 8.61 | 11.40 | 125.6 | 17.35 | 14.42 | 68 | 9.78 | 3 |
| 15 | 24.233 | 26.633 | 2.400 | 72 | 10.14 | 14.29 | 119.7 | 7.61 | 20.03 | 70 | 10.88 | 3 |
| 16 | 26.633 | 29.733 | 3.100 | 93 | 6.75 | 11.30 | 109.0 | 3.45 | 7.12 | 31 | 6.25 | 3 |
| 17 | 29.733 | 31.500 | 1.767 | 53 | 7.65 | 11.98 | 59.0 | 10.59 | 11.21 | 49 | 8.18 | 3 |
| 18 | 31.500 | 33.467 | 1.967 | 59 | 7.12 | 11.68 | 97.1 | 4.98 | 9.99 | 31 | 6.66 | 3 |
| 19 | 33.467 | 34.600 | 1.133 | 34 | 7.80 | 8.72 | 97.5 | 3.73 | 10.85 | 34 | 8.39 | 3 |
| 20 | 34.600 | 37.000 | 2.400 | 72 | 9.84 | 11.25 | 75.2 | 11.54 | 20.49 | 68 | 10.18 | 3 |
| 21 | 37.000 | 38.100 | 1.100 | 33 | 7.14 | 11.21 | 100.2 | 6.98 | 10.58 | 22 | 8.13 | 3 |
| 22 | 38.100 | 39.733 | 1.633 | 49 | 8.40 | 10.77 | 106.9 | 7.58 | 13.25 | 46 | 9.27 | 3 |
| 23 | 39.733 | 41.600 | 1.867 | 56 | 9.47 | 12.95 | 87.5 | 8.04 | 17.35 | 41 | 11.10 | 3 |
