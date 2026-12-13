# AGENT28 — Block 08: shots 84–95

Source: read-only Python pass over `studio/data/episode.json` (`shots[]` with
`i` 84–95; 12 shots). Plates = `anchorCount` (the field `analysis.js` maps to
`plates`). Episode context (`meta.gate`, v6): mean MAE 7.68, max 14.86.

## Block summary

| Metric | Value |
|---|---|
| Time range | 132.100–159.833 s (27.733 s total) |
| Frames | 832 (`frames` sum; frame refs 3963–4795) |
| Scenes | 84–93 = scene 10; 94–95 = scene 11 (of scene 10: shots 83–93, 130.833–157.167 s; scene 11: shots 94–103, 157.167–171.567 s) |
| Shot durations | 0.867–5.034 s (longest: 93, 5.034 s; shortest: 85, 0.867 s) |
| MAE mean | 7.45 (unweighted mean of shot `mae.mean`); 7.07 frame-weighted; median shot mean 7.33 |
| MAE shot-mean range | 5.12 (shot 86) – 9.90 (shot 85) |
| MAE max | 12.79 (shot 91; also `worst[]` rank 9, frame 4520, t = 150.667 s). All other shots' `mae.max` ≤ 11.96 |
| Plates | 446 total; 37.2 per shot; 16.08 plates/s over the block; per-shot range 11 (shot 90) – 67 (shots 89, 91) |

Scene split inside the block: scene 10 (shots 84–93) — 752 frames, 394 plates,
shot-mean MAE avg 7.24, max 12.79; scene 11 (shots 94–95) — 80 frames,
52 plates, shot-mean MAE avg 8.49, max 11.96.

## Visibility means (12 shots)

| Vis field | Mean (unweighted) | Mean (frame-weighted) | Range |
|---|---:|---:|---:|
| brightness | 62.73 | 54.90 | 35.3–118.2 |
| contrast | 7.43 | 8.95 | 0.6–16.7 |
| saturation | 64.87 | 66.98 | 45.7–78.1 |
| colorfulness | 30.17 | 28.22 | 17.1–42.6 |
| edge | 13.41 | 11.95 | 7.71–22.38 |
| motion | 5.83 | 5.22 | 1.95–14.94 |

The unweighted brightness/edge/motion means are lifted by short, bright
shot 85 (0.867 s), which is the block maximum on all three
(118.2 / 22.38 / 14.94) — hence its frame-weighted values sit lower.

## Per-shot: timing, MAE, plates

| Shot | t range (s) | Dur. (s) | Frames | MAE mean | MAE max | Plates | Scene |
|---:|---|---:|---:|---:|---:|---:|---:|
| 84 | 132.100–133.600 | 1.500 | 45 | 9.13 | 11.43 | 42 | 10 |
| 85 | 133.600–134.467 | 0.867 | 26 | 9.90 | 11.80 | 26 | 10 |
| 86 | 134.467–137.967 | 3.500 | 105 | 5.12 | 9.10 | 41 | 10 |
| 87 | 137.967–139.167 | 1.200 | 36 | 8.10 | 11.42 | 26 | 10 |
| 88 | 139.167–140.867 | 1.700 | 51 | 6.79 | 11.82 | 25 | 10 |
| 89 | 140.867–144.767 | 3.900 | 117 | 6.41 | 11.50 | 67 | 10 |
| 90 | 144.767–146.200 | 1.433 | 43 | 5.63 | 11.71 | 11 | 10 |
| 91 | 146.200–150.733 | 4.533 | 136 | 7.45 | 12.79 | 67 | 10 |
| 92 | 150.733–152.133 | 1.400 | 42 | 6.66 | 9.98 | 30 | 10 |
| 93 | 152.133–157.167 | 5.034 | 151 | 7.20 | 11.92 | 59 | 10 |
| 94 | 157.167–158.700 | 1.533 | 46 | 7.52 | 11.96 | 36 | 11 |
| 95 | 158.700–159.833 | 1.133 | 34 | 9.46 | 11.75 | 16 | 11 |

## Per-shot: visibility

| Shot | brightness | contrast | saturation | colorfulness | edge | motion |
|---:|---:|---:|---:|---:|---:|---:|
| 84 | 80.0 | 0.6 | 55.3 | 30.9 | 18.65 | 8.01 |
| 85 | 118.2 | 8.1 | 49.6 | 42.6 | 22.38 | 14.94 |
| 86 | 42.2 | 9.6 | 70.0 | 29.3 | 7.71 | 3.20 |
| 87 | 44.6 | 1.2 | 72.2 | 25.6 | 13.78 | 3.96 |
| 88 | 66.1 | 3.0 | 67.3 | 40.8 | 10.87 | 4.08 |
| 89 | 35.3 | 11.1 | 78.1 | 17.1 | 9.78 | 5.43 |
| 90 | 40.3 | 6.0 | 45.7 | 22.8 | 8.45 | 1.95 |
| 91 | 51.1 | 16.1 | 68.6 | 32.5 | 11.87 | 6.05 |
| 92 | 66.6 | 16.7 | 66.1 | 29.5 | 13.75 | 5.51 |
| 93 | 50.0 | 7.7 | 64.1 | 23.8 | 11.20 | 3.75 |
| 94 | 87.3 | 7.0 | 72.8 | 32.3 | 14.21 | 10.41 |
| 95 | 71.1 | 2.1 | 68.6 | 34.8 | 18.23 | 2.63 |

## Notes

- Hardest by shot-mean MAE are the short shots 85 (9.90), 95 (9.46) and
  84 (9.13); easiest are 86 (5.12, 105 frames) and 90 (5.63). Shot 91 is the
  only shot in the block whose `mae.max` exceeds 12 (12.79).
- Plate density is uneven in absolute count (11–67) but tracks duration:
  the two 67-plate shots (89, 91) are also among the longest here.
