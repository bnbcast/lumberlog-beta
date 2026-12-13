# AGENT26 — Block 06: Shots 60–71 (96.400–110.133s)

Source (read-only): `studio/data/episode.json` — `shots[]` where `60 <= i <= 71` (12 shots, inclusive).
Method: one small Python pass over `shots[]`; stored values taken as-is, aggregates recomputed.
Plates = `anchorCount` (the unit called "plates" in `analysis.js`: `plates: s.anchorCount`).

Scene split inside the block (from `scenes[]`):

| Scene | Shots in block | Time |
|---|---|---:|
| 4 (57–60) | 60 | tail of scene only |
| 5 (61) | 61 | 98.000–99.700 |
| 6 (62–71) | 62–71 | 99.700–110.133 |

So the block is not a single scene: only shot 62 onward (99.700s+) is the fast scene-6 passage;
shots 60–61 are the tail of the preceding scene / a 1-shot scene.

## Headline aggregates (block 60–71)

| Stat | Value | Context (all 111 shots) |
|---|---:|---:|
| Time range | 96.400–110.133s (span 13.733s) | episode 0–179.670s |
| Frames | 2892–3303 inclusive (412 frames) | 5390 total |
| Mean shot duration | 1.144s (median 1.167s) | mean 1.619s, median 1.433s |
| MAE mean-of-shot-means | **8.36** | 7.89 (frame-weighted gate mean 7.68) |
| MAE frame-weighted mean | **7.97** | 7.68 (`meta.gate.mean`) |
| MAE median-of-shot-means | 8.56 | — |
| MAE max (worst frame in any shot) | **12.01** (shot 63) | 14.86 global max |
| Worst shot-mean | 11.31 (shot 71) | 11.35 (shot 32) |
| Best shot-mean | 5.62 (shot 67) | — |
| Plates (`anchorCount`) | **326 total; 27.2/shot; 23.74/s** | 3798 total; 34.2/shot; 21.14/s |
| Anchor MAE (plate level) | mean 9.15, range 6.43 (shot 62) – 12.54 (shot 63) | global mean 8.48 |
| `maxGap` (largest plate gap) | max 9 frames (shot 60); ≤5 from shot 63 on | global max 14 |

Sub-ranges (recomputed, same definitions):

| Sub-range | Time | n | MAE fw | MAE max | Plates | Plates/s | Mean dur |
|---|---|---:|---:|---:|---:|---:|---:|
| Head 60–62 | 96.400–100.867 | 3 | 7.33 | 11.67 | 69 | 15.45 | 1.489s |
| Scene 6, 62–71 | 99.700–110.133 | 10 | 8.04 | 12.01 | 273 | 26.17 | 1.043s |
| Fixed-window starts 63–71 ([100,110)) | 100.867–110.133 | 9 | 8.28 | 12.01 | 257 | 27.74 | 1.030s |
| Tail 68–71 | 108.300–110.133 | 4 | **10.39** | 12.00 | 54 | 29.46 | **0.458s** |

## Per-shot table

`vis` columns: brightness / contrast / saturation / colorfulness / edge / motion (stored per-shot means).

| Shot | Time (s) | Dur (s) / frames | MAE mean | MAE max | Plates | Plates/s | Anchor MAE / max | vis b / c / s / col / edge / motion |
|---:|---|---:|---:|---:|---:|---:|---|---|
| 60 | 96.400–98.000 | 1.600 / 48 | 6.90 | 9.71 | 18 | 11.25 | 6.77 / 7.21 | 62.1 / 2.7 / 65.0 / 43.7 / 13.25 / 2.41 |
| 61 | 98.000–99.700 | 1.700 / 51 | 8.57 | 11.67 | 35 | 20.59 | 9.45 / 10.88 | 75.0 / 14.1 / 48.6 / 23.4 / 12.33 / 6.92 |
| 62 | 99.700–100.867 | 1.167 / 35 | 6.12 | 10.13 | 16 | 13.71 | 6.43 / 7.30 | 61.7 / 5.7 / 59.3 / 48.4 / 8.81 / 2.12 |
| 63 | 100.867–102.833 | 1.966 / 59 | 10.11 | **12.01** | 52 | 24.92 | 12.54 / 13.92 | 67.2 / 2.1 / 40.6 / 23.7 / 19.02 / 6.38 |
| 64 | 102.833–103.933 | 1.100 / 33 | 7.96 | 11.71 | 30 | 23.64 | 8.33 / 12.53 | 57.3 / 5.5 / 60.1 / 30.5 / 19.44 / 7.29 |
| 65 | 103.933–105.100 | 1.167 / 35 | 8.80 | 10.07 | 33 | 27.42 | 10.21 / 13.74 | 42.8 / 4.3 / 49.8 / 31.7 / 17.62 / 16.53 |
| 66 | 105.100–106.400 | 1.300 / 39 | 6.21 | 9.49 | 27 | 20.77 | 8.53 / 9.90 | 100.5 / 6.8 / 66.2 / 59.1 / 8.24 / 4.12 |
| 67 | 106.400–108.300 | 1.900 / 57 | 5.62 | 11.88 | 61 | 25.79 | 7.03 / 15.35 | 45.3 / 13.2 / 40.6 / 21.8 / 8.73 / 17.44 |
| 68 | 108.300–108.700 | 0.400 / 12 | 9.91 | 10.54 | 12 | 30.00 | 10.09 / 10.87 | 100.7 / 7.9 / 26.9 / 11.0 / 18.17 / 28.73 |
| 69 | 108.700–108.900 | **0.200 / 6** | 8.54 | 8.76 | 6 | 30.00 | 9.05 / 9.84 | 172.1 / 8.5 / 14.8 / 9.8 / 17.77 / 28.53 |
| 70 | 108.900–109.433 | 0.533 / 16 | 10.22 | 10.47 | 16 | 30.02 | 10.36 / 10.63 | 107.3 / 1.4 / 37.0 / 27.5 / 19.76 / 8.62 |
| 71 | 109.433–110.133 | 0.700 / 21 | **11.31** | 12.00 | 20 | 28.57 | 11.06 / 11.59 | 155.7 / 2.0 / 23.8 / 25.2 / 13.98 / 7.64 |

