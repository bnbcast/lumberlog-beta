# AGENT24 — Block 04: shots index 36–47 (episode.json)

**Scope / method:** Read-only small Python pass over `studio/data/episode.json`
(`shots[]`, indices **36–47 inclusive**; human shot numbers below are index+1,
i.e. shots 37–48). Only this file was written. `plates` = per-shot
`anchorCount` (traced plates/anchors); `thumb` is the episode.json plate
thumbnail path. Per-shot `vis` values are episode.json's single per-shot means.

## Block summary

- **Time / frames:** 63.100–81.567 s (18.467 s total), frames 1893–2447
  (554 frames summed over the 12 shots), scene **3** for all 12 shots.
- **MAE:** simple mean of the 12 shot `mae.mean` values = **7.48**;
  frame-weighted mean (by `frames`) = **7.72**. Block max = **14.86**
  (index 45 / shot 46, also the highest shot mean at 10.81). Lowest shot mean:
  index 47 / shot 48 at **4.87**.
- **Plates (anchors):** **385** total, 32.1/shot average.
  Range: 6 (index 41 / shot 42) to 88 (index 43 / shot 44).
- **Vis means across the 12 shots** (simple mean; frame-weighted in brackets):
  brightness **74.07** [68.87], contrast **6.53** [7.29],
  saturation **51.08** [52.24], colorfulness **39.42** [37.76],
  edge **11.47** [11.86], motion **4.68** [5.41].
  Ranges: brightness 42.9–121.8, contrast 1.2–19.2, saturation 17.6–74.8,
  colorfulness 28.4–57.3, edge 6.47–27.47, motion 1.99–15.31.
  Outliers: index 45 edge 27.47 (next highest 14.07); index 43 motion 15.31
  (next highest 6.52).

## Per-shot table

| idx | shot# | time (s) | frames (start–end, n) | dur (s) | MAE mean | MAE max | plates (`anchorCount`) | thumb |
|---:|---:|---|---|---:|---:|---:|---:|---|
| 36 | 37 | 63.100–64.633 | 1893–1939, 46 | 1.533 | 9.38 | 11.07 | 32 | `thumbs/shot_036.jpg` |
| 37 | 38 | 64.633–65.967 | 1939–1979, 40 | 1.334 | 6.16 | 9.87 | 20 | `thumbs/shot_037.jpg` |
| 38 | 39 | 65.967–68.033 | 1979–2041, 62 | 2.066 | 9.07 | 11.93 | 54 | `thumbs/shot_038.jpg` |
| 39 | 40 | 68.033–71.100 | 2041–2133, 92 | 3.067 | 7.76 | 11.95 | 47 | `thumbs/shot_039.jpg` |
| 40 | **41** | **71.100–71.733** | **2133–2152, 19** | **0.633** | **5.80** | **8.02** | **13** | `thumbs/shot_040.jpg` |
| 41 | 42 | 71.733–72.233 | 2152–2167, 15 | 0.500 | 6.55 | 10.40 | 6 | `thumbs/shot_041.jpg` |
| 42 | 43 | 72.233–73.267 | 2167–2198, 31 | 1.034 | 6.65 | 8.28 | 15 | `thumbs/shot_042.jpg` |
| 43 | 44 | 73.267–76.000 | 2198–2280, 82 | 2.733 | 7.04 | 11.65 | 88 | `thumbs/shot_043.jpg` |
| 44 | 45 | 76.000–77.433 | 2280–2323, 43 | 1.433 | 9.75 | 11.27 | 31 | `thumbs/shot_044.jpg` |
| 45 | 46 | 77.433–78.967 | 2323–2369, 46 | 1.534 | 10.81 | **14.86** | 40 | `thumbs/shot_045.jpg` |
| 46 | 47 | 78.967–80.033 | 2369–2401, 32 | 1.066 | 5.96 | 9.48 | 10 | `thumbs/shot_046.jpg` |
| 47 | 48 | 80.033–81.567 | 2401–2447, 46 | 1.534 | 4.87 | 8.67 | 29 | `thumbs/shot_047.jpg` |

## Per-shot vis (episode.json `vis` means)

| idx | shot# | brightness | contrast | saturation | colorfulness | edge | motion |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 36 | 37 | 90.5 | 8.4 | 47.7 | 37.7 | 14.07 | 3.71 |
| 37 | 38 | 59.4 | 10.0 | 42.2 | 28.4 | 9.13 | 2.77 |
| 38 | 39 | 48.7 | 2.1 | 37.7 | 29.3 | 13.60 | 6.52 |
| 39 | 40 | 51.2 | 3.8 | 69.8 | 41.7 | 10.74 | 2.15 |
| 40 | 41 | 92.5 | 8.1 | 56.4 | 54.6 | 8.47 | 4.45 |
| 41 | 42 | 108.4 | 4.5 | 58.2 | 57.3 | 8.94 | 3.68 |
| 42 | 43 | 47.6 | 1.7 | 17.6 | 28.4 | 8.11 | 1.99 |
| 43 | 44 | 56.4 | 19.2 | 48.1 | 33.5 | 9.46 | 15.31 |
| 44 | 45 | 121.8 | 2.5 | 49.8 | 35.5 | 13.23 | 2.88 |
| 45 | 46 | 105.1 | 2.2 | 74.8 | 41.1 | 27.47 | 5.27 |
| 46 | 47 | 42.9 | 1.2 | 57.8 | 34.1 | 6.47 | 3.71 |
| 47 | 48 | 64.3 | 14.7 | 52.9 | 51.4 | 7.90 | 3.75 |

## Note: old worst frame 2139

- Frame **2139** (t = 2139/30 = 71.300 s) falls in **index 40 / shot 41**
  (71.100–71.733 s, frames 2133–2152) — i.e. this block.
- Current `episode.json` stats for that shot: MAE mean **5.80**, median 5.59,
  p90 7.14, **max 8.02**, min 3.93; 13 plates.
- Frame 2139 does **not** appear in the current `worst[]` top-24 in
  episode.json. The only current-worst frames in this block are the global
  #1/#2: frame 2331 (14.86) and frame 2330 (14.81), both index 45 / shot 46.
