# AGENT25 — block 05: shots 48–59 stats

Read-only snapshot via one small inline Python pass over `episode.json`
(no other files modified).

- **File:** `studio/data/episode.json`
- **File size:** 54,878 bytes
- **File mtime:** 2026-12-13T16:17:59.716401+07:00
- **Read at:** 2026-12-13T18:02:59+07:00
- **Block:** shots `i=48–59` inclusive, **12 shots**
- **Time range:** **81.567–96.400 s** (`shots[48].start` to `shots[59].end`)
  - Total duration: **14.833 s** (96.400 − 81.567; equals sum of `duration`)
  - Frames: **445** total; `startFrame` 2447 → `endFrame` 2892 (stored
    boundaries, next shot's `startFrame`; 2892 − 2447 = 445)
  - Contiguous: every internal `end == next.start` and
    `endFrame == next.startFrame`; shot 47 ends at 81.567 and shot 60
    starts at 96.400, so the block is a clean slice.
- **Scene split inside block:** shots 48–56 in `scene: 3`
  (`scenes[3]`: shots 14–56, 22.000–92.667 s), shots 57–59 in `scene: 4`
  (`scenes[4]`: shots 57–60, 92.667–98.000 s). Boundary at **92.667 s**
  between shots 56 and 57.

## Per-shot: timing, MAE, plates

`mae` = `shots[].mae`; plates = `shots[].anchorCount` (aliased `plates`
in `studio/analysis.js`).

| Shot | Start–End (s) | Dur (s) | Frames | MAE mean | MAE max | Plates | Scene |
|---:|---|---:|---:|---:|---:|---:|---:|
| 48 | 81.567–83.233 | 1.666 | 50 | 5.87 | 11.87 | 30 | 3 |
| 49 | 83.233–84.400 | 1.167 | 35 | 7.37 | 11.56 | 7 | 3 |
| 50 | 84.400–84.967 | 0.567 | 17 | 6.33 | 6.75 | 17 | 3 |
| 51 | 84.967–86.500 | 1.533 | 46 | 6.71 | 11.40 | 13 | 3 |
| 52 | 86.500–88.167 | 1.667 | 50 | 9.73 | 11.86 | 33 | 3 |
| 53 | 88.167–89.100 | 0.933 | 28 | 5.84 | 11.23 | 29 | 3 |
| 54 | 89.100–90.267 | 1.167 | 35 | 9.23 | 11.83 | 18 | 3 |
| 55 | 90.267–91.300 | 1.033 | 31 | 6.70 | 10.09 | 11 | 3 |
| 56 | 91.300–92.667 | 1.367 | 41 | 6.49 | 10.40 | 11 | 3 |
| 57 | 92.667–94.267 | 1.600 | 48 | 9.20 | 11.41 | 54 | 4 |
| 58 | 94.267–94.900 | 0.633 | 19 | 6.43 | 9.29 | 9 | 4 |
| 59 | 94.900–96.400 | 1.500 | 45 | 8.93 | 11.25 | 31 | 4 |

Thumbs follow `thumbs/shot_0XX.jpg` (048–059); each shot also carries
4 dominant `colors` (not reproduced here — see AGENT11 for palette method).

## MAE aggregates (block)

- Mean of shot `mae.mean`: **7.40** (7.4025); median of shot means 6.71
- **Frame-weighted mean MAE: 7.60** (Σ mean×frames / 445)
  - cf. episode gate `meta.gate.mean` 7.68 and all-111-shot
    mean-of-means 7.89 — this block runs slightly **below** episode average.
- Highest shot means: shot 52 (**9.73**), 54 (9.23), 57 (9.20), 59 (8.93)
- Lowest shot means: shot 53 (**5.84**), 48 (5.87), 50 (6.33)
- Overall max `mae.max`: **11.87** (shot 48); next 52 (11.86), 54 (11.83)
  - Mean of the 12 shot maxes: 10.75; lowest shot max is shot 50 (6.75)
  - **No shot in 48–59 has `mae.max` ≥ 12** (all ≤ 11.87).
- Anchor MAE (context): mean of `anchorMAE` 7.49; max `anchorMax` 10.69 (shot 57).

## Plates (block)

- Total plates (`anchorCount` sum): **263**
- Mean per shot: **21.92**; median 17.5
- Min: **7** (shot 49); Max: **54** (shot 57)
- Block rate: 263 / 14.833 s = **17.73 plates/s**
- Per-shot `anchorsPerSec` range: 6.00 (shot 49) – 29.98 (shot 50)
- Note: shot 53 pairs the block-lowest MAE mean (5.84) with 29 plates in
  28 frames (26.8/s) and `anchorMAE` 8.04 > `mae.mean`; shot 49 is the
  sparse outlier (7 plates, `maxGap` 14) at a middling 7.37 mean.

## Visual means (`vis`)

Unweighted mean over the 12 shots; frame-weighted in parentheses.
Episode-wide (111-shot) unweighted means shown only for context.

| Metric | Block mean (frame-wtd) | Block min (shot) | Block max (shot) | Episode mean |
|---|---:|---|---|---:|
| brightness | **71.84** (69.29) | 44.4 (49) | 122.9 (54) | 78.76 |
| contrast | **5.13** (5.01) | 0.6 (59) | 17.3 (54) | 7.45 |
| saturation | **53.87** (53.94) | 35.0 (55) | 72.0 (49) | 54.56 |
| colorfulness | **37.96** (37.09) | 22.8 (55) | 58.9 (53) | 32.76 |
| edge | **10.80** (11.37) | 5.73 (49) | 22.54 (57) | 13.09 |
| motion | **4.90** (4.92) | 1.69 (49) | 12.48 (57) | 8.01 |

Block is darker/flatter and calmer than episode average (brightness,
contrast, edge, motion all lower), with slightly higher colorfulness.
Extremes concentrate in shots 54 (brightest/highest contrast) and 57
(peak edge 22.54 and motion 12.48, also the plate-max shot).

Per-shot `vis` (brightness / contrast / saturation / colorfulness / edge / motion):

| Shot | vis |
|---:|---|
| 48 | 70.5 / 8.0 / 56.2 / 53.7 / 7.69 / 4.96 |
| 49 | 44.4 / 0.9 / 72.0 / 32.4 / 5.73 / 1.69 |
| 50 | 96.4 / 1.5 / 46.7 / 37.6 / 9.77 / 6.02 |
| 51 | 48.4 / 4.4 / 48.9 / 32.2 / 10.36 / 1.86 |
| 52 | 67.6 / 2.9 / 55.3 / 44.8 / 11.98 / 3.16 |
| 53 | 105.3 / 13.0 / 69.8 / 58.9 / 6.88 / 11.34 |
| 54 | 122.9 / 17.3 / 46.0 / 39.2 / 11.40 / 5.33 |
| 55 | 44.7 / 1.5 / 35.0 / 22.8 / 8.64 / 2.28 |
| 56 | 72.0 / 4.0 / 37.3 / 23.5 / 8.58 / 2.14 |
| 57 | 58.1 / 2.6 / 56.2 / 23.1 / 22.54 / 12.48 |
| 58 | 69.2 / 4.9 / 59.5 / 53.9 / 8.94 / 2.37 |
| 59 | 62.6 / 0.6 / 63.5 / 33.4 / 17.11 / 5.12 |