Thumbs follow the stored pattern `thumbs/shot_060.jpg` … `thumbs/shot_071.jpg` (`thumb` field per shot).

## Visual means (block vs global)

Unweighted = mean of the 12 per-shot `vis` values; frame-weighted = weighted by `frames`.
The short, bright tail shots (69: brightness 172.1 over only 6 frames; 71: 155.7 over 21 frames)
inflate the unweighted brightness/motion means, so both weightings are given.

| vis stat | Block unweighted | Block frame-weighted | Global unweighted (111 shots) | Block − global (unweighted) |
|---|---:|---:|---:|---:|
| brightness | 87.31 | 72.93 | 78.76 | +8.55 |
| contrast | 6.18 | 6.63 | 7.45 | −1.26 |
| saturation | 44.39 | 49.02 | 54.56 | −10.17 |
| colorfulness | 29.65 | 32.06 | 32.76 | −3.11 |
| edge | 14.76 | 13.85 | 13.09 | +1.67 |
| motion | 11.39 | 9.00 | 8.01 | +3.39 |

Per-stat extremes inside the block: brightness min 42.8 (shot 65) / max 172.1 (shot 69);
motion min 2.12 (shot 62) / max 28.73 (shot 68), with shot 69 at 28.53;
edge max 19.76 (shot 70); saturation and colorfulness peak at shot 66 (66.2 / 59.1)
and bottom out at shot 69 (14.8 / 9.8).

## Fastest-passage check (100–110s)

- Fixed 10s bucket [100,110): 9 shots start inside it (63–71) — matches AGENT10's
  "fastest fixed bucket" verdict; sliding 10s windows starting at shots 62–65 hold 10 shots.
- The extreme tail is 68–71: 4 shots in 1.833s (mean 0.458s). Shot 69 (0.200s) is the
  2nd-shortest shot in the whole episode (only shot 12, 0.067s, is shorter);
  shot 68 (0.400s) is 4th-shortest; shots 70 (0.533s) and 71 (0.700s) also sit in the episode's shortest 15.
- Plate density rises into the tail: shots 68–71 have plates ≈ frames (12/12, 6/6, 16/16, 20/21;
  28.6–30.0 plates/s, i.e. essentially one plate per frame), vs 0.38–0.69 plates/frame at shots 60–62.
  Consequently the block is high in plates/sec (23.74/s vs 21.14/s global) despite fewer plates/shot (27.2 vs 34.2),
  because the shots are short.

## Findings

1. **Quality is mildly above-episode-average, worsening toward the end.**
   Block MAE fw 7.97 vs gate mean 7.68 (+0.29); mean-of-means 8.36 vs 7.89 global (+0.47).
   The deterioration is concentrated in the tail: shots 68–71 fw MAE 10.39 (worst shot-mean
   11.31 at shot 71) vs 7.33 for shots 60–62 and 7.76 for shots 63–67. Best shot is 67 (5.62)
   despite its 11.88 max.
2. **No extreme frame errors.** Block max MAE is 12.01 (shot 63, also `worst[]` rank 19 at
   t=102.767s/f3083); shot 71 contributes two 12.00 entries to `worst[]` (ranks 21–22).
   All well below the global max 14.86 (shot 45). But shot 63's plate-level anchor MAE (12.54)
   is the block's worst, i.e. its plates themselves sit far from the source there.
3. **Visual signature of the tail vs the head:** shots 68–71 average (unweighted)
   brightness 133.95, saturation 25.62, colorfulness 18.38, motion 18.38 — bright, washed-out,
   desaturated and fast — vs shots 60–62 at brightness 66.27, saturation 57.63, motion 3.82.
   The block-level +brightness/+motion and −saturation deltas vs global are driven by this tail.
4. **Plate coverage is not the weak point in the tail:** `maxGap` collapses from 9 (shot 60)
   to 1–2 (shots 68–71); the elevated tail MAE therefore tracks content difficulty
   (brightness/motion spike, shots 68–69 motion ≈28.6) rather than sparse plates.
   The one coverage outlier to note is shot 60 (11.25 plates/s, maxGap 9) — the block's sparsest shot,
   though its MAE is low (6.90).

Verdict: shots 60–71 are a transition block (96.400–110.133s, scenes 4-tail/5/6) whose
statistical identity is set by scene 6 and especially its 108.3–110.133s tail (shots 68–71):
episode-shortest shots, ~1 plate/frame, the brightest/most-desaturated visuals in the block,
and the block's worst MAE (fw 10.39) — a fast, bright, hard-to-trace ending rather than a
plate-sparsity problem.
