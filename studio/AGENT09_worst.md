# AGENT09 — Worst frames (v6)

Sources: `studio/data/episode.json` `worst[]` (v6 top24), cross-checked against
`traced/anchors/verify_all_v6.csv` (`mae_half` matches `mae` exactly for all top 12).
Gate (episode.json meta): mean 7.68, median 7.58, p90 10.82, max 14.86.

## Top 12 worst frames

| Rank | Frame | t (s) | Shot | MAE | Composite |
|---:|---:|---:|---:|---:|---|
| 1 | 2331 | 77.700 | 45 | 14.86 | `worst/worst_00.jpg` |
| 2 | 2330 | 77.667 | 45 | 14.81 | `worst/worst_01.jpg` |
| 3 | 737 | 24.567 | 15 | 14.29 | `worst/worst_02.jpg` |
| 4 | 1258 | 41.933 | 24 | 14.25 | `worst/worst_03.jpg` |
| 5 | 1662 | 55.400 | 32 | 14.11 | `worst/worst_04.jpg` |
| 6 | 1614 | 53.800 | 32 | 13.23 | `worst/worst_05.jpg` |
| 7 | 3450 | 115.000 | 74 | 13.01 | `worst/worst_06.jpg` |
| 8 | 1245 | 41.500 | 23 | 12.95 | `worst/worst_07.jpg` |
| 9 | 4520 | 150.667 | 91 | 12.79 | `worst/worst_08.jpg` |
| 10 | 555 | 18.500 | 9 | 12.49 | `worst/worst_09.jpg` |
| 11 | 159 | 5.300 | 3 | 12.43 | `worst/worst_10.jpg` |
| 12 | 1485 | 49.500 | 29 | 12.39 | `worst/worst_11.jpg` |

## Grouped by shot (top 12)

| Shot | Count in top 12 | Frames (MAE) |
|---:|---:|---|
| 45 | 2 | 2331 (14.86), 2330 (14.81) — consecutive frames |
| 32 | 2 | 1662 (14.11), 1614 (13.23) |
| 15 | 1 | 737 (14.29) |
| 24 | 1 | 1258 (14.25) |
| 74 | 1 | 3450 (13.01) |
| 23 | 1 | 1245 (12.95) |
| 91 | 1 | 4520 (12.79) |
| 9 | 1 | 555 (12.49) |
| 3 | 1 | 159 (12.43) |
| 29 | 1 | 1485 (12.39) |

Top 12 spans 10 distinct shots. In the full top 24, shot 3 is the most frequent
(4 entries, ranks 11/14/17/24), followed by shots 45, 32, 9, 13, 71 (2 each).

## Diff-panel inspection (top 4 composites, 1 line each)

- `worst_00.jpg` (f2331, shot 45): diff is dense coloured edge outlines over the whole street scene — buildings, trees, lamp, blocky characters, cobblestones, and the caption text at bottom centre.
- `worst_01.jpg` (f2330, shot 45): near-identical to worst_00 (previous frame) — edge halos crowd buildings/foliage/characters/ground and the bottom caption, no single localised blob.
- `worst_02.jpg` (f737, shot 15): diff outlines dominate the tall-building street perspective, road markings/cars and the foreground figure, with the bottom caption text also outlined.
- `worst_03.jpg` (f1258, shot 24): diff shows broad colour smearing in sky/water plus distorted bridge/railing outlines and a shifted dark block under the bridge; the bottom caption differs between ref/traced panels and is mangled in diff.

## Pattern summary

- Worst MAE is only 14.86 vs gate p99 11.91, so these are the tail of a fairly tight distribution, not catastrophic outliers.
- Top 2 are adjacent frames (2330/2331, shot 45), pointing to a bad moment rather than a bad shot overall; shot 32 is the only other repeat in the top 12.
- In the 4 inspected diffs, error is mostly high-frequency edge/detail mismatch (buildings, foliage, road/ground texture, character outlines) plus caption-text edges — i.e. fine-detail fidelity, not large-area colour shifts (except worst_03's sky/water smear and the shifted block, which also suggests a pose/timing offset there).
- Captions are visibly present in every inspected composite and contribute outlined text error at the bottom of frame in all four.
